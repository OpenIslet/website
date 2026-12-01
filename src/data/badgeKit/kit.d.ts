export type TierKey = 'contributor' | 'signal' | 'shield' | 'catalyst';

export type BadgeLod = 'auto' | 'hi' | 'lo';

export interface TierPillColors {
  readonly bg: string;
  readonly line: string;
  readonly text: string;
  readonly word: string;
  readonly quiet: string;
}

export interface TierSpec {
  readonly name: string;
  readonly word: string;
  readonly painted: 0 | 1 | 2 | 3;
  readonly earns: string;
  readonly image: string;
  readonly ground: string;
  readonly accent: string;
  readonly pill: TierPillColors;
}

export interface BadgeOptions {
  tier?: TierKey;
  size?: number;
  lod?: BadgeLod;
  iip?: string | null;
  uid?: string;
}

export interface PillOptions {
  tier?: TierKey;
  iip?: string | null;
  uid?: string;
}

export interface CardOptions {
  tier?: TierKey;
  handle?: string;
  iip?: string | null;
  date?: string | null;
  outcome?: string | null;
  title?: string | null;
  url?: string | null;
  uid?: string;
}

export const TIERS: Readonly<Record<TierKey, TierSpec>>;
export const TIER_KEYS: readonly TierKey[];

export function lodFor(px: number): 'lo' | 'hi';
export function badge(opts?: BadgeOptions): string;
export function pill(opts?: PillOptions): string;
export function card(opts?: CardOptions): string;
