import { notFound } from "next/navigation";
import Link from "next/link";
import { getViewerSession } from "@/lib/my-kilig/session";
import { getViewerShelf } from "@/lib/my-kilig/viewer-data";
import { TitleCard } from "@/components/TitleCard";
import { MyKiligShelfControls, MyKiligShelfItemControls } from "@/components/MyKiligShelfControls";

export const dynamic = "force-dynamic";

interface ShelfPageProps {
  params: Promise<{ id: string }>;
}

/** One of the viewer's own shelves — its titles, their notes, and the owner controls (rename, share, delete). */
export default async function MyKiligShelfPage({ params }: ShelfPageProps) {
  const { id } = await params;
  const viewer = await getViewerSession();
  if (!viewer) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-base text-[var(--text-muted)]">
          <Link href="/my-veewatch/signin" className="text-[var(--accent-marigold)] underline underline-offset-2">
            Sign in to My VeeWatch
          </Link>{" "}
          to see your shelves.
        </p>
      </div>
    );
  }

  const shelf = await getViewerShelf(viewer.id, id);
  if (!shelf) notFound();

  return (
    <div>
      <p className="mb-1 label text-[var(--text-muted)]">
        <Link href="/my-veewatch" className="hover:text-[var(--text)]">
          My VeeWatch
        </Link>{" "}
        / Shelf
      </p>
      <h1 className="mb-6 break-words display text-4xl text-[var(--text)]">
        {shelf.name}
      </h1>

      <MyKiligShelfControls shelfId={shelf.id} shelfName={shelf.name} shareToken={shelf.shareToken} />

      {shelf.items.length === 0 ? (
        <p className="max-w-2xl text-base leading-relaxed text-[var(--text-muted)]">
          Nothing on this shelf yet. Open a title and use “Add to a shelf” to put it here with a
          one-line note.
        </p>
      ) : (
        <ul className="space-y-6">
          {shelf.items.map((item) => (
            <li key={item.title.id} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
              <div className="w-[164px] shrink-0 sm:w-[180px]">
                <TitleCard
                  title={item.title}
                  matchedOn={[item.title.cost.costLine, item.title.cost.cheapestLine]
                    .filter((s): s is string => s != null)
                    .join(" · ")}
                />
              </div>
              <div className="min-w-0 flex-1">
                {item.note ? (
                  <p className="mb-1 text-base text-[var(--text)]">“{item.note}”</p>
                ) : (
                  <p className="mb-1 text-base text-[var(--text-muted)]">No note yet.</p>
                )}
                <MyKiligShelfItemControls shelfId={shelf.id} titleId={item.title.id} initialNote={item.note} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
