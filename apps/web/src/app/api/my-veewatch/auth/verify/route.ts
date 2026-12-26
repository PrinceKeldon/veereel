import { NextResponse } from "next/server";
import { verifyMagicLink } from "@/lib/my-kilig/magic-link";
import { createViewerSession } from "@/lib/my-kilig/session";

/**
 * GET /api/my-veewatch/auth/verify?token=… — the magic-link landing.
 * Consumes the token (single-use, 30-minute expiry), stamps the
 * viewer verified, creates a persistent session and redirects into
 * My VeeWatch. A bad/used/expired link redirects back to sign-in with
 * the reason in the query, where the form shows it and offers a
 * fresh link — the link itself never carries the reason in a way
 * that leaks anything about the account.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = await verifyMagicLink(token);
  if (!result.ok || !result.viewerId) {
    const url = new URL("/my-veewatch/signin", request.url);
    url.searchParams.set("error", result.error ?? "That sign-in link didn't work.");
    return NextResponse.redirect(url);
  }

  await createViewerSession(result.viewerId);
  const url = new URL("/my-veewatch", request.url);
  url.searchParams.set("welcome", "1");
  return NextResponse.redirect(url);
}
