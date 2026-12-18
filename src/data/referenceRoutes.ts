// The six-design Reference comparison predates the reclassification of Design C.
// Verify home and alternate delivery against the published blueprint registry.
const routes = {
  R1:  { route: 'Oxygen layer', symbol: 'oxygen-layer' },
  R2:  { route: 'Sheet', symbol: 'open-n' },
  R3P: { route: 'Pouch', symbol: 'open-c' },
  R4:  { route: 'Tissue fold', symbol: 'open-s' },
} as const;
const rows = [
  ['A',  'Design A', 'R1',  'R2',  'Edited cells'],
  ['B',  'Design B', 'R2',  'R1',  'Matched cells'],
  ['X',  'Design X', 'R1',  'R2',  'Edited cells'],
  ['Y',  'Design Y', 'R3P', 'R4',  'Edited cells'],
  ['D1', 'Design D', 'R4',  'R3P', 'Own cells'],
  ['Z',  'Design Z', 'R4',  'R3P', 'Edited cells'],
] as const;

export const referenceRows = rows.map(([key, name, home, alternate, immune]) => {
  const backup = rows.findIndex(row => row[2] === alternate);
  if (backup < 0) throw new Error('Missing Reference route for ' + name);
  return { key, name, home, alternate, backup, ...routes[home],
    immune, held: false, singlePct: undefined };
});
