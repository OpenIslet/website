import { roundJson, impactBytes } from './origins-repro-records.ts';
// The website and the connector share this build-time selection. Only approved
// public round and impact records belong here. Never import private reviews,
// execution proofs, priority explanations, or a directory of runner output.
import { dossier, publications } from './origins-dossier.ts';
import { claims } from './origins-claims.ts';
import { claimNotes } from './origins-summaries.ts';
import { selectRound, type RoundRelease } from './origins-repro.ts';
import { projectEvidence, type EvidenceSource } from './origins-repro-evidence.ts';
import { selectImpact } from './origins-impact.ts';

export type ReviewDisplayRelease = RoundRelease & (
  | {mode:'pooled-with-impact';impactSha256:string;impactBytes:string}
  | {mode:'judgements-only'}
);

// Authorisation is explicit and separate from integrity. The supplied digests
// must be copied from the approved verification receipt, never calculated here.
const approvedRelease: ReviewDisplayRelease | null = {
  "mode": "pooled-with-impact",
  "release_authorized": true,
  "evidenceVersion": "reconciled-20261224-v3",
  "evidenceSha256": "3438e5f38cf27cd370dff2463c81500b95e0db9a291ce05dac39511b7c6d5b9c",
  "roundSha256": "97f28ac827764f11911f3954a76a06795a292eab911d34112612534b77281f24",
  "impactSha256": "2ff212abd49d0f7145c19b0cee1ebd6a1f200eade8bd783b419541efa28f7a66",
  roundJson, impactBytes,
};

export function selectDisplay(source:EvidenceSource, release:ReviewDisplayRelease|null) {
  if (!release?.release_authorized) return null;
  const round=selectRound(source,release);
  if (!round) return null;
  if (release.mode==='judgements-only') {
    if ('impactBytes' in release || 'impactSha256' in release) return null;
    return {round,impact:null,impactSha256:null};
  }
  if (release.mode!=='pooled-with-impact') return null;
  const {evidenceVersion,evidenceSha256,roundSha256,roundJson,impactSha256,impactBytes,release_authorized}=release;
  const impact=selectImpact(projectEvidence(source,evidenceVersion),roundJson,{
    release_authorized,evidenceSha256,roundSha256,impactSha256,impactBytes
  });
  // Suppress the entire paired release on mismatch, including in MCP replies.
  return impact ? {round,impact,impactSha256} : null;
}

const display=selectDisplay({dossier,publications,claims,claimNotes},approvedRelease);
export const activeRound=display?.round??null;
export const activeImpact=display?.impact??null;
export const activeImpactSha256=display?.impactSha256??null;
