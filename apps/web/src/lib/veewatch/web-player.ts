import { prisma } from "@/lib/prisma";
import { createSignedPlaybackUrl } from "@/lib/veewatch/storage";

/**
 * The VeeWatch web player (watch pages on veereel.tv) — Kipenzi
 * first. The episode list is the same shape /api/episodes serves
 * the app, queried here directly so the server components don't
 * need a second HTTP hop to their own API.
 */
export const KIPENZI_SERIES = "Kipenzi, Inc.";

export type WatchEpisode = {
  id: string;
  series: string;
  episodeNumber: number;
  kind: string;
  title: string;
  durationSeconds: number;
  coverUrl: string | null;
};

/** Published episodes for one series, in play order (trailer first, then Ep 1, 2, …). */
export async function getWatchEpisodes(series: string = KIPENZI_SERIES): Promise<WatchEpisode[]> {
  const episodes = await prisma.episode.findMany({
    where: { series, status: "PUBLISHED" },
    select: {
      id: true,
      series: true,
      episodeNumber: true,
      kind: true,
      title: true,
      durationSeconds: true,
      coverPath: true,
    },
    orderBy: { episodeNumber: "asc" },
  });

  return Promise.all(
    episodes.map(async (episode) => ({
      id: episode.id,
      series: episode.series,
      episodeNumber: episode.episodeNumber,
      kind: episode.kind,
      title: episode.title,
      durationSeconds: episode.durationSeconds,
      // A cover that can't be signed comes back null and the page
      // shows its placeholder — same rule as /api/episodes.
      coverUrl: episode.coverPath
        ? await createSignedPlaybackUrl(episode.coverPath).catch(() => null)
        : null,
    })),
  );
}

export function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** "Trailer" for episode 0, "Episode 1" and so on. */
export function episodeLabel(episodeNumber: number, kind: string): string {
  return kind === "TRAILER" ? "Trailer" : `Episode ${episodeNumber}`;
}
