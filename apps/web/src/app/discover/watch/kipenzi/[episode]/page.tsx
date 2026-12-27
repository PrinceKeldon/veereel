import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewerSession } from "@/lib/my-kilig/session";
import { guestMayPlayEpisode } from "@/lib/veewatch/playback-gate";
import { VeeWatchWebPlayer } from "@/components/VeeWatchWebPlayer";
import {
  KIPENZI_SERIES,
  episodeLabel,
  formatClock,
  getWatchEpisodes,
} from "@/lib/veewatch/web-player";

// force-dynamic: the signed stream URL and the lock state depend on
// the viewer's session — this page is never prerendered.
export const dynamic = "force-dynamic";

interface WatchEpisodePageProps {
  params: Promise<{ episode: string }>;
}

export async function generateMetadata({ params }: WatchEpisodePageProps): Promise<Metadata> {
  const { episode } = await params;
  const n = Number(episode);
  if (!Number.isInteger(n) || n < 0) return {};
  const episodes = await getWatchEpisodes(KIPENZI_SERIES);
  const current = episodes.find((e) => e.episodeNumber === n);
  if (!current) return {};
  return {
    title: `Kipenzi, Inc. — ${episodeLabel(current.episodeNumber, current.kind)}`,
    description: `${episodeLabel(current.episodeNumber, current.kind)} of Kipenzi, Inc.: ${current.title}`,
    // Gated, app-like page: not a discovery page, so it stays out of
    // the sitemap and out of search results.
    robots: { index: false, follow: true },
  };
}

/**
 * /watch/kipenzi/<n> — one episode in the browser. The player mints
 * its signed stream URL from /api/playback, resumes from
 * /api/progress for signed-in viewers and auto-advances on the end
 * card. A guest on Ep 2–4 gets the sign-in prompt with a return-to,
 * not the player — the gate itself lives on /api/playback, this is
 * just the friendly face of it.
 */
export default async function WatchEpisodePage({ params }: WatchEpisodePageProps) {
  const { episode } = await params;
  const n = Number(episode);
  if (!Number.isInteger(n) || n < 0) notFound();

  const [viewer, episodes] = await Promise.all([
    getViewerSession(),
    getWatchEpisodes(KIPENZI_SERIES),
  ]);
  const current = episodes.find((e) => e.episodeNumber === n);
  if (!current) notFound();

  const locked = !viewer && !guestMayPlayEpisode(current.episodeNumber);
  const next = episodes.find((e) => e.episodeNumber > n) ?? null;
  const returnTo = `/watch/kipenzi/${n}`;

  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 pb-16 pt-8 text-[var(--text)]">
      <div className="mx-auto max-w-2xl">
        <p className="mb-6">
          <Link
            href="/watch/kipenzi"
            className="text-sm text-[var(--text-muted)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)]"
          >
            ← All episodes
          </Link>
        </p>

        <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
          Kipenzi, Inc. · {episodeLabel(current.episodeNumber, current.kind)}
        </p>
        <h1 className="mb-6 font-[var(--font-display)] text-3xl font-semibold uppercase leading-tight tracking-wide sm:text-4xl">
          {current.title}
        </h1>

        {locked ? (
          <section className="mx-auto mb-8 w-full max-w-[400px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
            <p className="mb-2 text-lg font-semibold">
              {episodeLabel(current.episodeNumber, current.kind)} needs a sign-in
            </p>
            <p className="mb-5 text-base leading-relaxed text-[var(--text-muted)]">
              The trailer and Episode 1 are free — Episodes 2–4 open once you&apos;re signed in
              to My VeeWatch. No password, just your email.
            </p>
            <Link
              href={`/my-veewatch/signin?returnTo=${encodeURIComponent(returnTo)}`}
              className="inline-block rounded-xl bg-[var(--accent-marigold)] px-5 py-2.5 text-base font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              Sign in to watch
            </Link>
            <p className="mt-4 text-sm text-[var(--text-muted)]">
              Or{" "}
              <Link
                href="/watch/kipenzi/1"
                className="font-semibold text-[var(--accent-marigold)] underline underline-offset-2"
              >
                watch Episode 1 free
              </Link>
            </p>
          </section>
        ) : (
          <div className="mb-8">
            <VeeWatchWebPlayer
              episodeId={current.id}
              episodeLabel={episodeLabel(current.episodeNumber, current.kind)}
              title={current.title}
              posterUrl={current.coverUrl}
              signedIn={!!viewer}
              nextHref={next ? `/watch/kipenzi/${next.episodeNumber}` : null}
              nextLabel={next ? episodeLabel(next.episodeNumber, next.kind) : null}
            />
          </div>
        )}

        <section>
          <h2 className="mb-3 font-[var(--font-display)] text-xl font-semibold uppercase tracking-wide">
            Episodes
          </h2>
          <ul className="space-y-2">
            {episodes.map((episode) => {
              const isCurrent = episode.episodeNumber === n;
              const episodeLocked = !viewer && !guestMayPlayEpisode(episode.episodeNumber);
              const href = episodeLocked
                ? `/my-veewatch/signin?returnTo=${encodeURIComponent(`/watch/kipenzi/${episode.episodeNumber}`)}`
                : `/watch/kipenzi/${episode.episodeNumber}`;
              return (
                <li key={episode.id}>
                  <Link
                    href={href}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-base transition-colors ${
                      isCurrent
                        ? "border-[var(--accent-marigold)] bg-[var(--surface)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-marigold)]"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="mr-2 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                        {episodeLabel(episode.episodeNumber, episode.kind)}
                      </span>
                      <span className="font-semibold">{episode.title}</span>{" "}
                      <span className="text-sm text-[var(--text-muted)]">
                        · {formatClock(episode.durationSeconds)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-[var(--accent-marigold)]">
                      {isCurrent ? "Now playing" : episodeLocked ? "Sign in" : "Watch →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
