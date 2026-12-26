import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/my-kilig/route-auth";
import { createSignedPlaybackUrl } from "@/lib/veewatch/storage";

/**
 * GET /api/episodes?series=<name> — VeeWatch v1 (M2).
 *
 * The published episode list for one series, in play order
 * (trailer first, then Ep 1, 2, …). No auth — the list is public;
 * the guest gate lives on /api/playback, not here. Each episode
 * carries a short-lived signed coverUrl when it has poster art
 * (the veewatch-media bucket is private, so covers are signed like
 * streams); a cover that can't be signed comes back null and the
 * app shows its placeholder. ?series defaults to "Kipenzi, Inc.".
 */
const DEFAULT_SERIES = "Kipenzi, Inc.";

export async function GET(request: Request) {
  const series =
    new URL(request.url).searchParams.get("series") ?? DEFAULT_SERIES;
  if (!series.trim()) return jsonError("Send a series name (?series=…).");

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

  const rows = await Promise.all(
    episodes.map(async (episode) => {
      let coverUrl: string | null = null;
      if (episode.coverPath) {
        // A cover that can't be signed must not kill the list.
        coverUrl = await createSignedPlaybackUrl(episode.coverPath).catch(
          () => null,
        );
      }
      return {
        id: episode.id,
        series: episode.series,
        episodeNumber: episode.episodeNumber,
        kind: episode.kind,
        title: episode.title,
        durationSeconds: episode.durationSeconds,
        coverUrl,
      };
    }),
  );

  return NextResponse.json({ series, episodes: rows });
}
