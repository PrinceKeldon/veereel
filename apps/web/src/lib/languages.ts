import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Language helpers (Phase 2, Dec 2026) — language-first browse and
 * the dubbed/subtitled filter.
 *
 * Two different "language" ideas live on Title, deliberately:
 * - `language` (legacy, required String): the admin-entered viewing
 *   language, e.g. "en", "hi", or the free-text "CN, EN" one title
 *   carries. It is kept as entered and is the backfill source for
 *   audioLanguages — see the 20261218180000 migration.
 * - `audioLanguages` / `subtitleLanguages` (String[], empty =
 *   unknown) and `audioType` (original | dubbed | null = unknown):
 *   the filterable facts. Browse and search filter on THESE, never
 *   on the legacy string, so a title with no audio info lands in the
 *   honest "unknown" bucket instead of being silently filed under
 *   whatever the legacy field happens to say.
 *
 * Code normalisation: lowercase, trimmed, 2-3 letters. "cn" is read
 * as Chinese ("zh") — "CN" is a country code, not a language code,
 * but it is what the legacy field holds for the one Chinese title,
 * and the intent (Chinese audio) is unambiguous. Anything that
 * isn't a 2-3 letter code is dropped, never guessed.
 */

// Display names for the codes actually in the catalogue today plus
// the ones these platforms plausibly list next. A code with no entry
// here still works everywhere — it renders uppercased — so this map
// is a label table, not a whitelist.
export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  zh: "Chinese",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  ko: "Korean",
  ja: "Japanese",
  tl: "Tagalog",
  id: "Indonesian",
  th: "Thai",
  vi: "Vietnamese",
  ar: "Arabic",
  tr: "Turkish",
  it: "Italian",
  ru: "Russian",
  ms: "Malay",
  ur: "Urdu",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  mr: "Marathi",
  pa: "Punjabi",
  nl: "Dutch",
  sv: "Swedish",
  pl: "Polish",
  uk: "Ukrainian",
};

export function normalizeLanguageCode(raw: string): string {
  const code = raw.trim().toLowerCase();
  if (code === "cn") return "zh";
  return /^[a-z]{2,3}$/.test(code) ? code : "";
}

/** Split a comma/space separated value (or an array) into deduped, normalised codes. */
export function splitLanguageCodes(value: string | string[] | null | undefined): string[] {
  const parts = Array.isArray(value) ? value.flatMap((v) => v.split(",")) : (value ?? "").split(",");
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const code = normalizeLanguageCode(part);
    if (code && !seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}

export function languageLabel(code: string): string {
  return LANGUAGE_NAMES[code] ?? code.toUpperCase();
}

/** The audio filter on language/search pages. "unknown" = the title carries no audio info at all. */
export type AudioFilter = "all" | "original" | "dubbed" | "subtitled" | "unknown";

export const AUDIO_FILTERS: { value: AudioFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "original", label: "Original audio" },
  { value: "dubbed", label: "Dubbed" },
  { value: "subtitled", label: "With subtitles" },
  { value: "unknown", label: "Audio unknown" },
];

export function parseAudioFilter(raw: string | string[] | undefined): AudioFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return AUDIO_FILTERS.some((f) => f.value === value) ? (value as AudioFilter) : "all";
}

/** In-memory match for one title's audio fields, shared by the search page's plot scorer path. */
export function matchesAudioFilter(
  title: { audioLanguages: string[]; subtitleLanguages: string[]; audioType: string | null },
  lang: string | null,
  audio: AudioFilter,
): boolean {
  if (lang && !title.audioLanguages.includes(lang)) return false;
  switch (audio) {
    case "original":
      return title.audioType === "original";
    case "dubbed":
      return title.audioType === "dubbed";
    case "subtitled":
      // "With subtitles" on a language page means subtitles in that
      // language; without a language it means subtitles in any language.
      return lang
        ? title.subtitleLanguages.includes(lang)
        : title.subtitleLanguages.length > 0;
    case "unknown":
      return title.audioType === null;
    default:
      return true;
  }
}

/** Prisma where-clause fragment for the same filter (search/browse DB queries). */
export function audioFilterWhere(
  lang: string | null,
  audio: AudioFilter,
): Prisma.TitleWhereInput {
  const where: Prisma.TitleWhereInput = {};
  if (lang) where.audioLanguages = { has: lang };
  switch (audio) {
    case "original":
      where.audioType = "original";
      break;
    case "dubbed":
      where.audioType = "dubbed";
      break;
    case "subtitled":
      where.subtitleLanguages = lang ? { has: lang } : { isEmpty: false };
      break;
    case "unknown":
      where.audioType = null;
      break;
    default:
      break;
  }
  return where;
}

export interface LanguageCount {
  code: string;
  count: number;
  /** Most recent update among the titles in this language (sitemap lastModified). */
  updatedAt: Date;
}

export interface LanguageCounts {
  languages: LanguageCount[];
  /** Published titles with no audio language recorded at all. */
  unknownCount: number;
  total: number;
}

/**
 * Real counts over published, non-draft titles, grouped by
 * audioLanguages. A title with two audio languages counts under
 * both (it really is watchable in both); unknownCount is the titles
 * with an empty audioLanguages list. No fallback to the legacy
 * `language` string — see the header comment.
 */
export async function getPublishedLanguageCounts(): Promise<LanguageCounts> {
  const titles = await prisma.title.findMany({
    where: { isPublished: true, curatorDraft: false },
    select: { audioLanguages: true, updatedAt: true },
  });

  const byCode = new Map<string, { count: number; updatedAt: Date }>();
  let unknownCount = 0;
  for (const title of titles) {
    const codes = splitLanguageCodes(title.audioLanguages);
    if (codes.length === 0) {
      unknownCount += 1;
      continue;
    }
    for (const code of codes) {
      const entry = byCode.get(code);
      if (entry) {
        entry.count += 1;
        if (title.updatedAt > entry.updatedAt) entry.updatedAt = title.updatedAt;
      } else {
        byCode.set(code, { count: 1, updatedAt: title.updatedAt });
      }
    }
  }

  const languages = [...byCode.entries()]
    .map(([code, entry]) => ({ code, count: entry.count, updatedAt: entry.updatedAt }))
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));

  return { languages, unknownCount, total: titles.length };
}
