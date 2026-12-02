// OpenIslet Stage-0 Contributor Badge rules, URLs, Markdown embeds, and SVG renderers.
//
// Option A (4-tier Orphic x Cut-out kit):
//   - Every credited Stage-0 contributor automatically earns the shared green `Islet-1 Contributor`
//     membership crest (`hasContributorCrest: true`, 0 painted cells).
//   - Each contributor also holds a single Peak Impact tier across credited non-founding IIPs
//     (`catalyst` > `shield` > `signal` > `contributor`), NEVER promoted by submission volume.
//   - Non-credited outcomes (`later`, `not_taken_up`, `already_covered`, null/undefined) NEVER
//     earn a badge, even if `key_change` or `badge` are accidentally set.

import {
  TIERS,
  TIER_KEYS,
  badge,
  card,
  pill,
  type BadgeLod,
  type BadgeTier,
} from './badgeArt';
import { outcomes, type Contribution, type Outcome } from './contributions';

export type BadgeStage = 'stage-0';
export type { BadgeTier } from './badgeArt';

/** Feature flag: enabled in live builds (`PUBLIC_SHOW_BADGES=true`), off in plain builds. */
export const showBadges = import.meta.env.PUBLIC_SHOW_BADGES === 'true';

export const BADGE_ORIGIN = 'https://openislet.org';
export const BADGE_STAGE: BadgeStage = 'stage-0';
export const BADGE_STAGE_LABEL = 'Stage 0';

const VALID_TIERS = new Set<string>(TIER_KEYS);

export function isBadgeTier(value: unknown): value is BadgeTier {
  return typeof value === 'string' && VALID_TIERS.has(value);
}

/**
 * Per-IIP Stage-0 badge tier for a reviewed outcome.
 *
 * Rules:
 * - Non-credited outcomes (`later`, `not_taken_up`, `already_covered`, or `null`/`undefined`) -> ALWAYS `null`,
 *   even if `key_change` or `badge` were accidentally set.
 * - Credited outcomes (`evidence`, `open_question`, `dead_end`, `changed_blueprint`):
 *   - `outcome.key_change === true` -> `'catalyst'`
 *   - explicit `outcome.badge` in `'contributor' | 'signal' | 'shield' | 'catalyst'` -> `outcome.badge`
 *   - default: `changed_blueprint` -> `'shield'`; `evidence`, `open_question`, `dead_end` -> `'signal'`.
 */
export function badgeForOutcome(outcome: Outcome | null | undefined): BadgeTier | null {
  if (!outcome) return null;
  const meta = Object.hasOwn(outcomes, outcome.kind) ? outcomes[outcome.kind] : null;
  if (!meta || !meta.credited) return null;

  if (outcome.key_change === true) return 'catalyst';
  if (isBadgeTier(outcome.badge)) return outcome.badge;
  if (outcome.kind === 'changed_blueprint') return 'shield';
  return 'signal';
}

export interface ProfileBadge {
  stage: BadgeStage;
  /** Option A: every credited Stage-0 contributor holds the shared green Islet-1 Contributor crest. */
  hasContributorCrest: true;
  /** Peak Impact tier across credited non-founding items (catalyst > shield > signal > contributor). */
  tier: BadgeTier;
  creditedCount: number;
  counts: Record<BadgeTier, number>;
  handle: string;
}

/**
 * Founders hold the Founder chip on the board and do not receive community contributor badges.
 */
export function isFounderContributor(items: readonly Contribution[]): boolean {
  return items.some((item) => item.founding === true);
}

/**
 * Per-contributor Stage-0 profile badge (Option A).
 *
 * Excludes founding maintainers, and filters to credited non-founding items with a non-null
 * `badgeForOutcome(item.outcome)`. Returns `null` if founder or if 0 credited items exist.
 * Every credited community contributor automatically earns `hasContributorCrest: true` plus
 * their Peak Impact tier (`catalyst` > `shield` > `signal` > `contributor`) — never promoted by volume.
 */
export function profileBadgeForContributor(items: readonly Contribution[]): ProfileBadge | null {
  if (isFounderContributor(items)) return null;

  const counts: Record<BadgeTier, number> = {
    contributor: 0,
    signal: 0,
    shield: 0,
    catalyst: 0,
  };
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

  const tier: BadgeTier =
    counts.catalyst > 0
      ? 'catalyst'
      : counts.shield > 0
        ? 'shield'
        : counts.signal > 0
          ? 'signal'
          : 'contributor';

  return {
    stage: BADGE_STAGE,
    hasContributorCrest: true,
    tier,
    creditedCount,
    counts,
    handle,
  };
}

export function tierBadgeUrl(tier: BadgeTier): string {
  return `${BADGE_ORIGIN}/badge/${encodeURIComponent(tier)}.svg`;
}

export function iipBadgeUrl(id: string): string {
  return `${BADGE_ORIGIN}/badge/${encodeURIComponent(id.toLowerCase())}.svg`;
}

export function iipCardUrl(id: string): string {
  return `${BADGE_ORIGIN}/badge/card-${encodeURIComponent(id.toLowerCase())}.png`;
}

export function profileBadgeUrl(handle: string): string {
  return `${BADGE_ORIGIN}/badge/u/${encodeURIComponent(handle)}.svg`;
}

export function contributorProofUrl(handle: string): string {
  return `${BADGE_ORIGIN}/contributions#${encodeURIComponent(handle)}`;
}

export function readmeEmbedMarkdown(handle: string, tier: BadgeTier): string {
  const label = TIERS[tier].name;
  return `[![OpenIslet Stage 0 · ${label}](${profileBadgeUrl(handle)})](${contributorProofUrl(handle)})`;
}

export function contributorCrestEmbedMarkdown(handle: string): string {
  const label = TIERS.contributor.name;
  return `[![OpenIslet Stage 0 · ${label}](${tierBadgeUrl('contributor')})](${contributorProofUrl(handle)})`;
}

/** Strict XML escaping for any dynamic text/attribute value inside generated SVGs. */
export function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatCardDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function renderTierBadgeSvg(
  tier: BadgeTier,
  opts: { size?: number; lod?: BadgeLod; iip?: string | null; uid?: string } = {},
): string {
  return badge({ tier, ...opts });
}

export function renderIipBadgeSvg(opts: {
  id: string;
  tier: BadgeTier;
  uid?: string;
}): string {
  return pill({
    tier: opts.tier,
    iip: opts.id.toUpperCase(),
    uid: opts.uid,
  });
}

export function renderProfileBadgeSvg(profile: {
  tier: BadgeTier;
  uid?: string;
}): string {
  return pill({
    tier: profile.tier,
    uid: profile.uid,
  });
}

export function renderIipCardSvg(opts: {
  id: string;
  tier: BadgeTier;
  handle: string;
  date?: string | null;
  outcomeLabel?: string | null;
  title?: string | null;
  url?: string | null;
  uid?: string;
}): string {
  const handle = opts.handle.startsWith('@') ? opts.handle : `@${opts.handle}`;
  return card({
    tier: opts.tier,
    handle,
    iip: opts.id.toUpperCase(),
    date: formatCardDate(opts.date),
    outcome: opts.outcomeLabel ?? null,
    title: opts.title ?? null,
    url: opts.url ?? 'openislet.org',
    uid: opts.uid,
  });
}
