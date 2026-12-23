import Link from "next/link";
import type { Metadata } from "next";
import { getCuratorDirectory } from "@/lib/curator-actions";
import { CuratorAvatar } from "@/components/CuratorAvatar";
import { ViewerFollowCuratorButton } from "@/components/ViewerFollowCuratorButton";
import { getViewerSession } from "@/lib/my-kilig/session";
import { getViewerCuratorFollows } from "@/lib/my-kilig/viewer-data";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Curators" };

export const dynamic = "force-dynamic"; // the directory is live data — curators appear as they claim names, and the viewer's follow state is per-session

// The directory is a shelf of people, not a database list — new
// look: giant-name rows (Anton first name with a pink asterisk,
// taste line, scale) separated by hairline dividers, each curator's
// collections below as thumbnail cards. The follow pill is the
// viewer's own (ViewerFollowCuratorButton): a signed-in viewer
// follows from here, and a signed-out visitor gets sent to sign in
// on tap. The curator→curator FollowButton is a different mechanic
// and doesn't belong on these rows.
export default async function CuratorsPage() {
  const curators = await getCuratorDirectory();
  // The viewer's own follows, for the pill state — [] when signed
  // out, and [] when the follow tables don't exist yet (migration
  // not applied), so the directory never 500s on a preview.
  const viewer = await getViewerSession();
  const followedIds = new Set(
    viewer ? (await getViewerCuratorFollows(viewer.id)).map((f) => f.curator.id) : [],
  );

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <SiteNav />

      <div className="mb-10 mt-4">
        <p className="label mb-3 text-[var(--accent)]">
          <span aria-hidden="true">✳ </span>Taste is a person, not an algorithm
        </p>
        <h1 className="display h-display-section mb-4 text-[var(--text)]">
          Curators<span className="text-[var(--accent)]">*</span>
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-[var(--text-muted)]">
          People building taste-based Collections of vertical dramas. Follow a curator and their shelf moves
          into your Kilig — click a collection to explore.
        </p>
      </div>

      {curators.length === 0 ? (
        <p className="text-lg text-[var(--text-muted)]">No curators yet — be the first.</p>
      ) : (
        <div>
          {curators.map((curator) => (
            <article key={curator.id} className="border-t border-[var(--line)] py-8 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-center gap-5">
                <CuratorAvatar displayName={curator.displayName} avatarUrl={curator.avatarUrl} size={64} />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/curator/${curator.displayName}`}
                    className="group inline-block transition-colors hover:text-[var(--accent)]"
                  >
                    <h2 className="display text-[clamp(38px,6.5vw,76px)] leading-none text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                      {curator.displayName.split(" ")[0]}
                      <span className="text-[var(--accent)]">*</span>
                    </h2>
                  </Link>
                  {curator.bio && (
                    <p className="mt-2 max-w-[300px] text-[17px] font-bold leading-snug text-[var(--text-muted)]">
                      {curator.bio}
                    </p>
                  )}
                  <p className="mt-2 text-[15px] font-bold text-[var(--text-muted)]">
                    {curator.followers.count === null
                      ? "New curator"
                      : `${curator.followers.count} follower${curator.followers.count === 1 ? "" : "s"}`}
                    {" · "}
                    {curator._count.collections} Collection{curator._count.collections === 1 ? "" : "s"}
                  </p>
                </div>
                <ViewerFollowCuratorButton
                  curatorId={curator.id}
                  initialFollowing={followedIds.has(curator.id)}
                  tone="dark"
                />
              </div>

              {curator.collections && curator.collections.length > 0 ? (
                <div className="mt-6 space-y-2">
                  {curator.collections.slice(0, 3).map((collection) => (
                    <Link
                      key={collection.id}
                      href={`/collection/${collection.id}`}
                      className="group flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:border-[var(--accent)]"
                    >
                      <div className="shrink-0">
                        {collection.items[0]?.title?.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element -- external, unoptimized producer art
                          <img
                            src={collection.items[0].title.coverImageUrl}
                            alt={collection.name}
                            className="h-[84px] w-14 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="h-[84px] w-14 rounded-lg bg-[var(--border)]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                          {collection.name}
                        </p>
                        {collection.description && (
                          <p className="mt-1 line-clamp-2 text-[15px] leading-snug text-[var(--text-muted)]">
                            {collection.description}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                  {curator.collections.length > 3 && (
                    <p className="text-[15px] font-bold text-[var(--text-muted)]">
                      +{curator.collections.length - 3} more collection{curator.collections.length - 3 === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-6 text-[15px] font-bold text-[var(--text-muted)]">No collections yet</p>
              )}
            </article>
          ))}
        </div>
      )}

      <SiteFooter />
    </main>
  );
}
