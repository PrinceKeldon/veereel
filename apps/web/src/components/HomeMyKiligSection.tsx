import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import {
  getViewerWatchStates,
  getViewerShelves,
  getCuratorFeed,
  type WatchEntry,
} from "@/lib/my-kilig/viewer-data";
import { getCurrentCurator } from "@/lib/curator-actions";
import { TitleRail } from "@/components/TitleRail";
import { CuratorFeedSection } from "@/components/CuratorFeedSection";
import { MyKiligCreateShelfForm } from "@/components/MyKiligCreateShelfForm";

export type HomeKiligTab = "curators" | "diary" | "shelves";

const TABS: { value: HomeKiligTab; label: string }[] = [
  { value: "curators", label: "Curators I follow" },
  { value: "diary", label: "Diary" },
  { value: "shelves", label: "Shelves" },
];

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

/**
 * My Kilig on the homepage — the mockup's light-paper section, in
 * the mockup's position (after the Featured takeover, before the
 * rest of the rails): Diary / Shelves / Curators I follow tabs
 * (?kiligTab=, default "curators") and the followed curators' feed.
 * The full curators directory does NOT live here — it has its own
 * page at /curators, reached from the "Browse curators" link below
 * the feed. All real data — the same reads as the My Kilig page
 * itself.
 *
 * A signed-out visitor still sees the section: the tabs and the
 * feed area point at sign-in. Nothing here is invented: an empty
 * feed, an empty diary or no curators each render an honest empty
 * line, never a placeholder pick.
 *
 * Starting to curate — claiming a name — lives in the header below
 * for anyone who hasn't claimed one ("Start curating →" to /claim).
 * The desktop nav also carries it (IdentityNavLink), but that link
 * hides on phones, so the section carries its own copy for mobile.
 */
export async function HomeMyKiligSection({
  tab,
  preservedQs,
}: {
  tab: HomeKiligTab;
  /** The page's other query params to keep on tab links, e.g. "mood=revenge" — "" when none. */
  preservedQs: string;
}) {
  const viewer = await getViewerSession();
  const [watchStates, shelves, curatorFeed, curator, kipenzi] = await Promise.all([
    viewer ? getViewerWatchStates(viewer.id) : Promise.resolve([] as WatchEntry[]),
    viewer ? getViewerShelves(viewer.id) : Promise.resolve([]),
    viewer && tab === "curators" ? getCuratorFeed(viewer.id) : Promise.resolve([]),
    getCurrentCurator(),
    // Kipenzi, Inc. — Veereel's first native show — is the natural
    // first follow for a new diary (same as the My Kilig page): it
    // lives on Instagram and drops episodes there. Only fetched
    // while the diary is empty, so it never nags someone who
    // already has a shelf going.
    tab === "diary" && viewer
      ? prisma.title.findFirst({ where: { name: "Kipenzi, Inc.", isPublished: true }, select: { id: true } })
      : Promise.resolve(null),
  ]);

  const watching = watchStates.filter((w) => w.status === "WATCHING");
  const queued = watchStates.filter((w) => w.status === "QUEUED");
  const finished = watchStates.filter((w) => w.status === "FINISHED");
  const dropped = watchStates.filter((w) => w.status === "DROPPED");
  const diaryIsEmpty = watchStates.length === 0 && shelves.length === 0;

  const tabHref = (value: HomeKiligTab) =>
    `/?kiligTab=${value}${preservedQs ? `&${preservedQs}` : ""}#my-kilig`;

  return (
    <section
      id="my-kilig"
      className="mb-16 w-screen max-w-none rounded-[36px] bg-[var(--paper)] px-4 pb-16 pt-10 text-[var(--paper-ink)] sm:mb-20 sm:px-6"
      style={{ marginLeft: "calc(50% - 50vw)" }}
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 max-w-2xl">
          <h2 className="display h-display-section mb-2 text-[var(--paper-ink)]">
            My Kilig<span className="text-[var(--accent)]">*</span>
          </h2>
          <p className="text-lg leading-relaxed text-[var(--paper-muted)]">
            Your diary and your shelves — private to you, unless you share a shelf by link.
          </p>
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

        <nav aria-label="My Kilig sections" className="mb-10 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.value}
              href={tabHref(t.value)}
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
            {!viewer ? (
              <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
                <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">
                  Sign in to see the curators you follow.
                </p>
                <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                  Curators are the people whose taste you trust — follow one and their recommendations
                  show up here, in their own words.{" "}
                  <Link href="/my-kilig/signin" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    Sign in to My Kilig
                  </Link>{" "}
                  to start, or{" "}
                  <Link href="/kilig/curators" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    browse the curators
                  </Link>
                  .
                </p>
              </section>
            ) : curatorFeed.length === 0 ? (
              <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
                <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">
                  You&apos;re not following any curators yet.
                </p>
                <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                  Curators are the people whose taste you trust — follow one and their recommendations
                  show up here, in their own words.{" "}
                  <Link href="/kilig/curators" className="font-semibold text-[var(--accent)] underline underline-offset-2">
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
                  <Link href="/kilig/curators" className="font-semibold text-[var(--accent)] underline underline-offset-2">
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
            {!viewer ? (
              <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
                <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">Sign in to see your diary.</p>
                <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                  Your Continue Watching, Queued, Finished and Dropped lists live here, private to you.{" "}
                  <Link href="/my-kilig/signin" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    Sign in to My Kilig
                  </Link>
                  .
                </p>
              </section>
            ) : (
              <>
                {diaryIsEmpty && (
                  <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
                    <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">Nothing on your shelf yet.</p>
                    <p className="mb-3 text-base leading-relaxed text-[var(--paper-muted)]">
                      Open any title and tap Watching or Queued, check in the episode you&apos;re on, or
                      follow it to hear when new episodes land.{" "}
                      <Link href="/kilig" className="font-semibold text-[var(--accent)] underline underline-offset-2">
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
                {watching.length > 0 && (
                  <TitleRail
                    tone="paper"
                    eyebrow="Continue watching"
                    titles={watching.map((entry) => ({ ...entry.title, matchedOn: progressLine(entry) }))}
                  />
                )}
                {queued.length > 0 && (
                  <TitleRail
                    tone="paper"
                    eyebrow="Queued"
                    titles={queued.map((entry) => ({ ...entry.title, matchedOn: costLine(entry) }))}
                  />
                )}
                {finished.length > 0 && (
                  <TitleRail
                    tone="paper"
                    eyebrow="Finished"
                    titles={finished.map((entry) => ({ ...entry.title, matchedOn: costLine(entry) }))}
                  />
                )}
                {dropped.length > 0 && (
                  <TitleRail
                    tone="paper"
                    eyebrow="Dropped"
                    titles={dropped.map((entry) => ({ ...entry.title, matchedOn: costLine(entry) }))}
                  />
                )}
              </>
            )}
          </>
        )}

        {tab === "shelves" && (
          <>
            {!viewer ? (
              <section className="mb-10 max-w-2xl rounded-2xl border border-[var(--paper-line)] bg-white p-6">
                <p className="mb-2 text-lg font-semibold text-[var(--paper-ink)]">Sign in to see your shelves.</p>
                <p className="text-base leading-relaxed text-[var(--paper-muted)]">
                  Shelves are your own collections of titles, shareable by link when you choose.{" "}
                  <Link href="/my-kilig/signin" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    Sign in to My Kilig
                  </Link>
                  .
                </p>
              </section>
            ) : (
              <section className="mb-10">
                <div className="mb-1 flex items-center gap-3">
                  <span aria-hidden="true" className="h-7 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                  <h3 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-none tracking-wide text-[var(--paper-ink)] sm:text-3xl">
                    My shelves
                  </h3>
                </div>
                {shelves.length > 0 && (
                  <ul className="mb-4 mt-3 space-y-2 pl-[18px]">
                    {shelves.map((shelf) => (
                      <li key={shelf.id} className="text-base text-[var(--paper-muted)]">
                        <Link
                          href={`/my-kilig/shelves/${shelf.id}`}
                          className="font-semibold text-[var(--paper-ink)] underline decoration-[var(--paper-line)] underline-offset-2 hover:text-[var(--accent)]"
                        >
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
          </>
        )}
      </div>
    </section>
  );
}
