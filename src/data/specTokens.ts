// The numbers and words filled into src/content/blueprint-spec.md. The Blueprint page and the connector's data bundle
// both use this, so the specification reads the same in both places and no number is typed twice.
import { release, longDate } from './site';
import { designScore, xAgainstA } from './scenarios';
import { rules } from './graveyard';

const n = (v: number | null | undefined) => typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('en-US') : 'unavailable';
const c = release.counts;
const relMeta = release as Record<string, unknown>;
const a = designScore('A');
const b = designScore('B');
const x = designScore('X');
const xa = xAgainstA();
const pwScale = (release as unknown as { priorSensitivity?: { pw_base_scale?: Record<string, unknown> } }).priorSensitivity?.pw_base_scale;
const fmt4 = (v: unknown, fallback: string) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(4) : fallback);

export const specTokens: Record<string, string> = {
  version: release.version,
  date: longDate(release.date),
  draftRevision: typeof relMeta.draftRevision === 'string' ? relMeta.draftRevision : release.version,
  lastUpdated: longDate(typeof relMeta.lastUpdated === 'string' ? relMeta.lastUpdated : release.date),
  latestIip: typeof relMeta.latestIip === 'string' ? relMeta.latestIip : 'IIP-0076',
  latestDecision: typeof relMeta.latestDecision === 'string' ? relMeta.latestDecision : 'DEC-158',
  publishedDesignsTotal: String(typeof relMeta.publishedDesignsTotal === 'number' ? relMeta.publishedDesignsTotal : 10),
  studies: n(c.studies),
  arms: n(c.arms),
  findings: n(c.findings),
  cegScreened: n(c.cegScreened),
  cegStudies: n(c.cegStudies),
  cegEmpiricalStudies: n((c as Record<string, number | null | undefined>).cegEmpiricalStudies ?? c.cegStudies),
  cegNonEmpiricalStudies: n((c as Record<string, number | null | undefined>).cegNonEmpiricalStudies ?? 0),
  cegArms: n(c.cegArms),
  cegOutcomes: n(c.cegOutcomes),
  cegLinks: n(c.cegLinks),
  cegRecords: n(c.cegRecords),
  cegContexts: n(c.cegContexts),
  cegEndpoints: n(c.cegEndpoints),
  cegEvidenceLinks: n(c.cegEvidenceLinks),
  cegBibliography: n(c.cegBibliography),
  cegDescriptiveReports: n(c.cegDescriptiveReports),
  cegDescribed: n(c.cegDescribed),
  cegDescriptiveSources: n(c.cegDescriptiveSources),
  cegRestricted: n(c.cegRestricted),
  designs: n(c.designs),
  feasible: n(c.feasible),
  blocked: n(c.blocked),
  rules: String(c.graveyardRules),
  gridRules: String(c.graveyardGridRules ?? rules.filter((r) => r.gridRule !== false).length),
  offGridRules: String(c.graveyardOffGridRules ?? rules.filter((r) => r.gridRule === false).length),
  rulesBlock: String(rules.filter((r) => r.level === 'BLOCK').length),
  rulesWarn: String(rules.filter((r) => r.level === 'WARN').length),
  gridRulesBlock: String(rules.filter((r) => r.gridRule !== false && r.level === 'BLOCK').length),
  gridRulesWarn: String(rules.filter((r) => r.gridRule !== false && r.level === 'WARN').length),
  dnaChanges: n(c.dnaChanges),
  constructs: String(c.constructs),
  experimentalStructures: String(c.experimentalStructures),
  predictedStructures: String(c.predictedStructures),
  structures: String(c.experimentalStructures + c.predictedStructures),
  proteinPairs: String(c.proteinPairs),
  virtualPatients: n(c.virtualPatients),
  assumptions: release.variance.assumptions.toFixed(2),
  overlap: release.variance.overlap.toFixed(2),
  findingsShare: release.variance.findings.toFixed(2),
  editsA: String(a.edits),
  editsB: String(b.edits),
  baseB: String(b.baseEdits),
  weakestA: a.weakestTest,
  weakestB: b.weakestTest,
  rankB: String(b.rank),
  editsX: String(x.edits),
  baseX: String(x.baseEdits),
  weakestX: x.weakestTest,
  rankX: String(x.rank),
  scoreA: a.composite.toFixed(4),
  scoreB: b.composite.toFixed(4),
  scoreX: x.composite.toFixed(4),
  pwScaleALow: fmt4(pwScale?.design_a_composite_at_low, '0.0604'),
  pwScaleAHigh: fmt4(pwScale?.design_a_composite_at_high, '0.2032'),
  pwScaleASwing: fmt4(pwScale?.design_a_composite_swing, '0.1428'),
  pwScaleBLow: fmt4(pwScale?.design_b_composite_at_low, '0.0390'),
  pwScaleBHigh: fmt4(pwScale?.design_b_composite_at_high, '0.1205'),
  pwScaleBSwing: fmt4(pwScale?.design_b_composite_swing, '0.0815'),
  xCompare: xa.sameTests && xa.lowerOverall
    ? 'It matches Design A on every test and sits a little lower overall, because the model charges a small manufacturing penalty for the extra base edit.'
    : 'Its test scores differ from Design A’s (see Table 3), and the model also charges a small manufacturing penalty for the extra base edit.',
};

/** Replaces every {{token}} in the specification. An unknown token is an error, so a typo cannot reach the site. */
export function fillTokens(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (m, key: string) => {
    if (!Object.hasOwn(specTokens, key)) throw new Error(`The specification uses ${m}, which is not in specTokens (src/data/specTokens.ts). Add it there.`);
    return specTokens[key];
  });
}
