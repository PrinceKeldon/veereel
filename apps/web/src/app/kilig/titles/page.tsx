import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { findChip } from "@/lib/moodChips";
import { canonicalPlatformName, mergePlatformCounts } from "@/lib/platforms";
import { MoodChipBar } from "@/components/MoodChipBar";
import { TitleCard } from "@/components/TitleCard";

export const dynamic = "force-dynamic"; // new titles should appear without a rebuild

export const metadata: Metadata = {
  title: "Browse all titles",
  alternates: { canonical: "/titles" },
};

interface BrowseAllPageProps {
  searchParams: Promise<{ mood?: string; platform?: string }>;
}

export default async function BrowseAllPage({ searchParams }: BrowseAllPageProps) {
  const params = await searchParams;
  const platformRaw = params.platform?.trim() ?? "";
  const activeValues = params.mood?.split(",").filter(Boolean) ?? [];
  const activeChips = activeValues
    .map(findChip)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const where: Prisma.TitleWhereInput = { isPublished: true, curatorDraft: false };
  if (activeChips.length) {
    // Multiple chips OR together ("show me longing OR heartbreak"),
    // mirroring how each MoodRail on the home page matches a chip by
    // mood or trope depending on its type.
    where.OR = activeChips.map((chip) =>
      chip.type === "mood"
        ? { moodTags: { has: chip.value } }
        : { tropeTags: { has: chip.value } },
    );
  }

  // Platform filter (?platform=ReelShort): titles with an active
  // availability row on that platform, matched case-insensitively
  // ("goodShort" and "GoodShort" are one platform). Composes with
  // the mood filter above — both narrow the same list.
  const platformName = platformRaw ? canonicalPlatformName(platformRaw) : "";
  if (platformName) {
    where.availability = {
      some: { isActive: true, platform: { equals: platformName, mode: "insensitive" } },
    };
  }

  // Live per-platform counts for the filter row — same query as the
  // homepage "Where to watch" strip, merged case-insensitively.
  // Counts are catalogue-wide, like the search page's language
  // counts, not narrowed by the mood filter.
  const platformRows = await prisma.availability.groupBy({
    by: ["platform"],
    where: { isActive: true, title: { isPublished: true, curatorDraft: false } },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
  });
  const platforms = mergePlatformCounts(platformRows);

  const platformHref = (next: string | null) => {
    const qs = new URLSearchParams();
    if (activeValues.length) qs.set("mood", activeValues.join(","));
    if (next) qs.set("platform", next);
    const s = qs.toString();
    return `/titles${s ? `?${s}` : ""}`;
  };

  const titles = await prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where,
    orderBy: { name: "asc" },
  });

  // Structured data for the list itself — the same titles rendered
  // below (including any mood filter in effect), as an ItemList of
  // links to the title pages. Same `</script>` escaping as the
  // TVSeries block on title/[id].
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Browse all titles on Kilig",
    itemListElement: titles.map((title, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/title/${title.id}`,
      name: title.name,
    })),
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--accent-marigold)]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back
      </Link>

      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
        Kilig
      </p>
      <h1 className="mb-7 max-w-xl break-words font-[var(--font-display)] text-3xl font-semibold uppercase text-[var(--text)] sm:text-4xl">
        Browse all titles
      </h1>

      <MoodChipBar basePath="/titles" />

      {/* Platform filter — single-select pills with live counts, in
          the same style as the mood pills above. Links carry the
          mood filter with them, and MoodChipBar preserves the
          platform param the other way, so the two compose. */}
      {platforms.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by platform">
          <span className="mr-1 text-[14.5px] font-extrabold text-[var(--text-muted)]">Platform:</span>
          <Link
            href={platformHref(null)}
            aria-current={!platformName ? "true" : undefined}
            className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-[14.5px] font-extrabold transition-colors ${
              !platformName
                ? "bg-[var(--text)] text-[var(--bg)]"
                : "border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            }`}
          >
            Any
          </Link>
          {platforms.map((p) => {
            const isActive = platformName.toLowerCase() === p.platform.toLowerCase();
            return (
              <Link
                key={p.platform}
                href={platformHref(p.platform)}
                aria-current={isActive ? "true" : undefined}
                className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-[14.5px] font-extrabold transition-colors ${
                  isActive
                    ? "bg-[var(--text)] text-[var(--bg)]"
                    : "border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
                }`}
              >
                {p.platform} ({p.count})
              </Link>
            );
          })}
        </div>
      )}

      {titles.length === 0 && (
        <p className="text-[var(--text-muted)]">
          {platformName || activeChips.length
            ? "No titles match that filter yet. Try removing it, or check back soon."
            : "No titles yet — check back soon."}
        </p>
      )}

      {titles.length > 0 && (
        <>
          <p className="mb-4 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
            {titles.length} title{titles.length === 1 ? "" : "s"}
            {platformName ? ` on ${platformName}` : ""}
            {activeChips.length
              ? ` matching ${activeChips.map((c) => c.label.toLowerCase()).join(" or ")}`
              : ""}{" "}
            · A–Z
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {titles.map((title) => (
              <TitleCard key={title.id} title={title} fluid />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
