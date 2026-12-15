// Phone-width Source Recovery Pages served from R2 (`env.BUNDLE`):
//  - /source                        searchable catalog of all OpenIslet-authored public sources
//  - /source/<slug>[?chunk=N]       latest-generation source viewer with "Copy this section" + "Download as text"
//  - /source/<gen>/<slug>[?chunk=N] release-pinned source viewer with immutable citation URL
//
// Zero inline <script> tags (client controls load from /scripts/source-recovery.js under script-src 'self').
import { ACTIVE_BUNDLE, GEN_RE, SLUG_RE, fetchOpenQueue, formatOpenQueueTxt, resolveGenerationContext } from './files.js';

export const isSourcePath = (pathname) => pathname === '/source' || pathname === '/source/' || pathname.startsWith('/source/');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const fmtSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const STYLE = `
  :root{--bg:#f8fafb;--card:#fff;--ink:#0b1b26;--muted:#4b5d69;--line:#d5dfe6;--accent:#2a3fd6;--accent-h:#1f31b0;--mono:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,monospace;--sans:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 var(--sans)}
  .wrap{max-width:56rem;margin:0 auto;padding:1.25rem 1rem 3rem}
  .top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;padding-bottom:1rem;border-bottom:1px solid var(--line);margin-bottom:1.25rem}
  .brand{font-weight:700;color:var(--ink);text-decoration:none;letter-spacing:-.01em}
  .crumbs{font-size:.875rem;color:var(--muted)}
  .crumbs a{color:var(--accent);text-decoration:none}
  .crumbs a:hover{text-decoration:underline}
  h1{margin:.25rem 0 .4rem;font-size:clamp(1.25rem,3.5vw,1.7rem);line-height:1.25;letter-spacing:-.015em;word-break:break-word}
  .meta{display:flex;flex-wrap:wrap;gap:.4rem .9rem;font-size:.875rem;color:var(--muted);margin:.25rem 0 1rem}
  .chip{display:inline-block;padding:.1rem .5rem;border-radius:999px;background:#e8eef5;color:var(--ink);font-size:.8125rem;font-weight:600}
  .mono{font-family:var(--mono);font-size:.8125rem;word-break:break-all}
  .card{background:var(--card);border:1px solid var(--line);border-radius:.75rem;padding:1rem;margin-bottom:1rem}
  .acts{display:flex;flex-wrap:wrap;gap:.6rem;margin:.75rem 0}
  .btn{display:inline-flex;align-items:center;justify-content:center;font:600 .9375rem/1.2 var(--sans);padding:.65rem 1rem;border-radius:.5rem;border:1px solid var(--line);background:#fff;color:var(--ink);text-decoration:none;cursor:pointer;min-height:44px}
  .btn--primary{background:var(--accent);border-color:var(--accent);color:#fff}
  .btn--primary:hover{background:var(--accent-h)}
  .btn:hover{border-color:var(--ink)}
  .btn:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #8ea0ff;outline-offset:2px}
  select,input[type="search"]{width:100%;font:inherit;font-size:16px;padding:.6rem .75rem;border:1px solid var(--line);border-radius:.5rem;background:#fff;color:var(--ink);min-height:44px}
  .status{min-height:1.25rem;font-size:.875rem;font-weight:600;color:#11643d;margin:.25rem 0 0}
  pre{margin:.75rem 0 0;padding:.85rem;border-radius:.5rem;background:#0b1b26;color:#e6edf2;font:13px/1.5 var(--mono);overflow-x:auto;white-space:pre-wrap;word-break:break-word;max-height:60vh}
  .pager{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5rem;margin-top:.75rem;font-size:.875rem}
  .list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}
  .list li{background:var(--card);border:1px solid var(--line);border-radius:.6rem;padding:.75rem .9rem;min-width:0;overflow-wrap:anywhere}
  .list a{font-weight:600;color:var(--accent);text-decoration:none;word-break:break-word;overflow-wrap:anywhere}
  .list a:hover{text-decoration:underline}
  .sub{font-size:.8125rem;color:var(--muted);margin-top:.2rem;overflow-wrap:anywhere}
  .note{font-size:.875rem;color:var(--muted);margin:.5rem 0 0}
`;

const DEFAULT_SECURITY_HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'x-frame-options': 'DENY',
  'strict-transport-security': 'max-age=31536000',
};

function htmlResponse(title, body, { status = 200, extra = {}, gen, release, cacheControl, canonicalUrl }) {
  const headers = new Headers({
    ...DEFAULT_SECURITY_HEADERS,
    'content-type': 'text/html; charset=utf-8',
  });
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  if (gen) headers.set('x-openislet-generation', gen);
  if (release) headers.set('x-openislet-release', release);
  if (!headers.has('cache-control') && cacheControl) headers.set('cache-control', cacheControl);
  if (canonicalUrl) headers.set('link', `<${canonicalUrl}>; rel="canonical"`);

  const doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · OpenIslet</title>
  ${canonicalUrl ? `<link rel="canonical" href="${esc(canonicalUrl)}">` : ''}
  <style>${STYLE}</style>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <a class="brand" href="/">OpenIslet</a>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/start">Start here</a> · <a href="/blueprint">Blueprint</a> · <a href="/source">All sources</a> · <a href="/source/queue">Open IIP queue</a></nav>
    </header>
    ${body}
  </div>
  <script src="/scripts/source-recovery.js" defer></script>
</body>
</html>`;
  return new Response(doc, { status, headers });
}

export async function serveSource(request, env, extra = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Only GET and HEAD are supported.', { status: 405, headers: { 'content-type': 'text/plain; charset=utf-8', allow: 'GET, HEAD', ...extra } });
  }
  const url = new URL(request.url);
  const origin = url.origin;
  const trimmed = url.pathname.replace(/^\/source\/?/, '').replace(/\/+$/, '');

  // 1. /source — browseable catalog of all openislet_source files
  if (!trimmed) {
    const ctx = await resolveGenerationContext(env, 'latest');
    if (!ctx) return htmlResponse('Sources unavailable', '<p>Release catalog is temporarily unavailable.</p>', { status: 503, extra });
    const sources = ctx.catalog.entries.filter((e) => e.access_mode === 'openislet_source' && e.kind !== 'meta' && e.kind !== 'test');
    const itemsHtml = sources
      .map((e) => {
        const tags = [...e.iip_ids, ...e.oq_ids, ...e.gate_ids, ...e.gy_ids].join(' ');
        const hay = `${e.path} ${e.title} ${e.kind} ${tags}`.toLowerCase();
        return `<li data-source-item data-haystack="${esc(hay)}">
          <a href="/source/${esc(ctx.generation)}/${esc(e.slug)}">${esc(e.path)}</a>
          <div class="sub">${esc(e.title)} · <span class="chip">${esc(e.kind)}</span> · ${fmtSize(e.bytes)} · ${e.chunk_count} section${e.chunk_count === 1 ? '' : 's'}${tags ? ` · ${esc(tags)}` : ''}</div>
        </li>`;
      })
      .join('\n');

    const body = `
      <h1>OpenIslet public sources</h1>
      <div class="meta">
        <span class="chip">Release ${esc(ctx.release)}</span>
        <span class="mono">${esc(ctx.generation)}</span>
        <a href="/files/${esc(ctx.generation)}/catalog.json">catalog.json</a>
      </div>
      <div class="card">
        <strong>Checking whether an idea is already submitted?</strong>
        <p class="note" style="margin-top:.35rem">See currently open IIPs waiting in the review queue (with 1-tap Copy &amp; Download for AI chats): <a href="/source/queue"><strong>Open IIP queue →</strong></a> · <a class="mono" href="/files/queue/open.json">/files/queue/open.json</a></p>
      </div>
      <div class="card">
        <label for="source-filter"><strong>Find any document, protocol, verification JSON, construct, or script</strong></label>
        <input id="source-filter" type="search" placeholder="Filter by IIP-0042, Gate 31, CD47, Islet-SHIELD, filename…" autocomplete="off" style="margin-top:.5rem">
        <p class="note" id="source-count">${sources.length} of ${sources.length} sources shown</p>
      </div>
      <ul class="list">${itemsHtml}</ul>`;

    const res = htmlResponse('Public sources', body, {
      extra,
      gen: ctx.generation,
      release: ctx.release,
      cacheControl: 'public, max-age=60',
      canonicalUrl: `${origin}/source`,
    });
    return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
  }

  // 1b. /source/queue — phone-width recovery page for currently open/waiting IIPs in the public queue
  if (trimmed === 'queue') {
    const limit = 100;
    const snap = await fetchOpenQueue(env, { limit });
    const queueUrl = new URL(`/files/queue/open.json?limit=${limit}`, origin);
    const plainList = formatOpenQueueTxt(snap, origin, queueUrl.search);
    const downloadTxtUrl = queueUrl.pathname + queueUrl.search + '&download=txt';
    const itemsHtml = snap.items
      .map((item) => {
        const labels = (item.labels || []).filter((l) => l !== 'submission');
        const hay = `#${item.number} ${item.record_id} ${item.title} ${labels.join(' ')}`.toLowerCase();
        return `<li data-source-item data-haystack="${esc(hay)}">
          <a href="${esc(item.url)}" target="_blank" rel="noopener">#${item.number} · ${esc(item.title)} ↗</a>
          <div class="sub">${esc(item.record_id)} · submitted ${esc(item.created_at || 'recently')}${labels.length ? ` · ${labels.map((l) => `<span class="chip">${esc(l)}</span>`).join(' ')}` : ''}</div>
        </li>`;
      })
      .join('\n');

    const body = `
      <h1>Open IIPs waiting in the queue</h1>
      <div class="meta">
        <span class="chip">${snap.available ? `${snap.total_open} open` : 'Queue unavailable'}</span>
        <span>Checked ${esc(snap.fetched_at.slice(0, 19).replace('T', ' '))} UTC (cached 60s)</span>
        <a href="${esc(snap.queue_url)}" target="_blank" rel="noopener">View on GitHub ↗</a>
      </div>
      <div class="card">
        <p style="margin:0 0 .5rem"><strong>Share the waiting queue with any AI chat</strong> so it knows what contributors have already submitted:</p>
        <div class="acts">
          <button type="button" class="btn btn--primary" data-copy-target="queue-plain" data-done-label="Copied open queue">Copy open queue list</button>
          <a class="btn" href="${esc(downloadTxtUrl)}">Download as text (.txt)</a>
          <button type="button" class="btn" data-copy-value="${esc(queueUrl.href)}" data-done-label="Copied JSON URL">Copy JSON URL</button>
        </div>
        <p class="status" role="status" aria-live="polite" data-copy-status></p>
        <p class="note">${esc(snap.safety_note)}</p>
      </div>
      <div class="card">
        <label for="source-filter"><strong>Filter waiting IIPs</strong></label>
        <input id="source-filter" type="search" placeholder="Filter by CD47, HLA-DR, oxygen, Design A, issue number…" autocomplete="off" style="margin-top:.5rem">
        <p class="note" id="source-count">${snap.items.length} of ${snap.items.length} sources shown</p>
      </div>
      ${snap.items.length ? `<ul class="list">${itemsHtml}</ul>` : `<div class="card"><p style="margin:0">${esc(snap.available ? 'No open IIPs are currently waiting in the queue.' : snap.note || 'Could not reach the live queue right now.')}</p></div>`}
      <div class="card" style="margin-top:1rem">
        <strong>Plain-text list (what “Copy open queue list” copies)</strong>
        <pre id="queue-plain">${esc(plainList)}</pre>
      </div>`;

    const res = htmlResponse('Open IIP queue', body, {
      extra,
      cacheControl: snap.available ? 'public, max-age=60' : 'no-store',
      canonicalUrl: `${origin}/source/queue`,
    });
    return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
  }

  // 2. /source/<slug> or /source/<gen>/<slug>
  const parts = trimmed.split('/');
  let requestedGen = 'latest';
  let slug = '';
  if (parts.length === 1) {
    slug = parts[0].toLowerCase();
  } else if (parts.length === 2 && (parts[0] === 'latest' || GEN_RE.test(parts[0]))) {
    requestedGen = parts[0];
    slug = parts[1].toLowerCase();
  } else {
    return htmlResponse('Not found', '<p>Unknown source address. <a href="/source">Browse all sources</a>.</p>', { status: 404, extra });
  }

  if (!SLUG_RE.test(slug)) {
    return htmlResponse('Invalid source', '<p>Invalid source identifier. <a href="/source">Browse all sources</a>.</p>', { status: 400, extra });
  }

  const ctx = await resolveGenerationContext(env, requestedGen);
  if (!ctx) return htmlResponse('Unknown release', '<p>That release generation was not found. <a href="/source">Browse latest sources</a>.</p>', { status: 404, extra });

  const entry = ctx.bySlug.get(slug);
  if (!entry || entry.access_mode !== 'openislet_source') {
    return htmlResponse('Source not found', '<p>That file is not available as a text source page. <a href="/source">Browse all sources</a>.</p>', { status: 404, extra });
  }

  const manifestObj = await env.BUNDLE.get(`${ACTIVE_BUNDLE}/generations/${ctx.generation}/repo/chunks/${entry.slug}/manifest.json`);
  if (!manifestObj) return htmlResponse('Missing chunks', '<p>Precomputed sections for this source are unavailable.</p>', { status: 503, extra });
  const cm = JSON.parse(await manifestObj.text());

  const requested = url.searchParams.getAll('chunk');
  const chunkTextIndex = requested[0] ?? '0';
  const chunkIdx = Number(chunkTextIndex);
  if (requested.length > 1 || !/^\d+$/.test(chunkTextIndex) || !Number.isSafeInteger(chunkIdx) || chunkIdx >= cm.total_chunks) {
    const firstSection = '/source/' + encodeURIComponent(ctx.generation) + '/' + encodeURIComponent(entry.slug);
    return htmlResponse('Source section not found', '<p>This citation does not identify an available section in this release. <a href="' + firstSection + '">Open the first section of this source</a>.</p>', { status: 404, extra });
  }
  const chunkObj = await env.BUNDLE.get(`${ACTIVE_BUNDLE}/generations/${ctx.generation}/repo/chunks/${entry.slug}/${chunkIdx}.txt`);
  if (!chunkObj) return htmlResponse('Missing section', '<p>Requested section could not be loaded.</p>', { status: 503, extra });
  const chunkText = await chunkObj.text();
  const chunkMeta = cm.chunks[chunkIdx];

  const pinnedSourceUrl = `${origin}/source/${ctx.generation}/${entry.slug}?chunk=${chunkIdx}`;
  const hasRawFile = Boolean(entry.shipped_in_r2);
  const pinnedRawUrl = hasRawFile ? `${origin}/files/${ctx.generation}/${entry.path}` : null;
  const downloadWholeTxtUrl = hasRawFile ? `/files/${ctx.generation}/${entry.path}?download=txt` : null;
  const downloadChunkTxtUrl = `/files/${ctx.generation}/chunks/${entry.slug}/${chunkIdx}.txt?download=txt`;
  const chunkLabel = chunkMeta.locator_label ?? (chunkMeta.locator || '(root)');
  const copyPrefix = `Source: ${entry.path}\nRelease: ${ctx.release} (${ctx.generation})\nLocator: ${chunkLabel} (section ${chunkIdx + 1}/${cm.total_chunks})\nPinned citation URL: ${pinnedSourceUrl}${pinnedRawUrl ? `\nPinned raw URL: ${pinnedRawUrl}` : ''}\n---\n`;

  const optionsHtml = cm.chunks
    .map(
      (c) =>
        `<option value="${c.index}"${c.index === chunkIdx ? ' selected' : ''}>${c.index + 1}/${cm.total_chunks} · ${esc(c.locator_label ?? (c.locator || '(root)'))} (${fmtSize(c.bytes)})</option>`,
    )
    .join('');

  const prevLink =
    chunkIdx > 0 ? `<a class="btn" href="/source/${esc(ctx.generation)}/${esc(entry.slug)}?chunk=${chunkIdx - 1}">← Previous section</a>` : '<span></span>';
  const nextLink =
    chunkIdx + 1 < cm.total_chunks
      ? `<a class="btn" href="/source/${esc(ctx.generation)}/${esc(entry.slug)}?chunk=${chunkIdx + 1}">Next section →</a>`
      : '<span></span>';

  const body = `
    <p class="mono" style="margin:0;color:var(--muted)">${esc(entry.path)}</p>
    <h1>${esc(entry.title)}</h1>
    <div class="meta">
      <span class="chip">${esc(entry.kind)}</span>
      <span>Release <strong>${esc(ctx.release)}</strong></span>
      <span class="mono">${esc(ctx.generation)}</span>
      <span>${fmtSize(entry.bytes)} · ${cm.total_chunks} section${cm.total_chunks === 1 ? '' : 's'}</span>
    </div>

    <div class="card">
      <p style="margin:0 0 .5rem"><strong>Use this file in any AI chat</strong> (paste-only or attachment-capable):</p>
      <div class="acts">
        <button type="button" class="btn btn--primary" data-copy-target="chunk-body" data-copy-prefix="${esc(copyPrefix)}" data-done-label="Copied section">Copy this section</button>
        ${downloadWholeTxtUrl ? `<a class="btn" href="${esc(downloadWholeTxtUrl)}">Download as text (.txt)</a>` : ''}
        <a class="btn" href="${esc(downloadChunkTxtUrl)}">Download section (.txt)</a>
        ${pinnedRawUrl ? `<button type="button" class="btn" data-copy-value="${esc(pinnedRawUrl)}" data-done-label="Copied raw URL">Copy raw URL</button>` : ''}
      </div>
      <p class="status" role="status" aria-live="polite" data-copy-status></p>
      <p class="note">${pinnedRawUrl ? `<strong>Pinned raw file:</strong> <a class="mono" href="${esc(pinnedRawUrl)}">${esc(pinnedRawUrl)}</a> · ` : ''}<strong>SHA-256:</strong> <span class="mono">${esc(entry.sha256.slice(0, 16))}…</span></p>
    </div>

    <div class="card">
      <label for="chunk-picker"><strong>Section (${chunkIdx + 1} of ${cm.total_chunks}):</strong> <span class="mono">${esc(chunkLabel)}</span></label>
      <select id="chunk-picker" style="margin-top:.5rem">${optionsHtml}</select>
      <pre id="chunk-body">${esc(chunkText)}</pre>
      <div class="pager">${prevLink}${nextLink}</div>
    </div>`;

  const cacheControl = ctx.pinned ? 'public, max-age=31536000, immutable' : 'public, max-age=60';
  const res = htmlResponse(`${entry.path} · section ${chunkIdx + 1}/${cm.total_chunks}`, body, {
    extra,
    gen: ctx.generation,
    release: ctx.release,
    cacheControl,
    canonicalUrl: pinnedSourceUrl,
  });
  return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
}
