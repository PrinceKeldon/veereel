import Link from "next/link";
import { Play } from "lucide-react";
import type { Title } from "@/generated/prisma/client";
import { TitleCoverArt } from "@/components/TitleCoverArt";

/**
 * A Continue Watching card — new look: a wide 16:9 tile with the
 * cover full-bleed, a centred accent play circle, the title and the
 * real episode position ("Ep. 41 of 82"), and a progress bar from
 * the real fraction watched (currentEpisode / episodeCount). No
 * "seconds left" — per-episode progress isn't recorded, so nothing
 * is invented for it. The bar is omitted entirely when the total
 * episode count is unknown.
 */
export function ContinueWatchingCard({
  title,
  currentEpisode,
}: {
  title: Pick<Title, "id" | "name" | "coverImageUrl" | "episodeCount" | "language" | "tropeTags">;
  currentEpisode: number;
}) {
  const progress =
    title.episodeCount != null && title.episodeCount > 0
      ? Math.min(1, currentEpisode / title.episodeCount)
      : null;

  return (
    <Link
      href={`/title/${title.id}`}
      className="group relative block aspect-video w-[clamp(280px,38vw,460px)] shrink-0 snap-start overflow-hidden rounded-[20px]"
    >
      <span className="absolute inset-0 block">
        <TitleCoverArt title={title} showTitleOverlay={false} />
      </span>
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--accent)] text-white transition-transform duration-300 group-hover:scale-110">
        <Play size={28} fill="currentColor" aria-hidden="true" />
      </span>
      <span className="absolute inset-x-0 bottom-0 block px-5 pb-4">
        <span className="display block text-2xl leading-tight text-white">{title.name}</span>
        <span className="mt-1 block text-[15.5px] font-bold text-white/85">
          Ep. {currentEpisode}
          {title.episodeCount != null ? ` of ${title.episodeCount}` : ""}
        </span>
        {progress != null && (
          <span className="mt-2 block h-[5px] w-full overflow-hidden rounded-full bg-white/25">
            <span
              className="block h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </span>
        )}
      </span>
    </Link>
  );
}
