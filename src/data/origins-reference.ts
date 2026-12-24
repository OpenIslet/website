// These identifiers are public. Allocate a new number for a new comparison.
// Keep existing numbers with their observations, even when topics move.
export type Position = 'For' | 'Against' | 'Context' | 'Limit' | 'Untested';

// The client needs only the current round ID. A discussion of a prior
// assessment must never be attributed to a later round.
export function originsTarget(locator: string, round?: string): string | undefined {
  const assessment=/^ORIGINS-001 · (?:Overall assessment|Claim ([1-6]) · AI judgement) · ([a-zA-Z0-9][a-zA-Z0-9._-]{0,79})$/.exec(locator);
  if (assessment) {
    const host=globalThis as typeof globalThis & {
      document?:{getElementById(id:string):{dataset:{reviewRound?:string}} | null};
    };
    const current=round ?? host.document?.getElementById('step-assessments')?.dataset.reviewRound;
    if (current!==assessment[2]) return undefined;
    return assessment[1]?'ORIGINS-001-claim-'+assessment[1]+'-review':'ORIGINS-001-overall';
  }
  const claim=/^ORIGINS-001 · Claim ([1-6](?:\.[1-9]\d{0,3})?) · /.exec(locator);
  if (claim) return 'ORIGINS-001-claim-'+canonicalClaimId(claim[1]).replace('.','-');
  const evidence=/^ORIGINS-001 · E([1-6]\.[1-9]\d{0,3}[ab]) · /.exec(locator);
  if (evidence) return 'ORIGINS-001-finding-'+evidence[1].replace('.','-');
  const point=/^ORIGINS-001 · ([1-6])\.([1-9]\d{0,3}) (For|Against|Context|Limit|Untested) · /.exec(locator);
  if (point) return 'ORIGINS-001-point-'+point[1]+'-'+point[2]+'-'+point[3].toLowerCase();
  const step=/^ORIGINS-001 · Step ([1-6]) · /.exec(locator);
  if (step) return 'ORIGINS-001-step-'+step[1];
}

// Claim 6.6 and its methods moved to Step 2. Keep old discussion and method links valid.
export const canonicalClaimId = (id:string) => id==='6.6'?'2.23':id;
export const methodNumber = (step:number,index:number) =>
  step===6 && index>=2 ? index+2 : index+1;
