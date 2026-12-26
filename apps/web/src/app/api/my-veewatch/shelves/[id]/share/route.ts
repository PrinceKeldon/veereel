import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { getSiteUrl } from "@/lib/site";

/**
 * POST /api/my-veewatch/shelves/[id]/share — the share-by-link switch.
 * { enabled: true } mints an unguessable share token and returns the
 * public link; { enabled: false } revokes it (the old link stops
 * working immediately). The shelf itself stays private either way —
 * the link is the only way anyone else ever sees it, and it never
 * reveals who owns the shelf.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const { id: shelfId } = await params;

  let body: { enabled?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with enabled: true or false.");
  }
  if (typeof body.enabled !== "boolean") {
    return jsonError("Send enabled: true or false.");
  }

  const shelf = await prisma.viewerShelf.findFirst({
    where: { id: shelfId, viewerId: auth.viewer.id },
    select: { id: true },
  });
  if (!shelf) return jsonError("That shelf doesn't exist.", 404);

  if (!body.enabled) {
    await prisma.viewerShelf.update({ where: { id: shelfId }, data: { shareToken: null } });
    return NextResponse.json({ shareToken: null, shareUrl: null });
  }

  const shareToken = randomBytes(24).toString("base64url");
  await prisma.viewerShelf.update({ where: { id: shelfId }, data: { shareToken } });
  return NextResponse.json({ shareToken, shareUrl: `${getSiteUrl()}/my-veewatch/shelf/${shareToken}` });
}
