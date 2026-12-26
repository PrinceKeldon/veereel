import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getViewerWatchStates } from "@/lib/my-kilig/viewer-data";
import { WatchStatus } from "@/generated/prisma/client";

/**
 * /api/my-veewatch/watch — the diary.
 * GET lists the viewer's watch states (each title with its cost
 * to finish and cheapest platform). POST upserts one title's state
 * ({ titleId, status?, currentEpisode? }); DELETE removes it
 * (?titleId=…). Only published titles can be tracked — a draft
 * isn't a watchable title.
 */

const STATUSES = new Set(Object.values(WatchStatus));

function isValidStatus(value: unknown): value is WatchStatus {
  return typeof value === "string" && STATUSES.has(value as WatchStatus);
}

export async function GET() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ watchStates: await getViewerWatchStates(auth.viewer.id) });
}

export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { titleId?: unknown; status?: unknown; currentEpisode?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a titleId.");
  }
  if (typeof body.titleId !== "string" || !body.titleId) {
    return jsonError("Send a titleId.");
  }

  const title = await prisma.title.findUnique({
    where: { id: body.titleId },
    select: { id: true, episodeCount: true, isPublished: true },
  });
  if (!title || !title.isPublished) {
    return jsonError("That title isn't on Veereel.", 404);
  }

  let status: WatchStatus | undefined;
  if (body.status !== undefined) {
    if (!isValidStatus(body.status)) return jsonError("Unknown status — use QUEUED, WATCHING, FINISHED or DROPPED.");
    status = body.status;
  }

  let currentEpisode: number | undefined;
  if (body.currentEpisode !== undefined) {
    if (typeof body.currentEpisode !== "number" || !Number.isInteger(body.currentEpisode) || body.currentEpisode < 0) {
      return jsonError("currentEpisode must be a whole number, 0 or more.");
    }
    if (title.episodeCount != null && body.currentEpisode > title.episodeCount) {
      return jsonError(`That title only has ${title.episodeCount} episodes.`);
    }
    currentEpisode = body.currentEpisode;
  }

  // A check-in implies watching: setting an episode without a
  // status moves a QUEUED title to WATCHING, but never overrides an
  // explicit FINISHED/DROPPED the viewer already chose.
  const existing = await prisma.watchState.findUnique({
    where: { viewerId_titleId: { viewerId: auth.viewer.id, titleId: title.id } },
    select: { status: true },
  });
  const resolvedStatus =
    status ?? (currentEpisode !== undefined && existing?.status !== "FINISHED" && existing?.status !== "DROPPED"
      ? "WATCHING"
      : existing?.status ?? "QUEUED");

  const row = await prisma.watchState.upsert({
    where: { viewerId_titleId: { viewerId: auth.viewer.id, titleId: title.id } },
    update: {
      ...(status !== undefined ? { status } : {}),
      ...(currentEpisode !== undefined ? { currentEpisode, status: resolvedStatus } : {}),
    },
    create: { viewerId: auth.viewer.id, titleId: title.id, status: resolvedStatus, currentEpisode: currentEpisode ?? 0 },
    select: { titleId: true, status: true, currentEpisode: true, updatedAt: true },
  });
  return NextResponse.json({ watchState: row });
}

export async function DELETE(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const titleId = new URL(request.url).searchParams.get("titleId");
  if (!titleId) return jsonError("Send a titleId.");
  await prisma.watchState.delete({
    where: { viewerId_titleId: { viewerId: auth.viewer.id, titleId } },
  }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
