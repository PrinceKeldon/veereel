import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { clearAllViewerSessions, clearViewerSession } from "@/lib/my-kilig/session";

/**
 * /api/my-veewatch/account — the viewer's own account.
 * GET returns the signed-in viewer — the VeeWatch app calls this
 * on launch to restore who is signed in from a stored session token.
 * PATCH renames the viewer ({ displayName }) — display name is
 * optional and can be cleared by sending an empty string.
 * DELETE erases the account and everything it holds (GDPR Art. 17):
 * watch states, follows, shelves, magic-link tokens and every
 * session on every device. Titles in the catalogue are untouched —
 * a viewer never owns catalogue rows. This can't be undone.
 */
export async function GET() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ viewer: auth.viewer });
}

export async function PATCH(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  let body: { displayName?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonError("Send a JSON body with a displayName.");
  }
  if (body.displayName !== undefined && typeof body.displayName !== "string") {
    return jsonError("displayName must be a string.");
  }
  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  if (displayName.length > 80) {
    return jsonError("Keep the display name under 80 characters.");
  }

  const viewer = await prisma.viewer.update({
    where: { id: auth.viewer.id },
    data: { displayName: displayName || null },
    select: { id: true, email: true, displayName: true },
  });
  return NextResponse.json({ viewer });
}

export async function DELETE() {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;

  await clearAllViewerSessions(auth.viewer.id);
  await prisma.viewer.delete({ where: { id: auth.viewer.id } }).catch(() => undefined);
  await clearViewerSession();
  return NextResponse.json({ ok: true });
}
