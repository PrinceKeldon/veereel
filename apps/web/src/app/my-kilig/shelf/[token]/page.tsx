import { notFound } from "next/navigation";
import Link from "next/link";
import { getSharedShelf } from "@/lib/my-kilig/viewer-data";
import { TitleCard } from "@/components/TitleCard";

export const dynamic = "force-dynamic";

interface SharedShelfPageProps {
  params: Promise<{ token: string }>;
}

/**
 * A shelf shared by link — public, read-only, and deliberately
 * anonymous: it shows the shelf's name, titles and notes, and
 * nothing about who owns it. No sign-in is needed or offered here,
 * and the page carries no owner identity in any form.
 */
export default async function SharedShelfPage({ params }: SharedShelfPageProps) {
  const { token } = await params;
  const shelf = await getSharedShelf(token);
  if (!shelf) notFound();

  return (
    <div>
      <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
        Shared shelf · My Kilig
      </p>
      <h1 className="mb-2 break-words font-[var(--font-display)] text-3xl font-semibold uppercase text-[var(--text)]">
        {shelf.name}
      </h1>
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
        Someone shared this shelf with you. It&apos;s a private collection — you&apos;re seeing it
        because you have the link, not because it&apos;s public.{" "}
        <Link href="/my-kilig/signin" className="text-[var(--accent-marigold)] underline underline-offset-2">
          Make your own shelf
        </Link>
        .
      </p>

      {shelf.items.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">This shelf is empty.</p>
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
              {item.note && (
                <p className="min-w-0 flex-1 pt-1 text-sm text-[var(--text)]">“{item.note}”</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
