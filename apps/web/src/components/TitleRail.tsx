import type { Title } from "@/generated/prisma/client";
import { TitleCard } from "@/components/TitleCard";

interface TitleRailProps {
  eyebrow: string;
  // A logo to render before the eyebrow text — used specifically for
  // platform-attributed rails (a partner's own page masthead, and a
  // future "Fresh from our partners" homepage rail) so the platform
  // gets actual brand presence rather than a plain text credit line.
  // See PARTNER_PUBLISHING_PLAN.md.
  eyebrowLogoUrl?: string;
  titles: Array<
    Pick<Title, "id" | "name" | "language" | "moodTags" | "tropeTags" | "coverImageUrl" | "episodeCount" | "pacing"> & {
      // Active availability rows, when the caller's query included
      // them — TitleCard derives the coverless poster's "Watch on …"
      // platform line from these. Both fields are optional: a rail
      // whose query didn't include them still renders the poster
      // from the row's own title, tropes and episode count.
      availability?: Array<{ platform: string }>;
      matchScore?: number;
      // Per-card reason, e.g. the personalisation rail's
      // `Like "Agent of Shadows": revenge, secret identity` — same
      // honest-explanation contract as TitleCard's plot-search line.
      matchedOn?: string;
      // Per-card pill, e.g. a verified figure ("789M plays") —
      // overrides the rail-wide badge when present. Only ever an
      // exact quoted figure from the rail's data file, never
      // invented; a card with no figure gets no pill.
      badge?: string;
    }
  >;
  // Applies to every card in this rail — for a rail whose whole premise
  // IS a real, floor-gated signal (TrendingRail, FandomTrendingRail in
  // page.tsx), not a per-title flag. A rail built on an unfiltered list
  // (NewestRail, MoodRail) simply omits this rather than badging
  // everything in it, same honesty-gating contract as TitleCard's own
  // badge prop.
  badge?: string;
  // Honest sub-line under the heading, used when a rail is filled from
  // a stand-in list rather than its real signal (e.g. Trending Now
  // before any clicks clear the floor). The note itself never carries
  // a number; per-title verified external figures ride on the cards'
  // matchedOn line instead (see HotRightNowRail / MostPlayedRail).
  note?: string;
}

export function TitleRail({ eyebrow, eyebrowLogoUrl, titles, badge, note }: TitleRailProps) {
  if (titles.length === 0) return null;

  return (
    <section className="mb-10">
      <div className="mb-1 flex items-center gap-3">
        <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent-marigold)]" />
        {eyebrowLogoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- platform-provided logo (data URI or URL)
          <img src={eyebrowLogoUrl} alt="" className="h-6 w-auto max-w-[5rem] object-contain" />
        )}
        <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--text)] sm:text-3xl">
          {eyebrow}
        </h2>
      </div>
      {note && <p className="mb-3 pl-[18px] text-sm leading-relaxed text-[var(--text-muted)]">{note}</p>}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]">
        {titles.map((title) => (
          <TitleCard
            key={title.id}
            title={title}
            matchScore={title.matchScore}
            badge={title.badge ?? badge}
            matchedOn={title.matchedOn}
          />
        ))}
      </div>
    </section>
  );
}
