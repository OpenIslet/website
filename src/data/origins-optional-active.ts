import { roundJson, impactBytes } from './origins-optional-records.ts';
// The website and the connector share this build-time selection. Only approved
// public round and impact records belong here. Never import private reviews,
// execution proofs, priority explanations, or a directory of runner output.
import { dossier, publications } from './origins-dossier.ts';
import { claims } from './origins-claims.ts';
import { claimNotes } from './origins-summaries.ts';
import { selectRound, type RoundRelease } from './origins-optional.ts';
import { projectEvidence, type EvidenceSource } from './origins-repro-evidence.ts';
import { selectImpact } from './origins-optional-impact.ts';

export type OptionalDisplayRelease = RoundRelease & (
  | {mode:'pooled-with-impact';impactSha256:string;impactBytes:string}
  | {mode:'judgements-only'}
);

// Authorisation is explicit and separate from integrity. The supplied digests
// must be copied from the approved verification receipt, never calculated here.
const approvedRelease: OptionalDisplayRelease | null = {
  "mode": "pooled-with-impact",
  "release_authorized": true,
  "evidenceVersion": "reconciled-20261224-v3",
  "evidenceSha256": "3438e5f38cf27cd370dff2463c81500b95e0db9a291ce05dac39511b7c6d5b9c",
  "roundSha256": "222bedb62d7688b223a1cc10f8664be78f2ead90de35215754ca56ff6a2db555",
  "impactSha256": "184ad96cfce641e2a52154d47e2423f6241458fbb6770151201e03b2986bd05f",
  roundJson, impactBytes,
};

export function selectOptionalDisplay(source:EvidenceSource, release:OptionalDisplayRelease|null) {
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

const display=selectOptionalDisplay({dossier,publications,claims,claimNotes},approvedRelease);
export const optionalRound=display?.round??null;
export const optionalImpact=display?.impact??null;
export const optionalImpactSha256=display?.impactSha256??null;
