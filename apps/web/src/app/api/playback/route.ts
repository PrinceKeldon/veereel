import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import { jsonError } from "@/lib/my-kilig/route-auth";
import { guestMayPlayEpisode } from "@/lib/veewatch/playback-gate";
import { checkPlaybackEntitlement } from "@/lib/veewatch/entitlement";
import {
  createSignedPlaybackUrl,
  PlaybackNotConfiguredError,
} from "@/lib/veewatch/storage";

/**
 * GET /api/playback?episode=<id> — VeeWatch v1 (M1).
 *
 * Returns a short-lived signed stream URL for one published episode
 * plus its duration. The video lives in the private veewatch-media
 * bucket; the app never sees a permanent public URL.
 *
 * Auth is optional: a signed-in viewer is recognised for the
 * entitlement check, but playback works without a session while the
 * guest gate (lib/veewatch/playback-gate.ts — open question 4,
 * undecided) allows it. The entitlement hook
 * (lib/veewatch/entitlement.ts) is where each series owner's answer
 * is consulted; Kipenzi is partner zero and open.
 *
 * 404 — unknown episode, or not published. 401 — guest playback is
 * closed for this episode, sign in first. 403 — the series owner
 * hasn't opened playback. 503 — playback isn't configured (the
 * storage key is missing from the environment).
 */

const SIGNED_URL_TTL_SECONDS = 3600;

export async function GET(request: Request) {
  const episodeId = new URL(request.url).searchParams.get("episode");
  if (!episodeId) return jsonError("Send an episode id (?episode=<id>).");

  const episode = await prisma.episode.findUnique({
    where: { id: episodeId },
    select: {
      id: true,
      series: true,
      episodeNumber: true,
      kind: true,
      title: true,
      durationSeconds: true,
      videoObjectPath: true,
      status: true,
    },
  });
  if (!episode || episode.status !== "PUBLISHED") {
    return jsonError("That episode isn't available.", 404);
  }

  const viewer = await getViewerSession();
  if (!viewer && !guestMayPlayEpisode(episode.episodeNumber)) {
    return NextResponse.json(
      { error: "Sign in to My VeeWatch to watch this episode." },
      { status: 401 },
    );
  }

  const entitlement = checkPlaybackEntitlement(episode, viewer);
  if (!entitlement.allowed) return jsonError(entitlement.reason, 403);

  try {
    const streamUrl = await createSignedPlaybackUrl(
      episode.videoObjectPath,
      SIGNED_URL_TTL_SECONDS,
    );
    return NextResponse.json({
      episode: {
        id: episode.id,
        series: episode.series,
        episodeNumber: episode.episodeNumber,
        kind: episode.kind,
        title: episode.title,
        durationSeconds: episode.durationSeconds,
      },
      streamUrl,
      expiresIn: SIGNED_URL_TTL_SECONDS,
    });
  } catch (err) {
    if (err instanceof PlaybackNotConfiguredError) {
      return NextResponse.json(
        { error: "Playback isn't configured yet — the storage key is missing." },
        { status: 503 },
      );
    }
    throw err;
  }
}
