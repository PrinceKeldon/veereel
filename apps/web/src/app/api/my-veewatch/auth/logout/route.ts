import { NextResponse } from "next/server";
import { clearViewerSession } from "@/lib/my-kilig/session";

/**
 * POST /api/my-veewatch/auth/logout — ends the current session only.
 * Other devices stay signed in (each has its own ViewerSession
 * row); deleting the account is what signs every device out.
 * Always answers ok, even with no session — logout is idempotent.
 */
export async function POST() {
  await clearViewerSession();
  return NextResponse.json({ ok: true });
}
