// The rights-reviewed inventory stays separate from the visible asset catalogue.
// Link resolution is case-sensitive, including on case-insensitive filesystems.
import { posix } from 'node:path';

export function verifyDownloadLinks(files) {
  let links = 0;
  for (const [from, body] of files) {
    if (!Buffer.isBuffer(body)) throw new Error('Missing download ' + from);
    if (!from.endsWith('.md')) continue;
    let fence;
    for (const raw of body.toString('utf8').split('\n')) {
      const tag = raw.match(/^\s*(`{3,}|~{3,})/);
      if (tag) {
        if (!fence) fence = tag[1][0];
        else if (fence === tag[1][0]) fence = undefined;
        continue;
      }
      if (fence) continue;
      const line = raw.replace(/(`+).*?\1/g, 'code');
      for (const m of line.matchAll(/\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+"[^"]*")?\s*\)/g)) {
        const href = m[1] || m[2];
        if (/^(https?:\/\/|mailto:)/i.test(href)) continue;
        const [address, fragment] = href.split('#');
        const path = decodeURIComponent(address.split('?')[0]);
        const key = path ? posix.join(posix.dirname(from), path) : from;
        // The existing corpus has no local fragment links. Require an explicit
        // target id rather than guessing how an arbitrary Markdown host slugs text.
        const id = fragment && decodeURIComponent(fragment);
        if (path.startsWith('/') || path.endsWith('/') || /[\\:\0]/.test(path) ||
            key.startsWith('../') || !files.has(key) || href.split('#').length > 2 ||
            (fragment !== undefined && (!id || !/^[\w.-]+$/.test(id) ||
              !files.get(key).toString().split('\n').some(s => s.trim() === `<a id="${id}"></a>`)))) {
          throw new Error(`Broken local download link in ${from}: ${href}`);
        }
        links++;
      }
    }
  }
  return links;
}
