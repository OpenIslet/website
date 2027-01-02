// Run from the website root with node scripts/home-plates.mjs.
// Each plate starts with its own seed. Render in order because the drawing
// functions share one canvas. The five standalone illustrations (papers,
// robot, people, protein and patient) are supplied directly as WebP files.
await import('./illustration/comparisons.mjs');
await import('./illustration/tests.mjs');
await import('./illustration/research.mjs');
