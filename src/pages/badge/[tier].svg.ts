// Static SVG badge endpoint for the four Stage-0 tier artworks (/badge/<tier>.svg).
// Strictly gated on PUBLIC_SHOW_BADGES === 'true'; returns no paths when disabled.
import type { APIRoute, GetStaticPaths } from 'astro';
import { TIER_KEYS, type BadgeTier } from '../../data/badgeArt';
import { renderTierBadgeSvg, showBadges } from '../../data/badges';

interface TierBadgeProps {
  tier: BadgeTier;
}

export const getStaticPaths: GetStaticPaths = () => {
  if (!showBadges) return [];

  return TIER_KEYS.map((tier) => ({
    params: { tier },
    props: { tier },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const { tier } = props as TierBadgeProps;
  const svg = renderTierBadgeSvg(tier);
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
