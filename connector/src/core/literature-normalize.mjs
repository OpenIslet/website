// Shared by the offline indexer and Worker. Keep non-Latin letters and identifiers.
export function foldLiterature(s) {
  return s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
