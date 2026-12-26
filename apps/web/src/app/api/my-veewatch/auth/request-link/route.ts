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
  let body: { email?: unknown };
  try {
    body = (await request.json()) as { email?: unknown };
  } catch {
    return jsonError("Send a JSON body with an email address.");
  }
  if (typeof body.email !== "string") {
    return jsonError("Send a JSON body with an email address.");
  }

  const result = await requestMagicLink(body.email);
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
