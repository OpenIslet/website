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
  "evidenceVersion": "oi001-20261227-r4",
  "evidenceSha256": "f01b469585969bc780faec82b3a91d46d3c197a4705b50a9966852f5cc18b8ee",
  "roundSha256": "7a0856e919052c6005cfcf972179ede35152596ccd3d19ce295dcaf7bcc5ed0d",
  "impactSha256": "e2b83d45690e3ba7cf6bbb95f3319ef2e139c7635ff4ff128aa6ad91bf676d76",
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
