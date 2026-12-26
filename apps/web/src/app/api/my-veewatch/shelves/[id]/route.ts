import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getViewerShelf } from "@/lib/my-kilig/viewer-data";
import { MAX_SHELF_NAME_LENGTH } from "@/app/api/my-veewatch/shelves/route";

/**
 * /api/my-veewatch/shelves/[id] — one of the viewer's own shelves.
 * GET reads it (with items), PATCH renames it ({ name }), DELETE
 * removes it and its items. Every operation is scoped to the
 * signed-in viewer: another viewer's shelf id is a 404, never a
 * leak.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const shelf = await getViewerShelf(auth.viewer.id, id);
  if (!shelf) return jsonError("That shelf doesn't exist.", 404);
  return NextResponse.json({ shelf });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id } = await params;

  let body: { name?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a name.");
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return jsonError("Give the shelf a name.");
  if (name.length > MAX_SHELF_NAME_LENGTH) {
    return jsonError(`Keep the name under ${MAX_SHELF_NAME_LENGTH} characters.`);
  }

  const shelf = await prisma.viewerShelf
    .update({ where: { id, viewerId: auth.viewer.id }, data: { name }, select: { id: true, name: true } })
    .catch(() => null);
  if (!shelf) return jsonError("That shelf doesn't exist.", 404);
  return NextResponse.json({ shelf });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  await prisma.viewerShelf.delete({ where: { id, viewerId: auth.viewer.id } }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
