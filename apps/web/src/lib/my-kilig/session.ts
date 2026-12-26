import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { Viewer } from "@/generated/prisma/client";

export const VIEWER_SESSION_COOKIE = "my_kilig_viewer_session";

// Persistent by design: the session lives until the viewer
// explicitly logs out (which deletes the ViewerSession row) or
// deletes their account. One year is the cookie's own ceiling —
// the row itself carries no expiry, so a session is never ended by
// a timer, only by an explicit logout. Mirrors session.ts's
// anonymous cookie shape (httpOnly, sameSite lax) for a different
// purpose: this one identifies a signed-in viewer, not a browsing
// session. The raw token is never stored — only its sha256, the
// same pattern as Admin.sessionToken and PasswordResetToken.
const SESSION_TOKEN_BYTES = 32;
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type ViewerSessionInfo = Pick<Viewer, "id" | "email" | "displayName" | "emailVerifiedAt">;

/** Creates a ViewerSession row and returns the raw token (hashed in the DB, never stored raw). */
async function mintViewerSessionToken(viewerId: string): Promise<string> {
  const rawToken = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  await prisma.viewerSession.create({
    data: { viewerId, tokenHash: hashToken(rawToken) },
  });
  return rawToken;
}

/** Creates a ViewerSession row and sets the cookie. Call only from a Route Handler or Server Action. */
export async function createViewerSession(viewerId: string): Promise<void> {
  const rawToken = await mintViewerSessionToken(viewerId);
  const cookieStore = await cookies();
  cookieStore.set(VIEWER_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_COOKIE_MAX_AGE,
    path: "/",
  });
}

/**
 * Creates a ViewerSession row and returns the raw token WITHOUT
 * setting a cookie — for the VeeWatch app, which has no cookie jar.
 * The app stores the token in its own secure storage and sends it
 * back as a `Cookie: my_kilig_viewer_session=<token>` header, which
 * getViewerSession reads exactly like the web's cookie. The token
 * travels once, inside the app deep link the sign-in email
 * redirects to; it is never logged and never returned anywhere else.
 */
export async function createViewerSessionToken(viewerId: string): Promise<string> {
  return mintViewerSessionToken(viewerId);
}

/**
 * Read-only viewer lookup from the session cookie — safe to call
 * from a Server Component render body (reading cookies is always
 * fine; only mutation is restricted). Returns null when there is no
 * cookie, the token is unknown, or the viewer row is gone — a stale
 * cookie is treated as logged out, never an error. Touches
 * lastUsedAt so a future "your sessions" list can show activity;
 * the touch is best-effort (a row deleted mid-request just means
 * the session ended elsewhere).
 */
export async function getViewerSession(): Promise<ViewerSessionInfo | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(VIEWER_SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const session = await prisma.viewerSession.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { viewer: { select: { id: true, email: true, displayName: true, emailVerifiedAt: true } } },
  });
  if (!session) return null;

  // Touch lastUsedAt at most hourly — the homepage reads the
  // session on every render for signed-in viewers, and a write per
  // page view would be pure noise. The field only feeds a future
  // "your sessions" list, where hourly resolution is plenty.
  if (Date.now() - session.lastUsedAt.getTime() > 60 * 60 * 1000) {
    await prisma.viewerSession
      .update({ where: { id: session.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);
  }
  return session.viewer;
}

/** Deletes the current session row and clears the cookie — the logout. Call only from a Route Handler or Server Action. */
export async function clearViewerSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(VIEWER_SESSION_COOKIE)?.value;
  if (rawToken) {
    await prisma.viewerSession.delete({ where: { tokenHash: hashToken(rawToken) } }).catch(() => undefined);
  }
  cookieStore.delete(VIEWER_SESSION_COOKIE);
}

/** Deletes every session for a viewer — used on account deletion so no device stays signed in. */
export async function clearAllViewerSessions(viewerId: string): Promise<void> {
  await prisma.viewerSession.deleteMany({ where: { viewerId } });
}
