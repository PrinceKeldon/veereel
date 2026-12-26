import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";

/**
 * /api/my-veewatch/shelves/[id]/items — the titles on a shelf.
 * POST adds one ({ titleId, note? }); PATCH edits a note
 * ({ titleId, note }); DELETE removes one (?titleId=…). The note
 * is the viewer's one line per title (max 140 chars, same cap as
 * curator CollectionItem notes). Re-adding a title just edits its
 * note. Only published titles can be shelved, and only on the
 * viewer's own shelf.
 */

export const MAX_SHELF_NOTE_LENGTH = 140;

async function ownShelf(viewerId: string, shelfId: string) {
  return prisma.viewerShelf.findFirst({ where: { id: shelfId, viewerId }, select: { id: true } });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id: shelfId } = await params;
  if (!(await ownShelf(auth.viewer.id, shelfId))) return jsonError("That shelf doesn't exist.", 404);

  let body: { titleId?: unknown; note?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a titleId.");
  }
  if (typeof body.titleId !== "string" || !body.titleId) {
    return jsonError("Send a titleId.");
  }
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > MAX_SHELF_NOTE_LENGTH) {
    return jsonError(`Keep the note under ${MAX_SHELF_NOTE_LENGTH} characters.`);
  }

  const title = await prisma.title.findUnique({
    where: { id: body.titleId },
    select: { id: true, isPublished: true },
  });
  if (!title || !title.isPublished) {
    return jsonError("That title isn't on Veereel.", 404);
  }

  const item = await prisma.viewerShelfItem.upsert({
    where: { shelfId_titleId: { shelfId, titleId: title.id } },
    update: { note },
    create: { shelfId, titleId: title.id, note },
    select: { shelfId: true, titleId: true, note: true },
  });
  return NextResponse.json({ item });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id: shelfId } = await params;
  if (!(await ownShelf(auth.viewer.id, shelfId))) return jsonError("That shelf doesn't exist.", 404);

  let body: { titleId?: unknown; note?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a titleId and a note.");
  }
  if (typeof body.titleId !== "string" || !body.titleId) {
    return jsonError("Send a titleId.");
  }
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > MAX_SHELF_NOTE_LENGTH) {
    return jsonError(`Keep the note under ${MAX_SHELF_NOTE_LENGTH} characters.`);
  }

  const item = await prisma.viewerShelfItem
    .update({
      where: { shelfId_titleId: { shelfId, titleId: body.titleId } },
      data: { note },
      select: { shelfId: true, titleId: true, note: true },
    })
    .catch(() => null);
  if (!item) return jsonError("That title isn't on this shelf.", 404);
  return NextResponse.json({ item });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id: shelfId } = await params;
  if (!(await ownShelf(auth.viewer.id, shelfId))) return jsonError("That shelf doesn't exist.", 404);
  const titleId = new URL(request.url).searchParams.get("titleId");
  if (!titleId) return jsonError("Send a titleId.");
  await prisma.viewerShelfItem.delete({ where: { shelfId_titleId: { shelfId, titleId } } }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
