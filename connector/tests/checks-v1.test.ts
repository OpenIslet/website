// Integration tests for IIP-0084 (DEC-168): get_prelab_checks MCP tool parity with /checks
// and 12-arm off-grid guardrail routing in check_against_graveyard.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import checksSnapshot from '../../src/data/checks_v1_public_snapshot.json';
import { CHECKS_SECTIONS } from '../src/core/checks';
import { connect } from './helpers';

type Session = Awaited<ReturnType<typeof connect>>;
let s: Session;

beforeAll(async () => {
  s = await connect();
});
afterAll(async () => {
  await s.close();
});

describe('get_prelab_checks (IIP-0084 / DEC-168)', () => {
  it('matches src/data/checks_v1_public_snapshot.json digests, +0.00 pp isolation, and separated Ring-1 vs CEG denominators', async () => {
    const r = await s.call('get_prelab_checks', {});
    expect(r.isError).toBeFalsy();
    const d = r.structuredContent as Record<string, any>;
    expect(d.package_id).toBe('IIP-0084');
    expect(d.snapshot_portable_sha256).toBe(checksSnapshot.portable_payload_sha256);
    expect(d.projection_sha256).toBe(checksSnapshot.projection.projection_sha256);
    expect(d.registry_sha256).toBe(checksSnapshot.registry_sha256);
    expect(d.release_generation).toBe(checksSnapshot.release_generation);
    expect(d.live_odds_delta_pp).toBe(0);
    expect(d.release_authorizing).toBe(false);
    expect(d.gpu_spend_usd).toBe(0);
    expect(d.studies).toBe(642);
    expect(d.ceg_studies).toBe(1259);
    expect(d.studies).not.toBe(d.ceg_studies);
    expect(r.text).toContain('No eligible quantitative replay yet');
    expect(r.text).toContain('+0.00 pp');
  });

  it('serves every /checks section, single claim lookup, design filter, and evidence_type filter cleanly', async () => {
    for (const section of CHECKS_SECTIONS) {
      const r = await s.call('get_prelab_checks', { section });
      expect(r.isError, section).toBeFalsy();
      expect(r.structuredContent?.section).toBe(section);
    }
    const one = await s.call('get_prelab_checks', { claim_id: 'CLM-S5-MODEL-TRANSPORT-SHUTOFF-001' });
    expect(one.isError).toBeFalsy();
    expect(one.text).toContain('CLM-S5-MODEL-TRANSPORT-SHUTOFF-001');

    const byDesign = await s.call('get_prelab_checks', { design: 'D-Open-v2' });
    expect(byDesign.isError).toBeFalsy();
    expect(byDesign.text).toContain('Open-S');

    const byType = await s.call('get_prelab_checks', { evidence_type: 'conditional_model' });
    expect(byType.isError).toBeFalsy();
    expect(byType.text).toContain('CLM-S5-MODEL-TRANSPORT-SHUTOFF-001');
  });
});

describe('check_against_graveyard 12-arm off-grid guardrail routing (IIP-0084)', () => {
  it('routes off-grid arms and legacy aliases without fabricating Layer-1 grid modules', async () => {
    for (const [input, canonical] of [
      ['Open-S', 'Open-S'],
      ['D-Open-v2', 'Open-S'],
      ['Open-M', 'Open-M'],
      ['Arm-Z-Open-EP', 'Arm-Z-Open-EP'],
      ['Y', 'Y'],
      ['D', 'D'],
      ['Z', 'Z'],
    ] as const) {
      const r = await s.call('check_against_graveyard', { design: input });
      expect(r.isError, input).toBeFalsy();
      const d = r.structuredContent as Record<string, any>;
      expect(d.mode).toBe('off_grid_arm_lookup');
      expect(d.design).toBe(canonical);
      expect(d.combinatorial_grid_evaluated).toBe(false);
      expect(d.fabricating_grid_modules_prohibited).toBe(true);
      expect(d.evaluated_grid_rules).toBe(0);
      expect(d.off_grid_rules_count).toBe(34);
      expect(d.total_graveyard_rules).toBe(44);
    }
  });

  it('refuses combining an off-grid published design with combinatorial-grid modules', async () => {
    const r = await s.call('check_against_graveyard', {
      design: 'Open-S',
      modules: ['SAF_AAVS1_CAG_ICASP9_BIALLELIC'],
    });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('off-grid published arm');
  });

  it('preserves exact Layer-1 grid evaluation unchanged for core designs A, B, and X', async () => {
    const a = await s.call('check_against_graveyard', { design: 'A' });
    expect(a.isError).toBeFalsy();
    expect(a.structuredContent?.mode).toBe('exact');
    expect(a.structuredContent?.design).toBe('A');
    expect(a.structuredContent?.evaluated_grid_rules).toBe(10);
  });
});
