import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SearchBar } from "@/components/SearchBar";
import { SearchLogger } from "@/components/SearchLogger";
import { TitleCard } from "@/components/TitleCard";
import { scorePlotQuery } from "@/lib/plotSearch";
import {
  AUDIO_FILTERS,
  audioFilterWhere,
  getPublishedLanguageCounts,
  languageLabel,
  matchesAudioFilter,
  normalizeLanguageCode,
  parseAudioFilter,
} from "@/lib/languages";

export const dynamic = "force-dynamic"; // results depend on live query params

interface SearchPageProps {
  searchParams: Promise<{ q?: string; lang?: string; audio?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q, lang: langRaw, audio: audioRaw } = await searchParams;
  const query = q?.trim() ?? "";
  const lang = langRaw ? normalizeLanguageCode(langRaw) || null : null;
  const audio = parseAudioFilter(audioRaw);
  const hasAudioFilter = lang !== null || audio !== "all";

  // "Find that drama" plot search first: the hero box asks for a plot
  // description ("CEO divorces wife who is secretly pregnant with
  // twins"), so score published titles by plot overlap — synopsis,
  // trope/mood tags (via a small synonym map), name and cast — and
  // show the honest reason each title matched. There is no embeddings
  // service, so this is a meaning-ish scorer over real catalogue
  // data, not semantic search; see lib/plotSearch.ts.
  // If the plot scorer finds nothing, fall back to the plain keyword
  // search (name / synopsis / language) rather than showing nothing.
  // Language/audio filters apply to both paths: the plot scorer only
  // ever sees titles that pass the filter, so a filter can never
  // surface a title it should have excluded.
  let plotResults: Awaited<ReturnType<typeof scorePlotQuery>> = [];
  let keywordResults: Awaited<ReturnType<typeof keywordSearch>> = [];
  let usedPlotSearch = false;

  if (query) {
    const published = await prisma.title.findMany({
      include: { availability: { where: { isActive: true }, select: { platform: true } } },
      where: { isPublished: true, curatorDraft: false },
    });
    const candidates = hasAudioFilter
      ? published.filter((t) => matchesAudioFilter(t, lang, audio))
      : published;
    plotResults = scorePlotQuery(query, candidates);
    if (plotResults.length > 0) {
      usedPlotSearch = true;
    } else {
      keywordResults = await keywordSearch(query, lang, audio);
    }
  }

  const results = usedPlotSearch ? plotResults.map((r) => r.title) : keywordResults;
  const plotById = new Map(plotResults.map((r) => [r.title.id, r]));
  const { languages } = await getPublishedLanguageCounts();

  const filterHref = (nextLang: string | null, nextAudio: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextLang) params.set("lang", nextLang);
    if (nextAudio !== "all") params.set("audio", nextAudio);
    const qs = params.toString();
    return `/search${qs ? `?${qs}` : ""}`;
  };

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
      <SearchBar defaultValue={query} lang={lang} audio={audio} />

      {/* Language + dubbed/subtitled filters. They narrow the same
          result set (plot matches or keyword fallback) — a filter
          never widens it. Language links carry real counts; the
          audio chips are the same set as /language/[code]. */}
      <div className="mb-6 mt-4 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
          Language:
        </span>
        <Link
          href={filterHref(null, audio)}
          aria-current={!lang ? "true" : undefined}
          className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
            !lang
              ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
              : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
          }`}
        >
          Any
        </Link>
        {languages.map((l) => (
          <Link
            key={l.code}
            href={filterHref(l.code, audio)}
            aria-current={lang === l.code ? "true" : undefined}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
              lang === l.code
                ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
            }`}
          >
            {languageLabel(l.code)} ({l.count})
          </Link>
        ))}
        <span className="ml-2 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
          Audio:
        </span>
        {AUDIO_FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={filterHref(lang, filter.value)}
            aria-current={audio === filter.value ? "true" : undefined}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
              audio === filter.value
                ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </div>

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
            {lang ? ` · in ${languageLabel(lang)}` : ""}
            {audio !== "all"
              ? ` · ${AUDIO_FILTERS.find((f) => f.value === audio)?.label.toLowerCase()}`
              : ""}
          </p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {results.map((title) => (
              <TitleCard
                key={title.id}
                title={title}
                fluid
                matchedOn={usedPlotSearch ? plotById.get(title.id)?.matchedOn : undefined}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

async function keywordSearch(query: string, lang: string | null, audio: string) {
  return prisma.title.findMany({
    include: { availability: { where: { isActive: true }, select: { platform: true } } },
    where: {
      isPublished: true,
      curatorDraft: false,
      ...audioFilterWhere(lang, parseAudioFilter(audio)),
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
