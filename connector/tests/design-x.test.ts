// All published designs (four main open designs + two Track 2 v2 staged open follow-ons first, then three core and three staged reference designs),
// plus Design X's plain-English separation between the scored challenger and the proposals on paper.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OPEN_DESIGNS, OVERVIEW_DESIGN_INPUTS, PUBLISHED_DESIGNS, PUBLISHED_DESIGN_INPUTS, STAGED_OPEN_DESIGNS } from '../src/core/blueprint';
import { connect, readJson } from './helpers';

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;
const release = readJson('release.json');

beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

describe('Published designs and Design X in the connector', () => {
  it('advertises all twelve published designs first plus accepted aliases (and overview-only Open-G) in tools/list', async () => {
    const { tools } = await s.client.listTools();
    const overview = tools.find((t) => t.name === 'get_blueprint_overview');
    const designProp = (overview?.inputSchema as any)?.properties?.design; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(designProp?.enum).toEqual([...OVERVIEW_DESIGN_INPUTS]);
    expect(designProp?.enum.slice(0, 12)).toEqual([...PUBLISHED_DESIGNS]);
    expect(designProp?.enum.slice(0, 4)).toEqual([...OPEN_DESIGNS]);
    expect(designProp?.enum.slice(4, 6)).toEqual([...STAGED_OPEN_DESIGNS]);
    for (const toolName of ['check_against_graveyard', 'get_open_questions', 'get_prelab_checks']) {
      const tool = tools.find((t) => t.name === toolName);
      const prop = (tool?.inputSchema as any)?.properties?.design; // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(prop?.enum, toolName).toEqual([...PUBLISHED_DESIGN_INPUTS]);
      expect(prop?.enum, toolName).not.toContain('Open-G');
      expect(prop?.enum, toolName).not.toContain('Auto-GINS-Open');
    }
  });

  it('lists both families (four main open designs + two open staged follow-ons first, then six reference designs) in summary and designs', async () => {
    const summary = await s.call('get_blueprint_overview');
    expect(summary.text).toContain('Open-S');
    expect(summary.text).toContain('Open-M');
    expect(summary.text).toContain('Open-C');
    expect(summary.text).toContain('Open-N');
    expect(summary.text).toContain('O-miR-Open');
    expect(summary.text).toContain('Arm-Z-Open-EP');
    expect(summary.text).toContain('Design X');
    expect(summary.text).toContain('Design Y');
    expect(summary.text).toContain('Design D');
    expect(summary.text).toContain('Design Z');
    expect(summary.text.indexOf('Open-S')).toBeLessThan(summary.text.indexOf('Design A'));
    expect((summary.structuredContent as any).designs).toEqual([...PUBLISHED_DESIGNS]); // eslint-disable-line @typescript-eslint/no-explicit-any

    const designs = await s.call('get_blueprint_overview', { section: 'designs' });
    expect(designs.text).toContain('Open-S');
    expect(designs.text).toContain('### Historical X adds one insulin-gene edit to Design A');
    expect(designs.structuredContent!.designs.X).toMatchObject({
      id: 'X', gene_edits: 4, base_edits: 1,
      summary: 'Historical X (K4/B1) adds an INS edit to A. Wave-6 X (K5/B0) is separate and unscored here.',
    });
    expect(designs.text).toContain('Still on paper');
    expect(designs.text).toContain('Design Y: hardened universal proposal');
    expect(designs.text).toContain('Design D: patient-derived cells');
    expect(designs.text).toContain('Design Z: endoderm stem-cell universal build');
    expect(designs.text.indexOf('Open designs (shown first')).toBeLessThan(designs.text.indexOf('Reference designs — core'));
    expect(Object.keys((designs.structuredContent as any).designs)).toEqual([...PUBLISHED_DESIGNS]); // eslint-disable-line @typescript-eslint/no-explicit-any
  });

  it('supports direct lookup for every canonical ID and resolves legacy aliases cleanly', async () => {
    for (const id of PUBLISHED_DESIGNS) {
      const r = await s.call('get_blueprint_overview', { design: id });
      expect(r.isError, id).toBeFalsy();
      expect((r.structuredContent as any).design, id).toBe(id); // eslint-disable-line @typescript-eslint/no-explicit-any
      expect(r.text, id).toContain(id === 'A' || id === 'B' || id === 'X' || id === 'Y' || id === 'D' || id === 'Z' ? `Design ${id}` : id);
    }

    const aliases: [string, string][] = [
      ['Open S', 'Open-S'],
      ['open-s', 'Open-S'],
      ['Open-Self', 'Open-S'],
      ['open-self', 'Open-S'],
      ['D-Open', 'Open-S'],
      ['d-open', 'Open-S'],
      ['D-Open-v2', 'Open-S'],
      ['d-open-v2', 'Open-S'],
      ['Open M', 'Open-M'],
      ['open-m', 'Open-M'],
      ['Open-Match', 'Open-M'],
      ['open-match', 'Open-M'],
      ['O-Haplo', 'Open-M'],
      ['o-haplo', 'Open-M'],
      ['Open C', 'Open-C'],
      ['open-c', 'Open-C'],
      ['Open-HLA-C', 'Open-C'],
      ['open-hla-c', 'Open-C'],
      ['X-Open', 'Open-C'],
      ['x-open', 'Open-C'],
      ['X-Open-v2', 'Open-C'],
      ['x-open-v2', 'Open-C'],
      ['Open N', 'Open-N'],
      ['open-n', 'Open-N'],
      ['Open-Null', 'Open-N'],
      ['open-null', 'Open-N'],
      ['O-Null', 'Open-N'],
      ['o-null', 'Open-N'],
      ['O-Null-v2', 'Open-N'],
      ['o-null-v2', 'Open-N'],
      ['O-miR', 'O-miR-Open'],
      ['o-mir', 'O-miR-Open'],
      ['open-mir', 'O-miR-Open'],
      ['O-miR-Open', 'O-miR-Open'],
      ['Open-Z', 'Arm-Z-Open-EP'],
      ['open-z', 'Arm-Z-Open-EP'],
      ['Arm-Z-Open', 'Arm-Z-Open-EP'],
      ['Arm-Z-Open-EP', 'Arm-Z-Open-EP'],
      ['D1', 'D'],
      ['Design D', 'D'],
      ['Arm Z-EnSC', 'Z'],
      ['Z-EnSC', 'Z'],
      ['Design A', 'A'],
      ['Design B', 'B'],
      ['Design X', 'X'],
      ['Design Y', 'Y'],
    ];
    for (const [alias, expected] of aliases) {
      const r = await s.call('get_blueprint_overview', { design: alias });
      expect(r.isError, `${alias} -> ${expected}`).toBeFalsy();
      expect((r.structuredContent as any).design, alias).toBe(expected); // eslint-disable-line @typescript-eslint/no-explicit-any
    }

    const openS = await s.call('get_blueprint_overview', { design: 'Open-S' });
    const refD = await s.call('get_blueprint_overview', { design: 'D' });
    expect((openS.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((refD.structuredContent as any).family).toBe('reference'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openS.text).toContain('D-Open');
    expect(openS.text).toContain('Design D');
    expect(openS.text).toContain('IIP-0069');
    expect(refD.text).toContain('D1');
    expect(refD.text).toContain('Open-S');

    const openC = await s.call('get_blueprint_overview', { design: 'Open-C' });
    const refX = await s.call('get_blueprint_overview', { design: 'X' });
    expect((openC.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((refX.structuredContent as any).family).toBe('reference'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openC.text).toContain('X-Open');
    expect(openC.text).toContain('Design X');
    expect(refX.text).toContain('Open-C');

    const refZ = await s.call('get_blueprint_overview', { design: 'Z' });
    expect(refZ.text).toContain('Arm Z-EnSC');
    expect((refZ.structuredContent as any).scored_on_grid).toBe(false); // eslint-disable-line @typescript-eslint/no-explicit-any

    const openMir = await s.call('get_blueprint_overview', { design: 'O-miR', detail: 'full' });
    expect((openMir.structuredContent as any).design).toBe('O-miR-Open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((openMir.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((openMir.structuredContent as any).tier).toBe('open_staged'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openMir.text).toContain('HLA-G1');
    expect(openMir.text).toContain('about 38%');
    expect(openMir.text).not.toContain('[Cut here');

    const openZ = await s.call('get_blueprint_overview', { design: 'Open-Z', detail: 'full' });
    expect((openZ.structuredContent as any).design).toBe('Arm-Z-Open-EP'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((openZ.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((openZ.structuredContent as any).tier).toBe('open_staged'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openZ.text).toContain('4A-OpenV3');
    expect(openZ.text).toContain('Design Z');
    expect(openZ.text).toContain('about 37%');
    expect(openZ.text).not.toContain('[Cut here');
  });

  it('gives Design X in plain English, and keeps the scored challenger apart from the proposals', async () => {
    const r = await s.call('get_blueprint_overview', { design: 'X' });
    expect(r.text).toContain('# Historical X adds one insulin-gene edit to Design A');
    expect(r.text).toContain('Design A plus one base edit in the insulin gene (scored, K=4, B=1)');
    expect(r.text).toContain('Two things are meant by Design X');
    expect(r.text).toContain('A challenger replaces the lead design only if lab results show it is better');
    expect(r.text).not.toContain('```json'); // the machine-readable detail is in structuredContent, or on request
    expect(r.structuredContent).toMatchObject({ design: 'X', promotion_authorized: false, evaluation_scope: 'COMBINATORIAL_GRID_ONLY' });
    expect((r.structuredContent as any).still_on_paper).toHaveLength(3); // eslint-disable-line @typescript-eslint/no-explicit-any
    const full = await s.call('get_blueprint_overview', { design: 'X', detail: 'full' });
    expect(full.text).toContain('```json');
  });

  it('scores X from the release data, never as a league table', async () => {
    const x = release.designs.find((d: { id: string }) => d.id === 'X');
    expect(x).toBeTruthy();
    const r = await s.call('get_blueprint_overview', { section: 'designs' });
    const scores = (r.structuredContent as any).scores; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(scores.find((d: { id: string }) => d.id === 'X')).toMatchObject({ gene_edits: 4, base_edits: 1 });
    expect(r.text).not.toMatch(/#1|#2|ranked (first|second)|rank 1|number one/i);
  });

  it('includes all four open designs and all six reference designs in the draft and blind-review prompts', async () => {
    const draft = JSON.stringify((await s.client.getPrompt({ name: 'draft_a_proposal' })).messages);
    const review = JSON.stringify((await s.client.getPrompt({ name: 'blind_review' })).messages);
    for (const token of ['Open-S', 'Open-M', 'Open-C', 'Open-N', 'Design A', 'Design B', 'Design X', 'Design Y', 'Design D', 'Design Z']) {
      expect(draft, `draft missing ${token}`).toContain(token);
      expect(review, `review missing ${token}`).toContain(token);
    }
  });
});
