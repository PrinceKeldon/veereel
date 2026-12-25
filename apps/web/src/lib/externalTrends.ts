// Public external trending data for the landing-page rails.
//
// Frank's rule: Trending Now / Most Viewed This Week come from
// publicly available charts OUTSIDE Veereel — the platforms' own
// public trending lists and public ranking sites — NOT from Veereel's
// own clicks/views (there is no traffic yet to measure).
//
// Honesty contract:
// - A title is listed here ONLY if it actually appeared on the cited
//   public chart. No rank, view count or chart presence is invented.
// - Order follows the chart's own rank order.
// - No view/click counts are stored or shown anywhere on the landing.
// - Titles are matched to the live catalogue by normalised name
//   (case-insensitive, curly/straight apostrophes treated the same),
//   so a chart's typography can't silently drop a title. A chart
//   title with no catalogue match is simply not shown — never added
//   as a new title, never padded with newest titles to fill the rail.
// - This file is a snapshot, checked 25 Dec 2026. It goes stale:
//   the daily discovery watch should refresh it from the next
//   weekly chart (Vertical 52 updates weekly; Owl & Co via THR
//   weekly). Until then the rails show this week's real chart.
//
// Sources checked 25 Dec 2026:
// - Vertical 52, 24 Dec 2026 update (verticalcharts.com/charts/,
//   crawled 25 Dec 2026 05:57 UTC) — NEW chart, published Thu 24 Dec
//   2026 9:00 AM ET (the 17 Dec chart was still showing at the 24 Dec
//   05:57 UTC check). Ranked cross-platform chart, VertiScore 0–100.
//   Top 10: 10 of 10 are in Veereel's live catalogue (1,761 published).
//   New entries vs the 17 Dec chart: #2 "How to Dump a Hockey Star",
//   #5 "Agent of Shadows", #6 "My Secret Lover Is His Brother".
//   At the morning check #2 had no catalogue row, so it was excluded;
//   it was published later on 25 Dec (61 eps, official ReelShort
//   page, verified live), so it is included here at its chart rank.
//   Dropped out of the top 10: "How to Tame a Silver Fox"
//   (now #30), "The Great and Powerful Genie" (now #11), "Forbidden
//   Fling With My Bestie's Dad" (now #13). So the rail shows 10 real
//   matches, in chart order, keeping their chart ranks.
// - Owl & Co Vertical Index via The Hollywood Reporter, week
//   14–20 Dec 2026, updated 21 Dec 2026 (via verticaldrama.tv/top/,
//   crawled 25 Dec 2026 05:57 UTC) — NO new chart; identical to the
//   chart already in this file. Next update expected ~28 Dec 2026.
//   Weekly views across all paid platforms. Top 10: 9 of 10 are in
//   the live catalogue (verified against the DB 23 Dec 2026).
//   Excluded, with reason: #7 "Claimed by My Enemy's Twin!" —
//   not in the catalogue at all (no published row, no draft), so it
//   must not be shown.

export interface ExternalTrendEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited chart (1-based). */
  rank: number;
  /** Platform the chart attributes the title to. */
  platform: string;
}

export const EXTERNAL_TRENDS_CHECKED_AT = "2026-12-25";

export const TRENDING_NOW_SOURCE =
  "Vertical 52 chart, 24 Dec 2026 — trending on ReelShort & DramaBox this week";
export const TRENDING_NOW_URL = "https://verticalcharts.com/charts/";

export const TRENDING_NOW: ExternalTrendEntry[] = [
  { name: "Watch Out, I'm The Lady Boss", rank: 1, platform: "DramaBox" },
  { name: "How to Dump a Hockey Star", rank: 2, platform: "ReelShort" },
  { name: "Think Again! I'm the Hidden Boss Mom", rank: 3, platform: "DramaBox" },
  { name: "Fortunes Unveiled: My Husband Is a Big Shot (DUBBED)", rank: 4, platform: "DramaBox" },
  { name: "Agent of Shadows", rank: 5, platform: "ReelShort" },
  { name: "My Secret Lover Is His Brother", rank: 6, platform: "ReelShort" },
  { name: "Black Ties and White Lies", rank: 7, platform: "ReelShort" },
  { name: "One Fateful Night with My Boss", rank: 8, platform: "DramaBox" },
  { name: "Revenge Puck", rank: 9, platform: "DramaBox" },
  { name: "Rejecting My Five Female Mates", rank: 10, platform: "ReelShort" },
];

export const MOST_VIEWED_SOURCE =
  "Owl & Co Vertical Index via The Hollywood Reporter, week 14–20 Dec 2026 — most viewed on ReelShort & DramaBox this week";
export const MOST_VIEWED_URL = "https://www.verticaldrama.tv/top/";

export const MOST_VIEWED_THIS_WEEK: ExternalTrendEntry[] = [
  { name: "Rogue Hero: Drunk by Day, Savior by Night", rank: 1, platform: "ReelShort" },
  { name: "Sister, You Can Have It All", rank: 2, platform: "DramaBox" },
  { name: "The Dragon King's Secret Mute Twins", rank: 3, platform: "ReelShort" },
  { name: "The Mafia Boss's Unexpected Bride", rank: 4, platform: "DramaBox" },
  { name: "The Ugly Girl's Glow-Up Revenge", rank: 5, platform: "DramaBox" },
  { name: "Defying the Heavens: The Slum Kid's Apotheosis", rank: 6, platform: "ReelShort" },
  // Chart #7 (Claimed by My Enemy's Twin!) is not in Veereel's
  // catalogue at all — deliberately excluded, see header. So the
  // rail shows 9 real matches.
  { name: "Waking Up After 100 Years: My Pets Rule the World", rank: 8, platform: "ReelShort" },
  // Catalogue name is all-caps; matching is case-insensitive, so
  // this entry still matches the catalogue row.
  { name: "WED TO THE ICE GIANT", rank: 9, platform: "ReelShort" },
  { name: "The Island King", rank: 10, platform: "DramaBox" },
];

/** Normalise a title name for chart↔catalogue matching. */
export function normalizeTitleName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
