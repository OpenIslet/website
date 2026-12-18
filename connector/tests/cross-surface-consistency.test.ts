// Checks that new wet-lab metadata keys, newly triaged genes, unified 10-design spec parity,
// 43 graveyard rules, and dual-track four-hurdle computational odds propagate cleanly into the MCP bundle and tools.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { descriptiveSupplement } from '../src/core/text';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { bundleDir, bundleId, connect, readJson, websiteRoot } from './helpers';
import { OPEN_DESIGNS, OPEN_MODEL_DESIGNS, OVERVIEW_DESIGN_INPUTS, PUBLISHED_DESIGNS, PUBLISHED_DESIGN_INPUTS, REGIONAL_FALLBACK, STAGED_OPEN_DESIGNS } from '../src/core/blueprint';
import { fillTokens } from '../../src/data/specTokens';
import { scoresTableMarkdown } from '../../src/data/scenarios';
import contract from '../src/core/wetlab-endpoint-contract.json';
import oddsFile from '../../src/data/success-probability.json';
import changelogFile from '../../src/data/changelog.json';
import refsBase from '../../src/data/references.json';

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;

beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

describe('cross-surface propagation in the connector', () => {
  it('exposes the four-hurdle computational odds in get_blueprint_overview and agrees with success-probability.json', async () => {
    const res = await s.call('get_blueprint_overview');
    const odds = (res.structuredContent as any).odds; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(odds).toBeTruthy();
    expect(odds.last_updated).toBe(oddsFile.lastUpdated);
    expect(odds.hurdles).toHaveLength(oddsFile.gates.length);
    expect(odds.core_three_designs_modular_pct).toBe(54.12);
    expect(odds.core_three_designs_locked_pct).toBe(50.78);
    expect(odds.legacy_three_slot_approx_pct).toBe(53);
    expect(odds.three_designs_pct).toBe(odds.legacy_three_slot_approx_pct);
    expect(odds.three_designs_pct_note).toContain('Deprecated alias of legacy_three_slot_approx_pct');
    const arms = odds.open_designs.arms;
    expect(Object.keys(arms)).toHaveLength(5);
    for (const id of STAGED_OPEN_DESIGNS) expect(arms[id].group).toBe('staged');
    for (const id of ['Open-S', 'Open-N', 'Open-C']) expect(arms[id].group).toBe('core');
    expect(arms).not.toHaveProperty('Open-M');
    expect(odds.portfolio_scenarios?.shared_ax_two_route_locked_pct).toBe(50.78);
    expect(odds.portfolio_scenarios?.shared_ax_two_route_modular_pct).toBe(54.12);
    expect(odds.portfolio_scenarios?.legacy_three_slot_locked_pct).toBe(52.59);
    expect(odds.portfolio_scenarios?.common_shock_ceiling_pct).toBe(57.92);
    expect(odds.portfolio_scenarios?.five_arm_staged_locked_pct).toBe(60.64);
    expect(odds.portfolio_scenarios?.five_arm_staged_modular_pct).toBe(61.59);
    expect(odds.portfolio_scenarios?.five_arm_staged_ceiling_pct).toBe(66.41);
    expect(odds.portfolio_scenarios?.wave5_zero_drug_locked_pct).toBe(66.01);
    expect(odds.portfolio_scenarios?.wave5_zero_drug_modular_pct).toBe(66.57);
    expect(odds.portfolio_scenarios?.wave5_zero_drug_ceiling_pct).toBe(70.59);
    expect(odds.portfolio_scenarios?.wave5_with_reset_locked_pct).toBe(66.65);
    expect(odds.portfolio_scenarios?.wave5_with_reset_modular_pct).toBe(67.21);
    expect(odds.portfolio_scenarios?.mega_wave_booking_a_headline_modular_pct).toBe(73.52);
    expect(odds.portfolio_scenarios?.mega_wave_booking_a_headline_locked_pct).toBe(72.42);
    expect(odds.portfolio_scenarios?.mega_wave_primary_drug_free_strict_g28a_modular_pct).toBe(73.05);
    expect(odds.portfolio_scenarios?.mega_wave_primary_drug_free_arch1_modular_pct).toBe(73.20);
    // Exact Track 2 v2 earned-only open-track parity (all 43 keys + structured summary)
    expect(odds.open_designs?.primary_open_pathway).toEqual({
      five_design_including_open_g_pct: oddsFile.portfolioScenarios.primaryOpenPathwayZeroLifelongIsPct,
      four_design_without_open_g_pct: oddsFile.portfolioScenarios.primaryOpenPathwayExOpenGPct,
      zero_backup_pct: oddsFile.portfolioScenarios.primaryOpenPathwayZeroLifelongIsZeroBackupPct,
      floor_adjusted_pct: oddsFile.portfolioScenarios.primaryOpenPathwayZeroLifelongIsFloorAdjustedPct,
    });
    expect(odds.open_designs?.zero_drug_foundation_four_design_pct).toBe(78.52);
    expect(odds.open_designs?.headline_modular_pct).toBe(63.71);
    expect(odds.open_designs?.headline_locked_pct).toBe(59.28);
    expect(odds.open_designs?.without_open_c_modular_pct).toBe(61.88);
    expect(odds.open_designs?.without_open_c_locked_pct).toBe(55.34);
    expect(odds.open_designs?.staged_5arm_modular_pct).toBe(66.87);
    expect(odds.open_designs?.staged_5arm_locked_pct).toBe(64.33);
    const expectedT2V2Keys = Object.entries(oddsFile.portfolioScenarios).filter(([k]) => k.startsWith('track2V2'));
    expect(expectedT2V2Keys).toHaveLength(43);
    for (const [key, val] of expectedT2V2Keys) {
      expect(odds.open_designs?.track2_v2?.[key], `track2_v2.${key}`).toBe(val);
    }
    expect(odds.design_y_pct).toBe(43);
    expect(odds.design_d1_pct).toBe(28);
    expect(odds.hurdles.find((h: { id: string }) => h.id === 'cloak')?.followUpPmid).toBe('42430558');
    expect(res.text).toContain(`about ${odds.three_designs_pct}%`);
    expect(res.text).toContain('73.52%');
    expect(res.text).toContain('72.42%');
    expect(res.text).toContain('73.05%');
    expect(res.text).toContain('73.2%');
    expect(res.text).toContain('63.71%');
    expect(res.text).toContain('61.88%');
    expect(res.text).toContain('66.87%');
    expect(res.text).toContain('MELD-ATG');
    expect(res.text).not.toContain('about ?%');
    expect(res.text).toContain('about 67% (modular');
    expect(res.text).toContain('66.57%');
    expect(res.text).toContain('67.21%');
    expect(res.text).toContain('about 62% (modular');
    expect(res.text).toContain('60.64%');
    expect(res.text).toContain('61.59%');
    expect(res.text).toContain('about 54% (modular');
    expect(res.text).toContain('50.78%');
    expect(res.text).toContain('54.12%');
    expect(res.text).toContain('typed evidence records');
    expect(res.text).toContain('including 30 descriptive studies outside the scoring set');
    expect(res.text).not.toContain('1,151');
    const ver = (res.structuredContent as any).version; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(ver?.draft_revision).toBeTruthy();
    expect(ver?.last_updated).toBeTruthy();

    const evidenceLayer = await s.call('get_layer_atlas', { layer: 'evidence' });
    expect(evidenceLayer.text).toContain('typed evidence records');
    expect(evidenceLayer.text).toContain('including 30 descriptive studies outside the scoring set');
    expect(evidenceLayer.text).not.toContain('1,151');

    const x = await s.call('get_blueprint_overview', { design: 'X' });
    expect(x.text).not.toMatch(/HLA-E (?:itself )?stays unchanged/i);
    expect(x.text).toContain('Multi-miR(IL1R1 + FAS)');

    const designsOverview = await s.call('get_blueprint_overview', { section: 'designs' });
    expect(designsOverview.text).toContain('0.0531');
    expect(designsOverview.text).not.toContain('0.0526');
    expect(designsOverview.text).toContain('K = 4');

    const gySuggest = await s.call('check_against_graveyard', {
      idea: 'use bovine catalase in the oxygen layer and unhydrolysed maleimide FasL linkers',
    });
    expect((gySuggest.structuredContent as any).suggestions.map((r: { id: string }) => r.id)).toContain('GY-013'); // eslint-disable-line @typescript-eslint/no-explicit-any
  });

  it('indexes core edit, receptor and triaged T1D trap genes so get_conflicting_evidence never rejects them as unknown', async () => {
    const tg = readJson('graph/target-genes.json');
    const vocab = new Set<string>(tg.vocabulary ?? []);
    for (const g of ['B2M', 'CIITA', 'CD47', 'HLA-E', 'HLA-C', 'TYK2', 'CXCL10', 'SERPINB9', 'CD274', 'CASP9', 'INS', 'FAS', 'IL1R1', 'CD55', 'CLEC16A', 'DEXI', 'PTPN2', 'TNFAIP3', 'BACH2', 'CTSH']) {
      expect(vocab.has(g), `expected ${g} in graph/target-genes.json vocabulary`).toBe(true);
    }
    for (const gene of ['FAS', 'IL1R1', 'CD55', 'CLEC16A']) {
      const r = await s.call('get_conflicting_evidence', { gene });
      expect(r.isError, `expected get_conflicting_evidence(${gene}) not to error`).toBeFalsy();
    }
  });

  it('accepts every metadata_key from wetlab-endpoint-contract.json on check_draft input validation', async () => {
    expect(contract.metadata_keys.length).toBeGreaterThanOrEqual(30);
    const firstEndpoint = contract.endpoints[0];
    const readouts: Record<string, string | number> = {
      [firstEndpoint.meanKey]: firstEndpoint.min,
      [firstEndpoint.seKey]: Math.max(firstEndpoint.default_se ?? 0, contract.minimum_se),
    };
    for (const key of contract.metadata_keys) {
      readouts[key] = 'test-stratum';
    }
    const r = await s.call('check_draft', {
      draft: '# Draft\n',
      review: '# Review\n',
      wetlab_empirical_readouts: readouts,
    });
    // The mock draft is intentionally incomplete so draft checks report missing sections,
    // but Zod schema validation must NOT reject any contract metadata_key before checkDraft runs.
    expect(r.text).not.toMatch(/Unrecognized key|Invalid input/i);
  });

  it('keeps open-questions and graveyard bundle records aligned with every merged IIP and rule ID', () => {
    const oqs = readJson('questions/open-questions.json') as Array<{ id: string; plain: string; detail: string; source: string; pmids: string[] }>;
    const gys = readJson('graveyard/entries.json') as Array<{ graveyard_id: string; why_it_fails: string }>;
    const publicRules = readJson('graveyard/rules.json') as Array<{ id: string; graveyard_id: string | null; grid_rule?: boolean }>;
    const scores = readJson('blueprint/scores.json') as { stepping_stones?: Array<{ id: string; rank: number; children: number }>; pareto_by_edits?: unknown[] };
    const ledger = readJson('contributions/ledger.json') as { records: Array<{ id: string }> };

    expect(gys).toHaveLength(10);
    expect(publicRules).toHaveLength(44);
    expect(publicRules.map((r) => r.id)).toEqual(
      expect.arrayContaining([
        'GY-011', 'GY-012', 'GY-013', 'GY-014', 'GY-015', 'GY-016', 'GY-017',
        'GY-024', 'GY-025', 'GY-026', 'GY-027', 'GY-028', 'GY-029', 'GY-030',
        'GY-031', 'GY-032', 'GY-033', 'GY-034', 'GY-035', 'GY-036', 'GY-037',
        'GY-038', 'GY-039', 'GY-040', 'GY-041', 'GY-042', 'GY-043', 'GY-044',
      ]),
    );
    expect(scores.pareto_by_edits).toHaveLength(8);
    expect(scores.stepping_stones?.find((st) => st.id === 'MINIMAL_HIP_NICHE_PLUS_SWITCH')).toMatchObject({ rank: 45, children: 0.0531 });

    const knownIips = new Set<string>([
      'IIP-0001',
      ...changelogFile.flatMap((c) => (c.contribution ? [c.contribution] : [])),
      ...ledger.records.map((r) => r.id),
    ]);
    const knownGys = new Set(publicRules.map((r) => r.id));
    const bibliography = refsBase as Record<string, { title?: string }>;
    const specMd = fs.readFileSync(path.join(bundleDir, 'blueprint/spec.md'), 'utf8');
    for (const m of specMd.matchAll(/#ref-(\d{5,9})/g)) {
      expect(bibliography[m[1]]?.title, `blueprint/spec.md cites #ref-${m[1]} without bibliography metadata`).toBeTruthy();
    }

    for (const oq of oqs) {
      const combined = `${oq.plain} ${oq.detail} ${oq.source}`;
      expect(combined, `${oq.id} has stale prose`).not.toMatch(/HLA-E (?:itself )?stays unchanged|unchanged at (?:about )?31%/i);
      for (const m of oq.source.matchAll(/\bIIP-\d{4}\b/g)) {
        expect(knownIips.has(m[0]), `${oq.id}.source cites unknown ${m[0]}`).toBe(true);
      }
      for (const m of oq.source.matchAll(/\bGY-\d{3}\b/g)) {
        expect(knownGys.has(m[0]), `${oq.id}.source cites unknown ${m[0]}`).toBe(true);
      }
      for (const pmid of oq.pmids) {
        expect(pmid, `${oq.id} has invalid PMID ${pmid}`).toMatch(/^\d{7,9}$/);
      }
    }

    const gy007 = gys.find((g) => g.graveyard_id.startsWith('GRAVEYARD_007'));
    expect(gy007?.why_it_fails).toContain('IIP-0018');
  });

  it('keeps MCP bundle spec.md byte-identical to filled website blueprint-spec.md and serves unified 10-design full text across all designs and Track 2 v2 aliases', async () => {
    const rawSiteSpec = fs.readFileSync(path.join(websiteRoot, 'src/content/blueprint-spec.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
    const expectedBundleSpec =
      fillTokens(rawSiteSpec)
        .replace(/<!--figure:scores-->/, () => scoresTableMarkdown())
        .replace(/<!--figure:\w+-->\n?/g, '')
        .replace(/<a id="[^"]*"><\/a>\n*/g, '')
        .replace(/\]\(#ref-(\d+)\)/g, (_, id) => `](https://pubmed.ncbi.nlm.nih.gov/${id}/)`)
        .replace(/\]\(\/(\w*)\)/g, (_, p) => `](https://openislet.org/${p})`)
        .replace(/\n{3,}/g, '\n\n')
        .trim() + '\n';
    const actualBundleSpec = fs.readFileSync(path.join(bundleDir, 'blueprint/spec.md'), 'utf8');
    const sha = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');
    expect(sha(actualBundleSpec)).toBe(sha(expectedBundleSpec));

    for (const sec of ['summary', 'tests', 'designs', 'edits', 'environment', 'odds', 'roadmap', 'versions', 'help'] as const) {
      const r = await s.call('get_blueprint_overview', { section: sec, detail: 'full' });
      expect(r.isError, `section=${sec} detail=full`).toBeFalsy();
      expect(r.text, `section=${sec} detail=full truncated!`).not.toContain('[Cut here');
    }

    const designsFull = await s.call('get_blueprint_overview', { section: 'designs', detail: 'full' });
    expect(designsFull.isError).toBeFalsy();
    expect(designsFull.text).toContain('Ten designs');
    expect(designsFull.text).not.toContain('## 3. Six designs');

    const oddsPlain = await s.call('get_blueprint_overview', { section: 'odds' });
    expect(oddsPlain.text).toMatch(/φ = 0\.25.*69\.94%.*66\.89%/);
    expect(oddsPlain.text).toMatch(/54\.12% modular and 50\.78% locked/);
    expect(oddsPlain.text).toContain('Core 3 (legacy three-slot estimate)');

    const oddsFull = await s.call('get_blueprint_overview', { section: 'odds', detail: 'full' });
    expect(oddsFull.isError).toBeFalsy();
    expect(oddsFull.text).not.toContain('[Cut here');
    expect(oddsFull.text).toContain('73.52%');
    expect(oddsFull.text).toContain('63.71%');
    expect(oddsFull.text).toContain('66.87%');
    expect(oddsFull.text).toContain('Open designs are the primary track');
    expect(oddsFull.text).toContain('Two separate computational models');
    expect(oddsFull.text).toContain('pw_base_scale = 0.08');
    expect(oddsFull.text).toContain('same central coupling (φ = 0.25)');
    expect(oddsFull.text).toContain('0/3');
    const oddsModelScope = (oddsFull.structuredContent as any)?.model_scope; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(oddsModelScope?.primary_track).toBe('open');
    expect(oddsModelScope?.separate_models?.layer1_grid_ranking).toContain('pw_base_scale');
    expect(oddsModelScope?.calibration_status).toContain('0/3');
    expect(oddsModelScope?.derivation_dossier).toContain('IIP-0085');

    const allOqs = await s.call('get_open_questions', {});
    expect(allOqs.isError).toBeFalsy();
    expect(allOqs.text).not.toContain('[Cut here');
    expect(allOqs.text).toContain('OQ-020');
    expect(allOqs.text).toContain('OQ-021');

    const iip76 = await s.call('find_repo_sources', { iip: 'IIP-0076' });
    expect(iip76.isError).toBeFalsy();
    expect((iip76.structuredContent as any).matches?.[0]?.path).toContain('IIP_0076'); // eslint-disable-line @typescript-eslint/no-explicit-any

    const sections = readJson<{ sections: Array<{ id: string; title: string; markdown: string }> }>('blueprint/sections.json').sections;
    const sec3 = sections.find((sec) => sec.id === 'ten-designs-open-track-and-reference-track');
    const sec7 = sections.find((sec) => sec.id === 'how-the-designs-are-scored-and-dual-track-odds');
    expect(sec3?.markdown).toContain('## 3. Ten designs: Open track and Reference track');
    expect(sec7?.markdown).toContain('## 7. How the designs are scored and dual-track odds');
    expect(sec7?.markdown).toContain('73.52%');
    expect(sec7?.markdown).toContain('63.71%');
    expect(sec7?.markdown).toContain('66.87%');

    for (const id of [...PUBLISHED_DESIGNS, 'Open-R', 'D-Open-v2', 'D-Open-v3', 'O-Null-v2', 'O-Null-v3', 'X-Open-v2', 'X-Open-v3', 'O-miR', 'open-mir', 'Open-Z', 'Arm-Z-Open', 'O-Haplo']) {
      const r = await s.call('get_blueprint_overview', { design: id, detail: 'full' });
      expect(r.isError, `design=${id} detail=full`).toBeFalsy();
      expect(r.text, `design=${id} detail=full`).not.toContain('about ?%');
      if ([...OPEN_DESIGNS, ...STAGED_OPEN_DESIGNS].some((name) => name === id)) {
        expect(r.text, id).toMatch(/φ = 0\.25.*69\.94%.*66\.89%/);
      }
      expect(r.text, `design=${id} detail=full truncated!`).not.toContain('[Cut here');
    }
  });

  it('supports Open-R/Open-Z/Open-G public names, v3 aliases, held Open-G overview-only boundary, 2.88% variance, and clean plain output across score switches', async () => {
    const schemas = JSON.parse(fs.readFileSync(path.join(websiteRoot, 'mcp_tool_schemas.json'), 'utf8'));
    const overviewEnum: string[] = schemas.tools.find((t: { name: string }) => t.name === 'get_blueprint_overview').inputSchema.properties.design.enum;
    const publishedEnum: string[] = schemas.tools.find((t: { name: string }) => t.name === 'check_against_graveyard').inputSchema.properties.design.enum;
    expect(overviewEnum).toEqual([...OVERVIEW_DESIGN_INPUTS]);
    expect(publishedEnum).toEqual([...PUBLISHED_DESIGN_INPUTS]);

    const aliasMap: Array<[string, string, string]> = [
      ['Open-S', 'Open-S', 'Open-S'],
      ['D-Open', 'Open-S', 'Open-S'],
      ['D-Open-v2', 'Open-S', 'Open-S'],
      ['D-Open-v3', 'Open-S', 'Open-S'],
      ['Open-N', 'Open-N', 'Open-N'],
      ['O-Null', 'Open-N', 'Open-N'],
      ['O-Null-v2', 'Open-N', 'Open-N'],
      ['O-Null-v3', 'Open-N', 'Open-N'],
      ['Open-C', 'Open-C', 'Open-C'],
      ['X-Open', 'Open-C', 'Open-C'],
      ['X-Open-v2', 'Open-C', 'Open-C'],
      ['X-Open-v3', 'Open-C', 'Open-C'],
      ['Open-R', 'O-miR-Open', 'Open-R'],
      ['O-miR', 'O-miR-Open', 'Open-R'],
      ['open-mir', 'O-miR-Open', 'Open-R'],
      ['O-miR-Open', 'O-miR-Open', 'Open-R'],
      ['Open-Z', 'Arm-Z-Open-EP', 'Open-Z'],
      ['Arm-Z-Open', 'Arm-Z-Open-EP', 'Open-Z'],
      ['Arm-Z-Open-EP', 'Arm-Z-Open-EP', 'Open-Z'],
      ['Open-M', 'Open-M', 'Open-M'],
      ['O-Haplo', 'Open-M', 'Open-M'],
      ['Z', 'Z', 'Design Z'],
    ];

    for (const scenarioScores of [false, true]) {
      const client = await connect({ scenarioScores });
      try {
        for (const [input, expectedId, expectedDisplay] of aliasMap) {
          expect(overviewEnum, `schema missing ${input}`).toContain(input);
          for (const detail of ['plain', 'full'] as const) {
            const r = await client.call('get_blueprint_overview', { design: input, detail });
            expect(r.isError, `${input} (${detail}, scores=${scenarioScores})`).toBeFalsy();
            const d = r.structuredContent as Record<string, unknown>;
            expect(d.design, input).toBe(expectedId);
            expect(d.display_name, input).toBe(expectedDisplay);
            if (!scenarioScores) {
              const allText = r.text + JSON.stringify(d);
              expect(/\b0\.(?:1091|1076|1053|1038|0660|0670|0160|0531)\b|counterfactual_projection/.test(allText), `${input} leaked score`).toBe(false);
            }
          }
        }

        // Open-G / Auto-GINS-Open works ONLY on get_blueprint_overview and is clearly held
        for (const gInput of ['Open-G', 'Auto-GINS-Open', 'Open G']) {
          for (const detail of ['plain', 'full'] as const) {
            const g = await client.call('get_blueprint_overview', { design: gInput, detail });
            expect(g.isError, `${gInput} (${detail})`).toBeFalsy();
            const d = g.structuredContent as Record<string, unknown>;
            expect(d.design).toBe('Auto-GINS-Open');
            expect(d.display_name).toBe('Open-G');
            expect(d.tier).toBe('held');
            expect(d.scored_on_grid).toBe(false);
            expect(d.open_model_designs).toEqual([...OPEN_MODEL_DESIGNS]);
            expect(d.regional_fallback).toBe(REGIONAL_FALLBACK);
            expect(g.text).toContain('Open-G · Early concept · on hold.');
            expect(g.text).toContain('five Open designs including held Open-G (92.68%), or four designs without Open-G (92.37%)');
            if (detail === 'full') {
              expect(d.portfolio_comparison).toBeTruthy();
              expect(g.text).toContain('82.91%');
              expect(g.text).toContain('80.98%');
            } else {
              expect(d.portfolio_comparison).toBeUndefined();
            }
            if (!scenarioScores) {
              expect(/\b0\.1091\b/.test(g.text + JSON.stringify(d))).toBe(false);
            }
          }
        }

        // Open-G MUST be rejected outside get_blueprint_overview, while Open-R and v3 aliases work on checks/graveyard/questions
        for (const tool of ['check_against_graveyard', 'get_open_questions', 'get_prelab_checks'] as const) {
          for (const bad of ['Open-G', 'Auto-GINS-Open', 'Not-A-Design']) {
            const res = await client.call(tool, { design: bad });
            expect(res.isError, `${tool}(${bad}) must fail`).toBe(true);
          }
          for (const okAlias of ['Open-R', 'Open-Z', 'D-Open-v3', 'O-Null-v3', 'X-Open-v3']) {
            const res = await client.call(tool, { design: okAlias });
            expect(res.isError, `${tool}(${okAlias}) must succeed`).toBeFalsy();
          }
        }

        // Plain summary and odds must omit internal jargon (WS7, Mega-Wave, Booking A), report 2.88% (never 2.87%), and expose open_model_designs / regional_fallback
        for (const section of ['summary', 'odds'] as const) {
          const r = await client.call('get_blueprint_overview', { section, detail: 'plain' });
          expect(r.isError).toBeFalsy();
          expect(r.text).toContain('five Open designs including held Open-G (92.68%), or four designs without Open-G (92.37%)');
          expect(r.text).toContain('provisional null variant of Open-Z');
          expect(r.text).toContain('around the time of transplant, followed by planned complete withdrawal');
          expect(r.text).toContain('2.88%');
          expect(r.text).not.toContain('2.87%');
          expect(r.text).toContain('One cell design must pass hurdles 1–3 together');
          expect(r.text).not.toMatch(/\bWS7\b|\bMega-Wave\b|\bBooking A\b/);
          const d = r.structuredContent as Record<string, unknown>;
          expect(d.open_model_designs).toEqual([...OPEN_MODEL_DESIGNS]);
          expect(d.regional_fallback).toBe(REGIONAL_FALLBACK);
          expect(OPEN_MODEL_DESIGNS).not.toContain('Open-M');
        }
      } finally {
        await client.close();
      }
    }

    // Historical bundle without held_open_designs returns honest problem() for Open-G
    const oldOverview = readJson<Record<string, unknown>>('blueprint/overview.json');
    delete oldOverview.held_open_designs;
    const oldMeta = readJson<Record<string, unknown>>('meta.json');
    const registry = readJson<Record<string, unknown>>('versions/versions.json');
    const entries = [
      ['blueprint/overview.json', JSON.stringify(oldOverview)],
      ['versions/versions.json', JSON.stringify(registry)],
    ] as const;
    const sha = (t: string) => createHash('sha256').update(t).digest('hex');
    const pins = entries.map(([p, text]) => ({ path: p, bytes: Buffer.byteLength(text), sha256: sha(text) }));
    const fp = sha(pins.map((pin) => `${pin.path}\t${pin.sha256}`).join('\n'));
    const gen = `gen-${fp.slice(0, 16)}`;
    const files = new Map<string, string>([
      [`${bundleId}/meta.json`, JSON.stringify({ ...oldMeta, id: bundleId, files: pins, fingerprint: fp, generation: gen })],
      ...entries.map(([p, text]) => [`${bundleId}/generations/${gen}/${p}`, text] as const),
    ]);
    const custom = await connect({}, { read: async (id: string, rel: string) => files.get(`${id}/${rel}`) ?? null });
    try {
      const missingG = await custom.call('get_blueprint_overview', { design: 'Open-G' });
      expect(missingG.isError).toBe(true);
      expect(missingG.text).toContain('unavailable in this version');
    } finally {
      await custom.close();
    }

    // Bundle scores.json variance overlap must be 2.88 (not 2.87)
    const scores = readJson<{ spread: { starting_assumptions_pct: number; twice_covariance_pct: number; overlap_pct: number; empirical_gene_signal_pct: number; published_findings_pct: number } }>('blueprint/scores.json');
    expect(scores.spread.starting_assumptions_pct).toBe(97.01);
    expect(scores.spread.twice_covariance_pct).toBe(2.88);
    expect(scores.spread.overlap_pct).toBe(2.88);
    expect(scores.spread.empirical_gene_signal_pct).toBe(0.12);
    expect(scores.spread.published_findings_pct).toBe(0.12);
  });
});

it('leaves the descriptive supplement out of older and unknown graph summaries', () => {
  expect(descriptiveSupplement('3a94dfe0fa3a69556628800001adf6868f2a10172076a1413549b69aa95db697')).toBe('');
  expect(descriptiveSupplement(undefined)).toBe('');
});
