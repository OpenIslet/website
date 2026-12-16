// Small pieces of wording shared by the tools, so a finding reads the same wherever it appears.
import type { Direction } from './types';
import { clip } from './text';
import { FIGURE_WARNING } from './outcome-view.mjs';

export const resultWords: Record<Direction, string> = {
  protective: 'improved the outcome',
  deleterious: 'impaired the outcome',
  null: 'no clear difference',
  mixed: 'mixed or context-dependent',
  unknown: 'direction unknown or unresolvable',
  descriptive: 'descriptive only',
  neutral: 'no clear difference',
};

export interface Renderable {
  evidence_use?: 'descriptive_only';
  ranking?: false;
  pooling?: false;
  what_was_changed: string;
  direction: Direction;
  tests: string[];
  area: string;
  quote: string | null;
  quote_withheld?: boolean;
  requires_figure_digitization?: boolean;
  outcome_truncated?: boolean;
  summary_fallback?: boolean;
}

export interface StudyIdLike {
  pmid: string;
  id_type?: string | null;
  id_value?: string | null;
  url?: string | null;
}

/** Formats any CEG study identifier and link label accurately by scheme (PMID, DOI, NCT, DailyMed SPL, Patent, or URL). */
export function formatStudyId(s: StudyIdLike): { scheme: string; label: string; linkLabel: string } {
  const rawType = String(s.id_type ?? '').trim().toUpperCase();
  const idVal = String(s.id_value ?? s.pmid ?? '').trim();
  const url = String(s.url ?? '');

  if (rawType === 'PMID' || (!rawType && /^\d+$/.test(idVal))) {
    return { scheme: 'PMID', label: `PMID ${idVal}`, linkLabel: 'PubMed' };
  }
  if (rawType === 'NCT' || /^NCT\d+$/i.test(idVal)) {
    return { scheme: 'NCT', label: idVal.toUpperCase(), linkLabel: 'ClinicalTrials.gov' };
  }
  if (rawType === 'DOI' || /^10\.\d{4,9}\//.test(idVal)) {
    return { scheme: 'DOI', label: `DOI ${idVal}`, linkLabel: 'DOI' };
  }
  if (rawType.includes('SPL') || url.includes('dailymed.nlm.nih.gov')) {
    return { scheme: 'SPL', label: `DailyMed SPL ${idVal}`, linkLabel: 'DailyMed' };
  }
  if (rawType.includes('PATENT') || /^(?:US|EP|WO)\s*\d/i.test(idVal)) {
    return { scheme: 'PATENT', label: `Patent ${idVal}`, linkLabel: 'Patent' };
  }
  if (rawType === 'URL' || /^https?:\/\//i.test(idVal)) {
    let linkLabel = 'Source';
    try {
      const host = new URL(url || idVal).hostname.toLowerCase();
      if (host.endsWith('fda.gov')) linkLabel = 'FDA';
      else if (host.endsWith('federalregister.gov')) linkLabel = 'Federal Register';
      else if (host.endsWith('clinicaltrials.gov')) linkLabel = 'ClinicalTrials.gov';
      else if (host.endsWith('doi.org')) linkLabel = 'DOI';
      else if (host.endsWith('pubmed.ncbi.nlm.nih.gov')) linkLabel = 'PubMed';
    } catch { /* ignore */ }
    return { scheme: 'URL', label: s.pmid, linkLabel };
  }
  return { scheme: rawType || 'CEG', label: s.pmid, linkLabel: 'Source' };
}

/** One finding as one line: what was changed, what happened, which test, and the exact sentence where it may be shown. */
export function findingLine(f: Renderable, sourceLabel?: string): string {
  const warning = f.requires_figure_digitization ? ' ' + FIGURE_WARNING : '';
  const caveat = f.outcome_truncated ? ' Outcome truncated. Check the full study.' : '';
  const result = f.evidence_use === 'descriptive_only' ? 'descriptive only, excluded from scoring' : f.summary_fallback ? 'summary only, verify at source' : resultWords[f.direction];
  const tests = f.tests.length ? ` · Test ${f.tests.join(', ')}` : '';
  const where = sourceLabel ? ` on ${sourceLabel}` : ' at the primary source';
  const tail = f.quote
    ? ` “${f.quote}”`
    : f.quote_withheld === false
      ? ` (Citation only — no abstract indexed${sourceLabel ? ` in ${sourceLabel}` : ''}.)`
      : ` (The paper's wording is withheld: see the record${where}.)`;
  return `*${clip(f.what_was_changed, 150)}* → **${result}**${tests} · ${f.area}.${warning}${caveat}${tail}`;
}
