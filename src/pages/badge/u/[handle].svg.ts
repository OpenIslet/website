// Static SVG pill badge endpoint for credited contributor profiles (/badge/u/<handle>.svg).
// Strictly gated on PUBLIC_SHOW_BADGES === 'true'; returns no paths when disabled.
import type { APIRoute, GetStaticPaths } from 'astro';
import { contributors, showExamples } from '../../../data/contributions';
import {
  profileBadgeForContributor,
  renderProfileBadgeSvg,
  showBadges,
  type ProfileBadge,
} from '../../../data/badges';

interface ProfileBadgeProps {
  profile: ProfileBadge;
}

export const getStaticPaths: GetStaticPaths = () => {
  if (!showBadges) return [];

  const paths: { params: { handle: string }; props: ProfileBadgeProps }[] = [];

  for (const contributor of contributors) {
    if (contributor.founding) continue;
    if (contributor.example && !showExamples) continue;
    const eligible = contributor.contributions.filter((item) => !item.example || showExamples);
    const profile = profileBadgeForContributor(eligible);
    if (!profile) continue;
    paths.push({
      params: { handle: contributor.handle },
      props: { profile },
    });
  }

  return paths;
};

export const GET: APIRoute = ({ props }) => {
  const { profile } = props as ProfileBadgeProps;
  const svg = renderProfileBadgeSvg({ tier: profile.tier });
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
