import Link from "next/link";
import type { CuratorFeedSection } from "@/lib/my-kilig/viewer-data";
import { CuratorAvatar } from "@/components/CuratorAvatar";
import { ViewerFollowCuratorButton } from "@/components/ViewerFollowCuratorButton";
import { CuratorPost } from "@/components/CuratorPost";

/**
 * One followed curator's section of the "Curators I follow"
 * feed: big curator name, their taste line, a follow button,
 * then their recent picks as posts. A curator with no recent
 * picks gets an honest empty line, never invented posts.
 */
export function CuratorFeedSection({
  section,
  shelves,
}: {
  section: CuratorFeedSection;
  shelves: { id: string; name: string }[];
}) {
  const { curator, posts } = section;
  return (
    <section className="mb-12">
      <div className="mb-5 flex flex-wrap items-start gap-4">
        <Link href={`/curator/${encodeURIComponent(curator.displayName)}`} aria-label={`${curator.displayName}'s profile`}>
          <CuratorAvatar displayName={curator.displayName} avatarUrl={curator.avatarUrl} size={72} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="mb-1 font-mono text-[13px] uppercase tracking-wide text-[var(--paper-muted)]">Curator</p>
          <h2 className="font-[var(--font-display)] text-3xl font-semibold uppercase leading-none text-[var(--paper-ink)] sm:text-4xl">
            <Link
              href={`/curator/${encodeURIComponent(curator.displayName)}`}
              className="hover:text-[var(--accent)]"
            >
              {curator.displayName}
            </Link>
          </h2>
          {(curator.tasteStatement ?? curator.bio) && (
            <p className="mt-2 text-lg leading-relaxed text-[var(--paper-muted)]">
              {curator.tasteStatement ?? curator.bio}
            </p>
          )}
        </div>
        <ViewerFollowCuratorButton curatorId={curator.id} initialFollowing />
      </div>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-[var(--paper-line)] bg-white p-5 text-base leading-relaxed text-[var(--paper-muted)]">
          {curator.displayName} hasn&apos;t picked anything recently — their next recommendation will show up here.
        </p>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <CuratorPost key={post.id} post={post} shelves={shelves} />
          ))}
        </div>
      )}
    </section>
  );
}
