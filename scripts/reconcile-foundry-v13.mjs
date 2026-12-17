// Regenerate only the three corrected display rows and the companion note.
// The original, signed v1.3 release always remains read-only.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const release = new URL('public/therapeutics/v1.3/', root);
const snapshot = new URL('src/data/foundry-v1.3-snapshot.json', root);
const erratum = new URL('public/therapeutics/v1.3-erratum.md', root);
const read = path => readFileSync(path, 'utf8');
const hash = text => createHash('sha256').update(text).digest('hex');
const manifest = read(new URL('SHA256SUMS.txt', release));
assert.equal(hash(manifest), 'aa3b25f43a04c975944b9c087e9034faa9e0da8528e0a393d6f3d83221875932');
const files = new Map(manifest.trim().split('\n').map(line => line.split('  ').reverse()));
function locked(file) {
  const text = read(new URL(file, release));
  assert.equal(hash(text), files.get(file), file);
  return JSON.parse(text);
}

const current = read(snapshot);
const data = JSON.parse(current);
assert.equal(data.manifestSha256, hash(manifest));
const c2 = locked('metrics/islet_shield_comp2_v1_3_audit.json');
const cfg = locked('configs/t1d_cleanroom_targets.json').islet_shield_comp2_dq8_insb_panel.pre_registered_gates;
const jobs = Object.entries(locked('metrics/sample_level_gate_audit.json').qf09_pi2_29target_panel);
const pairs = jobs.flatMap(([job, row]) => row.samples.map(s => job + '/' + s.tag));
assert.deepEqual([jobs.length, pairs.length, new Set(pairs).size], [31, 186, 186]);
const { DQ8_InsB_WT15: wt, DQ8_CLIP1: clip } = c2.protenix_4seed;
for (const panel of [wt, clip]) {
  assert.equal(panel.n_samples, 12);
  assert.equal(panel.seed_bests.length, 4);
  assert.equal(new Set(panel.seed_bests.map(x => x.seed)).size, 4);
  assert.ok(panel.seed_bests.some(x => x.sample === panel.best.sample));
}
const sweep = c2.dq8_14_peptide_off_target_sweep.peptides;
const n = sweep.reduce((sum, x) => sum + x.n_samples, 0);
assert.equal(sweep.find(x => x.peptide_id === 'DQ8_CLIP1').n_samples, clip.n_samples);
assert.deepEqual([sweep.length, n, n + wt.n_samples, sweep.filter(x => x.max_b_pep <= 0.25).length], [14, 51, 63, 13]);
const gates = c2.registered_gates;
assert.deepEqual([gates[0].result, wt.n_bpep_ge_060, cfg.max_clashes_lt_2A, wt.best.clashes_lt_2A], ['PASS', 12, 0, 0]);
assert.match(gates[0].observed, /9\/12 clash-free.*s202_s0=1, s202_s1=4, s404_s0=1/);
const clash = 'Historical PASS graded b_pep >= 0.60 only. The declared max_clashes_lt_2A=0 criterion was unscored. The report lists 9/12 clash-free samples (the other three had 1, 4 and 1 clashes). The selected best pose was clash-free (1/1).';
gates[0].threshold = 'Historical score only: 12/12 b_pep >= 0.60. Unscored criterion: max_clashes_lt_2A=0.';
gates[0].observed += ' ' + clash;

function metric(job, field) {
  const samples = c2.openfold3_apache2.runs[job].samples;
  assert.equal(samples.length, 3);
  return samples.map((s, i) => {
    assert.ok(s.sample.endsWith('_sample_' + (i + 1) + '_confidences_aggregated.json'));
    assert.ok(Number.isFinite(s[field]));
    return s[field];
  });
}
const shifts = metric('SHIELD2_T006__DQ8_InsB_WT15_of3', 'pep_com_shift_vs_WT15_groove_A');
const rmsds = metric('SHIELD2_T006__DQ8_glia_g1a_of3', 'binder_rmsd_vs_T006_ptx_s303_A');
const list = values => values.map(v => v.toFixed(2)).join(', ');
const geometry = `OpenFold3 WT15 peptide centre-of-mass shifts relative to the WT15 groove (samples 1–3) were ${list(shifts)} Å, range ${Math.min(...shifts).toFixed(2)}–${Math.max(...shifts).toFixed(2)} Å. Off-target glia-g1a binder RMSDs relative to Protenix T006 seed 303 (samples 1–3) were ${list(rmsds)} Å. The ${rmsds[2].toFixed(2)} Å value belongs to sample 3 only.`;
assert.equal(gates[8].gate, 'Cross-Engine Pose Consensus (<=3.5 A)');
gates[8].observed = gates[8].observed.replace(/OpenFold3 0\.5\.1.*?Loop-polished/, geometry + ' CLIP1 (C,D) scores were higher (0.411–0.423) than WT15 (0.040–0.149). Loop-polished');
assert.ok(gates[8].observed.includes(geometry));

function retention(suffix) {
  const { trace } = locked(`metrics/md_traces/MD10ns_IsletSHIELD_Comp2_DQ8_${suffix}_md_result.json`);
  assert.equal(trace.length, 100);
  const points = trace.map((frame, i) => {
    assert.equal(frame.time_ns, (i + 1) / 10);
    return frame.peptide_contact_retention;
  });
  return { mean: points.slice(-25).reduce((a, b) => a + b, 0) / 25, end: points.at(-1) };
}
const a = retention('InsB_WT15_T006');
const b = retention('CLIP1_T006_NEG');
const limit = cfg.min_md_peptide_contact_retention;
const pct = x => (x * 100).toFixed(1) + '%';
const md = `WT15 mean peptide contact retention over the last 25 frames was ${pct(a.mean)}, ${((limit - a.mean) * 100).toFixed(1)} percentage points (${pct((limit - a.mean) / limit)} relative) below the ${pct(limit)} cutoff. The final frame alone was ${pct(a.end)}. Matched CLIP1 averaged ${(b.mean * 100).toFixed(2)}% over the same window.`;
assert.equal(gates[10].result, 'FAIL');
gates[10].observed = 'WT15 FAIL (pass_md_gate: false). ' + md + ' Post-equilibration drift was 2.75 Å for WT15 and 2.53 Å for CLIP1. The matched control passed the simulation threshold despite 30 starting clashes.';
const note = `# Corrections to Islet-SHIELD v1.3

These clarifications accompany [the original report](v1.3/CLEANROOM_RELEASE_V1_3.md). The original files and verdicts are unchanged.

## Component 2

${clash} The historical totals remain 4 PASS, 3 PARTIAL and 4 FAIL. The 6DFX overlap measures geometry only.

${geometry}

${md}

## Coverage

Component 1 has 31 jobs and 186 distinct job/sample pairs. Component 2 publishes four selected seed summaries each for WT15 and CLIP1 (8 in total, each from a group of 12 samples). Each best entry repeats a selection. Assuming the same 12 CLIP1 samples in the 51-sample sweep, this gives 63 distinct stated samples. Some clash counts and group totals are available, without a full sample table. Thirteen of the 14 off-target peptides met the ceiling.

Sources include the [audit](v1.3/metrics/islet_shield_comp2_v1_3_audit.json), [thresholds](v1.3/configs/t1d_cleanroom_targets.json), [WT15 trace](v1.3/metrics/md_traces/MD10ns_IsletSHIELD_Comp2_DQ8_InsB_WT15_T006_md_result.json) and [CLIP1 trace](v1.3/metrics/md_traces/MD10ns_IsletSHIELD_Comp2_DQ8_CLIP1_T006_NEG_md_result.json).
`;

// Keep all unrelated historical data and its original JSON number formatting.
let next = current;
for (const i of [0, 8, 10]) {
  for (const field of i === 0 ? ['threshold', 'observed'] : ['observed']) {
    const row = data.comp2V13.registered_gates[i];
    assert.equal(row.gate, gates[i].gate);
    const encoded = JSON.stringify(row[field]).replace(/[^\x00-\x7f]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0'));
    assert.equal(next.split(encoded).length, 2);
    next = next.replace(encoded, () => JSON.stringify(gates[i][field]).replace(/[^\x00-\x7f]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0')));
  }
}
assert.deepEqual(JSON.parse(next).comp2V13, c2);
if (process.argv[2] === '--write') {
  writeFileSync(snapshot, next);
  writeFileSync(erratum, note);
} else {
  assert.equal(next, current, 'Rebuild the corrected display with --write');
  assert.equal(read(erratum), note);
}
console.log('Verified locked v1.3 inputs, derived display rows and erratum.');

