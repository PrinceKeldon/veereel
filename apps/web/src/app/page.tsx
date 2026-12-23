import type { Metadata } from "next";
import { Suspense } from "react";
import type { Title } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  TRENDING_NOW,
  TRENDING_NOW_SOURCE,
  MOST_VIEWED_THIS_WEEK,
  MOST_VIEWED_SOURCE,
} from "@/lib/externalTrends";
import { titlesInChartOrder, tagMap, figureAsBadge } from "@/lib/chartTitles";
import { HOT_RIGHT_NOW, HOT_RIGHT_NOW_SOURCE } from "@/lib/hotRightNow";
import { MOST_PLAYED_ALL_TIME, MOST_PLAYED_SOURCE } from "@/lib/mostPlayed";
import { HOT_SLIDE_STAT, TRENDING_SLIDE_STAT, mostPlayedSlideStat } from "@/lib/heroSlides";
import type { HeroTitle } from "@/lib/hero";
import { HomeHero } from "@/components/HomeHero";
import { MOOD_CHIPS, DEFAULT_MOODS, findChip } from "@/lib/moodChips";
import { mergePlatformCounts } from "@/lib/platforms";
import { PlatformsStrip } from "@/components/PlatformsStrip";
import { peekSessionId } from "@/lib/session";
import {
  getPersonalisedRecommendations,
  getSessionActivitySummary,
} from "@/lib/personalisation";
import { clearMyHistory } from "@/lib/actions";
import { getViewerSession } from "@/lib/my-kilig/session";
import { getViewerWatchStates } from "@/lib/my-kilig/viewer-data";
import { MoodChipBar } from "@/components/MoodChipBar";
import { MoodMarquee } from "@/components/MoodMarquee";
import { TitleRail } from "@/components/TitleRail";
import { ContinueWatchingCard } from "@/components/ContinueWatchingCard";
import { FeaturedTakeover } from "@/components/FeaturedTakeover";
import { HomeMyKiligSection, type HomeKiligTab } from "@/components/HomeMyKiligSection";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic"; // rails depend on live interaction data

export const metadata: Metadata = {
  // Absolute title: the root layout's "%s · Kilig" template must not
  // brand the Veereel landing as a Kilig page — this is the cable
  // guide, Kilig is the discovery engine one tap away.
  title: { absolute: "Veereel — the cable guide for vertical micro-drama" },
  description:
    "What drama is this? Describe the plot you half-remember and find the vertical micro-drama — revenge arcs, secret billionaires, fake marriages — plus what's trending now, most viewed this week, what's hot right now, the most played of all time, and the latest drops.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Veereel — the cable guide for vertical micro-drama",
    description:
      "What drama is this? Describe the plot and find the vertical micro-drama — plus what's trending now, most viewed this week, what's hot right now, the most played of all time, and the latest drops.",
    url: "/",
    siteName: "Veereel",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

interface LandingPageProps {
  searchParams: Promise<{ mood?: string; kiligTab?: string }>;
}

/**
 * The homepage — the approved new-look mockup's order, exactly:
 * rotating chart hero (with the Kipenzi-style treatment and
 * crossfade on every slide) → mood marquee → Trending Now (heading,
 * small mood pills, ranked rail) → Keep Going → Featured takeover
 * → My Kilig (light paper, tabs + curator feed + curators list) →
 * the rest of the rails (most played, most viewed, hot right now,
 * latest drops, fandom, picked for you, mood rails) → footer.
 * The "What drama is this?" search lives in the nav search box (as
 * in the mockup) and on /kilig — no search header block here. No
 * How It Works block — but its "Where to watch" platforms list is
 * kept, as the folding floating-glass strip above the footer.
 */
export default async function Home({ searchParams }: LandingPageProps) {
  const params = await searchParams;
  const activeValues = params.mood?.split(",").filter(Boolean) ?? [];
  const activeChips = activeValues.map(findChip).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const chipsToShow = activeChips.length ? activeChips : DEFAULT_MOODS;
  const kiligTab: HomeKiligTab =
    params.kiligTab === "diary" || params.kiligTab === "shelves" ? params.kiligTab : "curators";
  const preservedQs = activeValues.length ? `mood=${activeValues.join(",")}` : "";

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <SiteNav overlay />

      <Suspense fallback={null}>
        <PublicHero />
      </Suspense>

      <div className="mb-16 w-screen max-w-none sm:mb-20" style={{ marginLeft: "calc(50% - 50vw)" }}>
        <MoodMarquee basePath="/" />
      </div>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading trending...</p>}>
        <TrendingRail />
      </Suspense>

      <Suspense fallback={null}>
        <ContinueWatchingRail />
      </Suspense>

      <Suspense fallback={null}>
        <FeaturedTakeoverSection />
      </Suspense>

      <Suspense fallback={null}>
        <HomeMyKiligSection tab={kiligTab} preservedQs={preservedQs} />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <MostPlayedRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <MostViewedRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <HotRightNowRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <NewestRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <FandomTrendingRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <PersonalisedRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        {chipsToShow.map((chip) => (
          <MoodRail key={chip.value} chip={chip} />
        ))}
      </Suspense>

      <Suspense fallback={null}>
        <PlatformsStripSection />
      </Suspense>

      <SiteFooter>
        <Suspense fallback={null}>
          <HistoryFooterNote />
        </Suspense>
      </SiteFooter>
    </main>
  );
}

async function HistoryFooterNote() {
  // Only renders for visitors who actually have history — a new
  // visitor gets no "clear your history" prompt for history that
  // doesn't exist. peekSessionId() never writes a cookie, so this is
  // safe during render.
  const sessionId = await peekSessionId();
  if (!sessionId) return null;
  const summary = await getSessionActivitySummary(sessionId);
  if (!summary || (summary.likedTitles === 0 && summary.viewedTitles === 0)) return null;

  const parts = [];
  if (summary.likedTitles > 0)
    parts.push(`you reacted to ${summary.likedTitles} ${summary.likedTitles === 1 ? "title" : "titles"}`);
  if (summary.viewedTitles > 0)
    parts.push(`viewed ${summary.viewedTitles}`);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-[var(--text-muted)]">
      <span>
        Picked for you is shaped by your visits here — {parts.join(", ")} — and stays on this device.
      </span>
      <form action={clearMyHistory}>
        <button
          type="submit"
          className="underline underline-offset-2 transition-colors hover:text-[var(--text)]"
        >
          Clear my history
        </button>
      </form>
    </div>
  );
}

async function PersonalisedRail() {
  // Light personalisation (lib/personalisation.ts): recommendations
  // from this anonymous session's own logged interactions only.
  // peekSessionId() never creates a session — a visitor with no
  // cookie yet gets no rail and no cookie set as a side effect of
  // looking. No history, or too little to be honest about, returns
  // [] and the rail renders nothing: a new visitor sees exactly the
  // normal rails below.
  const sessionId = await peekSessionId();
  const recs = await getPersonalisedRecommendations(sessionId, 8);
  if (recs.length === 0) return null;

  const top = recs[0];
  return (
    <>
      <TitleRail
        eyebrow="Picked for you"
        titles={recs.map((r) => ({ ...r.title, matchScore: r.matchScore, matchedOn: r.matchedOn }))}
        note={`Because you ${top.seedVerb} “${top.seedTitle}” — more with the same tropes, cast and mood. Your activity stays on this device; see Privacy below to clear it.`}
      />
    </>
  );
}

async function newestPublished(take = 10) {
  return prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: { isPublished: true, curatorDraft: false },
    orderBy: { createdAt: "desc" },
    take,
  });
}

async function TrendingRail() {
  // Public external chart, NOT Veereel's own clicks (there is no
  // traffic yet to measure): the Vertical 52 top 10, 17 Dec 2026
  // (verticalcharts.com) — see lib/externalTrends.ts. Only titles
  // that actually appeared on that chart are listed, in chart rank
  // order, matched to the live catalogue by normalised name. No
  // rank, view count or chart presence is invented, and the rail is
  // never padded with newest titles to fill it.
  //
  // Mockup order: heading → small mood pills → ranked rail with the
  // huge rank number overlays. The pills stay visible even when the
  // chart itself is empty, so the filter never vanishes.
  const titles = await titlesInChartOrder(TRENDING_NOW);
  if (titles.length === 0) {
    return (
      <section className="mb-16 sm:mb-20">
        <MoodChipBar />
      </section>
    );
  }

  return (
    <TitleRail
      eyebrow="Trending now"
      titles={titles}
      badge="Trending"
      note={TRENDING_NOW_SOURCE}
      ranked
      belowHeading={<MoodChipBar />}
    />
  );
}

async function ContinueWatchingRail() {
  // My Kilig, on the homepage: a signed-in viewer's Continue
  // Watching shelf sits in the mockup's Keep Going position.
  // Renders nothing for anyone without a live session, and nothing
  // when the viewer isn't mid-series on anything — an empty rail is
  // a gap, not a placeholder. Same pattern as /kilig.
  const viewer = await getViewerSession();
  if (!viewer) return null;
  const watching = (await getViewerWatchStates(viewer.id)).filter((w) => w.status === "WATCHING");
  if (watching.length === 0) return null;

  return (
    <section className="mb-16 sm:mb-20">
      <div className="mb-6">
        <p className="label mb-3 flex items-center gap-2 text-[var(--accent)]">
          <span aria-hidden="true">✳</span>
          <span>Continue watching</span>
        </p>
        <h2 className="display h-display-section text-[var(--text)]">
          Keep going<span className="text-[var(--accent)]">*</span>
        </h2>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {watching.map((entry) => (
          <ContinueWatchingCard key={entry.title.id} title={entry.title} currentEpisode={entry.currentEpisode} />
        ))}
      </div>
    </section>
  );
}

const FEATURED_SELECT = {
  id: true,
  name: true,
  synopsis: true,
  coverImageUrl: true,
  episodeCount: true,
  moodTags: true,
  tropeTags: true,
} as const;

async function FeaturedTakeoverSection() {
  // The mockup's featured title, by name — The Missing Master Chef
  // (65 episodes, settled from NetShort's own page). Never padded,
  // never swapped for another title while the row exists. Falls back
  // to a name-contains match, then to the Hot Right Now #1 (the
  // /kilig takeover's pick), only if the row itself is missing.
  const masterChef =
    (await prisma.title.findFirst({
      where: { name: "The Missing Master Chef", isPublished: true, curatorDraft: false },
      select: FEATURED_SELECT,
    })) ??
    (await prisma.title.findFirst({
      where: {
        name: { contains: "Missing Master Chef", mode: "insensitive" },
        isPublished: true,
        curatorDraft: false,
      },
      select: FEATURED_SELECT,
    }));
  if (masterChef) return <FeaturedTakeover title={masterChef} />;

  const titles = await titlesInChartOrder(HOT_RIGHT_NOW);
  if (titles.length === 0) return null;
  return <FeaturedTakeover title={titles[0]} />;
}

async function MostPlayedRail() {
  // The five highest total plays, all from ONE consistent as-of
  // source (dramacatalog.com snapshot, 19 Dec 2026 — see
  // lib/mostPlayed.ts). Only published catalogue titles are shown;
  // the matcher drops anything that isn't, never padded.
  const titles = figureAsBadge(await titlesInChartOrder(MOST_PLAYED_ALL_TIME, tagMap(MOST_PLAYED_ALL_TIME)));
  if (titles.length === 0) return null;

  return <TitleRail eyebrow="Most played of all time" titles={titles} note={MOST_PLAYED_SOURCE} />;
}

/** Narrow a full catalogue row to the fields the hero renders. */
function toHeroTitle(t: Title, statLine: string): HeroTitle {
  return {
    id: t.id,
    name: t.name,
    synopsis: t.synopsis,
    language: t.language,
    moodTags: t.moodTags,
    tropeTags: t.tropeTags,
    coverImageUrl: t.coverImageUrl,
    episodeCount: t.episodeCount,
    pacing: t.pacing,
    statLine,
  };
}

async function PublicHero() {
  // Chart-driven hero: the highest-ranked published title from each
  // of the landing's three external charts — #1 Trending Now
  // (Vertical 52), #1 Hot right now (3-day velocity), #1 Most played
  // of all time. Never a static pick: the slides follow the chart
  // data files, so they refresh whenever the daily discovery watch
  // refreshes the charts. Taking [0] of the rank-ordered matches
  // gives the next highest published title if a #1 is a draft or
  // missing — nothing is ever added to the catalogue for this. A
  // chart with no published title at all simply contributes no slide.
  // Kipenzi, Inc. rides as one of the rotating slides via
  // getHeroTitles' Kipenzi-first rule on /kilig; here the slides are
  // the chart #1s, and every slide gets the same bold Kipenzi-style
  // treatment (huge title, hook, chips, stats row, crossfade).
  const [trending, hot, mostPlayed, catalogueCount] = await Promise.all([
    titlesInChartOrder(TRENDING_NOW),
    titlesInChartOrder(HOT_RIGHT_NOW),
    titlesInChartOrder(MOST_PLAYED_ALL_TIME, tagMap(MOST_PLAYED_ALL_TIME)),
    prisma.title.count({ where: { isPublished: true, curatorDraft: false } }),
  ]);
  const slides: HeroTitle[] = [];
  if (trending[0]) slides.push(toHeroTitle(trending[0], TRENDING_SLIDE_STAT));
  if (hot[0]) slides.push(toHeroTitle(hot[0], HOT_SLIDE_STAT));
  const topPlayed = mostPlayed[0];
  if (topPlayed?.matchedOn) slides.push(toHeroTitle(topPlayed, mostPlayedSlideStat(topPlayed.matchedOn)));
  if (slides.length === 0) return null;

  return <HomeHero titles={slides} ariaLabel="Featured on Veereel" catalogueCount={catalogueCount} />;
}

async function HotRightNowRail() {
  // Views gained in the last 3 days, from Vertical Dramas Official's
  // public live ranking (see lib/hotRightNow.ts) — external data
  // only, never Veereel's own views. Only published catalogue titles
  // are shown, in the source's own order, never padded. The #1
  // title's figure was withheld as anomalous (see hotRightNow.ts),
  // so it renders with no tag.
  const titles = figureAsBadge(await titlesInChartOrder(HOT_RIGHT_NOW, tagMap(HOT_RIGHT_NOW)));
  if (titles.length === 0) return null;

  return <TitleRail eyebrow="Hot right now" titles={titles} note={HOT_RIGHT_NOW_SOURCE} />;
}

async function MostViewedRail() {
  // Public external chart, NOT Veereel's own views: Owl & Co Vertical
  // Index via The Hollywood Reporter, week 7–13 Dec 2026 (weekly
  // views across all paid platforms) — see lib/externalTrends.ts.
  // Only the 9 chart titles that are actually in the live catalogue
  // are listed, in chart rank order. Chart #6 is a Veereel DRAFT
  // only and is excluded — the rail shows 9 real matches, never padded.
  const titles = await titlesInChartOrder(MOST_VIEWED_THIS_WEEK);
  if (titles.length === 0) return null;

  return <TitleRail eyebrow="Most viewed this week" titles={titles} note={MOST_VIEWED_SOURCE} />;
}

async function FandomTrendingRail() {
  // Same query as Kilig's FandomTrendingRail: reaction volume
  // (reacted), 48h window, 5-reaction floor — the "what's getting an
  // emotional reaction right now" signal, distinct from both clicks
  // and views above. Empty renders nothing.
  const MIN_REACTIONS_FOR_TRENDING = 5;

  const since = new Date();
  since.setHours(since.getHours() - 48);

  const grouped = await prisma.userInteraction.groupBy({
    by: ["titleId"],
    where: { action: "reacted", createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    having: { id: { _count: { gte: MIN_REACTIONS_FOR_TRENDING } } },
    take: 10,
  });

  if (grouped.length === 0) return null;

  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: { id: { in: grouped.map((g: { titleId: string }) => g.titleId) }, isPublished: true, curatorDraft: false },
  });
  const ordered = grouped
    .map((g: { titleId: string }) => titles.find((t: { id: string }) => t.id === g.titleId))
    .filter((t): t is (typeof titles)[number] => t != null);

  return <TitleRail eyebrow="Trending in the Fandom · reactions, last 48h" titles={ordered} badge="In the Fandom" />;
}

async function NewestRail() {
  // Same query as Kilig's NewestRail: latest published titles. This
  // is the rail that guarantees first-open never renders a blank page
  // below the header — it needs no interaction volume at all.
  const titles = await newestPublished();

  return <TitleRail eyebrow="Latest drops" titles={titles} />;
}

async function MoodRail({ chip }: { chip: (typeof MOOD_CHIPS)[number] }) {
  const where =
    chip.type === "mood"
      ? { moodTags: { has: chip.value }, isPublished: true, curatorDraft: false }
      : { tropeTags: { has: chip.value }, isPublished: true, curatorDraft: false };

  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where,
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return <TitleRail eyebrow={`Because you want ${chip.label.toLowerCase()}`} titles={titles} />;
}

async function PlatformsStripSection() {
  // The "Where to watch" platforms list, kept from the old How It
  // Works block: distinct Availability.platform values on active
  // availability rows for published titles, with a title count each.
  // Rows are merged case-insensitively (lib/platforms.ts): "goodShort"
  // and "GoodShort" are one platform, GoodShort, with summed counts.
  // Platform names render as plain text, never linked to
  // /platform/[slug], which would 404 for a name with no Platform row.
  // Empty catalogue renders nothing at all.
  const platformRows = await prisma.availability.groupBy({
    by: ["platform"],
    where: { isActive: true, title: { isPublished: true, curatorDraft: false } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
  });
  const platforms = mergePlatformCounts(platformRows);
  if (platforms.length === 0) return null;

  return <PlatformsStrip platforms={platforms} />;
}
