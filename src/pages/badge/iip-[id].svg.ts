// Static SVG pill badge endpoint for individual credited IIPs (/badge/iip-xxxx.svg).
// Strictly gated on PUBLIC_SHOW_BADGES === 'true'; returns no paths when disabled.
import type { APIRoute, GetStaticPaths } from 'astro';
import { contributors, showExamples } from '../../data/contributions';
import { badgeForOutcome, renderIipBadgeSvg, showBadges, type BadgeTier } from '../../data/badges';

interface IipBadgeProps {
  iipId: string;
  tier: BadgeTier;
}

export const getStaticPaths: GetStaticPaths = () => {
  if (!showBadges) return [];

  const paths: { params: { id: string }; props: IipBadgeProps }[] = [];
  const seen = new Set<string>();

  for (const contributor of contributors) {
    if (contributor.founding) continue;
    for (const item of contributor.contributions) {
      if (item.founding) continue;
      if (item.example && !showExamples) continue;
      const tier = badgeForOutcome(item.outcome);
      if (!tier) continue;
      const lower = item.id.toLowerCase();
      if (!lower.startsWith('iip-')) continue;
      const slug = lower.slice(4);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      paths.push({
        params: { id: slug },
        props: {
          iipId: item.id,
          tier,
        },
      });
    }
  }

  return paths;
};

export const GET: APIRoute = ({ props }) => {
  const { iipId, tier } = props as IipBadgeProps;
  const svg = renderIipBadgeSvg({ id: iipId, tier });
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
