#!/usr/bin/env node
// Formats a ready-to-post GitHub closing comment for a reviewed IIP from src/data/contributions.json.
//
// Usage:
//   node scripts/format-iip-close-comment.mjs IIP-0002 [--skip-live-check]
//
// For credited IIPs, verifies HTTP 200 on https://openislet.org/badge/iip-xxxx.svg before
// outputting the Option-A Stage-0 badge summary, share card PNG link, and GitHub README Markdown
// snippet (pass --skip-live-check to bypass).
// For uncredited IIPs (later, not_taken_up, already_covered, or undecided), prints a clean
// closing comment with no badge section.

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DATA_PATH = join(ROOT, 'src', 'data', 'contributions.json');
const BADGE_ORIGIN = 'https://openislet.org';

const OUTCOMES = {
  changed_blueprint: { label: 'Changed the blueprint', credited: true, why: 'What it changed' },
  dead_end: { label: 'Ruled out a dead end', credited: true, why: 'What it changed' },
  evidence: { label: 'Added evidence', credited: true, why: 'What it changed' },
  open_question: { label: 'Raised an open question', credited: true, why: 'What it changed' },
  later: { label: 'Kept for later', credited: false, why: 'What it needs first' },
  not_taken_up: { label: 'Not taken up', credited: false, why: 'Why not' },
  already_covered: { label: 'Already covered', credited: false, why: 'Where it was already' },
};

const TIER_LABELS = {
  contributor: 'Islet-1 Contributor',
  signal: 'Signal',
  shield: 'Shield',
  catalyst: 'Catalyst',
};

const VALID_TIERS = new Set(Object.keys(TIER_LABELS));

export function badgeForOutcome(outcome) {
  if (!outcome) return null;
  const meta = Object.hasOwn(OUTCOMES, outcome.kind) ? OUTCOMES[outcome.kind] : null;
  if (!meta || !meta.credited) return null;
  if (outcome.key_change === true) return 'catalyst';
  if (typeof outcome.badge === 'string' && VALID_TIERS.has(outcome.badge)) return outcome.badge;
  if (outcome.kind === 'changed_blueprint') return 'shield';
  return 'signal';
}

export function isFounderContributor(items) {
  return items.some((item) => item.founding === true);
}

export function profileBadgeForContributor(items) {
  if (isFounderContributor(items)) return null;
  const counts = { contributor: 0, signal: 0, shield: 0, catalyst: 0 };
  let creditedCount = 0;
  let handle = '';

  for (const item of items) {
    if (item.founding) continue;
    const tier = badgeForOutcome(item.outcome);
    if (!tier) continue;
    if (!handle) handle = item.contributor.handle;
    counts[tier] += 1;
    creditedCount += 1;
  }

  if (creditedCount === 0) return null;

  const tier =
    counts.catalyst > 0
      ? 'catalyst'
      : counts.shield > 0
        ? 'shield'
        : counts.signal > 0
          ? 'signal'
          : 'contributor';

  return {
    stage: 'stage-0',
    hasContributorCrest: true,
    tier,
    creditedCount,
    counts,
    handle,
  };
}

export function tierBadgeUrl(tier) {
  return `${BADGE_ORIGIN}/badge/${encodeURIComponent(tier)}.svg`;
}

export function iipBadgeUrl(id) {
  return `${BADGE_ORIGIN}/badge/${encodeURIComponent(id.toLowerCase())}.svg`;
}

export function iipCardUrl(id) {
  return `${BADGE_ORIGIN}/badge/card-${encodeURIComponent(id.toLowerCase())}.png`;
}

export function profileBadgeUrl(handle) {
  return `${BADGE_ORIGIN}/badge/u/${encodeURIComponent(handle)}.svg`;
}

export function contributorProofUrl(handle) {
  return `${BADGE_ORIGIN}/contributions#${encodeURIComponent(handle)}`;
}

export function readmeEmbedMarkdown(handle, tier) {
  const label = TIER_LABELS[tier];
  return `[![OpenIslet Stage 0 · ${label}](${profileBadgeUrl(handle)})](${contributorProofUrl(handle)})`;
}

export function contributorCrestEmbedMarkdown(handle) {
  const label = TIER_LABELS.contributor;
  return `[![OpenIslet Stage 0 · ${label}](${tierBadgeUrl('contributor')})](${contributorProofUrl(handle)})`;
}

export function findContribution(records, idQuery) {
  const needle = idQuery.trim().toLowerCase();
  return records.find((rec) => typeof rec.id === 'string' && rec.id.toLowerCase() === needle) ?? null;
}

export async function verifyLiveBadgeUrl(url, fetchImpl = globalThis.fetch) {
  let response;
  try {
    response = await fetchImpl(url, { method: 'HEAD', redirect: 'follow' });
    if (response.status === 405 || response.status === 501) {
      response = await fetchImpl(url, { method: 'GET', redirect: 'follow' });
    }
  } catch (err) {
    throw new Error(`Live badge check failed for ${url}: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (response.status !== 200) {
    throw new Error(
      `Live badge check failed for ${url}: expected HTTP 200, got HTTP ${response.status} (pass --skip-live-check to bypass before deploy).`,
    );
  }
}

export function formatCloseComment(record, allRecords) {
  const handle = record.contributor?.handle ?? 'contributor';
  const iipId = record.id;
  const iipAnchorUrl = `${BADGE_ORIGIN}/contributions#${encodeURIComponent(iipId.toLowerCase())}`;
  const outcome = record.outcome ?? null;
  const outcomeMeta = outcome && Object.hasOwn(OUTCOMES, outcome.kind) ? OUTCOMES[outcome.kind] : null;
  const sameContributor = allRecords.filter((item) => item.contributor?.handle === handle);
  const founder = isFounderContributor(sameContributor);
  const iipTier = record.founding || founder ? null : badgeForOutcome(outcome);

  if (!iipTier) {
    const lines = [`Thank you @${handle} for submitting **${iipId}** (${record.title}).`, ''];
    if (outcomeMeta) {
      lines.push(`**Outcome:** ${outcomeMeta.label}`);
      lines.push(`**${outcomeMeta.why}:** ${outcome.note}`);
      if (outcome.same_as) {
        lines.push(`**First covered in:** ${outcome.same_as}`);
      }
    } else {
      lines.push('**Outcome:** Recorded on the public contributions board.');
    }
    lines.push('', `**Public record:** ${iipAnchorUrl}`);
    return `${lines.join('\n')}\n`;
  }

  const profile = profileBadgeForContributor(sameContributor);
  const iipTierLabel = TIER_LABELS[iipTier];
  const iipImgUrl = iipBadgeUrl(iipId);
  const cardImgUrl = iipCardUrl(iipId);
  const profileTier = profile?.tier ?? iipTier;
  const profileTierLabel = TIER_LABELS[profileTier];
  const creditedCount = profile?.creditedCount ?? 1;
  const proofUrl = contributorProofUrl(handle);
  const embed = readmeEmbedMarkdown(handle, profileTier);
  const crestEmbed = contributorCrestEmbedMarkdown(handle);

  const lines = [
    `Thank you @${handle} — **${iipId}** has been credited on the OpenIslet blueprint.`,
    '',
    `**Outcome:** ${outcomeMeta.label}`,
    `**${outcomeMeta.why}:** ${outcome.note}`,
    '',
    `![OpenIslet Stage 0 · ${iipTierLabel} — ${iipId}](${iipImgUrl})`,
    '',
    `**Stage 0 badge earned for ${iipId}:** Stage 0 · ${iipTierLabel}`,
    `**Stage 0 contributor crest:** ${TIER_LABELS.contributor} (shared green Stage-0 membership badge for every credited contributor)`,
    `**Your Stage 0 Peak Impact profile badge:** Stage 0 · ${profileTierLabel} (${creditedCount} credited)`,
    `**Share card (1200×630 PNG):** ${cardImgUrl}`,
    `**Permanent record:** ${proofUrl}`,
    '',
    'Add your live contributor badges to your GitHub profile README:',
    '```markdown',
    embed,
    crestEmbed,
    '```',
  ];

  return `${lines.join('\n')}\n`;
}

function parseArgs(argv) {
  let id = null;
  let skipLiveCheck = false;
  let dataPath = DEFAULT_DATA_PATH;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--skip-live-check') {
      skipLiveCheck = true;
    } else if (arg === '--data') {
      const next = argv[++i];
      if (!next) throw new Error('--data requires a file path.');
      dataPath = next;
    } else if (arg === '-h' || arg === '--help') {
      return { help: true };
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!id) {
      id = arg;
    } else {
      throw new Error(`Unexpected extra argument: ${arg}`);
    }
  }

  if (!id) {
    throw new Error('Missing IIP id. Usage: node scripts/format-iip-close-comment.mjs IIP-0002 [--skip-live-check]');
  }
  return { help: false, id, skipLiveCheck, dataPath };
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }

  if (parsed.help) {
    console.log('Usage: node scripts/format-iip-close-comment.mjs <IIP-ID> [--skip-live-check]');
    process.exit(0);
  }

  const records = JSON.parse(readFileSync(parsed.dataPath, 'utf8'));
  const record = findContribution(records, parsed.id);
  if (!record) {
    console.error(`IIP "${parsed.id}" not found in ${parsed.dataPath}.`);
    process.exit(1);
  }

  const sameContributor = records.filter((item) => item.contributor?.handle === record.contributor?.handle);
  const iipTier = record.founding || isFounderContributor(sameContributor) ? null : badgeForOutcome(record.outcome);
  if (iipTier && !parsed.skipLiveCheck) {
    try {
      await verifyLiveBadgeUrl(iipBadgeUrl(record.id));
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  }

  process.stdout.write(formatCloseComment(record, records));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
