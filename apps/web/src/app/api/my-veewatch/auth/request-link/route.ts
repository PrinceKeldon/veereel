import { NextResponse } from "next/server";
import { requestMagicLink } from "@/lib/my-kilig/magic-link";
import { jsonError } from "@/lib/my-kilig/route-auth";

/**
 * POST /api/my-veewatch/auth/request-link — { email }
 * Mints a magic link and sends it (via Resend when configured).
 * Always answers 200 for a well-formed email, whether or not the
 * address is already known — the endpoint can't be used to probe
 * registrations. When the email provider isn't configured yet,
 * emailSent is false and the response says so plainly.
 */
export async function POST(request: Request) {
  let body: { email?: unknown; client?: unknown; returnTo?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; client?: unknown; returnTo?: unknown };
  } catch {
    return jsonError("Send a JSON body with an email address.");
  }
  if (typeof body.email !== "string") {
    return jsonError("Send a JSON body with an email address.");
  }

  // "app" asks for the VeeWatch app's deep-link flow; anything else
  // is the existing web flow.
  const client = body.client === "app" ? "app" : "web";
  // returnTo rides along into the emailed link (validated again in
  // requestMagicLink) so the viewer lands back where they came from.
  const returnTo = typeof body.returnTo === "string" ? body.returnTo : undefined;
  const result = await requestMagicLink(body.email, { client, returnTo });
  if (!result.ok) {
    return jsonError(result.error ?? "That email address doesn't look right.");
  }
  return NextResponse.json({
    ok: true,
    emailSent: result.emailSent,
    message: result.emailSent
      ? "Check your inbox — your sign-in link is on its way (it expires in 30 minutes)."
      : "Email sending isn't set up yet, so no link could be sent. Ask the site admin to finish the email setup, then try again.",
  });
}
