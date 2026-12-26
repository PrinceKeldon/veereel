/**
 * Signed playback URLs for the veewatch-media bucket (Flowcast).
 *
 * The bucket is private: the app never gets a permanent public URL.
 * Each playback mints a short-lived signed URL through the Supabase
 * Storage REST API — the same call the M0 signed-URL check proved
 * on 26 Dec 2026 (Ep 1 HEAD 200). No new dependency: plain fetch
 * against the Storage API, service key from the environment.
 *
 * Env (server-only — set in Vercel; nothing here is public):
 * - SUPABASE_URL — defaults to the Flowcast project URL.
 * - SUPABASE_SERVICE_ROLE_KEY — no default. Without it the route
 *   answers 503 naming the missing config (PlaybackNotConfiguredError).
 *   The key is never logged, never returned, never stored anywhere
 *   by this code — it lives in the process environment only.
 */

export class PlaybackNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlaybackNotConfiguredError";
  }
}

const BUCKET = "veewatch-media";
const SUPABASE_URL =
  process.env.SUPABASE_URL ?? "https://eunhtpykwwlxwnehmmay.supabase.co";

/** Short-lived signed URL for one storage object (default 1 hour). */
export async function createSignedPlaybackUrl(
  objectPath: string,
  expiresInSeconds = 3600,
): Promise<string> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new PlaybackNotConfiguredError(
      "SUPABASE_SERVICE_ROLE_KEY is not set in the environment.",
    );
  }
  // Encode per segment: the object path's slashes stay slashes
  // (encodeURIComponent on the whole path would turn them into %2F).
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/sign/${BUCKET}/${encodedPath}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
      },
      body: JSON.stringify({ expiresIn: expiresInSeconds }),
    },
  );
  if (!res.ok) {
    throw new Error(`Storage sign failed (${res.status}) for ${objectPath}.`);
  }
  const data = (await res.json()) as { signedURL?: string };
  if (!data.signedURL) {
    throw new Error(`Storage sign returned no URL for ${objectPath}.`);
  }
  return `${SUPABASE_URL}/storage/v1${data.signedURL}`;
}
