"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * VeeWatch web player (v1) — an HTML5 <video> in a 9:16 frame with
 * native controls. The signed stream URL comes from /api/playback
 * (same guest gate and entitlement as the app); signed-in viewers
 * resume from /api/progress and their position is posted back,
 * throttled, so Continue Watching on the web and in the app share
 * the same table. On the end of an episode the player auto-advances
 * to the next one. Custom auto-hide controls (the app's M5 fix) are
 * a follow-up, not v1.
 */
const PROGRESS_POST_INTERVAL_SECONDS = 5;

type VeeWatchWebPlayerProps = {
  episodeId: string;
  episodeLabel: string;
  title: string;
  posterUrl: string | null;
  signedIn: boolean;
  nextHref: string | null;
  nextLabel: string | null;
};

export function VeeWatchWebPlayer({
  episodeId,
  episodeLabel,
  title,
  posterUrl,
  signedIn,
  nextHref,
  nextLabel,
}: VeeWatchWebPlayerProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastPostedRef = useRef(0);
  const resumeAppliedRef = useRef(false);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ended, setEnded] = useState(false);

  // The signed stream URL, minted fresh on every mount/episode
  // change (1-hour TTL). A 401 here means the guest gate closed —
  // the server page already shows the sign-in panel for that case,
  // so this is the belt-and-braces path (e.g. session expired
  // mid-watch).
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNeedsSignIn(false);
    setStreamUrl(null);
    fetch(`/api/playback?episode=${encodeURIComponent(episodeId)}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setNeedsSignIn(true);
          setLoading(false);
          return;
        }
        const data = (await res.json()) as { streamUrl?: string; error?: string };
        if (!res.ok || !data.streamUrl) {
          setError(data.error ?? "Couldn't load this episode.");
          setLoading(false);
          return;
        }
        setStreamUrl(data.streamUrl);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Couldn't load this episode — check your connection and try again.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [episodeId]);

  // Resume point for signed-in viewers, from the same progress
  // table the app writes. Applied once, when the video's metadata
  // lands — never rewound after the viewer has scrubbed.
  useEffect(() => {
    if (!signedIn || !streamUrl || resumeAppliedRef.current) return;
    let cancelled = false;
    fetch(`/api/progress?episodeId=${encodeURIComponent(episodeId)}`)
      .then(async (res) => {
        if (cancelled || !res.ok) return;
        const data = (await res.json()) as {
          progress?: { positionSeconds: number; durationSeconds: number }[];
        };
        const row = data.progress?.[0];
        const video = videoRef.current;
        if (!row || !video) return;
        if (row.positionSeconds > 0 && row.positionSeconds < row.durationSeconds - 10) {
          video.currentTime = row.positionSeconds;
        }
        resumeAppliedRef.current = true;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn, streamUrl, episodeId]);

  function postProgress(positionSeconds: number) {
    if (!signedIn) return;
    lastPostedRef.current = positionSeconds;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ episodeId, positionSeconds }),
    }).catch(() => undefined);
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video || !signedIn) return;
    const position = Math.floor(video.currentTime);
    if (Math.abs(position - lastPostedRef.current) >= PROGRESS_POST_INTERVAL_SECONDS) {
      postProgress(position);
    }
  }

  function handlePause() {
    const video = videoRef.current;
    if (video && signedIn) postProgress(Math.floor(video.currentTime));
  }

  function handleEnded() {
    const video = videoRef.current;
    if (video && signedIn) postProgress(Math.floor(video.duration || 0));
    setEnded(true);
    if (nextHref) router.push(nextHref);
  }

  function reload() {
    setError(null);
    setNeedsSignIn(false);
    setLoading(true);
    setStreamUrl(null);
    // Re-run the fetch by remounting the effect: bump the episode
    // key through a state-free reload is overkill — a plain page
    // reload mints a fresh signed URL.
    window.location.reload();
  }

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="overflow-hidden rounded-2xl bg-black">
        {loading && (
          <div className="flex aspect-[9/16] w-full items-center justify-center">
            <p className="text-base text-[var(--text-muted)]">Loading your episode…</p>
          </div>
        )}
        {needsSignIn && (
          <div className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-lg font-semibold text-[var(--text)]">Sign in to watch this episode</p>
            <p className="text-base text-[var(--text-muted)]">
              The trailer and Episode 1 are free — this one opens once you&apos;re signed in.
            </p>
            <Link
              href="/my-veewatch/signin"
              className="rounded-xl bg-[var(--accent-marigold)] px-5 py-2.5 text-base font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              Sign in
            </Link>
          </div>
        )}
        {error && (
          <div className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-base text-[var(--text)]">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="rounded-xl bg-[var(--accent-marigold)] px-5 py-2.5 text-base font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              Try again
            </button>
          </div>
        )}
        {streamUrl && !needsSignIn && !error && (
          <video
            ref={videoRef}
            key={episodeId}
            src={streamUrl}
            poster={posterUrl ?? undefined}
            controls
            playsInline
            preload="metadata"
            className="aspect-[9/16] w-full bg-black object-contain"
            onTimeUpdate={handleTimeUpdate}
            onPause={handlePause}
            onEnded={handleEnded}
          />
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {episodeLabel} · {title}
        </p>
        {ended && !nextHref && (
          <p className="shrink-0 text-sm font-semibold text-[var(--accent-marigold)]">
            That&apos;s the last episode so far
          </p>
        )}
        {nextHref && nextLabel && (
          <Link
            href={nextHref}
            className="shrink-0 text-sm font-semibold text-[var(--accent-marigold)] underline underline-offset-2"
          >
            Up next: {nextLabel} →
          </Link>
        )}
      </div>
    </div>
  );
}
