import {creditSchema,creditAction,expireCredit} from './research-credit';
import {type SimulatedPanel, comparison, modeStatus, screenOne, setMode} from './automation';
// A single SQLite Durable Object serialises decisions about a note, session or
// OAuth state. No network call runs inside a transaction. No queue KV, MCP grant
// or installation credential is used to publish a GitHub author comment.
import { AuthorPosts, authorChanged, authorSettings, postingDisabled } from './author-post';
import { base64url, hmacHex, randomToken, sha256Hex, timingSafeEqual, utf8 } from '../core/queue/crypto';
import { GitHubClient, GitHubError } from '../core/queue/github';
import { OrcidClient, OrcidError } from '../core/queue/orcid';
import { DEFAULTS, type QueueSettings, readQueueSettings } from '../core/queue/settings';
import { COOKIE, PREFIX, discussionFailure, discussionOperation, type DiscussionEnv, type DiscussionRequest, moderatorIds } from './http';
import { expireDecisions } from './decisions';
import { expireProposals } from './proposals';
import { notes, expireNotes } from './notes';
import {binding, githubSchema, githubTargets, mapping, OCP_BOARD} from './github-store';
import {makeGitHubRemote} from './github-api';
import {recordHealth, healthReport, hideStale} from './health';
import {offerIssues} from './offer-issues';
import {syncPaper, verifyOffer} from './github-sync';
import {SyncProblem, type Target, type Remote} from './github-types';
import type { Actor, Result } from './types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const REMEMBER = 7 * DAY;
const HEX = /^[0-9a-f]{64}$/;
const readOnly = new Set(['credit-export','credit-inbox','credit-list','credit-lookup','session', 'bridge', 'counts', 'mine', 'notes', 'review', 'thread']);

type PendingCheck = { target: Target; id: string; revision: string; reviewer: number };
type Reply = Result & { cookie?: string };
type Grant = { binding: string; prior: string; remember: number; expires: number };
type Proof = { authorClient?: string; code: string; state: string; prior: string; remember: boolean; expires: number };

const fail = (status: number, error: string, message: string): Reply => ({ status, body: { error, message } });
const unavailable = () => fail(503, 'discussion_unavailable', 'Discussion is unavailable. Please try again later.');
const changed = () => fail(409, 'status_changed', 'This contribution changed or is no longer available. Refresh the review queue.');
const noSource = () => fail(503, 'source_unavailable', 'We could not confirm sharing permission on GitHub. Please try again later.');
const signedOut = () => fail(401, 'sign_in_required', 'Sign in with GitHub to continue.');
const stale = () => fail(400, 'invalid_state', 'Start sign-in again in the same browser tab.');
const limited = (now: number, window: number) => {
  const retryAt = new Date((Math.floor(now / window) + 1) * window).toISOString().slice(11,16);
  return fail(429, 'rate_limited', 'Too many requests. Try again at ' + retryAt + ' UTC.');
};
const cookie = (value: string, seconds?: number) =>
  COOKIE + '=' + value + '; Path=' + PREFIX + '; HttpOnly; Secure; SameSite=Strict' +
  (seconds === undefined ? '' : '; Max-Age=' + seconds);

// The moderator badge counts each waiting item once, irrespective of
// the page or whether a shared thread has two placements.
function waiting(sql: SqlStorage) {
  return sql.exec<{ waitingNotes: number; waitingProposals: number }>(
    "SELECT count(*) FILTER (WHERE paper<>?) AS waitingNotes, count(*) FILTER (WHERE paper=?) AS waitingProposals" +
    " FROM discussion_notes WHERE status='pending'", OCP_BOARD, OCP_BOARD,
  ).toArray()[0];
}

function sessionReply(actor: Actor | null, sql: SqlStorage, now: number,flags?:{canPost:boolean;authorEnabled:boolean}): Reply {
  if (actor?.moderator) {
    expireNotes(sql, now);
  }
  const user = actor && {
    ...(flags ? {canPost:flags.canPost} : {}),
    login: actor.login, moderator: actor.moderator, remembered: actor.remembered,
    ...(actor.orcid ? { orcid: actor.orcid } : {}),
    ...(actor.unreviewable ? { unreviewable: true } : {}),
    ...(actor.moderator ? waiting(sql) : {}),
    ...(actor.owner ? { ownerReview: true } : {}),
  };
  return { status: 200, body: { user,...(flags?{authorEnabled:true}:{}) } };
}

// A counter expires at the clock boundary. Reuse each row across windows.
function within(sql: SqlStorage, bucket: string, now: number, window: number, limit: number): boolean {
  const expires = (Math.floor(now / window) + 1) * window;
  return sql.exec(`INSERT INTO discussion_limits(bucket, expires, used) VALUES(?, ?, 1)
    ON CONFLICT(bucket) DO UPDATE SET expires = excluded.expires,
    used = CASE WHEN expires = excluded.expires THEN used + 1 ELSE 1 END
    WHERE expires != excluded.expires OR used < ? RETURNING used`, bucket, expires, limit).toArray().length === 1;
}

function requestLimit(sql: SqlStorage, caller: string, actor: Actor | null, route: string, now: number): Reply | undefined {
  if (route === 'logout') return;
  if (readOnly.has(route)) return within(sql, 'read:' + caller, now, MINUTE, 180) ? undefined : limited(now, MINUTE);
  if (!within(sql, 'write:' + caller, now, MINUTE, 60)) return limited(now, MINUTE);
  if (actor && !within(sql, 'account:' + actor.id, now, MINUTE, 60)) return limited(now, MINUTE);
  // Exchanges also require a single-use grant, so the start caps bound provider calls.
  if (route !== 'login' && route !== 'orcid') return;
  if (!within(sql, 'auth:' + caller, now, HOUR, 20)) return limited(now, HOUR);
  if (!within(sql, 'auth:all', now, HOUR, 200)) {
    // One anonymous signal per hour, regardless of how many requests are blocked.
    if (within(sql, 'auth:warning', now, HOUR, 1)) console.warn('discussion_sign_in_limit');
    return limited(now, HOUR);
  }
}

// Called within the receipt transaction. Rejections must not spend a slot
// from the other quota, especially when the shared hourly budget is full.
function reserveAuthorPost(sql: SqlStorage, id: number, now: number): 'day' | 'hour' | undefined {
  const key = 'author:day:' + id;
  const daily = 10;
  if (sql.exec('SELECT 1 FROM discussion_limits WHERE bucket = ? AND expires > ? AND used >= ?', key, now, daily).toArray().length)
    return 'day';
  if (!within(sql, 'author:all', now, HOUR, 100)) return 'hour';
  within(sql, key, now, DAY, daily);
}

function configured(s: QueueSettings, orcid: boolean): Reply | undefined {
  // Only local development can use a local stand-in for an identity provider.
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(s.siteOrigin).hostname);
  if (orcid) {
    const providerAllowed = s.orcidBase === 'https://sandbox.orcid.org'
      ? s.siteOrigin === 'https://staging.openislet.org'
      : local || s.orcidBase === DEFAULTS.orcidBase;
    if (!s.orcidClientId || !s.orcidClientSecret || s.invalid.includes('ORCID_BASE') ||
        !providerAllowed) {
      return fail(503, 'orcid_unavailable', 'ORCID verification is unavailable. You can still take part with GitHub.');
    }
  } else if (!s.clientId || !s.clientSecret || s.invalid.includes('GITHUB_WEB_BASE') || s.invalid.includes('GITHUB_API_BASE') ||
             (!local && (s.githubWebBase !== DEFAULTS.githubWebBase || s.githubApiBase !== DEFAULTS.githubApiBase))) {
    return fail(503, 'github_unavailable', 'GitHub sign-in is unavailable. Please try again later.');
  }
}

const verifierFor = (s: QueueSettings, state: string) => hmacHex(s.signingKey!, 'discussion:pkce:' + state);
const callback = (s: QueueSettings, orcid: boolean) => s.siteOrigin + (orcid ? '/submit/orcid' : '/submit/finish');

async function authorize(s: QueueSettings, state: string, orcid: boolean): Promise<Reply> {
  const url = new URL(orcid ? s.orcidBase + '/oauth/authorize' : s.githubWebBase + '/login/oauth/authorize');
  url.searchParams.set('client_id', orcid ? s.orcidClientId! : s.clientId!);
  url.searchParams.set('redirect_uri', callback(s, orcid));
  url.searchParams.set('state', state);
  if (orcid) {
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', '/authenticate');
  } else {
    const challenge = await crypto.subtle.digest('SHA-256', utf8(await verifierFor(s, state)));
    url.searchParams.set('code_challenge', base64url(new Uint8Array(challenge)));
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('allow_signup', 'true');
  }
  return { status: 200, body: { url: url.href } };
}

export class DiscussionRoom {
  private readonly authors:AuthorPosts;
  constructor(private readonly state: DurableObjectState, private readonly env: DiscussionEnv) {
    const { sql } = state.storage;
    sql.exec(`CREATE TABLE IF NOT EXISTS discussion_sessions(
      digest TEXT PRIMARY KEY, account INTEGER NOT NULL, login TEXT NOT NULL, remember INTEGER NOT NULL,
      orcid TEXT, linking TEXT, expires INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS discussion_grants(
      state TEXT PRIMARY KEY, binding TEXT NOT NULL, prior TEXT NOT NULL, remember INTEGER NOT NULL, expires INTEGER NOT NULL)`);
    sql.exec('CREATE INDEX IF NOT EXISTS discussion_prior ON discussion_grants(prior)');
    // Existing OAuth states retain their original meaning across deployment.
    sql.exec('CREATE TABLE IF NOT EXISTS discussion_author_states(state TEXT PRIMARY KEY, client TEXT NOT NULL)');
    sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_clear_author_state AFTER DELETE ON discussion_grants
      BEGIN DELETE FROM discussion_author_states WHERE state=OLD.state; END`);
    this.authors=new AuthorPosts(state,env,(key,now)=>this.actor(key,now),()=>this.now(),
      (input,init)=>this.providerFetch(input,init),
      (id,now)=>reserveAuthorPost(sql,id,now));
    sql.exec('CREATE TABLE IF NOT EXISTS discussion_limits(bucket TEXT PRIMARY KEY, used INTEGER NOT NULL, expires INTEGER NOT NULL)');
  }

  protected now(): number { return Date.now(); }

  protected providerFetch: typeof fetch = (input, init) => fetch(input, { ...init, redirect: 'manual' });

  // One installation client per live room. Tokens stay in memory, scoped
  // by repository, and are discarded on expiry, refusal or credentials change.
  private bridge?: { app?: string; installation?: string; key?: string; remote: Remote };
  protected discussionRemote(): Remote {
    const { DISCUSSION_GITHUB_APP_ID: app, DISCUSSION_GITHUB_INSTALLATION_ID: installation,
      DISCUSSION_GITHUB_PRIVATE_KEY: key } = this.env;
    if (!this.bridge || this.bridge.app !== app || this.bridge.installation !== installation || this.bridge.key !== key) {
      this.bridge = { app, installation, key, remote: makeGitHubRemote(this.env, this.providerFetch) };
    }
    return this.bridge.remote;
  }

  async alarm(): Promise<void> {
    const { storage } = this.state;
    const now = this.now();
    storage.transactionSync(() => {
      storage.sql.exec('DELETE FROM discussion_limits WHERE expires <= ?', now);
      storage.sql.exec('DELETE FROM discussion_sessions WHERE expires <= ?', now);
      storage.sql.exec('DELETE FROM discussion_grants WHERE expires <= ?', now);
      this.authors.expire(now);
      expireNotes(storage.sql, now);
      if(this.env.DISCUSSION_CREDITS==='true'){creditSchema(storage.sql);expireCredit(storage.sql,now);}
      // Rehearsal databases may have an older inbox. Let its deadlines
      // run out without creating that inbox or importing it on the board.
      if (storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='origins_proposals'").toArray().length)
        expireProposals(storage.sql, now);
      expireDecisions(storage.sql, now, this.env.DISCUSSION_DECISION_DAYS);
    });
    const targets=this.targets();
    if (!targets.length) {
      this.bridge = undefined;
      if (this.env.DISCUSSION_OPEN==='true' && this.env.DISCUSSION_GITHUB_OPEN==='true') console.warn('Research discussion sync off: check its settings');
      await storage.setAlarm(now + DAY);
      return;
    }
    // A nonempty list has already passed JSON and array validation.
    if (JSON.parse(this.env.DISCUSSION_GITHUB_TARGETS!).length !== targets.length) {
      console.warn('Research discussion sync skipped invalid settings');
    }
    // Poll one discussion at a time. Persist the cursor across restarts.
    // An authenticated publication separately rechecks just the selected offer.
    storage.sql.exec('CREATE TABLE IF NOT EXISTS discussion_github_turn(slot INTEGER PRIMARY KEY, next INTEGER NOT NULL)');
    const [turn]=storage.sql.exec<{next:number}>('SELECT next FROM discussion_github_turn WHERE slot=1').toArray();
    const index=(turn?.next??0)%targets.length;
    storage.sql.exec('INSERT OR REPLACE INTO discussion_github_turn(slot,next) VALUES(1,?)',(index+1)%targets.length);
    const topic=targets[index], remote=this.discussionRemote();
    let count:number|undefined;
    try {
      const problem=await syncPaper(storage,topic,{snapshot:async t=>{
        const rows=await remote.snapshot(t);
        count=rows.length;
        if (count>500) throw new SyncProblem('too_large');
        return rows;
      }},moderatorIds(this.env),()=>this.now(),(url,digest)=>this.authors.creditExpiry(url,digest),this.env.DISCUSSION_CREDITS==='true');
      recordHealth(storage.sql,topic,this.now(),problem??null,count);
      if (problem) console.warn('Research discussion sync stopped',topic.paper,problem);
      else if (count!==undefined) await this.screenNewOffers(topic,remote);
    } catch (error) {
      const code=error instanceof SyncProblem ? error.code : 'internal';
      recordHealth(storage.sql,topic,this.now(),code);
      console.warn('Research discussion sync deferred',topic.paper,code);
    }
    finally { await storage.setAlarm(this.now()+MINUTE); }
  }

  // No network transport for AI in the installed worker. Only the local fixture supplies a simulator.
  protected simulatedPanel:SimulatedPanel | undefined;

  private panelEnv(): DiscussionEnv {
    return this.simulatedPanel ? this.env : {...this.env, DISCUSSION_AI_MAX_MODE: undefined};
  }

  private async screenNewOffers(topic:Target,remote:Remote) {
    // An AI outage cannot turn a completed GitHub check into a sync failure.
    try {
      await screenOne(this.state.storage,this.env,topic,remote,this.simulatedPanel,()=>this.now(),()=>this.targets());
    } catch { console.warn('discussion_panel_unavailable'); }
  }

  private targets() {
    return this.env.DISCUSSION_OPEN==='true' && readQueueSettings(this.env).signingKey ? githubTargets(this.env) : [];
  }

  private actor(digest: string, now: number): Actor | null {
    if (!digest) return null;
    const row = this.state.storage.sql.exec<{ account: number; login: string; orcid: string | null; remember: number }>(
      'SELECT account, login, orcid, remember FROM discussion_sessions WHERE digest = ? AND expires > ?', digest, now,
    ).toArray()[0];
    if (!row) return null;
    const moderators = moderatorIds(this.env);
    // Only a single named reviewer can opt into owner review. Re-evaluate
    // this on every request, even with an old authenticated session.
    const owner = moderators.length === 1 && moderators[0] === row.account &&
      this.env.DISCUSSION_OWNER_ID === String(row.account);
    return {
      id: row.account, login: row.login, remembered: row.remember === 1,
      moderator: moderators.includes(row.account), orcid: row.orcid ?? undefined,
      owner, unreviewable: !owner && !moderators.some(id => id !== row.account),
    };
  }

  private revoke(digest: string): void {
    if (!digest) return;
    const { sql } = this.state.storage;
    this.authors.forget(digest);
    sql.exec('DELETE FROM discussion_grants WHERE prior = ?', digest);
    sql.exec('DELETE FROM discussion_sessions WHERE digest = ?', digest);
  }

  private decide(call: DiscussionRequest, s: QueueSettings, now: number): Reply | Proof | PendingCheck | { start: string; settings: QueueSettings } | {post:true} {
    const { route, body, session, caller } = call;
    const { sql } = this.state.storage;
    const actor = this.actor(session, now);
    const limit = requestLimit(sql, caller, actor, route, now);
    if (limit) return limit;
    if(route.startsWith('credit-')){
      expireNotes(sql,now);
      return creditAction(sql,this.env,this.targets(),now,actor,route,body);
    }
    if (route === 'post') return {post:true};
    if (route === 'session') return sessionReply(actor, sql, now,this.authors.flags(session,actor,now));
    if (route === 'review-mode') return setMode(sql,this.panelEnv(),actor,body,now);
    if (route === 'logout') {
      this.revoke(session);
      return { ...sessionReply(null, sql, now,this.authors.flags('',null,now)), cookie: cookie('', 0) };
    }
    if (route === 'unlink') {
      if (!actor) return signedOut();
      sql.exec('UPDATE discussion_sessions SET orcid = NULL, linking = NULL WHERE digest = ?', session);
      sql.exec("DELETE FROM discussion_grants WHERE prior = ? AND substr(state, 1, 4) = 'rdo_'", session);
      return sessionReply({ ...actor, orcid: undefined }, sql, now,this.authors.flags(session,actor,now));
    }
    const orcid = route === 'orcid' || route === 'verify';
    if (orcid && !actor) return signedOut();
    if (orcid || route === 'login' || route === 'finish') {
      if (route === 'login' || route === 'orcid') {
        if (body.author!==undefined && (orcid || typeof body.author!=='boolean')) return stale();
        const writer=body.author===true;
        const settings=writer?authorSettings(this.env,s):s;
        if (!settings) return postingDisabled();
        const error=configured(settings,orcid);
        if (error) return error;
        if (typeof body.bindingHash !== 'string' || !HEX.test(body.bindingHash) ||
            (!orcid && typeof body.remember !== 'boolean')) return stale();
        const state = (orcid ? 'rdo_' : 'rdg_') + randomToken(32);
        sql.exec('INSERT INTO discussion_grants(state, binding, prior, remember, expires) VALUES(?, ?, ?, ?, ?)',
          state, body.bindingHash, actor ? session : '', body.remember === true ? 1 : 0, now + 10 * MINUTE);
        if (orcid) sql.exec('UPDATE discussion_sessions SET linking = ? WHERE digest = ?', state, session);
        if (writer) sql.exec('INSERT INTO discussion_author_states(state,client) VALUES(?,?)',state,settings.clientId!);
        return { start: state, settings };
      }
      const { state, code, binding } = body;
      const shape = orcid ? /^rdo_[a-zA-Z0-9_-]{43}$/ : /^rdg_[a-zA-Z0-9_-]{43}$/;
      if (typeof state !== 'string' || !shape.test(state) || typeof code !== 'string' ||
          !/^[!-~]{1,1024}$/.test(code) || typeof binding !== 'string' || !HEX.test(binding)) return stale();
      // Claim before any provider call, including concurrent or retried callbacks.
      const authorClient=sql.exec<{client:string}>('SELECT client FROM discussion_author_states WHERE state=?',state).toArray()[0]?.client;
      const grant = sql.exec<Grant>('DELETE FROM discussion_grants WHERE state = ? RETURNING binding, prior, remember, expires', state).toArray()[0];
      if (!grant || grant.expires <= now || grant.prior !== (actor ? session : '') ||
          !timingSafeEqual(grant.binding, binding)) return stale();
      const settings=authorClient?authorSettings(this.env,s):s;
      if (!settings || (authorClient && settings.clientId!==authorClient)) return postingDisabled();
      const error=configured(settings,orcid);
      if (error) return error;
      return { code, state, authorClient, prior: grant.prior, remember: grant.remember === 1, expires: grant.expires };
    }
    const targets = this.targets();
    if (route === 'moderate' && body.action === 'publish' && actor?.moderator && typeof body.id === 'string') {
      githubSchema(sql);
      const m = mapping(sql, body.id);
      // A legacy pending row cannot be promoted to a published original.
      // Public mirrors must come from a current GitHub offer.
      if (!m?.native || typeof body.revision !== 'string' || body.revision !== m.revision) return changed();
      const target = targets.find(t => binding(t) === m.target);
      if (!target) return noSource();
      return { target, id: body.id, revision: body.revision, reviewer: actor.id };
    }
    const age=this.env.DISCUSSION_MAX_AGE_MINUTES;
    if (typeof body.paper==='string' && ['counts','thread','notes'].includes(route)
        && hideStale(sql,body.paper,targets,now,age)) {
      return fail(503,'source_stale','Comments are temporarily hidden until the next successful GitHub check.');
    }
    const reply=notes(sql, actor, route, body, now, {targets});
    if (reply.status!==200) return reply;
    if (route==='moderate' && body.action==='decline' && this.simulatedPanel && actor?.owner &&
        typeof body.id==='string' && typeof body.revision==='string')
      reply.body.comparison=comparison(sql,body.id,body.revision);
    if (route==='review' && actor?.moderator) {
      reply.body.health=healthReport(sql,targets,this.env.DISCUSSION_GITHUB_OPEN==='true',now,age);
      reply.body.automation=modeStatus(sql,this.panelEnv(),now,!!actor.owner);
    }
    if (route==='bridge' && reply.body.url) {
      const {mode}=modeStatus(sql,this.panelEnv(),now,false);
      if (mode!=='off') reply.body.automation=mode;
    }
    if (route==='mine' && actor && typeof body.paper==='string') {
      const issues=offerIssues(sql,actor.id,body.paper,now);
      if (issues.length) reply.body.offerIssues=issues;
    }
    return reply;
  }

  private async publish(call: DiscussionRequest, check: PendingCheck): Promise<Reply> {
    const { storage } = this.state;
    const { target, id, revision, reviewer } = check;
    try {
      if (!await verifyOffer(storage.sql, target, this.discussionRemote(), id, revision)) return changed();
    } catch {
      return noSource();
    }
    // The network read cannot lock GitHub. Check all local permissions and
    // the exact revision again in one transaction after the await.
    return storage.transactionSync(() => {
      const now = this.now();
      const actor = this.actor(call.session, now);
      if (!actor) return signedOut();
      if (!actor.moderator || actor.id !== reviewer) return fail(403, 'forbidden', 'Moderator access required.');
      const targets = this.targets();
      const current = mapping(storage.sql, id);
      if (!current?.native || current.revision !== revision || current.target !== binding(target)) return changed();
      if (!targets.some(t => binding(t) === current.target)) return noSource();
      const reply=notes(storage.sql, actor, call.route, call.body, now, { targets });
      if (reply.status===200 && this.simulatedPanel && actor.owner) reply.body.comparison=comparison(storage.sql,id,revision);
      return reply;
    });
  }

  private async exchange(proof: Proof, s: QueueSettings, orcid: boolean): Promise<Reply> {
    const { storage } = this.state;
    const { code, state, prior, remember, expires } = proof;
    const redirectUri = callback(s, orcid);
    try {
      if (orcid) {
        const client = new OrcidClient({ base: s.orcidBase, clientId: s.orcidClientId!, clientSecret: s.orcidClientSecret! }, this.providerFetch);
        const verified = await client.exchangeCode({ code, redirectUri });
        await client.revoke(verified.token);
        return storage.transactionSync(() => {
          // Sign-out, unlink, another check or expiry while waiting must win.
          const now = this.now();
          if (expires <= now) return stale();
          const updated = storage.sql.exec(`UPDATE discussion_sessions SET orcid = ?, linking = NULL
            WHERE digest = ? AND linking = ? AND expires > ? RETURNING account`, verified.orcid, prior, state, now);
          const actor=this.actor(prior,now);
          return updated.toArray().length ? sessionReply(actor, storage.sql, now,this.authors.flags(prior,actor,now)) : stale();
        });
      }

      // Author access uses its own OAuth client, never an installation token.
      const settings=proof.authorClient?authorSettings(this.env,s):s;
      if (!settings || (proof.authorClient && proof.authorClient!==settings.clientId)) return postingDisabled();
      const client = new GitHubClient({
        webBase: settings.githubWebBase, apiBase: settings.githubApiBase,
        clientId: settings.clientId!, clientSecret: settings.clientSecret!,
        appId: '', installationId: '', privateKey: '', owner: '', repo: '',
      }, {}, this.providerFetch);
      const access = await client.exchangeCode({ code, redirectUri, codeVerifier: await verifierFor(settings, state) });
      let retained=false;
      try {
        const user=await client.getUser(access);
        const token=randomToken(32), digest=await sha256Hex(token);
        const result = storage.transactionSync(() => {
          const now=this.now(), previous=this.actor(prior,now);
          if (expires<=now || (prior && !previous)) return stale();
          if (proof.authorClient) {
            if (authorSettings(this.env)?.clientId!==proof.authorClient) return postingDisabled();
            if (previous && user.id!==previous.id) return authorChanged();
          }
          const orcid=previous?.id===user.id?previous.orcid??null:null;
          // An author grant rotates the session but never changes the existing
          // account's persistence choice or restarts its absolute lifetime.
          let persistent=remember, until=now+(remember ? REMEMBER : 12*HOUR);
          if (proof.authorClient && previous) {
            const [session]=storage.sql.exec<{expires:number}>('SELECT expires FROM discussion_sessions WHERE digest=?',prior).toArray();
            if (!session || session.expires<=now) return stale();
            persistent=previous.remembered;
            until=session.expires;
          }
          this.revoke(prior);
          storage.sql.exec('INSERT INTO discussion_sessions(digest, account, login, remember, expires, orcid) VALUES(?, ?, ?, ?, ?, ?)',
            digest, user.id, user.login, persistent ? 1 : 0, until, orcid);
          const actor=this.actor(digest,now);
          const flags=this.authors.flags(digest,actor,now);
          if (flags && proof.authorClient) flags.canPost=true;
          return { ...sessionReply(actor, storage.sql, now,flags), cookie: cookie(token, persistent ? Math.floor((until-now)/1000) : undefined) };
        });
        if (proof.authorClient && result.status===200) {
          this.authors.allow(digest,user,access,proof.authorClient,client);
          retained=true;
        }
        return result;
      } finally {
        if (!retained) await client.revokeUserToken(access);
      }
    } catch (err) {
      const refused = (err instanceof GitHubError || err instanceof OrcidError) && err.kind === 'refused';
      return refused ? fail(400, 'code_refused', 'The code was not accepted. Start sign-in again.') :
        fail(502, 'verification_failed', 'We could not confirm your account. Please try signing in again.');
    }
  }

  async fetch(request: Request): Promise<Response> {
    let route = 'internal';
    const send = (reply: Reply) => {
      if (reply.status >= 500 || reply.body.error === 'code_refused') discussionFailure(route, reply.status);
      return Response.json(reply.body, { status: reply.status, headers: reply.cookie ? { 'set-cookie': reply.cookie } : {} });
    };
    try {
      const s = readQueueSettings(this.env);
      if (this.env.DISCUSSION_OPEN !== 'true' || !s.signingKey) return send(unavailable());
      const call = await request.json() as DiscussionRequest;
      route = call.route;
      if (route!=='credit-lookup' && !discussionOperation(route)) return send(fail(404, 'not_found', 'This discussion address does not exist.'));
      const { storage } = this.state;
      const scheduled=await storage.getAlarm();
      const next=this.now()+(this.targets().length ? MINUTE : DAY);
      if (scheduled===null || scheduled>next) await storage.setAlarm(next);
      if (typeof call.body.binding === 'string') {
        if (!HEX.test(call.body.binding)) return send(stale());
        call.body.binding = await sha256Hex(call.body.binding);
      }
      const decision = storage.transactionSync(() => this.decide(call, s, this.now()));
      if ('target' in decision) return send(await this.publish(call, decision));
      if ('post' in decision) {
        const work=this.authors.send(call);
        this.state.waitUntil(work.then(()=>undefined,()=>undefined));
        return send(await work);
      }
      if ('start' in decision) return send(await authorize(decision.settings, decision.start, call.route === 'orcid'));
      if ('code' in decision) {
        const work = this.exchange(decision, s, call.route === 'verify');
        this.state.waitUntil(work.then(() => undefined, () => undefined));
        return send(await work);
      }
      return send(decision);
    } catch {
      return send(unavailable());
    }
  }
}
