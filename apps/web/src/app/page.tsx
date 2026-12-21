import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { Title } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  TRENDING_NOW,
  TRENDING_NOW_SOURCE,
  MOST_VIEWED_THIS_WEEK,
  MOST_VIEWED_SOURCE,
  normalizeTitleName,
  type ExternalTrendEntry,
} from "@/lib/externalTrends";
import { HOT_RIGHT_NOW, HOT_RIGHT_NOW_SOURCE } from "@/lib/hotRightNow";
import { MOST_PLAYED_ALL_TIME, MOST_PLAYED_SOURCE } from "@/lib/mostPlayed";
import { HOT_SLIDE_STAT, TRENDING_SLIDE_STAT, mostPlayedSlideStat } from "@/lib/heroSlides";
import type { HeroTitle } from "@/lib/hero";
import { HomeHero } from "@/components/HomeHero";
import { MOOD_CHIPS, DEFAULT_MOODS, findChip } from "@/lib/moodChips";
import { mergePlatformCounts } from "@/lib/platforms";
import { peekSessionId } from "@/lib/session";
import {
  getPersonalisedRecommendations,
  getSessionActivitySummary,
} from "@/lib/personalisation";
import { clearMyHistory } from "@/lib/actions";
import { MoodChipBar } from "@/components/MoodChipBar";
import { TitleRail } from "@/components/TitleRail";
import { SiteNav } from "@/components/SiteNav";
import { SearchBar } from "@/components/SearchBar";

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
  searchParams: Promise<{ mood?: string }>;
}

export default async function Home({ searchParams }: LandingPageProps) {
  const params = await searchParams;
  const activeValues = params.mood?.split(",").filter(Boolean) ?? [];
  const activeChips = activeValues.map(findChip).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const chipsToShow = activeChips.length ? activeChips : DEFAULT_MOODS;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      <SiteNav />

      <Suspense fallback={null}>
        <PublicHero />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <MostPlayedRail />
      </Suspense>

      <header className="mb-10">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.35em] text-[var(--text-muted)]">
          Veereel.tv — the cable guide for micro-drama
        </p>
        <h1 className="mb-4 max-w-2xl break-words font-[var(--font-display)] text-[2.5rem] font-semibold uppercase leading-none text-[var(--text)] sm:text-5xl sm:leading-none">
          What drama is this?
        </h1>
        <p className="mb-6 max-w-xl text-base leading-relaxed text-[var(--text-muted)]">
          Describe the plot you half-remember — a runaway bride, a secret billionaire, a revenge arc — and
          we&rsquo;ll match it against every title and synopsis in the guide.
        </p>
        <SearchBar />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/kilig"
            className="inline-block rounded-full bg-[var(--accent-marigold)] px-7 py-3.5 text-sm font-bold tracking-wide text-[var(--bg)] transition-transform hover:scale-105"
          >
            Open Kilig — find your next obsession →
          </Link>
          <Link
            href="/titles"
            className="text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            Browse all titles →
          </Link>
        </div>
      </header>

      <MoodChipBar />

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <PersonalisedRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <NewestRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <TrendingRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <MostViewedRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <HotRightNowRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <FandomTrendingRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        {chipsToShow.map((chip) => (
          <MoodRail key={chip.value} chip={chip} />
        ))}
      </Suspense>

      <Suspense fallback={null}>
        <HowItWorks />
      </Suspense>

      <footer className="mt-14 border-t border-[var(--border)] pt-8">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
          Veereel — the cable guide for vertical micro-drama
        </p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Footer">
          <Link href="/kilig" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Kilig
          </Link>
          <Link href="/titles" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Titles
          </Link>
          <Link href="/buzz" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Buzz
          </Link>
          <Link href="/curators" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Curators
          </Link>
          <Link href="/pitches" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Pitches
          </Link>
          <Link href="/pitch/new" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Pitch your story
          </Link>
          <Link href="/privacy" className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]">
            Privacy — what we remember
          </Link>
        </nav>
        <Suspense fallback={null}>
          <HistoryFooterNote />
        </Suspense>
      </footer>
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
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-muted)]">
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
  const titles = await titlesInChartOrder(TRENDING_NOW);
  if (titles.length === 0) return null;

  return <TitleRail eyebrow="Trending now" titles={titles} badge="Trending" note={TRENDING_NOW_SOURCE} />;
}

async function titlesInChartOrder(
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
function tagMap(entries: Array<{ name: string; tag?: string }>) {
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
function figureAsBadge(titles: Array<Title & { matchedOn?: string }>) {
  return titles.map((t) =>
    t.matchedOn ? { ...t, badge: t.matchedOn, matchedOn: undefined } : t,
  );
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
  const [trending, hot, mostPlayed] = await Promise.all([
    titlesInChartOrder(TRENDING_NOW),
    titlesInChartOrder(HOT_RIGHT_NOW),
    titlesInChartOrder(MOST_PLAYED_ALL_TIME, tagMap(MOST_PLAYED_ALL_TIME)),
  ]);
  const slides: HeroTitle[] = [];
  if (trending[0]) slides.push(toHeroTitle(trending[0], TRENDING_SLIDE_STAT));
  if (hot[0]) slides.push(toHeroTitle(hot[0], HOT_SLIDE_STAT));
  const topPlayed = mostPlayed[0];
  if (topPlayed?.matchedOn) slides.push(toHeroTitle(topPlayed, mostPlayedSlideStat(topPlayed.matchedOn)));
  if (slides.length === 0) return null;

  return <HomeHero titles={slides} ariaLabel="Featured on Veereel" />;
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

async function HowItWorks() {
  // Platform list is derived from the live catalogue, not hardcoded:
  // distinct Availability.platform values on active availability rows
  // for published titles, with a title count each. The seed contains
  // no platforms (they're created by partner accounts, not seeded),
  // and Availability.platform is a free string, not a Platform FK —
  // so the names render as plain text, never linked to
  // /platform/[slug], which would 404 for a name with no Platform row.
  // Empty catalogue renders no platform line at all.
  // Rows are merged case-insensitively (lib/platforms.ts): "goodShort"
  // and "GoodShort" are one platform, GoodShort, with summed counts.
  const platformRows = await prisma.availability.groupBy({
    by: ["platform"],
    where: { isActive: true, title: { isPublished: true, curatorDraft: false } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
  });
  const platforms = mergePlatformCounts(platformRows);

  return (
    <section className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-8 sm:px-8">
      <div className="mb-6 flex items-center gap-3">
        <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent-marigold)]" />
        <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--text)] sm:text-3xl">
          How Veereel works
        </h2>
      </div>
      <ol className="grid gap-6 sm:grid-cols-3">
        <li>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-[var(--accent-marigold)]">1 · Describe it</p>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Type the plot you half-remember into the search above — we match it against every title and synopsis
            in the guide.
          </p>
        </li>
        <li>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-[var(--accent-marigold)]">2 · Follow the guide</p>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Trending now, most viewed this week, what's hot right now, the most played of all time, the
            latest drops, and rails for whatever mood you&rsquo;re in — or open Kilig to browse the full
            discovery engine.
          </p>
        </li>
        <li>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-[var(--accent-marigold)]">3 · Watch where it streams</p>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Every title tells you which platform streams it, and links you straight out to watch there. Veereel
            is the guide, not the player.
          </p>
        </li>
      </ol>
      {platforms.length > 0 && (
        <div className="mt-8 border-t border-[var(--border)] pt-6">
          <h3 className="mb-3 font-[var(--font-display)] text-xl font-semibold uppercase leading-none tracking-wide text-[var(--text)]">
            In the guide — where to watch
          </h3>
          <ul className="flex flex-wrap gap-2">
            {platforms.map((p: { platform: string; count: number }) => (
              <li
                key={p.platform}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--text)]"
              >
                {p.platform}
                <span className="ml-2 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                  {p.count} title{p.count === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
