import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';

export const GET: APIRoute = () => {
  const original = readFileSync('public/therapeutics/v1.3/viewer/openislet_foundry_3d_viewer.html', 'utf8');
  const label = 'Unvalidated Computational Hypotheses · See Gate Audit';
  if (!original.includes(label)) throw new Error('The standalone viewer label has changed');
  const page = original.replace('<head>', '<head><base href="/therapeutics/v1.3/viewer/">')
    .replace(label, 'Computer model · <a href="/therapeutics#gates" style="color:inherit">Read the gate audit</a>');
  return new Response(page, {headers:{'Content-Type':'text/html; charset=utf-8'}});
};
