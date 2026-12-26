import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getViewerFollows } from "@/lib/my-kilig/viewer-data";

/**
 * /api/my-veewatch/follows — "tell me when this one updates."
 * GET lists the viewer's follows (with new-episode counts since
 * each follow). POST follows a title ({ titleId, notifyEmail? });
 * DELETE unfollows (?titleId=…). notifyEmail is the viewer's
 * opt-in for a future email digest — off by default, in-app only
 * until the digest exists. Only published titles can be followed.
 */
export async function GET() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ follows: await getViewerFollows(auth.viewer.id) });
}

export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { titleId?: unknown; notifyEmail?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a titleId.");
  }
  if (typeof body.titleId !== "string" || !body.titleId) {
    return jsonError("Send a titleId.");
  }
  if (body.notifyEmail !== undefined && typeof body.notifyEmail !== "boolean") {
    return jsonError("notifyEmail must be true or false.");
  }

  const title = await prisma.title.findUnique({
    where: { id: body.titleId },
    select: { id: true, episodeCount: true, isPublished: true },
  });
  if (!title || !title.isPublished) {
    return jsonError("That title isn't on Veereel.", 404);
  }

  const row = await prisma.titleFollow.upsert({
    where: { viewerId_titleId: { viewerId: auth.viewer.id, titleId: title.id } },
    update: { notifyEmail: body.notifyEmail ?? false },
    create: {
      viewerId: auth.viewer.id,
      titleId: title.id,
      notifyEmail: body.notifyEmail ?? false,
      episodeCountAtFollow: title.episodeCount,
    },
    select: { titleId: true, notifyEmail: true, createdAt: true },
  });
  return NextResponse.json({ follow: row });
}

export async function DELETE(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const titleId = new URL(request.url).searchParams.get("titleId");
  if (!titleId) return jsonError("Send a titleId.");
  await prisma.titleFollow.delete({
    where: { viewerId_titleId: { viewerId: auth.viewer.id, titleId } },
  }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
