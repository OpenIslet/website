// All ten published designs (four open designs first, then three core and three staged reference designs),
// plus Design X's plain-English separation between the scored challenger and the proposals on paper.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OPEN_DESIGNS, PUBLISHED_DESIGNS } from '../src/core/blueprint';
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
  it('advertises all ten published designs in tools/list, with open designs first', async () => {
    const { tools } = await s.client.listTools();
    const overview = tools.find((t) => t.name === 'get_blueprint_overview');
    const designProp = (overview?.inputSchema as any)?.properties?.design; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(designProp?.enum).toEqual([...PUBLISHED_DESIGNS]);
    expect(designProp?.enum.slice(0, 4)).toEqual([...OPEN_DESIGNS]);
  });

  it('lists both families (four open designs first, then six reference designs) in summary and designs', async () => {
    const summary = await s.call('get_blueprint_overview');
    expect(summary.text).toContain('Open-Self');
    expect(summary.text).toContain('Open-Match');
    expect(summary.text).toContain('Open-HLA-C');
    expect(summary.text).toContain('Open-Null');
    expect(summary.text).toContain('Design X');
    expect(summary.text).toContain('Design Y');
    expect(summary.text).toContain('Design D');
    expect(summary.text).toContain('Design Z');
    expect(summary.text.indexOf('Open-Self')).toBeLessThan(summary.text.indexOf('Design A'));
    expect((summary.structuredContent as any).designs).toEqual([...PUBLISHED_DESIGNS]); // eslint-disable-line @typescript-eslint/no-explicit-any

    const designs = await s.call('get_blueprint_overview', { section: 'designs' });
    expect(designs.text).toContain('Open-Self');
    expect(designs.text).toContain('Design X: Design A plus one small insulin-gene edit');
    expect(designs.text).toContain('Still on paper');
    expect(designs.text).toContain('Design Y: single-site universal build');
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
      ['D-Open', 'Open-Self'],
      ['d-open', 'Open-Self'],
      ['O-Haplo', 'Open-Match'],
      ['o-haplo', 'Open-Match'],
      ['X-Open', 'Open-HLA-C'],
      ['x-open', 'Open-HLA-C'],
      ['O-Null', 'Open-Null'],
      ['o-null', 'Open-Null'],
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

    const openSelf = await s.call('get_blueprint_overview', { design: 'Open-Self' });
    const refD = await s.call('get_blueprint_overview', { design: 'D' });
    expect((openSelf.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((refD.structuredContent as any).family).toBe('reference'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openSelf.text).toContain('D-Open');
    expect(openSelf.text).toContain('Design D');
    expect(openSelf.text).toContain('IIP-0069');
    expect(refD.text).toContain('D1');
    expect(refD.text).toContain('Open-Self');

    const openHlaC = await s.call('get_blueprint_overview', { design: 'Open-HLA-C' });
    const refX = await s.call('get_blueprint_overview', { design: 'X' });
    expect((openHlaC.structuredContent as any).family).toBe('open'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect((refX.structuredContent as any).family).toBe('reference'); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(openHlaC.text).toContain('X-Open');
    expect(openHlaC.text).toContain('Design X');
    expect(refX.text).toContain('Open-HLA-C');

    const refZ = await s.call('get_blueprint_overview', { design: 'Z' });
    expect(refZ.text).toContain('Arm Z-EnSC');
    expect((refZ.structuredContent as any).scored_on_grid).toBe(false); // eslint-disable-line @typescript-eslint/no-explicit-any
  });

  it('gives Design X in plain English, and keeps the scored challenger apart from the proposals', async () => {
    const r = await s.call('get_blueprint_overview', { design: 'X' });
    expect(r.text).toContain('Design A plus one small insulin-gene edit');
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
    for (const token of ['Open-Self', 'Open-Match', 'Open-HLA-C', 'Open-Null', 'Design A', 'Design B', 'Design X', 'Design Y', 'Design D', 'Design Z']) {
      expect(draft, `draft missing ${token}`).toContain(token);
    }
    for (const token of ['Open-Self', 'Open-Match', 'Open-HLA-C', 'Open-Null']) {
      expect(review, `review missing ${token}`).toContain(token);
    }
  });
});
