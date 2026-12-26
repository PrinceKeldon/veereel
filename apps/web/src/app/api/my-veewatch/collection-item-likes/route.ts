import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";

/**
 * /api/my-veewatch/collection-item-likes — a viewer liking one
 * curator's pick (a CollectionItem). POST likes one
 * ({ collectionItemId }); DELETE unlikes (?collectionItemId=…).
 * Only real collection items can be liked. Separate from the
 * curator-scoped CollectionItemLike table: the like count a post
 * shows is the sum of both tables (see getCuratorFeed).
 */
export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { collectionItemId?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a collectionItemId.");
  }
  if (typeof body.collectionItemId !== "string" || !body.collectionItemId) {
    return jsonError("Send a collectionItemId.");
  }

  const item = await prisma.collectionItem.findUnique({
    where: { id: body.collectionItemId },
    select: { id: true },
  });
  if (!item) {
    return jsonError("That pick isn't on Veereel.", 404);
  }

  const row = await prisma.viewerCollectionItemLike.upsert({
    where: { viewerId_collectionItemId: { viewerId: auth.viewer.id, collectionItemId: item.id } },
    update: {},
    create: { viewerId: auth.viewer.id, collectionItemId: item.id },
    select: { collectionItemId: true, createdAt: true },
  });
  return NextResponse.json({ like: row });
}

export async function DELETE(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const collectionItemId = new URL(request.url).searchParams.get("collectionItemId");
  if (!collectionItemId) return jsonError("Send a collectionItemId.");
  await prisma.viewerCollectionItemLike
    .delete({
      where: { viewerId_collectionItemId: { viewerId: auth.viewer.id, collectionItemId } },
    })
    .catch(() => undefined);
  return NextResponse.json({ ok: true });
}
