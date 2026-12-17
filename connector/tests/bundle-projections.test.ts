import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { defaultConfig } from '../src/core/answer';
import { blueprintOverview, SECTIONS, OPEN_DESIGNS, STAGED_OPEN_DESIGNS } from '../src/core/blueprint';
import { chunkContainsPointer } from '../src/core/repo';
import { computeMcpSnapshotContentIntegritySha256, computeMcpSnapshotPortablePayloadSha256 } from '../src/core/checks';
import { bundle, connect, readJson, websiteRoot, bundleId } from './helpers';
// @ts-expect-error The bundle generator is a JavaScript module.
import { checkBundleDates } from '../scripts/bundle-dates.mjs';

const digest = (s: string) => createHash('sha256').update(s).digest('hex');
function fixture(versions: Record<string, Record<string, unknown>>) {
  const files = new Map<string, string>();
  const meta = readJson('meta.json');
  const registry = readJson('versions/versions.json');
  registry.locked = Object.keys(versions).filter(id => id !== bundleId).map(id => ({ id, name: id, frozen: true }));
  for (const [id, data] of Object.entries(versions)) {
    const entries = Object.entries({ 'versions/versions.json': registry, ...data })
      .map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)] as const)
      .sort(([a],[b]) => a < b ? -1 : 1);
    const pins = entries.map(([key, text]) => ({ path: key, bytes: Buffer.byteLength(text), sha256: digest(text) }));
    const fingerprint = digest(pins.map(pin => pin.path + '\t' + pin.sha256).join('\n'));
    const generation = 'gen-' + fingerprint.slice(0,16);
    files.set(id + '/meta.json', JSON.stringify({ ...meta, id, name: id, frozen: id !== bundleId, files: pins, fingerprint, generation }));
    for (const [key, text] of entries) files.set(id + '/generations/' + generation + '/' + key, text);
  }
  return { read: async (id: string, key: string) => files.get(id + '/' + key) ?? null };
}

let s: Awaited<ReturnType<typeof connect>>;
beforeAll(async () => { s = await connect(); });
afterAll(async () => { await s.close(); });

it('rejects distinct archived products and unknown selectors on all three tools', async () => {
  for (const name of ['get_blueprint_overview', 'get_prelab_checks', 'check_against_graveyard']) {
    for (const design of ['B2','D1b-Auto-C','D1b-Auto-C v2','Y-FullStack v2','Design Y-FullStack','unknown']) {
      const r = await s.call(name, { design });
      expect(r.isError, name + ' ' + design).toBe(true);
      expect(r.text).toMatch(/design/i);
    }
    for (const design of ['B','D','Y']) expect((await s.call(name, { design })).isError, name + ' ' + design).toBeFalsy();
  }
});

it('separates product routing from the common off-grid screening catalogue', async () => {
  const rules = readJson<{grid_rule:boolean}[]>('graveyard/rules.json');
  const catalogue = rules.filter(r => r.grid_rule === false);
  expect([catalogue.length, rules.filter(r => r.grid_rule).length]).toEqual([34,10]);
  const ids = new Set();
  for (const design of ['D','Y']) {
    const r = await s.call('check_against_graveyard', { design });
    const d = r.structuredContent!;
    ids.add(d.arm_routing.product_id);
    expect(d).toMatchObject({ evaluated_grid_rules: 0, off_grid_rules_count: catalogue.length, combinatorial_grid_evaluated: false });
    for (const text of [r.text, d.summary, d.scope_note, d.notes[0]]) {
      expect(text).toContain('shared screening catalogue');
      expect(text).toContain(catalogue.length + ' off-grid');
      expect(text).not.toMatch(/guardrails apply/);
    }
  }
  expect(ids.size).toBe(2);
});

it('enforces both file selectors and proves a complete pointer in the verified chunk', async () => {
  const x = { path:'data/extracted/cellgemma_islet_v0_1_receipt.json', slug:'cellgemma-islet-v0-1-receipt' };
  const y = { path:'data/extracted/documentation_facts_v0.8.0.json', slug:'documentation-facts-v0-8-0' };
  for (const name of ['read_repo_file','search_in_file']) {
    const ask = (args: object) => s.call(name, { ...args, ...(name === 'search_in_file' ? { query: 'version' } : {}) });
    for (const row of [x,y]) {
      const ok = await ask(row);
      expect(ok.isError, name + ' ' + row.slug).toBeFalsy();
      expect(ok.structuredContent?.path).toBe(row.path);
      if (name === 'search_in_file') expect(ok.structuredContent?.total_matching_lines).toBeGreaterThan(0);
      for (const bad of [{ ...row, path:'missing.json' }, { ...row, slug:'missing' }, { ...row, slug:row === x ? y.slug : x.slug }]) {
        expect((await ask(bad)).isError).toBe(true);
      }
    }
  }
  const file = 'data/extracted/iip0085_open80_class0_six_arm_research_frontier_v0.9.1.json';
  const read = (locator: string, chunk?:number) => s.call('read_repo_file', { path:file, locator, chunk });
  for (const locator of ['/final_three_designs/V4_Lead_A20_CLU/phi_0p50/modular_pct','/epistemic_locks/live_wetlab_credit_pp','/step_by_step_bridge/0/ceilings/c3_u']) {
    const good = await read(locator);
    expect(good.isError, locator).toBeFalsy();
    const n = good.structuredContent!.chunk;
    expect((await read(locator,n)).isError).toBeFalsy();
    expect((await read(locator,n+1)).isError).toBe(true);
  }
  for (const pointer of ['/final_three_designs/V4_Lead_A20_CLU/phi_0p50/wrong_field','/epistemic_locks/no_such_field','/wrong','/Epistemic_locks','/step_by_step_bridge/000','/step_by_step_bridge/9999','/~2','/']) {
    expect((await read(pointer)).isError, pointer).toBe(true);
  }
  const within = (p: string) => chunkContainsPointer({locator:'/rows',array_range:[9,9]}, '[{"~/":{"":true}}]',p);
  expect(within('/rows/9/~0~1/')).toBe(true);
  for (const bad of ['/rows/09','/rows/10','/rows/9/~2','/rows/9/constructor','/rows/9/~0~1/x']) expect(within(bad)).toBe(false);
});

it('projects patient data before exact or prefix lookup without hiding independent utilities', async () => {
  const part = 'part_b_personalized_patient_compiler_and_10k_population_trial';
  const key = part + '.editing_complexity_and_manufacturing_sensitivity_audit_v80_009.bpr09_selected_physical_route_loading_audit';
  for (const simulatedSurvival of [false, true]) {
    const client = await connect({ simulatedSurvival });
    try {
      for (const item of [key, key + '.provenance_note', key + '.PROV']) {
        const r = await client.call('get_layer_atlas', { layer:'patient', item });
        expect(r.text.includes('97.4963'), item).toBe(simulatedSurvival);
        expect(JSON.stringify(r.structuredContent).includes('97.4963'), item).toBe(simulatedSurvival);
      }
    } finally { await client.close(); }
    const patient = { [part]: {
      model_classification_and_scope_note_sol_v80_10: 'Survival 88.7654 %',
      probe: { provenance_note:'8.87654e1 %', nested:[{ projected_survival_pct:88.7654 }], clinical_interpretation:'88,7654 %', utility_pct:97.4963 },
    } };
    const custom = await connect({ simulatedSurvival }, fixture({ [bundleId]: { 'layers/patient.json':patient, 'release.json':{counts:{}} } }));
    try {
      for (const item of [part+'.probe', 'part_b.PROB']) {
        const r = await custom.call('get_layer_atlas',{layer:'patient',item});
        for (const channel of [r.text, JSON.stringify(r.structuredContent)]) {
          expect(channel).toContain('97.4963');
          expect(/88[.,]7654|8\.87654e1|provenance_note/.test(channel)).toBe(simulatedSurvival);
        }
      }
    } finally { await custom.close(); }
  }
});

it('selects distinct integrity-checked snapshots and never fills an older gap from the draft', async () => {
  const draft = readJson('checks/snapshot.json');
  const older = JSON.parse(JSON.stringify(draft).replaceAll(draft.release_generation,'gen-post-audit-dec-167-synthetic'));
  older.content_integrity_sha256 = computeMcpSnapshotContentIntegritySha256(older);
  older.portable_payload_sha256 = computeMcpSnapshotPortablePayloadSha256(older);
  const store = fixture({ [bundleId]:{'checks/snapshot.json':draft}, 'islet-0.1':{}, 'islet-0.2':{'checks/snapshot.json':older} });
  const custom = await connect({},store);
  try {
    for (const [version, expected] of [['draft',draft], ['islet-0.2',older], ['latest',older]]) {
      const r = await custom.call('get_prelab_checks', { version });
      expect(r.isError,version).toBeFalsy();
      const d = r.structuredContent!;
      expect(d.snapshot_portable_sha256).toBe(expected.portable_payload_sha256);
      expect(d.checks_registry_date).toBe(expected.registry_versioning.last_updated);
      expect(r.text).toContain(expected.release_generation);
      expect(r.text).toContain(d.version.generation);
      expect(d.version.frozen).toBe(version !== 'draft');
    }
    const empty = await custom.call('get_prelab_checks',{ version:'islet-0.1' });
    expect(empty.isError).toBe(true);
    expect(empty.structuredContent?.status).toBe('unavailable');
    expect(empty.text).not.toContain(draft.release_generation);
    expect((await custom.call('get_prelab_checks',{ version:'unknown' })).isError).toBe(true);
  } finally { await custom.close(); }
  const r = { last_updated:'2026-12-14', latest_iip:'iip', latest_decision:'decision', draft_revision:'revision' };
  checkBundleDates(r, r, { odds:'2026-12-14', checks_registry:'2026-12-12' });
  for (const item of ['odds','checks_registry','changelog-0']) expect(() => checkBundleDates(r, r, { [item]:'2026-12-15' })).toThrow();
  expect(() => checkBundleDates(r, { ...r, latest_iip:'stale' }, { odds:r.last_updated })).toThrow();
});

it('keeps scores behind the switch in all sections and advertises only attached technical sections', async () => {
  const spec = readJson('blueprint/sections.json').sections as {id:string;markdown:string}[];
  for (const scenarioScores of [false,true]) {
    const client = await connect({ scenarioScores });
    try {
      for (const detail of ['plain','full']) for (const args of [...SECTIONS.map(section => ({section})),{design:'X'},{design:'B'}]) {
        const r = await client.call('get_blueprint_overview', { ...args, detail });
        const d = r.structuredContent!;
        expect(r.isError).toBeFalsy();
        if (('design' in args && args.design === 'B') || ('section' in args && args.section === 'designs')) {
          const b = 'design' in args ? d.record : d.designs.B;
          expect(b.for_whom).toBe('The B1 result does not apply to B2 or Wave-6 B. Patient eligibility remains unproven.');
          if (detail === 'plain') expect(r.text).not.toMatch(/rank(?:ed)? #25/);
        }
        if (!scenarioScores) {
          const text = r.text + JSON.stringify(d);
          expect(/\b0\.(?:1091|1076|1053|1038|0660|0670|0160|0531)\b|rank(?:ed)? #25|counterfactual_projection/.test(text), JSON.stringify(args)).toBe(false);
        } else if ('design' in args) {
          if (args.design === 'B') expect(d.score).toMatchObject({ id: 'B' });
          else expect(d.grid).toBeTruthy();
        }
        if ('section' in args && ['summary','odds'].includes(args.section)) expect(r.text).toContain('82.91%');
        for (const id of d.specification ?? []) {
          const hit = spec.find(row => row.id === id);
          expect(hit).toBeTruthy();
          expect(r.text.includes(hit!.markdown.trim()), id).toBe(true);
        }
      }
    } finally { await client.close(); }
  }
});

it('reads every Class 0 figure and separates core modular and locked estimates', async () => {
  const source = JSON.parse(fs.readFileSync(path.join(websiteRoot,'src/data/success-probability.json'),'utf8')).portfolioScenarios;
  const selected = Object.fromEntries(Object.entries(source).filter(([k]) => k.startsWith('open80Class0')));
  expect(Object.keys(selected)).toHaveLength(16);
  for (const detail of ['plain','full']) {
    for (const args of [{section:'summary'}, {section:'odds'}, ...[...OPEN_DESIGNS, ...STAGED_OPEN_DESIGNS].map(design => ({design}))]) {
      const r = await s.call('get_blueprint_overview', { ...args, detail });
      const d = r.structuredContent!;
      expect((d.open_track_odds ?? d.odds.open_designs).open80).toEqual(selected);
      for (const phrase of ['82.91%','81.40%','81.67%','63.71% modular and 59.28% locked','90-day automated insulin delivery','zero incremental model credit','0.930/0.950/0.942','0.972995/0.969330/0.960910','0.950/0.960','79.79% modular and 78.54% locked','whole-mask','80.42%','79.31%']) expect(r.text.includes(phrase),phrase).toBe(true);
    }
  }
});

it('propagates changed, zero and unavailable inputs without reviving static values', async () => {
  for (const value of [12.34,0,null,undefined,true,'wrong',NaN,Infinity]) {
    const overview = readJson('blueprint/overview.json');
    const scores = readJson('blueprint/scores.json');
    const od = overview.odds.open_designs;
    const ps = overview.odds.portfolio_scenarios;
    ps.mega_wave_booking_a_headline_modular_pct = ps.shared_ax_two_route_modular_pct = overview.odds.design_a_pct = value;
    od.headline_modular_pct = od.headline_locked_pct = od.staged_5arm_modular_pct = od.without_open_c_modular_pct = value;
    od.track2_v2.track2V2Staged5ArmZeroDrugPhi025ModularPct = value;
    for (const key of Object.keys(od.open80)) od.open80[key] = value;
    overview.counts.arms = overview.counts.graveyardGridRules = value;
    for (const step of scores.stepping_stones) step.children = value;
    // JSON cannot represent non-finite numbers, so also exercise the
    // renderer directly before the transport serialises them as null.
    if (typeof value === 'number' && !Number.isFinite(value)) {
      const b = bundle();
      b.overview = async () => overview;
      b.scores = async () => scores;
      const answer = await blueprintOverview(b, defaultConfig, { section:'odds' });
      for (const text of [answer.summary, answer.body]) {
        expect(text.includes('Six arms give unavailable modular')).toBe(true);
        expect(/NaN|Infinity/.test(text)).toBe(false);
      }
    }
    const custom = await connect({}, fixture({ [bundleId]: {
      'blueprint/overview.json':overview, 'blueprint/scores.json':scores,
      'blueprint/sections.json':readJson('blueprint/sections.json'), 'findings.jsonl':'',
    } }));
    try {
      const valid = typeof value === 'number' && Number.isFinite(value);
      const expected = valid ? value.toFixed(2) + '%' : 'unavailable';
      for (const detail of ['plain','full']) for (const args of [{section:'summary'}, {section:'odds'}, {design:'Open-S'}]) {
        const r = await custom.call('get_blueprint_overview', { ...args, detail });
        expect(r.isError).toBeFalsy();
        expect(r.text.includes('Six arms give ' + expected + ' modular'), JSON.stringify(args)).toBe(true);
        expect(r.text.includes('five-arm modular estimate is ' + expected)).toBe(true);
        expect(/(?:82\.91|81\.40|81\.67|69\.94|63\.71|59\.28|80\.98|79\.51)%|NaN%|undefined%|wrong%|true%/.test(r.text)).toBe(false);
        if (args.section === 'odds') {
          const h = r.structuredContent!.summary;
          for (const item of ['six-design modular estimate ','three-design baseline ','Design A ','three-arm core at φ = 0.50 gives ','two-arm modular estimate without Open-C is ','prior staged five-arm modular estimate is ']) expect(h.includes(item + expected),item).toBe(true);
        }
        if (args.section === 'summary' && !valid) expect(r.text).toContain('unavailable grid rules');
      }
      const designs = await custom.call('get_blueprint_overview', {section:'designs',detail:'full'});
      expect(designs.text.includes('Controlled stepping stones (' + (valid ? value.toFixed(4) : 'unavailable'))).toBe(true);
    } finally { await custom.close(); }
  }
});
