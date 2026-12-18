// Platform-name canonicalisation.
//
// Availability.platform is a free string, not a Platform FK, so the
// same platform has been saved under different casings ("goodShort"
// vs "GoodShort") and the landing's "Where to Watch" strip counted
// them as two platforms. Fix in two places:
//   1. Display: merge rows case-insensitively (mergePlatformCounts).
//   2. Write: canonicalise the name when Availability is saved/edited
//      (lib/actions.ts add/updateAvailability), so new rows don't
//      recreate the split.
// Known names map to their canonical casing; a genuinely new name is
// kept exactly as entered (only trimmed), never invented.

export const CANONICAL_PLATFORM_NAMES: Record<string, string> = {
  reelshort: "ReelShort",
  dramabox: "DramaBox",
  goodshort: "GoodShort",
  netshort: "NetShort",
  shortmax: "ShortMax",
  quicktv: "QuickTV",
  joyreels: "JoyReels",
  flickreels: "FlickReels",
  pinedrama: "PineDrama",
  "kuku tv": "Kuku TV",
  kukutv: "Kuku TV",
};

export function canonicalPlatformName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  // Match on the name with internal whitespace collapsed, so
  // "Kuku  TV" still maps to "Kuku TV".
  const key = trimmed.replace(/\s+/g, " ").toLowerCase();
  return CANONICAL_PLATFORM_NAMES[key] ?? trimmed;
}

export interface PlatformCount {
  platform: string;
  count: number;
}

/**
 * Merge platform count rows case-insensitively: rows whose names
 * differ only by casing (or a known alias) become one row with the
 * canonical display name and the summed count. For a name with no
 * canonical entry, the most frequent casing wins; ties fall to the
 * first casing seen. Rows are returned sorted by count descending.
 */
export function mergePlatformCounts(
  rows: { platform: string; _count: { id: number } }[]
): PlatformCount[] {
  const merged = new Map<string, { display: string; count: number; casings: Map<string, number> }>();

  for (const row of rows) {
    const raw = (row.platform ?? "").trim();
    if (!raw) continue;
    const canonical = canonicalPlatformName(raw);
    const key = canonical.toLowerCase();
    const entry = merged.get(key) ?? { display: canonical, count: 0, casings: new Map() };
    entry.count += row._count.id;
    entry.casings.set(raw, (entry.casings.get(raw) ?? 0) + row._count.id);
    // A known canonical name always wins the display name; for an
    // unknown name the most frequent casing wins.
    if (CANONICAL_PLATFORM_NAMES[key]) {
      entry.display = canonical;
    } else {
      let best = entry.display;
      let bestCount = -1;
      for (const [casing, n] of entry.casings) {
        if (n > bestCount) {
          best = casing;
          bestCount = n;
        }
      }
      entry.display = best;
    }
    merged.set(key, entry);
  }

  return [...merged.values()]
    .map((e) => ({ platform: e.display, count: e.count }))
    .sort((a, b) => b.count - a.count);
}
