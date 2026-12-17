import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { MOOD_CHIPS, DEFAULT_MOODS, findChip } from "@/lib/moodChips";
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
    "What drama is this? Describe the plot you half-remember and find the vertical micro-drama — revenge arcs, secret billionaires, fake marriages — plus what's trending now, most viewed this week, and the latest drops.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Veereel — the cable guide for vertical micro-drama",
    description:
      "What drama is this? Describe the plot and find the vertical micro-drama — plus what's trending now, most viewed this week, and the latest drops.",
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

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading trending...</p>}>
        <TrendingRail />
      </Suspense>

      <Suspense fallback={<p className="text-[var(--text-muted)]">Loading...</p>}>
        <MostViewedRail />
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
        </nav>
      </footer>
    </main>
  );
}

async function TrendingRail() {
  // Same query as Kilig's TrendingRail (kilig/page.tsx): real
  // click-throughs to watch (clicked_out), last 7 days, 5-click floor
  // — see ARCHITECTURE.md, "Trending must be real or absent". Empty
  // pre-launch renders nothing; TitleRail also hides on empty lists.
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
    where: { id: { in: grouped.map((g: { titleId: string }) => g.titleId) }, isPublished: true, curatorDraft: false },
  });
  // Preserve trending order (Prisma's `in` filter doesn't guarantee it).
  const ordered = grouped
    .map((g: { titleId: string }) => titles.find((t: { id: string }) => t.id === g.titleId))
    .filter((t): t is (typeof titles)[number] => t != null);

  return <TitleRail eyebrow="Trending now" titles={ordered} badge="Trending" />;
}

async function MostViewedRail() {
  // A genuinely different signal from TrendingRail above, not a
  // relabel of it: this counts title-detail views (viewed_detail,
  // logged by ViewLogger on every title page), while TrendingRail
  // counts click-throughs out to watch. Different questions — "what
  // are people opening and reading about" vs. "what are people
  // clicking out to watch" — so they get different rails with the
  // same 7-day window and the same 5-sample honesty floor. Empty
  // pre-launch renders nothing.
  const MIN_VIEWS_FOR_MOST_VIEWED = 5;

  const since = new Date();
  since.setDate(since.getDate() - 7);

  const grouped = await prisma.userInteraction.groupBy({
    by: ["titleId"],
    where: { action: "viewed_detail", createdAt: { gte: since } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    having: { id: { _count: { gte: MIN_VIEWS_FOR_MOST_VIEWED } } },
    take: 10,
  });

  if (grouped.length === 0) return null;

  const titles = await prisma.title.findMany({
    where: { id: { in: grouped.map((g: { titleId: string }) => g.titleId) }, isPublished: true, curatorDraft: false },
  });
  const ordered = grouped
    .map((g: { titleId: string }) => titles.find((t: { id: string }) => t.id === g.titleId))
    .filter((t): t is (typeof titles)[number] => t != null);

  return <TitleRail eyebrow="Most viewed this week" titles={ordered} />;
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
  const titles = await prisma.title.findMany({
    where: { isPublished: true, curatorDraft: false },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return <TitleRail eyebrow="Latest drops" titles={titles} />;
}

async function MoodRail({ chip }: { chip: (typeof MOOD_CHIPS)[number] }) {
  const where =
    chip.type === "mood"
      ? { moodTags: { has: chip.value }, isPublished: true, curatorDraft: false }
      : { tropeTags: { has: chip.value }, isPublished: true, curatorDraft: false };

  const titles = await prisma.title.findMany({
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
  const platforms = await prisma.availability.groupBy({
    by: ["platform"],
    where: { isActive: true, title: { isPublished: true, curatorDraft: false } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
  });

  return (
    <section className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-8 sm:px-8">
      <h2 className="mb-6 font-[var(--font-display)] text-2xl font-semibold uppercase leading-none text-[var(--text)]">
        How Veereel works
      </h2>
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
            Trending now, most viewed this week, the latest drops, and rails for whatever mood you&rsquo;re in —
            or open Kilig to browse the full discovery engine.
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
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
            In the guide — where to watch
          </p>
          <ul className="flex flex-wrap gap-2">
            {platforms.map((p: { platform: string; _count: { id: number } }) => (
              <li
                key={p.platform}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--text)]"
              >
                {p.platform}
                <span className="ml-2 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                  {p._count.id} title{p._count.id === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
