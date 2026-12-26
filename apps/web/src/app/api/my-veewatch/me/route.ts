import { NextResponse } from "next/server";
import { getViewerSession } from "@/lib/my-kilig/session";

/**
 * GET /api/my-veewatch/me — who is signed in, or null. The web UI
 * and the future VeeWatch app both read this to decide whether to
 * show the diary or the sign-in prompt. Never 401s: "nobody" is a
 * normal answer here, not an error.
 */
export async function GET() {
  const viewer = await getViewerSession();
  return NextResponse.json({ viewer });
}
