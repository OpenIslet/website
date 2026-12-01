// Thin typed wrapper around the Orphic x Cut-out Stage-0 badge kit (`./badgeKit/kit.js`).
import {
  TIERS,
  TIER_KEYS,
  badge,
  pill,
  card,
  lodFor,
  type BadgeLod,
  type BadgeOptions,
  type CardOptions,
  type PillOptions,
  type TierKey,
  type TierSpec,
} from './badgeKit/kit.js';

export type BadgeTier = TierKey;

export const BADGE_TIER_ORDER: readonly BadgeTier[] = TIER_KEYS;

export { TIERS, TIER_KEYS, badge, pill, card, lodFor };
export type { BadgeLod, BadgeOptions, CardOptions, PillOptions, TierKey, TierSpec };
