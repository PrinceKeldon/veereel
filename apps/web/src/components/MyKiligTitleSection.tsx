import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getViewerSession } from "@/lib/my-kilig/session";
import { MyKiligTitleControls } from "@/components/MyKiligTitleControls";

/**
 * The My VeeWatch block on a title page — diary status, episode
 * check-in, follow and add-to-shelf. Server-rendered so the
 * current state is read straight from the database; the controls
 * themselves are the client component. Signed-out visitors get a
 * quiet sign-in prompt instead, never a dead form.
 */
export async function MyKiligTitleSection({
  titleId,
  episodeCount,
}: {
  titleId: string;
  episodeCount: number | null;
}) {
  const viewer = await getViewerSession();
  if (!viewer) {
    return (
      <section className="mb-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="mb-1 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">My VeeWatch</p>
        <p className="text-sm text-[var(--text-muted)]">
          Keep your place in this one — check in episodes, shelve it, and get told when new
          episodes land.{" "}
          <Link href="/my-veewatch/signin" className="text-[var(--accent-marigold)] underline underline-offset-2">
            Sign in with just your email
          </Link>{" "}
          — no password, and your shelf stays private.
        </p>
      </section>
    );
  }

  const [watchState, follow, shelves] = await Promise.all([
    prisma.watchState.findUnique({
      where: { viewerId_titleId: { viewerId: viewer.id, titleId } },
      select: { status: true, currentEpisode: true },
    }),
    prisma.titleFollow.findUnique({
      where: { viewerId_titleId: { viewerId: viewer.id, titleId } },
      select: { notifyEmail: true },
    }),
    prisma.viewerShelf.findMany({
      where: { viewerId: viewer.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <MyKiligTitleControls
      titleId={titleId}
      episodeCount={episodeCount}
      initialStatus={watchState?.status ?? null}
      initialEpisode={watchState?.currentEpisode ?? 0}
      initialFollowed={follow !== null}
      initialNotifyEmail={follow?.notifyEmail ?? false}
      shelves={shelves}
    />
  );
}
