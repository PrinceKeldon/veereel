import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import {
  getViewerWatchStates,
  getViewerFollows,
  getViewerShelves,
  type WatchEntry,
} from "@/lib/my-kilig/viewer-data";
import { TitleRail } from "@/components/TitleRail";
import { MyKiligCreateShelfForm } from "@/components/MyKiligCreateShelfForm";

export const dynamic = "force-dynamic"; // the diary is per-viewer live data

export const metadata = { title: "My Kilig — your shelf" };

/**
 * My Kilig — the personal half. Continue Watching first (the
 * diary), then Queued / Finished / Dropped, the titles you follow
 * (with new-episode counts since you followed), and your shelves.
 * Every saved title carries its cost to finish and cheapest
 * platform on the card line — the differentiator, from data
 * already on the title, never guessed.
 */
export default async function MyKiligPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const viewer = await getViewerSession();
  if (!viewer) redirect("/my-kilig/signin");

  const params = await searchParams;
  const [watchStates, follows, shelves] = await Promise.all([
    getViewerWatchStates(viewer.id),
    getViewerFollows(viewer.id),
    getViewerShelves(viewer.id),
  ]);

  const watching = watchStates.filter((w) => w.status === "WATCHING");
  const queued = watchStates.filter((w) => w.status === "QUEUED");
  const finished = watchStates.filter((w) => w.status === "FINISHED");
  const dropped = watchStates.filter((w) => w.status === "DROPPED");

  // Kipenzi, Inc. — Veereel's first native show — is the natural
  // first follow for a new diary: it lives on Instagram and drops
  // episodes there, so a viewer who follows it gets told here when
  // a new episode lands. Only shown while the diary is empty, so it
  // never nags someone who already has a shelf going.
  const kipenzi = watchStates.length === 0 && follows.length === 0 && shelves.length === 0
    ? await prisma.title.findFirst({
        where: { name: "Kipenzi, Inc.", isPublished: true },
        select: { id: true },
      })
    : null;

  return (
    <div>
      <header className="mb-8 max-w-2xl">
        <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
          Signed in as {viewer.displayName ?? viewer.email}
        </p>
        <h1 className="mb-2 font-[var(--font-display)] text-3xl font-semibold uppercase text-[var(--text)]">
          My Kilig
        </h1>
        {params.welcome === "1" ? (
          <p className="text-base leading-relaxed text-[var(--text-muted)]">
            Welcome in — this is your shelf. Save a title, check in the episode you&apos;re on, and
            it&apos;ll be waiting here when you come back. You stay signed in until you hit logout.
          </p>
        ) : (
          <p className="text-base leading-relaxed text-[var(--text-muted)]">
            Your diary and your shelves — private to you, unless you share a shelf by link.
          </p>
        )}
      </header>

      {watchStates.length === 0 && follows.length === 0 && shelves.length === 0 && (
        <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="mb-2 text-sm font-semibold text-[var(--text)]">Nothing on your shelf yet.</p>
          <p className="mb-3 text-sm leading-relaxed text-[var(--text-muted)]">
            Open any title and tap Watching or Queued, check in the episode you&apos;re on, or follow
            it to hear when new episodes land.{" "}
            <Link href="/kilig" className="text-[var(--accent-marigold)] underline underline-offset-2">
              Browse the catalogue
            </Link>{" "}
            to start.
          </p>
          {kipenzi && (
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              A good first follow:{" "}
              <Link href={`/title/${kipenzi.id}`} className="text-[var(--accent-marigold)] underline underline-offset-2">
                Kipenzi, Inc.
              </Link>{" "}
              — Veereel&apos;s first native show, dropping episodes on Instagram.
            </p>
          )}
        </section>
      )}

      <Suspense fallback={null}>
        {watching.length > 0 && (
          <TitleRail
            eyebrow="Continue watching"
            titles={watching.map((entry) => ({
              ...entry.title,
              matchedOn: progressLine(entry),
            }))}
          />
        )}
        {queued.length > 0 && (
          <TitleRail
            eyebrow="Queued"
            titles={queued.map((entry) => ({
              ...entry.title,
              matchedOn: costLine(entry),
            }))}
          />
        )}
        {finished.length > 0 && (
          <TitleRail
            eyebrow="Finished"
            titles={finished.map((entry) => ({
              ...entry.title,
              matchedOn: costLine(entry),
            }))}
          />
        )}
        {dropped.length > 0 && (
          <TitleRail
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
            <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent-marigold)]" />
            <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--text)] sm:text-3xl">
              Following
            </h2>
          </div>
          <ul className="mt-3 space-y-2 pl-[18px]">
            {follows.map((follow) => (
              <li key={follow.title.id} className="text-sm text-[var(--text-muted)]">
                <Link href={`/title/${follow.title.id}`} className="text-[var(--text)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)]">
                  {follow.title.name}
                </Link>
                {follow.newEpisodes != null && follow.newEpisodes > 0 ? (
                  <span className="text-[var(--accent-marigold)]">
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
          <p className="mt-3 pl-[18px] text-sm text-[var(--text-muted)]">
            New-episode alerts show here first. Email alerts arrive with the digest — it&apos;s
            still being built, so for now the in-app list is the alert.
          </p>
        </section>
      )}

      <section className="mb-10">
        <div className="mb-1 flex items-center gap-3">
          <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent-marigold)]" />
          <h2 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--text)] sm:text-3xl">
            My shelves
          </h2>
        </div>
        {shelves.length > 0 && (
          <ul className="mb-4 mt-3 space-y-2 pl-[18px]">
            {shelves.map((shelf) => (
              <li key={shelf.id} className="text-sm text-[var(--text-muted)]">
                <Link href={`/my-kilig/shelves/${shelf.id}`} className="text-[var(--text)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)]">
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
    </div>
  );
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
