import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getViewerCuratorFollows } from "@/lib/my-kilig/viewer-data";

/**
 * /api/my-veewatch/curator-follows — "whose taste do I follow?"
 * GET lists the curators this viewer follows. POST follows one
 * ({ curatorId }); DELETE unfollows (?curatorId=…). Only real
 * curators can be followed — 404 when the curator doesn't exist.
 * Separate from the curator-to-curator Follow table: a viewer is
 * a My VeeWatch account (email + magic link), not a claimed name.
 */
export async function GET() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ follows: await getViewerCuratorFollows(auth.viewer.id) });
}

export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { curatorId?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a curatorId.");
  }
  if (typeof body.curatorId !== "string" || !body.curatorId) {
    return jsonError("Send a curatorId.");
  }

  const curator = await prisma.curator.findUnique({
    where: { id: body.curatorId },
    select: { id: true },
  });
  if (!curator) {
    return jsonError("That curator isn't on Veereel.", 404);
  }

  const row = await prisma.viewerCuratorFollow.upsert({
    where: { viewerId_curatorId: { viewerId: auth.viewer.id, curatorId: curator.id } },
    update: {},
    create: { viewerId: auth.viewer.id, curatorId: curator.id },
    select: { curatorId: true, createdAt: true },
  });
  return NextResponse.json({ follow: row });
}

export async function DELETE(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const curatorId = new URL(request.url).searchParams.get("curatorId");
  if (!curatorId) return jsonError("Send a curatorId.");
  await prisma.viewerCuratorFollow
    .delete({
      where: { viewerId_curatorId: { viewerId: auth.viewer.id, curatorId } },
    })
    .catch(() => undefined);
  return NextResponse.json({ ok: true });
}
