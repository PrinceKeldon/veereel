import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import { guestMayPlayEpisode } from "@/lib/veewatch/playback-gate";
import {
  KIPENZI_SERIES,
  episodeLabel,
  formatClock,
  getWatchEpisodes,
} from "@/lib/veewatch/web-player";

// force-dynamic: signed cover URLs expire and the lock state depends
// on the viewer's session — this page is never prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Watch Kipenzi, Inc.",
  description:
    "Watch Veereel's first native show in your browser — the trailer and Episode 1 are free, Episodes 2–4 need a sign-in.",
  // Gated, app-like page: not a discovery page, so it stays out of
  // the sitemap and out of search results.
  robots: { index: false, follow: true },
};

/**
 * /watch/kipenzi — the VeeWatch web player series page. The episode
 * list for Kipenzi, Inc., each row opening its watch page. Locked
 * episodes (Ep 2–4 for guests) link straight to sign-in with a
 * return-to, so the viewer lands back on the episode.
 */
export default async function WatchKipenziPage() {
  const [viewer, episodes, kipenziTitle] = await Promise.all([
    getViewerSession(),
    getWatchEpisodes(KIPENZI_SERIES),
    prisma.title.findFirst({
      where: { name: KIPENZI_SERIES, isPublished: true },
      select: { id: true },
    }),
  ]);

  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 pb-16 pt-8 text-[var(--text)]">
      <div className="mx-auto max-w-2xl">
        <p className="mb-6">
          {kipenziTitle ? (
            <Link
              href={`/title/${kipenziTitle.id}`}
              className="text-sm text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)]"
            >
              ← Kipenzi, Inc.
            </Link>
          ) : (
            <Link
              href="/discover"
              className="text-sm text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)]"
            >
              ← Browse the catalogue
            </Link>
          )}
        </p>

        <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
          VeeWatch · Watch in your browser
        </p>
        <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold uppercase leading-none tracking-wide sm:text-4xl">
          Kipenzi, Inc.
        </h1>
        <p className="mb-8 text-base leading-relaxed text-[var(--text-muted)]">
          Veereel&apos;s first native show — watch it here, in your browser. The trailer and
          Episode 1 are free; Episodes 2–4 need a sign-in.
        </p>

        {episodes.length === 0 ? (
          <p className="text-base text-[var(--text-muted)]">
            No episodes to watch yet — check back soon.
          </p>
        ) : (
          <ul className="space-y-3">
            {episodes.map((episode) => {
              const locked = !viewer && !guestMayPlayEpisode(episode.episodeNumber);
              const href = locked
                ? `/my-veewatch/signin?returnTo=${encodeURIComponent(`/watch/kipenzi/${episode.episodeNumber}`)}`
                : `/watch/kipenzi/${episode.episodeNumber}`;
              return (
                <li key={episode.id}>
                  <Link
                    href={href}
                    className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:border-[var(--accent-marigold)]"
                  >
                    {episode.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={episode.coverUrl}
                        alt=""
                        className="h-24 w-14 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-24 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] font-[var(--font-display)] text-xl text-[var(--text-muted)]">
                        {episode.episodeNumber}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                        {episodeLabel(episode.episodeNumber, episode.kind)}
                      </span>
                      <span className="block truncate text-base font-semibold">{episode.title}</span>
                      <span className="block text-sm text-[var(--text-muted)]">
                        {formatClock(episode.durationSeconds)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-[var(--accent-marigold)]">
                      {locked ? "Sign in to watch" : "Watch →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
