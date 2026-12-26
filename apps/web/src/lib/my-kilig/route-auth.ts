import { NextResponse } from "next/server";
import { getViewerSession, type ViewerSessionInfo } from "@/lib/my-kilig/session";

/**
 * The guard every My VeeWatch API route calls first. Returns the
 * viewer when the session cookie holds a live session, or a 401
 * JSON response otherwise — the caller returns that response
 * verbatim. Route handlers never read the cookie themselves.
 */
export async function getViewerOr401(): Promise<
  { viewer: ViewerSessionInfo } | { response: NextResponse }
> {
  const viewer = await getViewerSession();
  if (!viewer) {
    return { response: NextResponse.json({ error: "Sign in to My VeeWatch first." }, { status: 401 }) };
  }
  return { viewer };
}

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
