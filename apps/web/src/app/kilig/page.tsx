import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { MOOD_CHIPS, DEFAULT_MOODS, findChip } from "@/lib/moodChips";
import { HOT_RIGHT_NOW, HOT_RIGHT_NOW_SOURCE } from "@/lib/hotRightNow";
import { titlesInChartOrder, tagMap, figureAsBadge } from "@/lib/chartTitles";
import { MoodChipBar } from "@/components/MoodChipBar";
import { TitleRail } from "@/components/TitleRail";
import { CollectionsRail } from "@/components/CollectionsRail";
import { ContinueWatchingCard } from "@/components/ContinueWatchingCard";
import { FeaturedTakeover } from "@/components/FeaturedTakeover";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { TitleCard } from "@/components/TitleCard";
import { getHeroTitles } from "@/lib/hero";
import { getViewerSession } from "@/lib/my-kilig/session";
import { getViewerWatchStates } from "@/lib/my-kilig/viewer-data";

export const dynamic = "force-dynamic"; // trending/rails depend on live interaction data

interface HomePageProps {
  searchParams: Promise<{ mood?: string }>;
}

/**
 * The discovery homepage — new look: a poster-first hero strip
 * (the hero titles as swipeable poster cards, Kipenzi first — no
 * auto-rotating text takeover), the mood pills over a ranked
 * Trending rail, Continue Watching, a featured takeover, Hot Right
 * Now, then the collections, fandom, newest and mood rails. The
 * takeover breaks out of the max-w-6xl container to full viewport
 * width; everything else sits in the container.
 */
export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const activeValues = params.mood?.split(",").filter(Boolean) ?? [];
  const activeChips = activeValues.map(findChip).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const chipsToShow = activeChips.length ? activeChips : DEFAULT_MOODS;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 sm:pb-16">
      <SiteNav overlay />

      <Suspense fallback={null}>
        <HeroPosterStrip />
      </Suspense>

      <header className="mb-10">
        <h1 className="display h-display-section mb-7 max-w-4xl text-[var(--text)]">
          Drama for the in-between moments.
        </h1>
        <MoodChipBar basePath="/kilig" />
      </header>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading trending...</p>}>
        <TrendingRail />
      </Suspense>

      <Suspense fallback={null}>
        <ContinueWatchingRail />
      </Suspense>

      <Suspense fallback={null}>
        <FeaturedTakeoverSection />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <HotRightNowRail />
      </Suspense>

      <Suspense fallback={null}>
        <CollectionsRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <FandomTrendingRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <NewestRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        {chipsToShow.map((chip) => (
          <MoodRail key={chip.value} chip={chip} />
        ))}
      </Suspense>

      <SiteFooter />
    </main>
  );
}

async function HeroPosterStrip() {
  // Cards-and-image-first hero: the same hero titles (admin picks
  // or most-collected, Kipenzi first — see lib/hero.ts), shown as
  // poster cards you swipe through. No auto-rotation, no text-led
  // takeover, no stats row: the "90s per episode" and "0 boring
  // bits" claims are gone (episodes aren't all 90 seconds;
  // "boring" is subjective), and the catalogue count lives on the
  // homepage now, not on Kilig.
  const titles = await getHeroTitles();
  if (titles.length === 0) return null;
  return (
    <section className="mb-16 pt-24 sm:mb-20 sm:pt-28" aria-label="Featured titles">
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {titles.map((title) => (
          <TitleCard key={title.id} title={title} />
        ))}
      </div>
    </section>
  );
}

async function ContinueWatchingRail() {
  // My Kilig, on the discovery homepage: a signed-in viewer's
  // Continue Watching shelf sits above the public rails, so the
  // personal half is one glance away without changing what a
  // signed-out visitor sees at all. Renders nothing for anyone
  // without a live session, and nothing when the viewer isn't
  // mid-series on anything — an empty rail is a gap, not a
  // placeholder.
  const viewer = await getViewerSession();
  if (!viewer) return null;
  const watching = (await getViewerWatchStates(viewer.id)).filter((w) => w.status === "WATCHING");
  if (watching.length === 0) return null;

  return (
    <section className="mb-16 sm:mb-20">
      <div className="mb-6">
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

async function FeaturedTakeoverSection() {
  // The Hot Right Now #1 — the same chart the rail below reads, so
  // the takeover and the rail agree. Only a published catalogue
  // title, never padded; no featured title at all when the chart
  // has no published match.
  const titles = await titlesInChartOrder(HOT_RIGHT_NOW);
  if (titles.length === 0) return null;
  return <FeaturedTakeover title={titles[0]} />;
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

async function NewestRail() {
  // Trending needs real interaction volume and is empty pre-launch;
  // the mood rails depend on which chips happen to be selected and
  // can, in principle, come up empty for an unlucky combination. This
  // rail has neither dependency — as long as at least one title is
  // published, first-open never renders a blank page below the header.
  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: { isPublished: true, curatorDraft: false },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return <TitleRail eyebrow="New on Kilig" titles={titles} />;
}

async function TrendingRail() {
  // Trending must be real or absent — see ARCHITECTURE.md. This returns
  // an empty array gracefully pre-launch (no interaction volume yet),
  // and TitleRail already hides itself when given an empty list.
  //
  // MIN_CLICKS_FOR_TRENDING mirrors the same 5-sample floor used
  // everywhere else honesty-gated in this app (matching.ts's
  // MIN_SESSIONS_FOR_BEHAVIORAL_SIGNAL, actions.ts's
  // MIN_VOTES_FOR_SKIP_METER_DISPLAY) — found missing during an audit:
  // this query previously had no floor at all, so a single click-through
  // was enough to label a title "trending," which read as real signal
  // but wasn't distinguishable from noise or the admin's own testing.
  const MIN_CLICKS_FOR_TRENDING = 5;

  const since = new Date();
  since.setDate(since.getDate() - 7);

  const grouped = await prisma.userInteraction.groupBy({
    by: ["titleId"],
    where: { action: "clicked_out", createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    having: { id: { _count: { gte: MIN_CLICKS_FOR_TRENDING } } },
    take: 10,
  });

  if (grouped.length === 0) return null;

  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: { id: { in: grouped.map((g: { titleId: string }) => g.titleId) }, isPublished: true, curatorDraft: false },
  });
  // Preserve trending order (Prisma's `in` filter doesn't guarantee it).
  const ordered = grouped
    .map((g: { titleId: string }) => titles.find((t: { id: string }) => t.id === g.titleId))
    .filter((t): t is (typeof titles)[number] => t != null);

  return <TitleRail eyebrow="Trending right now" titles={ordered} badge="Trending" ranked />;
}

async function FandomTrendingRail() {
  // Deliberately a *separate* signal from TrendingRail above, not a
  // blend of the two — that rail measures view/click behavior
  // (clicked_out), this one measures reaction volume (reacted). They
  // answer different questions ("what are people actually watching"
  // vs. "what's getting an emotional reaction right now") and merging
  // them would quietly overwrite one honest signal with another. See
  // ARCHITECTURE.md's "Trending must be real or absent" principle —
  // same reasoning applies here: empty result renders nothing rather
  // than falling back to some other list to fill the section.
  //
  // 48h window, not 7 days like TrendingRail: reactions are a lower-
  // volume signal than clicks (one tap vs. every click-through), and
  // the whole point of "in the Fandom" is current buzz, not a title
  // that quietly accumulated reactions over a week. 48h gave enough
  // room for a slow news day without just re-showing TrendingRail's
  // week-old winners under a different label.
  // MIN_REACTIONS_FOR_TRENDING mirrors the same 5-sample floor as
  // TrendingRail above (and matching.ts/actions.ts elsewhere) — same
  // audit finding, same fix: this had no floor either.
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
