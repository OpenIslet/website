// The live site: Cloudflare serves static files directly; wrangler.site.jsonc sends /media/*, /files/*, /source*,
// and R2-backed large /downloads/* paths here first (run_worker_first).
import { isMedia, serveMedia } from './media.js';
import { isFilesPath, serveFiles } from './files.js';
import { isSourcePath, serveSource } from './sources.js';

export default {
  fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (isMedia(pathname)) return serveMedia(request, env);
    if (isFilesPath(pathname)) return serveFiles(request, env);
    if (isSourcePath(pathname)) return serveSource(request, env);
    return env.ASSETS.fetch(request);
  },
};
