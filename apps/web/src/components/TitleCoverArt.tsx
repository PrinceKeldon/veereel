import type { Title } from "@/generated/prisma/client";

// Original gradient + type treatment for titles without licensed cover
// art yet (see ARCHITECTURE.md — real art should come from platform
// partners via Availability, not be generated or scraped). Picked
// deterministically per title id so the same title always gets the
// same treatment, and neighboring cards read as visually distinct
// rather than one repeated placeholder.
const FALLBACK_GRADIENTS = [
  "bg-gradient-to-br from-[#12131A] via-[#3a2a1f] to-[#E8A33D]",
  "bg-gradient-to-br from-[#12131A] via-[#3a1a24] to-[#D65F7A]",
  "bg-gradient-to-br from-[#12131A] via-[#2a1c30] to-[#D65F7A]",
  "bg-gradient-to-br from-[#12131A] via-[#332417] to-[#E8A33D]",
];

function pickGradient(id: string): string {
  const sum = id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return FALLBACK_GRADIENTS[sum % FALLBACK_GRADIENTS.length];
}

interface TitleCoverArtProps {
  title: Pick<Title, "id" | "name" | "coverImageUrl">;
  // Callers size the overlaid title text themselves — a rail card and
  // a detail-page hero want very different scale — using a full
  // literal Tailwind class string (not an interpolated size value) for
  // the same static-scanner reason FALLBACK_GRADIENTS entries are
  // written out in full below.
  titleTextClassName?: string;
  // The detail-page hero sits directly above a real <h1> with the
  // same name — on mobile, where the layout stacks to one column,
  // showing the overlaid title there too reads as the name printed
  // twice in a row. Rail cards have no adjacent heading, so they
  // default to showing it.
  showTitleOverlay?: boolean;
  // Extra real data for the coverless text poster — only ever values
  // the caller already has from the title row / its availability,
  // never invented here. Each line is omitted entirely when the data
  // is missing, so a bare title still reads as a designed poster.
  platforms?: string[];
  tropeTags?: string[];
  episodeCount?: number | null;
  language?: string;
  // Above-the-fold art (hero, first rail) loads eagerly at high
  // priority; everything else lazy-loads. Covers are raw <img>s from
  // producer CDNs (see the eslint-disable note) — no optimizer in
  // the path — so lazy loading is what keeps a ten-rail page from
  // downloading ~100 full-size posters before first paint.
  priority?: boolean;
}

export function TitleCoverArt({
  title,
  titleTextClassName = "text-base",
  showTitleOverlay = true,
  platforms = [],
  tropeTags = [],
  episodeCount,
  language,
  priority = false,
}: TitleCoverArtProps) {
  if (title.coverImageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- external, unoptimized source URLs from producers
    return (
      <img
        src={title.coverImageUrl}
        alt={title.name}
        className="h-full w-full object-cover"
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "low"}
      />
    );
  }

  if (!showTitleOverlay) {
    return <div className={`h-full w-full ${pickGradient(title.id)}`} />;
  }

  // Coverless text poster: the title set large in gold, plus whatever
  // real info exists for the title (platform, episode count, tropes),
  // on the same deterministic gradient as before — so a title with no
  // artwork yet reads as a designed poster, not a missing image.
  // The meta line omits the episode count entirely when unknown,
  // never a "?" placeholder and never a guessed count.
  const metaLine = [
    language?.toUpperCase(),
    episodeCount != null ? `${episodeCount} eps` : null,
  ]
    .filter((s): s is string => s != null)
    .join(" · ");

  return (
    <div className={`flex h-full w-full flex-col justify-between overflow-hidden p-3 ${pickGradient(title.id)}`}>
      <p
        className={`font-[var(--font-display)] font-bold uppercase leading-[1.05] text-[var(--accent-marigold)] line-clamp-6 ${titleTextClassName}`}
      >
        {title.name}
      </p>
      <div className="flex flex-col gap-1.5">
        {platforms.length > 0 && (
          <p className="font-mono text-[10px] uppercase tracking-wide text-white/85">
            Watch on {platforms.join(" · ")}
          </p>
        )}
        {metaLine && <p className="font-mono text-[10px] text-white/70">{metaLine}</p>}
        {tropeTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tropeTags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 font-mono text-[9px] uppercase text-white"
              >
                {tag.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/50">Veereel.tv</p>
      </div>
    </div>
  );
}
