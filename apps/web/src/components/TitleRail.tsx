import type { ReactNode } from "react";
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
  // Giant outlined rank numbers on the cards (1-based, in rail
  // order) — the Trending treatment from the new look. Only for
  // rails where the order itself is the point.
  ranked?: boolean;
  // Optional content between the heading and the rail — the
  // Trending rail's mood-filter pills, which sit under the heading
  // and above the cards in the mockup's order (heading → pills →
  // rail).
  belowHeading?: ReactNode;
  // The surface the rail sits on. "dark" is the discovery side;
  // "paper" is My Kilig's light dashboard, where the header text
  // must read in paper ink instead of near-white. The poster art is
  // identical on both; the caption below each poster (title, meta)
  // adapts to the tone via TitleCard's tone prop.
  tone?: "dark" | "paper";
}

/**
 * The poster rail — new look: a pink-✳ eyebrow label above a huge
 * Anton heading, the honest note right-aligned beside it, then a
 * horizontal snap rail of poster cards with a sliver of the next
 * tile peeking in. No card chrome anywhere — the covers do the work.
 */
export function TitleRail({ eyebrow, eyebrowLogoUrl, titles, badge, note, ranked = false, tone = "dark", belowHeading }: TitleRailProps) {
  if (titles.length === 0) return null;

  const headingClass = tone === "paper" ? "text-[var(--paper-ink)]" : "text-[var(--text)]";
  const noteClass = tone === "paper" ? "text-[var(--paper-muted)]" : "text-[var(--text-muted)]";

  return (
    <section className="mb-16 sm:mb-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label mb-3 flex items-center gap-2 text-[var(--accent)]">
            <span aria-hidden="true">✳</span>
            {eyebrowLogoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- platform-provided logo (data URI or URL)
              <img src={eyebrowLogoUrl} alt="" className="h-6 w-auto max-w-[5rem] object-contain" />
            )}
            <span>{eyebrow}</span>
          </p>
          <h2 className={`display h-display-section ${headingClass}`}>
            {eyebrow}
            <span className="text-[var(--accent)]">*</span>
          </h2>
        </div>
        {note && <p className={`max-w-[380px] text-base leading-relaxed ${noteClass}`}>{note}</p>}
      </div>
      {belowHeading}
      <div className="flex snap-x snap-mandatory items-start gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {titles.map((title, i) => (
          <TitleCard
            key={title.id}
            title={title}
            matchScore={title.matchScore}
            badge={title.badge ?? badge}
            matchedOn={title.matchedOn}
            rank={ranked ? i + 1 : undefined}
            tone={tone}
          />
        ))}
      </div>
    </section>
  );
}
