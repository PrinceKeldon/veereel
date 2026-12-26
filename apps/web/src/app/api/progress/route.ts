import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";

/**
 * /api/progress — VeeWatch v1 (M1). Continue Watching, backed by
 * EpisodeProgress: one resume point per viewer per episode.
 *
 * GET — requires a My VeeWatch session. ?episodeId=<id> returns one
 * row; ?series=<name> (default "Kipenzi, Inc.") returns every row
 * for that series, ordered by episode number. Rows carry the episode
 * (id, series, number, kind, title, duration) so the Continue
 * Watching rail needs no second call.
 *
 * POST — requires a session. Body { episodeId, positionSeconds }.
 * positionSeconds must be a whole number within [0, duration];
 * `completed` is derived server-side (within 2s of the end), never
 * trusted from the client. Upserts the (viewer, episode) row.
 * WatchState is deliberately untouched here — it stays the diary's
 * "which episode" pointer; syncing it from playback is an M4 call.
 */

const DEFAULT_SERIES = "Kipenzi, Inc.";
const COMPLETED_WITHIN_SECONDS = 2;

type ProgressRow = {
  episodeId: string;
  series: string;
  episodeNumber: number;
  kind: string;
  title: string;
  durationSeconds: number;
  positionSeconds: number;
  completed: boolean;
  updatedAt: Date;
};

function toRow(
  row: {
    episodeId: string;
    positionSeconds: number;
    completed: boolean;
    updatedAt: Date;
    episode: {
      series: string;
      episodeNumber: number;
      kind: string;
      title: string;
      durationSeconds: number;
    };
  },
): ProgressRow {
  return {
    episodeId: row.episodeId,
    series: row.episode.series,
    episodeNumber: row.episode.episodeNumber,
    kind: row.episode.kind,
    title: row.episode.title,
    durationSeconds: row.episode.durationSeconds,
    positionSeconds: row.positionSeconds,
    completed: row.completed,
    updatedAt: row.updatedAt,
  };
}

const rowSelect = {
  episodeId: true,
  positionSeconds: true,
  completed: true,
  updatedAt: true,
  episode: {
    select: {
      series: true,
      episodeNumber: true,
      kind: true,
      title: true,
      durationSeconds: true,
    },
  },
} as const;

export async function GET(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  const params = new URL(request.url).searchParams;
  const episodeId = params.get("episodeId");
  const series = params.get("series") ?? DEFAULT_SERIES;

  if (episodeId) {
    const row = await prisma.episodeProgress.findUnique({
      where: { viewerId_episodeId: { viewerId: auth.viewer.id, episodeId } },
      select: rowSelect,
    });
    return NextResponse.json({ progress: row ? [toRow(row)] : [] });
  }

  const rows = await prisma.episodeProgress.findMany({
    where: { viewerId: auth.viewer.id, episode: { series } },
    select: rowSelect,
    orderBy: { episode: { episodeNumber: "asc" } },
  });
  return NextResponse.json({ progress: rows.map(toRow) });
}

export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { episodeId?: unknown; positionSeconds?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with episodeId and positionSeconds.");
  }
  if (typeof body.episodeId !== "string" || !body.episodeId) {
    return jsonError("Send an episodeId.");
  }
  if (
    typeof body.positionSeconds !== "number" ||
    !Number.isInteger(body.positionSeconds) ||
    body.positionSeconds < 0
  ) {
    return jsonError("positionSeconds must be a whole number, 0 or more.");
  }

  const episode = await prisma.episode.findUnique({
    where: { id: body.episodeId },
    select: { id: true, durationSeconds: true, status: true },
  });
  if (!episode || episode.status !== "PUBLISHED") {
    return jsonError("That episode isn't available.", 404);
  }
  if (body.positionSeconds > episode.durationSeconds) {
    return jsonError(
      `positionSeconds can't exceed the episode length (${episode.durationSeconds}s).`,
    );
  }

  const completed =
    body.positionSeconds >= episode.durationSeconds - COMPLETED_WITHIN_SECONDS;
  const row = await prisma.episodeProgress.upsert({
    where: {
      viewerId_episodeId: { viewerId: auth.viewer.id, episodeId: episode.id },
    },
    update: { positionSeconds: body.positionSeconds, completed },
    create: {
      viewerId: auth.viewer.id,
      episodeId: episode.id,
      positionSeconds: body.positionSeconds,
      completed,
    },
    select: rowSelect,
  });
  return NextResponse.json({ progress: toRow(row) });
}
