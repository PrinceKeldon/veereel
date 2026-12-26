import { NextResponse } from "next/server";
import { verifyMagicLink } from "@/lib/my-kilig/magic-link";
import { createViewerSession, createViewerSessionToken } from "@/lib/my-kilig/session";

/**
 * GET /api/my-veewatch/auth/verify?token=… — the magic-link landing.
 * Consumes the token (single-use, 30-minute expiry), stamps the
 * viewer verified, creates a persistent session and redirects into
 * My VeeWatch. A bad/used/expired link redirects back to sign-in with
 * the reason in the query, where the form shows it and offers a
 * fresh link — the link itself never carries the reason in a way
 * that leaks anything about the account.
 *
 * ?client=app — the VeeWatch app's flow. No cookie is set (the app
 * has no cookie jar); instead the raw session token travels once,
 * inside the deep link the app opens (veewatch://auth/verified),
 * and the app stores it in its own secure storage. The token is
 * never logged and never returned anywhere else.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = params.get("token") ?? "";
  const client = params.get("client") === "app" ? "app" : "web";
  const result = await verifyMagicLink(token);
  if (!result.ok || !result.viewerId) {
    const url = new URL("/my-veewatch/signin", request.url);
    url.searchParams.set("error", result.error ?? "That sign-in link didn't work.");
    return NextResponse.redirect(url);
  }

  if (client === "app") {
    const sessionToken = await createViewerSessionToken(result.viewerId);
    return NextResponse.redirect(
      `veewatch://auth/verified?session=${encodeURIComponent(sessionToken)}`,
    );
  }

  await createViewerSession(result.viewerId);
  const url = new URL("/my-veewatch", request.url);
  url.searchParams.set("welcome", "1");
  return NextResponse.redirect(url);
}
