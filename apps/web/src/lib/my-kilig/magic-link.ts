import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { sendMagicLinkEmail } from "@/lib/my-kilig/mailer";

/**
 * Magic-link sign-in for My VeeWatch viewers — no passwords, ever.
 * Mirrors lib/reset-actions.ts's PasswordResetToken flow exactly
 * (single-use, expiring, sha256-stored; one outstanding token per
 * account) because it is the same shape of grant, only the purpose
 * differs: this one signs a viewer in, that one resets a password.
 *
 * The viewer row is created on first request (email is the
 * identity); emailVerifiedAt is set only when a link is actually
 * consumed, so an address that never clicks stays unverified.
 */

const MAGIC_LINK_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAGIC_LINK_TOKEN_BYTES = 32;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export interface RequestMagicLinkResult {
  ok: boolean;
  /** False when the email provider isn't configured yet — the link was still minted, just not delivered. */
  emailSent: boolean;
  error?: string;
}

/**
 * Who the link is for. "web" (default) is the existing browser
 * flow. "app" is the VeeWatch app: the emailed link points at the
 * verify route with ?client=app, and the verify route redirects
 * into the app (veewatch://auth/verified?session=…) instead of
 * setting a cookie and redirecting to /my-veewatch.
 */
export type MagicLinkClient = "web" | "app";

/**
 * Mints a magic link for the email (creating the Viewer on first
 * use) and sends it. Always returns ok: true for a well-formed
 * email — even when the address has no account — so the endpoint
 * can't be used to probe which emails are registered. Invalidates
 * any prior outstanding link for the viewer first, so the newest
 * link is the only live one.
 */
export async function requestMagicLink(
  rawEmail: string,
  opts?: { client?: MagicLinkClient },
): Promise<RequestMagicLinkResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, emailSent: false, error: "That doesn't look like an email address." };
  }

  const viewer = await prisma.viewer.upsert({
    where: { email },
    update: {},
    create: { email },
    select: { id: true },
  });

  await prisma.magicLinkToken.updateMany({
    where: { viewerId: viewer.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });

  const rawToken = randomBytes(MAGIC_LINK_TOKEN_BYTES).toString("base64url");
  await prisma.magicLinkToken.create({
    data: {
      viewerId: viewer.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + MAGIC_LINK_TTL_MS),
    },
  });

  const client = opts?.client === "app" ? "app" : "web";
  const magicLinkUrl =
    client === "app"
      ? `${getSiteUrl()}/api/my-veewatch/auth/verify?token=${rawToken}&client=app`
      : `${getSiteUrl()}/api/my-veewatch/auth/verify?token=${rawToken}`;
  const sendResult = await sendMagicLinkEmail(email, magicLinkUrl, {
    app: client === "app",
  });
  return { ok: true, emailSent: sendResult.sent };
}

export interface VerifyMagicLinkResult {
  ok: boolean;
  viewerId?: string;
  error?: string;
}

/**
 * Consumes a magic-link token. The token is checked fresh on every
 * call (exists, unexpired, unused) — never trust a client-side
 * "already validated" flag. Marking it used and stamping
 * emailVerifiedAt happen in the same transaction, so replaying the
 * same link is a no-op rather than a second sign-in. The caller
 * (the verify route handler) creates the session cookie from the
 * returned viewerId — cookie mutation lives in the handler, not here.
 */
export async function verifyMagicLink(rawToken: string): Promise<VerifyMagicLinkResult> {
  if (!rawToken) return { ok: false, error: "This sign-in link is missing its token." };

  const row = await prisma.magicLinkToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    select: { id: true, viewerId: true, expiresAt: true, usedAt: true },
  });
  if (!row) return { ok: false, error: "This sign-in link is invalid." };
  if (row.usedAt) return { ok: false, error: "This sign-in link has already been used — request a new one." };
  if (row.expiresAt < new Date()) return { ok: false, error: "This sign-in link has expired — request a new one." };

  try {
    await prisma.$transaction([
      prisma.magicLinkToken.update({
        where: { id: row.id },
        data: { usedAt: new Date() },
      }),
      prisma.viewer.update({
        where: { id: row.viewerId },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);
  } catch {
    return { ok: false, error: "Something went wrong — try again." };
  }

  return { ok: true, viewerId: row.viewerId };
}
