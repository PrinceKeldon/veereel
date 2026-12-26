import type { Title } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeTitleName, type ExternalTrendEntry } from "@/lib/externalTrends";

/**
 * Chart matching, shared by the landing and /discover. Moved verbatim
 * from the landing page (src/app/page.tsx) when /discover grew its own
 * Hot Right Now rail and featured takeover — same matcher, same
 * honesty rules, one copy.
 *
 * Only titles that actually appeared on the chart are listed, in
 * chart rank order, matched to the live catalogue by normalised
 * name. No rank, view count or chart presence is invented, and a
 * rail is never padded with newest titles to fill it.
 */
export async function titlesInChartOrder(
  entries: Array<Pick<ExternalTrendEntry, "name" | "rank">>,
  // Optional per-title tag, keyed by normalised name — the verified
  // external figure for that card (e.g. "+3.9M views in 3 days",
  // "789M plays"). Attached as TitleCard's matchedOn line, the same
  // plumbing as the plot-search explanation; the Most Played and Hot
  // Right Now rails move it into the card's pill instead (see
  // figureAsBadge). A title with no entry in the map gets no tag: no
  // figure is ever invented, and a card with no verified number
  // shows no tag.
  tagByName?: Map<string, string>,
) {
  // Fetch the catalogue rows for the chart titles, then restore chart
  // order (Prisma's `in` filter doesn't guarantee it). A chart title
  // with no published catalogue row is dropped, never invented.
  const wanted = new Map(entries.map((e) => [normalizeTitleName(e.name), e.rank]));
  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: { isPublished: true, curatorDraft: false },
  });
  const matched = titles.filter((t) => wanted.has(normalizeTitleName(t.name)));
  matched.sort(
    (a, b) =>
      (wanted.get(normalizeTitleName(a.name)) ?? 999) - (wanted.get(normalizeTitleName(b.name)) ?? 999),
  );
  return matched.map((t): Title & { matchedOn?: string } => {
    const tag = tagByName?.get(normalizeTitleName(t.name));
    return tag ? { ...t, matchedOn: tag } : t;
  });
}

/** Per-title tag map from a data file's entries: normalised name → exact card label. */
export function tagMap(entries: Array<{ name: string; tag?: string }>) {
  return new Map(
    entries.filter((e): e is { name: string; tag: string } => e.tag != null).map((e) => [normalizeTitleName(e.name), e.tag]),
  );
}

/** Move each title's verified figure from the small matchedOn line
    into the card's pill, and drop the line: the Most Played and Hot
    Right Now rails carry their number in the tag itself, same pill
    styling, just the figure as the text. A title with no verified
    figure (The Heiress Strikes Back, +124M withheld — see
    hotRightNow.ts) gets no pill at all. */
export function figureAsBadge(titles: Array<Title & { matchedOn?: string }>) {
  return titles.map((t) =>
    t.matchedOn ? { ...t, badge: t.matchedOn, matchedOn: undefined } : t,
  );
}
