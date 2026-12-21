import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { TitleCard } from "@/components/TitleCard";
import {
  AUDIO_FILTERS,
  audioFilterWhere,
  getPublishedLanguageCounts,
  languageLabel,
  normalizeLanguageCode,
  parseAudioFilter,
} from "@/lib/languages";

export const dynamic = "force-dynamic"; // results depend on live query params

interface LanguagePageProps {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ audio?: string }>;
}

function resolveCode(raw: string): string | null {
  if (raw.toLowerCase() === "unknown") return "unknown";
  const code = normalizeLanguageCode(raw);
  return code || null;
}

export async function generateMetadata({ params }: LanguagePageProps): Promise<Metadata> {
  const { code } = await params;
  const resolved = resolveCode(code);
  if (!resolved) return {};
  if (resolved === "unknown") {
    return {
      title: "Short dramas with unknown audio language",
      description:
        "Titles on Veereel whose audio language has not been recorded yet — they are listed here, not hidden, until an admin checks the platform page.",
      alternates: { canonical: "/language/unknown" },
    };
  }
  const label = languageLabel(resolved);
  const { languages } = await getPublishedLanguageCounts();
  const count = languages.find((l) => l.code === resolved)?.count ?? 0;
  if (count === 0) return {};
  return {
    title: `${label} short dramas`,
    description:
      count === 1
        ? `1 ${label} short drama on Veereel.`
        : `${count} ${label} short dramas on Veereel — dubbed and subtitled titles included where that is known.`,
    alternates: { canonical: `/language/${resolved}` },
    openGraph: {
      title: `${label} short dramas`,
      description: `Watch ${label} short dramas on Veereel.`,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: `${label} short dramas`,
      description: `Watch ${label} short dramas on Veereel.`,
    },
  };
}

export default async function LanguagePage({ params, searchParams }: LanguagePageProps) {
  const { code } = await params;
  const { audio: audioRaw } = await searchParams;
  const resolved = resolveCode(code);
  if (!resolved) notFound();
  const audio = parseAudioFilter(audioRaw);
  const isUnknown = resolved === "unknown";
  const lang = isUnknown ? null : resolved;

  const where: Prisma.TitleWhereInput = {
    isPublished: true,
    curatorDraft: false,
    ...(isUnknown
      ? { audioLanguages: { isEmpty: true }, ...audioFilterWhere(null, audio) }
      : audioFilterWhere(lang, audio)),
  };
  const [titles, counts, unknownAudioCount] = await Promise.all([
    prisma.title.findMany({
      include: { availability: { where: { isActive: true }, select: { platform: true } } },
      where,
      orderBy: { name: "asc" },
    }),
    getPublishedLanguageCounts(),
    // Honest gap, shown on the page rather than hidden: of the titles
    // filed under this language, how many have no dubbed/original
    // info at all (audioType null). Filtered out of the Dubbed /
    // Original chips — never presented as either.
    prisma.title.count({
      where: {
        isPublished: true,
        curatorDraft: false,
        ...(isUnknown ? { audioLanguages: { isEmpty: true } } : { audioLanguages: { has: lang } }),
        audioType: null,
      },
    }),
  ]);

  // No public page for a language with no titles at all (same rule
  // as draft-only actors) — except "unknown", which is a real bucket
  // even when it happens to be empty, so it can say so. Checked
  // against the counts, not the filtered list, so a bogus code 404s
  // even with ?audio= set.
  if (!isUnknown && !counts.languages.some((l) => l.code === resolved)) notFound();

  const label = isUnknown ? "Language unknown" : languageLabel(resolved);
  const otherLanguages = counts.languages.filter((l) => l.code !== resolved);

  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: isUnknown ? "Short dramas with unknown audio language on Veereel" : `${label} short dramas on Veereel`,
    itemListElement: titles.map((title, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/title/${title.id}`,
      name: title.name,
    })),
  };

  const audioHref = (filter: string) =>
    `/language/${resolved}${filter === "all" ? "" : `?audio=${filter}`}`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Link
        href="/language"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--accent-marigold)]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        All languages
      </Link>

      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
        Language
      </p>
      <h1 className="mb-3 max-w-xl break-words font-[var(--font-display)] text-3xl font-semibold uppercase text-[var(--text)] sm:text-4xl">
        {label} short dramas
      </h1>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
        {isUnknown
          ? "These titles have no audio language recorded yet. They are listed here, not hidden, until an admin checks the platform page."
          : `Titles you can watch in ${label}.`}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {AUDIO_FILTERS.map((filter) => {
          const active = audio === filter.value;
          // "With subtitles" on a language page means subtitles in
          // this language; on the unknown bucket it means any subtitles.
          const chipLabel =
            filter.value === "subtitled" && !isUnknown
              ? `Subtitled in ${label}`
              : filter.label;
          return (
            <Link
              key={filter.value}
              href={audioHref(filter.value)}
              aria-current={active ? "true" : undefined}
              className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide transition-colors ${
                active
                  ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
                  : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
              }`}
            >
              {chipLabel}
            </Link>
          );
        })}
      </div>

      {otherLanguages.length > 0 && (
        <p className="mb-6 text-sm text-[var(--text-muted)]">
          <span className="font-mono text-[11px] uppercase tracking-wide">Also: </span>
          {otherLanguages.map((l, i) => (
            <span key={l.code}>
              {i > 0 && ", "}
              <Link
                href={`/language/${l.code}`}
                className="text-[var(--text)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)] hover:decoration-[var(--accent-marigold)]"
              >
                {languageLabel(l.code)} ({l.count})
              </Link>
            </span>
          ))}
          {counts.unknownCount > 0 && !isUnknown && (
            <span>
              {", "}
              <Link
                href="/language/unknown"
                className="text-[var(--text)] underline decoration-[var(--border)] underline-offset-2 hover:text-[var(--accent-marigold)] hover:decoration-[var(--accent-marigold)]"
              >
                Language unknown ({counts.unknownCount})
              </Link>
            </span>
          )}
        </p>
      )}

      {titles.length === 0 ? (
        <p className="text-[var(--text-muted)]">
          No titles match this filter yet.
          {audio !== "all" && (
            <>
              {" "}
              <Link href={`/language/${resolved}`} className="text-[var(--accent-marigold)] hover:underline">
                Show all {label} titles
              </Link>
              .
            </>
          )}
        </p>
      ) : (
        <>
          <p className="mb-4 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
            {titles.length} {titles.length === 1 ? "title" : "titles"}
            {audio !== "all" ? ` · ${AUDIO_FILTERS.find((f) => f.value === audio)?.label.toLowerCase()}` : ""}
            {" · A–Z"}
            {unknownAudioCount > 0 && audio === "all"
              ? ` · ${unknownAudioCount} with unknown audio info`
              : ""}
          </p>
          <div className="flex flex-wrap gap-4">
            {titles.map((title) => (
              <TitleCard key={title.id} title={title} />
            ))}
          </div>
          {unknownAudioCount > 0 && audio === "all" && (
            <p className="mt-6 max-w-xl text-xs leading-relaxed text-[var(--text-muted)]">
              {unknownAudioCount} of these {unknownAudioCount === 1 ? "titles has" : "titles have"} no
              dubbed/original info recorded — they are shown here as {label} titles because their audio
              language is recorded, but whether the audio is original or dubbed is still unknown. Use
              the &ldquo;Audio unknown&rdquo; filter to see just those.
            </p>
          )}
        </>
      )}
    </main>
  );
}
