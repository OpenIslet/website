// Read-only GitHub source for moderated website mirrors. It has its own installation,
// no contributor tokens or queue credentials, and no configurable network origin.
import { importAppKey, signAppJwt } from '../core/queue/github';
import { SyncProblem, type BridgeEnv, type Remote, type RemoteComment, type Target } from './github-types';

const MAX_ENTRIES = 500;
const MAX_PAGES = 20;
const MAX_BYTES = 8 * 1024 * 1024;
const PAGE = 'totalCount pageInfo { hasNextPage endCursor }';
const TOPIC = 'id number url updatedAt repository { databaseId nameWithOwner visibility }';
const ACTOR = '__typename login ... on User { databaseId }';
const COMMENT = `id databaseId url body isMinimized deletedAt lastEditedAt replyTo { id }
  author { ${ACTOR} } editor { ${ACTOR} }`;
const ROOTS = `query DiscussionPage($id:ID!,$after:String) {
  node(id:$id) { ... on Discussion {
    ${TOPIC}
    comments(first:25,after:$after) { ${PAGE} nodes {
      ${COMMENT} replies(first:100) { ${PAGE} nodes { ${COMMENT} } }
    } }
  } }
}`;
const REPLIES = `query ReplyPage($id:ID!,$after:String) {
  node(id:$id) { ... on DiscussionComment {
    id discussion { ${TOPIC} } replies(first:50,after:$after) { ${PAGE} nodes { ${COMMENT} } }
  } }
}`;
const CHECK_TOPIC = `query CheckDiscussion($id:ID!) { node(id:$id) { ... on Discussion { ${TOPIC} } } }`;
const CHECK_COMMENT = `query CheckComment($id:ID!) {
  node(id:$id) { ... on DiscussionComment { ${COMMENT} discussion { ${TOPIC} } } }
}`;
const READS = new Set([ROOTS, REPLIES, CHECK_TOPIC, CHECK_COMMENT]);

type Json = Record<string, unknown>;
const failed = (code = 'unconfirmed') => new SyncProblem(code);
function check(condition: unknown, code?: string): asserts condition { if (!condition) throw failed(code); }
function record(value: unknown): Json {
  check(value && typeof value === 'object' && !Array.isArray(value));
  return value as Json;
}
function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function nodeId(id: unknown): string {
  check(typeof id === 'string' && /^[a-zA-Z0-9_+/=-]{1,256}$/.test(id));
  return id;
}
function base(t: Target) { return 'https://github.com/' + t.owner + '/' + t.repo + '/discussions/' + t.number; }
function topic(t: Target, input: unknown): string {
  const d = record(input), repo = record(d.repository);
  check(repo.databaseId === t.repositoryId && repo.nameWithOwner === t.owner + '/' + t.repo &&
    repo.visibility === 'PUBLIC' && d.number === t.number && d.id === t.discussionId && d.url === base(t) &&
    typeof d.updatedAt === 'string' && Number.isFinite(Date.parse(d.updatedAt)));
  return d.updatedAt;
}

function identity(input: unknown) {
  if (input === null) return null; // deleted account
  const item = record(input);
  check(typeof item.__typename === 'string' && typeof item.login === 'string');
  if (item.__typename === 'User') check(item.databaseId === null || positive(item.databaseId));
  return item;
}

function comment(t: Target, c: Json): RemoteComment {
  check(positive(c.databaseId) && c.url === base(t) + '#discussioncomment-' + c.databaseId);
  check(typeof c.body === 'string' && typeof c.isMinimized === 'boolean' &&
    (c.deletedAt === null || typeof c.deletedAt === 'string') && (c.lastEditedAt === null || typeof c.lastEditedAt === 'string'));
  const parent = c.replyTo === null ? null : nodeId(record(c.replyTo).id);
  const author = identity(c.author), editor = identity(c.editor);
  const bot = author?.__typename === 'Bot';
  const actor = author?.__typename === 'User' && positive(author.databaseId) ? author.databaseId : 0;
  const name = author?.login;
  // GraphQL and REST can differ on whether a Bot login includes the [bot] suffix.
  const login = typeof name !== 'string' ? '' : bot ? name.replace(/\[bot\]$/i, '') + '[bot]' : name;
  // A maintainer edit cannot grant consent on someone else's behalf.
  const editedByAuthor = !editor ? c.lastEditedAt === null :
    (bot ? editor.__typename === 'Bot' && editor.login === name : editor.__typename === 'User' && editor.databaseId === actor);
  const unavailable = bot ? !name : !actor || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,38}$/.test(login);
  return {
    id: nodeId(c.id), url: c.url, body: c.body, parent, login, authorId: actor, bot,
    hidden: c.isMinimized || c.deletedAt !== null || unavailable || !editedByAuthor,
  };
}

type Budget = { left: number };
type Query = (t: Target, query: string, variables: Json, budget?: Budget) => Promise<Json>;

// Complete pages only. Partial GraphQL success, duplicated items, repeated cursors,
// or a changing traversal must never be mistaken for source withdrawals.
async function snapshot(t: Target, query: Query) {
  const budget = { left: MAX_BYTES }, out: RemoteComment[] = [];
  const ids = new Set<string>(), urls = new Set<string>();
  let revision: string | undefined, pages = 0;
  async function walk(parent: string | null, initial?: unknown) {
    let page = initial, cursor: string | null = null, count = 0, expected: number | undefined;
    const cursors = new Set<string>();
    for (;;) {
      if (page === undefined) {
        check(++pages <= MAX_PAGES, 'too_large');
        const data = await query(t, parent ? REPLIES : ROOTS, { id: parent ?? t.discussionId, after: cursor }, budget);
        const node = record(data.node);
        if (parent) check(node.id === parent);
        const stamp = topic(t, parent ? node.discussion : node);
        revision ??= stamp;
        check(stamp === revision);
        page = parent ? node.replies : node.comments;
      }
      const p = record(page), info = record(p.pageInfo);
      check(typeof p.totalCount !== 'number' || p.totalCount <= MAX_ENTRIES, 'too_large');
      check(typeof p.totalCount === 'number' && Number.isSafeInteger(p.totalCount) && p.totalCount >= 0 &&
        Array.isArray(p.nodes) && typeof info.hasNextPage === 'boolean');
      expected ??= p.totalCount;
      check(p.totalCount === expected && count + p.nodes.length <= expected);
      for (const entry of p.nodes) {
        const item = record(entry), row = comment(t, item);
        check(out.length < MAX_ENTRIES, 'too_large');
        check(row.parent === parent && !ids.has(row.id) && !urls.has(row.url));
        ids.add(row.id);
        urls.add(row.url);
        out.push(row);
        count++;
        if (!parent) {
          check(item.replies !== undefined);
          await walk(row.id, item.replies);
        }
      }
      if (!info.hasNextPage) {
        check(count === expected);
        break;
      }
      check(count < expected && p.nodes.length && typeof info.endCursor === 'string' && info.endCursor.length &&
        info.endCursor.length <= 1024 && !cursors.has(info.endCursor));
      cursor = info.endCursor;
      cursors.add(cursor);
      page = undefined;
    }
  }
  await walk(null);
  if (pages > 1) {
    const data = await query(t, CHECK_TOPIC, { id: t.discussionId }, budget);
    check(topic(t, data.node) === revision);
  }
  return out;
}

export function makeGitHubRemote(env: BridgeEnv, fetcher: typeof fetch): Remote {
  const app = env.DISCUSSION_GITHUB_APP_ID, installation = env.DISCUSSION_GITHUB_INSTALLATION_ID;
  const tokens = new Map<number, { token: string; until: number; bot: string }>();

  async function call(path: string, token: string, data?: Json, budget: Budget = { left: 512 * 1024 }): Promise<Json> {
    const res = await fetcher('https://api.github.com' + path, {
      method: data ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json',
        'user-agent': 'OpenIslet-Research-Discussions', 'content-type': 'application/json', 'x-github-api-version': '2026-03-10' },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    check(res.status === (path.endsWith('/access_tokens') ? 201 : 200), 'github_' + res.status);
    check(!res.redirected && res.body);
    const reader = res.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false });
    let raw = '';
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if ((budget.left -= part.value.length) < 0) {
        await reader.cancel();
        throw failed('too_large');
      }
      raw += decoder.decode(part.value, { stream: true });
    }
    return record(JSON.parse(raw + decoder.decode()));
  }

  async function access(t: Target) {
    check(env.DISCUSSION_GITHUB_OPEN === 'true' && app && installation && /^[1-9]\d{0,15}$/.test(app) &&
      /^[1-9]\d{0,15}$/.test(installation) && env.DISCUSSION_GITHUB_PRIVATE_KEY &&
      positive(t.repositoryId) && positive(t.number) && nodeId(t.discussionId));
    const cached = tokens.get(t.repositoryId);
    if (cached && cached.until > Date.now() && cached.bot === t.botLogin) return cached.token;
    tokens.delete(t.repositoryId);
    const jwt = await signAppJwt(await importAppKey(env.DISCUSSION_GITHUB_PRIVATE_KEY), app, Date.now());
    const identity = await call('/app', jwt);
    check(String(identity.id) === app && typeof identity.slug === 'string' && identity.slug + '[bot]' === t.botLogin);
    const data = await call('/app/installations/' + installation + '/access_tokens', jwt, {
      repository_ids: [t.repositoryId], permissions: { discussions: 'read' },
    });
    const permissions = record(data.permissions);
    check(permissions.discussions === 'read' && Object.entries(permissions).every(([key, value]) =>
      key === 'discussions' || (key === 'metadata' && value === 'read')));
    check(Array.isArray(data.repositories) && data.repositories.length === 1 &&
      record(data.repositories[0]).id === t.repositoryId && data.repository_selection !== 'all');
    check(typeof data.token === 'string' && /^[!-~]+$/.test(data.token) && typeof data.expires_at === 'string');
    const expiry = Date.parse(data.expires_at);
    check(expiry > Date.now() + 60_000 && expiry <= Date.now() + 65 * 60_000);
    tokens.set(t.repositoryId, { token: data.token, until: expiry - 60_000, bot: t.botLogin });
    return data.token;
  }

  const query: Query = async (t, query, variables, budget) => {
    check(READS.has(query));
    const token = await access(t);
    try {
      const envelope = await call('/graphql', token, { query, variables }, budget);
      check(envelope.errors === undefined || (Array.isArray(envelope.errors) && envelope.errors.length === 0));
      return record(envelope.data);
    } catch (err) {
      // Drop a refused grant. The next scheduled read can request a new one.
      if (err instanceof SyncProblem && (err.code === 'github_401' || err.code === 'github_403') &&
          tokens.get(t.repositoryId)?.token === token) tokens.delete(t.repositoryId);
      throw err;
    }
  };

  // Do not propagate provider diagnostics, credentials, or content to the worker.
  async function safe<T>(run: () => Promise<T>) {
    try { return await run(); } catch (error) { throw error instanceof SyncProblem ? error : failed(); }
  }
  return {
    snapshot: t => safe(() => snapshot(t, query)),
    one: (t, id) => safe(async () => {
      const { node } = await query(t, CHECK_COMMENT, { id: nodeId(id) });
      if (node === null) return null;
      const item = record(node);
      topic(t, item.discussion);
      const result = comment(t, item);
      check(result.id === id);
      return result;
    }),
  };
}
