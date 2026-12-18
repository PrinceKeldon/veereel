import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SearchBar } from "@/components/SearchBar";
import { SearchLogger } from "@/components/SearchLogger";
import { TitleCard } from "@/components/TitleCard";
import { scorePlotQuery } from "@/lib/plotSearch";

export const dynamic = "force-dynamic"; // results depend on live query params

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  // "Find that drama" plot search first: the hero box asks for a plot
  // description ("CEO divorces wife who is secretly pregnant with
  // twins"), so score published titles by plot overlap — synopsis,
  // trope/mood tags (via a small synonym map), name and cast — and
  // show the honest reason each title matched. There is no embeddings
  // service, so this is a meaning-ish scorer over real catalogue
  // data, not semantic search; see lib/plotSearch.ts.
  // If the plot scorer finds nothing, fall back to the plain keyword
  // search (name / synopsis / language) rather than showing nothing.
  let plotResults: Awaited<ReturnType<typeof scorePlotQuery>> = [];
  let keywordResults: Awaited<ReturnType<typeof keywordSearch>> = [];
  let usedPlotSearch = false;

  if (query) {
    const published = await prisma.title.findMany({
      where: { isPublished: true, curatorDraft: false },
    });
    plotResults = scorePlotQuery(query, published);
    if (plotResults.length > 0) {
      usedPlotSearch = true;
    } else {
      keywordResults = await keywordSearch(query);
    }
  }

  const results = usedPlotSearch ? plotResults.map((r) => r.title) : keywordResults;
  const plotById = new Map(plotResults.map((r) => [r.title.id, r]));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      {query && <SearchLogger query={query} resultCount={results.length} />}
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--accent-marigold)]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back
      </Link>

      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">Search</p>
      <SearchBar defaultValue={query} />

      {!query && (
        <p className="text-[var(--text-muted)]">
          Describe the plot you half-remember — a CEO divorcing his secretly pregnant wife, a reborn
          heiress out for revenge — and we&rsquo;ll match it against every title and synopsis in the guide.
        </p>
      )}

      {query && results.length === 0 && (
        <p className="text-[var(--text-muted)]">
          No titles found for &ldquo;{query}&rdquo;. Try a different name, or browse by mood on the{" "}
          <Link href="/" className="text-[var(--accent-marigold)] hover:underline">
            home page
          </Link>
          .
        </p>
      )}

      {results.length > 0 && (
        <>
          <p className="mb-4 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
            {results.length} result{results.length === 1 ? "" : "s"} for &ldquo;{query}&rdquo;
            {usedPlotSearch ? " — plot matches" : " — name & synopsis matches"}
          </p>
          <div className="flex flex-wrap gap-4">
            {results.map((title) => (
              <TitleCard
                key={title.id}
                title={title}
                matchedOn={usedPlotSearch ? plotById.get(title.id)?.matchedOn : undefined}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

async function keywordSearch(query: string) {
  return prisma.title.findMany({
    where: {
      isPublished: true,
      curatorDraft: false,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { synopsis: { contains: query, mode: "insensitive" } },
        { language: { equals: query, mode: "insensitive" } },
        // Exact cast-member name, for queries the plot scorer found
        // nothing for (e.g. a name with no other plot evidence).
        // `has` takes no `mode` on a String list filter — the match
        // is case-sensitive here; plot search above already handles
        // actor names case-insensitively.
        { castNames: { has: query } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
}
