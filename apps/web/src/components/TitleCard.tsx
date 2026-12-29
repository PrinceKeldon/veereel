import Link from "next/link";
import type { Title } from "@/generated/prisma/client";
import { TitleCoverArt } from "@/components/TitleCoverArt";

interface TitleCardProps {
  title: Pick<Title, "id" | "name" | "language" | "moodTags" | "tropeTags" | "coverImageUrl" | "episodeCount" | "pacing"> & {
    // Active availability rows, when the caller's query included
    // them — TitleCard derives the "Watch on …" platform line from
    // these. Callers whose query didn't include them simply get no
    // platform line; the poster still shows the title, tropes and
    // episode count from the row itself.
    availability?: Array<{ platform: string }>;
  };
  // Match score only ever appears with a stated reference — never a bare
  // unexplained percentage, since that would imply personalization the
  // product doesn't have data for yet. See lib/matching.ts.
  matchScore?: number;
  // Plot-search explanation ("Matched on: billionaire, secret baby") —
  // the honest reason this title surfaced for a plot query. See
  // lib/plotSearch.ts. Rendered under the title name, never as a score.
  matchedOn?: string;
  // Caller-computed, honesty-gated label ("Trending", "In the Fandom") —
  // never invented inside this component, same contract as matchScore.
  // page.tsx only ever passes this for titles that actually cleared
  // TrendingRail's/FandomTrendingRail's real, floor-gated queries.
  badge?: string;
  // Giant outlined rank number in the top-left corner — Trending
  // rails only, 1-based. The mockup's chart treatment.
  rank?: number;
  // Grid mode — for pages that lay cards out in a responsive grid
  // (Browse All Titles) instead of a horizontal rail. The card
  // fills its grid cell (w-full) instead of the rail's fixed
  // clamp width, and drops the rail-only shrink/snap classes.
  // Rails never pass this, so their scrolling cards are untouched.
  fluid?: boolean;
  // The surface the card sits on. "dark" is the discovery side;
  // "paper" is My VeeWatch's light dashboard, where the caption below
  // the poster must read in paper ink instead of near-white.
  // TitleRail passes its own tone through.
  tone?: "dark" | "paper";
  // Above-the-fold art loads eagerly — TitleRail passes this through
  // from the page's first rail; every other rail stays lazy (see
  // TitleCoverArt).
  priority?: boolean;
}

/**
 * The poster card — the original site's layout, in the new look:
 * the 2:3 poster art on top (the cover IS the card — full-bleed,
 * softly rounded corners, no border, no shadow, no card chrome),
 * then the title and a small metadata line (episode count in bold
 * gold + the mood/trope) BELOW the poster, in the page's text
 * colours. Nothing is printed over the art except the rank number
 * and the small badge pill: the artwork already carries the title,
 * so overlaying it again hides the image and repeats the name.
 * The metadata line is always visible, never hover-revealed, never
 * dropped (Paramount+'s metadata-free tiles were the trade-off not
 * to copy).
 *
 * Coverless titles keep the "type is the art" treatment: the
 * gradient poster plus a giant ghost initial, with the title below
 * it like all the others — the coverless poster itself carries no
 * title text (showTitleOverlay={false}), so the name prints once.
 */
export function TitleCard({ title, matchScore, badge, matchedOn, rank, fluid = false, tone = "dark", priority = false }: TitleCardProps) {
  // Platforms from the title's own active availability rows, in
  // first-seen order, deduplicated — a title can hold several deep
  // links on the same platform.
  const platforms = [...new Set((title.availability ?? []).map((a) => a.platform))];

  const moodText =
    title.moodTags.length > 0
      ? title.moodTags.slice(0, 2).join(" · ")
      : title.tropeTags.length > 0
        ? title.tropeTags.slice(0, 2).join(" · ")
        : null;

  // Caption colours follow the surface the card sits on — the poster
  // art is identical on both, only the text below it adapts.
  const titleClass = tone === "paper" ? "text-[var(--paper-ink)]" : "text-[var(--text)]";
  const metaClass = tone === "paper" ? "text-[var(--paper-muted)]" : "text-[var(--text-muted)]";
  const epsClass = tone === "paper" ? "text-[var(--gold-deep)]" : "text-[var(--gold)]";

  return (
    <Link
      href={`/title/${title.id}`}
      className={`group block transition-transform duration-300 hover:-translate-y-1.5 ${
        fluid ? "w-full" : "w-[clamp(140px,17vw,200px)] shrink-0 snap-start"
      }`}
    >
      <span className="relative block aspect-[2/3] w-full overflow-hidden rounded-[20px]">
        <span className="absolute inset-0 block">
          <TitleCoverArt
            title={title}
            showTitleOverlay={false}
            titleTextClassName="text-[21px]"
            platforms={platforms}
            tropeTags={title.tropeTags}
            episodeCount={title.episodeCount}
            language={title.language}
            priority={priority}
          />
        </span>

        {!title.coverImageUrl && (
          <span
            aria-hidden="true"
            className="display pointer-events-none absolute inset-0 flex items-center justify-center text-[140px] leading-none text-white opacity-[0.22]"
          >
            {title.name.charAt(0)}
          </span>
        )}

        {rank != null && (
          <span aria-hidden="true" className="display text-outline absolute left-4 top-2 text-[56px] leading-none">
            {rank}
          </span>
        )}

        {badge && (
          <span
            className={`absolute rounded-full bg-[var(--accent)] px-3 py-1 text-[13px] font-extrabold uppercase tracking-wide text-white ${
              rank != null ? "right-3 top-3" : "left-3 top-3"
            }`}
          >
            {badge}
          </span>
        )}
        {typeof matchScore === "number" && (
          <span className="absolute right-3 top-3 rounded-full bg-[var(--accent)] px-3 py-1 text-[13px] font-extrabold text-white">
            {matchScore}% match
          </span>
        )}
      </span>

      {/* Title and metadata below the poster, like the original
          site — never overlaid on the art, which already carries
          the title. */}
      <span className="mt-3 block px-0.5">
        <span className={`block text-[13px] font-extrabold leading-[1.3] tracking-[0.01em] line-clamp-2 ${titleClass}`}>{title.name}</span>
        <span className={`mt-1 flex flex-wrap items-center gap-x-2 text-[13px] font-bold ${metaClass}`}>
          {title.episodeCount != null && (
            <span className={`font-extrabold ${epsClass}`}>{title.episodeCount} eps</span>
          )}
          {title.episodeCount != null && moodText && <span className="opacity-50">·</span>}
          {moodText && <span>{moodText}</span>}
        </span>
        {matchedOn && (
          <span className={`mt-1 block text-[13px] font-semibold leading-snug ${metaClass}`}>{matchedOn}</span>
        )}
      </span>
    </Link>
  );
}
