// Keep the evidence and its review digests immutable. Only the current
// publication links shown on the website and in MCP follow the renamed repo.
import {publications as archived} from './origins-dossier.ts';

export const publications = archived.map(ref =>
  ref.href === 'https://github.com/OpenIslet/islet-gaze-rnase-l-t1d'
    ? {...ref, href: 'https://github.com/OpenIslet/t1d-origins'}
    : ref);
