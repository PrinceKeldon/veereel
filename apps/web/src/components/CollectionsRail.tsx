import Link from "next/link";
import { getRecentCollections } from "@/lib/curator-actions";
import { TitleCoverArt } from "@/components/TitleCoverArt";

/**
 * Collections rail — new look: the cover IS the card. Each
 * collection is a full-bleed 2:3 tile of its first title's real
 * cover, with the collection name in Anton over a bottom gradient
 * and the curator + title count as the metadata line — no border,
 * no shadow, no card chrome. Deliberately shows the curator's name
 * and the Collection's name right on the card, unclaimed visitors
 * included — that's the whole point (see the "Continue"
 * conversation this was added from). What's gated is opening the
 * card, not seeing it exists.
 */
export async function CollectionsRail() {
  const collections = await getRecentCollections(8);
  if (collections.length === 0) return null;

  return (
    <section className="mb-16 sm:mb-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label mb-3 flex items-center gap-2 text-[var(--accent)]">
            <span aria-hidden="true">✳</span>
            <span>Collections</span>
          </p>
          <h2 className="display h-display-section text-[var(--text)]">
            Collections<span className="text-[var(--accent)]">*</span>
          </h2>
        </div>
        <Link
          href="/curators"
          className="text-base font-bold text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
        >
          All curators →
        </Link>
      </div>
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {collections.map((collection) => {
          const coverTitle = collection.items[0]?.title;
          return (
            <Link
              key={collection.id}
              href={`/collection/${collection.id}`}
              className="group relative block aspect-[2/3] w-[clamp(190px,23vw,272px)] shrink-0 snap-start overflow-hidden rounded-[20px] transition-transform duration-300 hover:-translate-y-1.5"
            >
              <span className="absolute inset-0 block">
                {coverTitle && <TitleCoverArt title={coverTitle} showTitleOverlay={false} />}
              </span>
              <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16">
                <span className="display block text-[26px] leading-[1.02] text-white">{collection.name}</span>
                <span className="mt-1 block text-[15px] font-bold text-white/85">
                  {collection.curator.displayName} · {collection._count.items} title
                  {collection._count.items === 1 ? "" : "s"}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
