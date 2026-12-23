// These identifiers are public. Allocate a new number for a new comparison.
// Keep existing numbers with their observations, even when topics move.
export type Position = 'For' | 'Against' | 'Context' | 'Limit' | 'Untested';

export function originsTarget(locator: string): string | undefined {
  const claim=/^ORIGINS-001 · Claim ([1-6](?:\.[1-9]\d{0,3})?) · /.exec(locator);
  if (claim) return 'ORIGINS-001-claim-'+claim[1].replace('.','-');
  const evidence=/^ORIGINS-001 · E([1-6]\.[1-9]\d{0,3}[ab]) · /.exec(locator);
  if (evidence) return 'ORIGINS-001-finding-'+evidence[1].replace('.','-');
  const point=/^ORIGINS-001 · ([1-6])\.([1-9]\d{0,3}) (For|Against|Context|Limit|Untested) · /.exec(locator);
  if (point) return 'ORIGINS-001-point-'+point[1]+'-'+point[2]+'-'+point[3].toLowerCase();
  const step=/^ORIGINS-001 · Step ([1-6]) · /.exec(locator);
  if (step) return 'ORIGINS-001-step-'+step[1];
}
