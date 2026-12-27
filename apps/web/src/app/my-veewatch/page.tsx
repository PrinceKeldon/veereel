import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import {
  getViewerWatchStates,
  getViewerFollows,
  getViewerShelves,
  getViewerAppProgress,
  getCuratorFeed,
  type WatchEntry,
} from "@/lib/my-kilig/viewer-data";
import { TitleRail } from "@/components/TitleRail";
import { MyKiligCreateShelfForm } from "@/components/MyKiligCreateShelfForm";
import { CuratorFeedSection } from "@/components/CuratorFeedSection";
import { getCurrentCurator } from "@/lib/curator-actions";

export const dynamic = "force-dynamic"; // the diary is per-viewer live data

export const metadata = { title: "My VeeWatch — your shelf" };

type Tab = "curators" | "diary" | "shelves";

const TABS: { value: Tab; label: string }[] = [
  { value: "curators", label: "Curators I follow" },
  { value: "diary", label: "Diary" },
  { value: "shelves", label: "Shelves" },
];

/**
 * My VeeWatch — the personal half, in three tabs (?tab=, default
 * "curators"). Diary is the existing content (Continue Watching /
 * Queued / Finished / Dropped rails + the titles you follow, with
 * new-episode counts since you followed). Shelves is the existing
 * shelves list + create-shelf form. Curators I follow is the new
 * feed: one section per curator you follow, each post the
 * curator's own note on a pick, with a like, a + Shelf picker
 * and a Watch link. Every saved title carries its cost to finish
 * and cheapest platform on the card line — the differentiator,
 * from data already on the title, never guessed.
 */
export default async function MyKiligPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string; tab?: string }>;
}) {
  const viewer = await getViewerSession();
  if (!viewer) redirect("/my-veewatch/signin");

  const params = await searchParams;
  const tab: Tab = params.tab === "diary" || params.tab === "shelves" ? params.tab : "curators";

  const [watchStates, follows, shelves, appProgress, curatorFeed, curator] = await Promise.all([
    getViewerWatchStates(viewer.id),
    getViewerFollows(viewer.id),
    getViewerShelves(viewer.id),
    // App playback, from the same EpisodeProgress table the app
    // writes — read-only here, WatchState untouched.
    getViewerAppProgress(viewer.id),
    // getCuratorFeed returns [] when the follow tables don't exist
    // yet (migration not applied) — the page never 500s on that.
    tab === "curators" ? getCuratorFeed(viewer.id) : Promise.resolve([]),
    getCurrentCurator(),
  ]);

  const watching = watchStates.filter((w) => w.status === "WATCHING");
  const queued = watchStates.filter((w) => w.status === "QUEUED");
  const finished = watchStates.filter((w) => w.status === "FINISHED");
  const dropped = watchStates.filter((w) => w.status === "DROPPED");
  const appInProgress = appProgress.filter((p) => !p.completed && p.positionSeconds > 0);
  const appWatched = appProgress.filter((p) => p.completed);

  // Kipenzi, Inc. — Veereel's first native show — is the natural
  // first follow for a new diary: it lives on Instagram and drops
  // episodes there, so a viewer who follows it gets told here when
  // a new episode lands. Only shown while the diary is empty, so it
  // never nags someone who already has a shelf going.
  const kipenzi =
    watchStates.length === 0 && follows.length === 0 && shelves.length === 0
      ? await prisma.title.findFirst({
          where: { name: "Kipenzi, Inc.", isPublished: true },
          select: { id: true },
        })
      : null;

  const diaryIsEmpty = watchStates.length === 0 && follows.length === 0 && shelves.length === 0;

  // The paper section is the page's own — the layout stays dark
  // (signin/settings/shelf pages under it use dark tokens), so the
  // dashboard breaks out of the layout's container into a full-bleed
  // light paper sheet with rounded top corners, the mockup's My
  // Veereel treatment. Everything below lives on paper tokens.
  return (
    <div
      className="w-screen max-w-none rounded-t-[36px] bg-[var(--paper)] px-4 pb-16 pt-10 text-[var(--paper-ink)] sm:px-6"
      style={{ marginLeft: "calc(50% - 50vw)" }}
    >
      <div className="mx-auto max-w-6xl">
      <header className="mb-8 max-w-2xl">
        <p className="label mb-3 text-[var(--paper-muted)]">
          Signed in as {viewer.displayName ?? viewer.email}
        </p>
        <h1 className="display h-display-section mb-2 text-[var(--paper-ink)]">
          My VeeWatch
        </h1>
        {params.welcome === "1" ? (
          <p className="text-lg leading-relaxed text-[var(--paper-muted)]">
            Welcome in — this is your shelf. Save a title, check in the episode you&apos;re on, and
            it&apos;ll be waiting here when you come back. You stay signed in until you hit logout.
          </p>
        ) : (
          <p className="text-lg leading-relaxed text-[var(--paper-muted)]">
            Your diary and your shelves — private to you, unless you share a shelf by link.
          </p>
        )}
        {!curator && (
          <p className="mt-4 text-base leading-relaxed">
            <Link href="/claim" className="font-semibold text-[var(--accent)] underline underline-offset-2">
              Start curating →
            </Link>{" "}
            <span className="text-[var(--paper-muted)]">
              Claim a name and build collections of your own.
            </span>
          </p>
        )}
      </header>

      <nav aria-label="My VeeWatch sections" className="mb-10 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/my-veewatch?tab=${t.value}`}
            aria-current={tab === t.value ? "page" : undefined}
            className={`flex items-center gap-2 rounded-full border px-5 py-3 text-base font-extrabold transition-colors ${
              tab === t.value
                ? "border-[var(--paper-ink)] bg-[var(--paper-ink)] text-[var(--paper)]"
                : "border-[var(--paper-line)] bg-white text-[var(--paper-ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            }`}
          >
            {t.value === "curators" && (
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            )}
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "curators" && (
        <>
          {curatorFeed.length === 0 ? (
            <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
              <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">
                You&apos;re not following any curators yet.
              </p>
              <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                Curators are the people whose taste you trust — follow one and their recommendations
                show up here, in their own words.{" "}
                <Link href="/discover/curators" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                  Browse the curators
                </Link>{" "}
                to find someone whose taste matches yours.
              </p>
            </section>
          ) : (
            <>
              {curatorFeed.map((section) => (
                <CuratorFeedSection key={section.curator.id} section={section} shelves={shelves} />
              ))}
              <p className="mb-10 text-lg leading-relaxed text-[var(--paper-muted)]">
                Looking for more taste to follow?{" "}
                <Link href="/discover/curators" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                  Browse all curators
                </Link>
                .
              </p>
            </>
          )}
        </>
      )}

      {tab === "diary" && (
        <>
          {diaryIsEmpty && (
            <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
              <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">Nothing on your shelf yet.</p>
              <p className="mb-3 text-base leading-relaxed text-[var(--paper-muted)]">
                Open any title and tap Watching or Queued, check in the episode you&apos;re on, or follow
                it to hear when new episodes land.{" "}
                <Link href="/discover" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                  Browse the catalogue
                </Link>{" "}
                to start.
              </p>
              {kipenzi && (
                <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                  A good first follow:{" "}
                  <Link href={`/title/${kipenzi.id}`} className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    Kipenzi, Inc.
                  </Link>{" "}
                  — Veereel&apos;s first native show, dropping episodes on Instagram.
                </p>
              )}
            </section>
          )}

          <section className="mb-10">
            <div className="mb-1 flex items-center gap-3">
              <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--paper-ink)] sm:text-3xl">
                In the VeeWatch app
              </h2>
            </div>
            {appProgress.length === 0 ? (
              <p className="mt-3 pl-[18px] text-base text-[var(--paper-muted)]">
                Nothing watched in the app yet — Episode 1 of Kipenzi, Inc. is free to start in
                VeeWatch, and you can also{" "}
                <Link
                  href="/watch/kipenzi/1"
                  className="font-semibold text-[var(--accent)] underline underline-offset-2"
                >
                  watch it right here in your browser
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-3 space-y-2 pl-[18px]">
                {appInProgress.map((entry) => (
                  <li key={entry.episodeId} className="text-base text-[var(--paper-muted)]">
                    <span className="font-semibold text-[var(--paper-ink)]">
                      {entry.series} · Episode {entry.episodeNumber} — {entry.title}
                    </span>{" "}
                    · {formatClock(entry.positionSeconds)} of {formatClock(entry.durationSeconds)}{" "}
                    ·{" "}
                    <a
                      href={`veewatch://watch/${entry.episodeId}`}
                      className="font-semibold text-[var(--accent)] underline underline-offset-2"
                    >
                      Continue in the app →
                    </a>{" "}
                    ·{" "}
                    <Link
                      href={`/watch/kipenzi/${entry.episodeNumber}`}
                      className="font-semibold text-[var(--accent)] underline underline-offset-2"
                    >
                      Continue here →
                    </Link>
                  </li>
                ))}
                {appWatched.map((entry) => (
                  <li key={entry.episodeId} className="text-base text-[var(--paper-muted)]">
                    <span className="font-semibold text-[var(--paper-ink)]">
                      {entry.series} · Episode {entry.episodeNumber} — {entry.title}
                    </span>{" "}
                    · Watched ✓
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Suspense fallback={null}>
            {watching.length > 0 && (
              <TitleRail
                tone="paper"
                eyebrow="Continue watching"
                titles={watching.map((entry) => ({
                  ...entry.title,
                  matchedOn: progressLine(entry),
                }))}
              />
            )}
            {queued.length > 0 && (
              <TitleRail
                tone="paper"
                eyebrow="Queued"
                titles={queued.map((entry) => ({
                  ...entry.title,
                  matchedOn: costLine(entry),
                }))}
              />
            )}
            {finished.length > 0 && (
              <TitleRail
                tone="paper"
                eyebrow="Finished"
                titles={finished.map((entry) => ({
                  ...entry.title,
                  matchedOn: costLine(entry),
                }))}
              />
            )}
            {dropped.length > 0 && (
              <TitleRail
                tone="paper"
                eyebrow="Dropped"
                titles={dropped.map((entry) => ({
                  ...entry.title,
                  matchedOn: costLine(entry),
                }))}
              />
            )}
          </Suspense>

          {follows.length > 0 && (
            <section className="mb-10">
              <div className="mb-1 flex items-center gap-3">
                <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--paper-ink)] sm:text-3xl">
                  Following
                </h2>
              </div>
              <ul className="mt-3 space-y-2 pl-[18px]">
                {follows.map((follow) => (
                  <li key={follow.title.id} className="text-base text-[var(--paper-muted)]">
                    <Link href={`/title/${follow.title.id}`} className="font-semibold text-[var(--paper-ink)] underline decoration-[var(--paper-line)] underline-offset-2 hover:text-[var(--accent)]">
                      {follow.title.name}
                    </Link>
                    {follow.newEpisodes != null && follow.newEpisodes > 0 ? (
                      <span className="text-[var(--accent)]">
                        {" "}
                        · {follow.newEpisodes} new episode{follow.newEpisodes === 1 ? "" : "s"} since you followed
                      </span>
                    ) : (
                      <span> · no new episodes yet</span>
                    )}
                    {follow.notifyEmail && <span> · email alerts on</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 pl-[18px] text-base text-[var(--paper-muted)]">
                New-episode alerts show here first. Email alerts arrive with the digest — it&apos;s
                still being built, so for now the in-app list is the alert.
              </p>
            </section>
          )}
        </>
      )}

      {tab === "shelves" && (
        <section className="mb-10">
          <div className="mb-1 flex items-center gap-3">
            <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
            <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--paper-ink)] sm:text-3xl">
              My shelves
            </h2>
          </div>
          {shelves.length > 0 && (
            <ul className="mb-4 mt-3 space-y-2 pl-[18px]">
              {shelves.map((shelf) => (
                <li key={shelf.id} className="text-base text-[var(--paper-muted)]">
                  <Link href={`/my-veewatch/shelves/${shelf.id}`} className="font-semibold text-[var(--paper-ink)] underline decoration-[var(--paper-line)] underline-offset-2 hover:text-[var(--accent)]">
                    {shelf.name}
                  </Link>{" "}
                  · {shelf.itemCount} title{shelf.itemCount === 1 ? "" : "s"}
                  {shelf.shareToken && <span> · shared by link</span>}
                </li>
              ))}
            </ul>
          )}
          <div className="max-w-md pl-[18px]">
            <MyKiligCreateShelfForm />
          </div>
        </section>
      )}
      </div>
    </div>
  );
}

/** "0:42" — the app's formatDuration, for the web's app-progress lines. */
function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** "Ep 23 of 71 · about $26.35 to finish · Free on ReelShort" — progress first, then the cost edge. */
function progressLine(entry: WatchEntry): string {
  const bits: string[] = [];
  if (entry.title.episodeCount != null) {
    bits.push(`Ep ${entry.currentEpisode} of ${entry.title.episodeCount}`);
  } else if (entry.currentEpisode > 0) {
    bits.push(`Ep ${entry.currentEpisode}`);
  }
  return [...bits, costLine(entry)].filter(Boolean).join(" · ");
}

/** "About $26.35 to finish · Free on ReelShort" — cost to finish and cheapest platform, or nothing when unknown. */
function costLine(entry: WatchEntry): string {
  return [entry.title.cost.costLine, entry.title.cost.cheapestLine].filter((s): s is string => s != null).join(" · ");
}
