// Static 1200x630 PNG share card endpoint for credited IIPs (/badge/card-iip-xxxx.png).
// Strictly gated on PUBLIC_SHOW_BADGES === 'true'; returns no paths when disabled.
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { contributors, outcomes, showExamples } from '../../data/contributions';
import { badgeForOutcome, renderIipCardSvg, showBadges, type BadgeTier } from '../../data/badges';

interface IipCardProps {
  iipId: string;
  tier: BadgeTier;
  handle: string;
  date: string | null;
  outcomeLabel: string | null;
  title: string;
}

export const getStaticPaths: GetStaticPaths = () => {
  if (!showBadges) return [];

  const paths: { params: { id: string }; props: IipCardProps }[] = [];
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
      const outcomeLabel =
        item.outcome && Object.hasOwn(outcomes, item.outcome.kind)
          ? outcomes[item.outcome.kind].label
          : null;
      paths.push({
        params: { id: slug },
        props: {
          iipId: item.id,
          tier,
          handle: item.contributor.handle,
          date: item.decided ?? item.date,
          outcomeLabel,
          title: item.title,
        },
      });
    }
  }

  return paths;
};

export const GET: APIRoute = async ({ props }) => {
  const { iipId, tier, handle, date, outcomeLabel, title } = props as IipCardProps;
  const svg = renderIipCardSvg({
    id: iipId,
    tier,
    handle,
    date,
    outcomeLabel,
    title,
  });
  const pngBuffer = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
