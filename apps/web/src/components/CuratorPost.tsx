import Link from "next/link";
import type { CuratorFeedPost } from "@/lib/my-kilig/viewer-data";
import { TitleCoverArt } from "@/components/TitleCoverArt";
import { ViewerCollectionItemLikeButton } from "@/components/ViewerCollectionItemLikeButton";
import { CuratorPostShelfButton } from "@/components/CuratorPostShelfButton";

/**
 * One curator post in the "Curators I follow" feed: the
 * curator's own note in large bold type, a 4:3 media card with
 * the title's real cover, the title + metadata line, and the
 * action row (like with the real count, + Shelf, Watch). No
 * comment count anywhere — no comment system exists.
 */
export function CuratorPost({
  post,
  shelves,
}: {
  post: CuratorFeedPost;
  shelves: { id: string; name: string }[];
}) {
  const metaBits = [
    post.title.language,
    ...(post.title.moodTags ?? []).slice(0, 3),
    ...(post.title.tropeTags ?? []).slice(0, 3),
  ].map((tag) => tag.replace(/_/g, " "));

  return (
    <article className="rounded-2xl border border-[var(--paper-line)] bg-white p-5 shadow-sm">
      <p className="mb-2 font-mono text-[13px] uppercase tracking-wide text-[var(--paper-muted)]">
        From {post.collection.name}
      </p>
      <p className="mb-4 text-xl font-bold leading-snug text-[var(--paper-ink)] sm:text-2xl">{post.note}</p>

      <Link href={`/title/${post.title.id}`} className="group block">
        <div className="mb-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--paper)]">
          <TitleCoverArt
            title={{ id: post.title.id, name: post.title.name, coverImageUrl: post.title.coverImageUrl }}
            titleTextClassName="text-2xl"
            tropeTags={post.title.tropeTags}
            episodeCount={post.title.episodeCount}
            language={post.title.language}
          />
        </div>
        <h3 className="font-[var(--font-display)] text-2xl font-semibold uppercase leading-tight text-[var(--paper-ink)] group-hover:text-[var(--accent)]">
          {post.title.name}
        </h3>
      </Link>

      <p className="mt-1 text-base leading-relaxed text-[var(--paper-muted)]">
        {post.title.episodeCount != null && (
          <>
            {/* Gold is for episode counts on the dark poster cards;
                on this white post card the deep gold reads instead —
                plain --gold on white is ~1.9:1 and near-illegible. */}
            <strong className="font-bold text-[var(--gold-deep)]">{post.title.episodeCount} episodes</strong>
            {metaBits.length > 0 && " · "}
          </>
        )}
        {metaBits.join(" · ")}
        {post.title.pacing && (
          <>
            {metaBits.length > 0 || post.title.episodeCount != null ? " · " : ""}
            {post.title.pacing} pace
          </>
        )}
      </p>

      <div className="mt-4 flex flex-col gap-3 border-t border-[var(--paper-line)] pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <ViewerCollectionItemLikeButton
            collectionItemId={post.id}
            initialLiked={post.likedByViewer}
            initialCount={post.likeCount}
          />
          <Link
            href={`/title/${post.title.id}`}
            className="inline-flex items-center rounded-full bg-[var(--accent)] px-5 py-2 text-base font-semibold text-white transition-opacity hover:opacity-90"
          >
            Watch
          </Link>
        </div>
        <CuratorPostShelfButton titleId={post.title.id} shelves={shelves} />
      </div>
    </article>
  );
}
