import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getViewerShelves } from "@/lib/my-kilig/viewer-data";

/**
 * /api/my-veewatch/shelves — the viewer's own shelves (private by
 * default). GET lists them; POST creates one ({ name }).
 */

export const MAX_SHELF_NAME_LENGTH = 80;

export async function GET() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ shelves: await getViewerShelves(auth.viewer.id) });
}

export async function POST(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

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

  const shelf = await prisma.viewerShelf.create({
    data: { viewerId: auth.viewer.id, name },
    select: { id: true, name: true, shareToken: true, updatedAt: true },
  });
  return NextResponse.json({ shelf: { ...shelf, itemCount: 0 } }, { status: 201 });
}
