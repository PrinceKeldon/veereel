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
// - This file is a snapshot, checked 30 Dec 2026. It goes stale:
//   the daily discovery watch should refresh it from the next
//   weekly chart (Vertical 52 updates weekly; Owl & Co via THR
//   weekly). Until then the rails show this week's real chart.
//
// Sources checked 30 Dec 2026:
// - Vertical 52, 24 Dec 2026 update (verticalcharts.com/charts/,
//   crawled 30 Dec 2026 05:57 UTC) — NO new chart; top 10 identical
//   to the chart already in this file. Next chart expected Thu
//   31 Dec 2026 (weekly, Thursdays 9:00 AM ET).
// - Owl & Co Vertical Index via The Hollywood Reporter, week
//   21–27 Dec 2026, updated 28 Dec 2026 (via verticaldrama.tv/top/,
//   crawled 30 Dec 2026 05:57 UTC) — NEW chart. Weekly views across
//   all paid platforms. Top 10: 10 of 10 are in the live catalogue
//   (verified against the DB 30 Dec 2026). New #1 "Sister, You Can
//   Have It All" (was #2); new entries #9 "The Dragon King Bound by
//   Love" and #10 "I Hired My Inmate to Play Christmas Daddy";
//   "Claimed by My Enemy's Twin!" is now published (it was not in
//   the catalogue on 25 Dec) and enters at #5. Dropped out of the
//   top 10: "Waking Up After 100 Years: My Pets Rule the World"
//   (was #8) and "WED TO THE ICE GIANT" (was #9).
// - Vertical Dramas Official (verticaldramaofficial.com, Hot Right
//   Now source, crawled 30 Dec 2026 05:58 UTC) — NO re-rank; still
//   "Live ranking · updated Dec 27", identical to the Dec 27 list
//   already live. Next re-rank due ~30 Dec 2026 (3-day cycle);
//   check again tomorrow.

export interface ExternalTrendEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited chart (1-based). */
  rank: number;
  /** Platform the chart attributes the title to. */
  platform: string;
}

export const EXTERNAL_TRENDS_CHECKED_AT = "2026-12-30";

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
  "Owl & Co Vertical Index via The Hollywood Reporter, week 21–27 Dec 2026 — most viewed on ReelShort & DramaBox this week";
export const MOST_VIEWED_URL = "https://www.verticaldrama.tv/top/";

export const MOST_VIEWED_THIS_WEEK: ExternalTrendEntry[] = [
  { name: "Sister, You Can Have It All", rank: 1, platform: "DramaBox" },
  { name: "Rogue Hero: Drunk by Day, Savior by Night", rank: 2, platform: "ReelShort" },
  { name: "The Dragon King's Secret Mute Twins", rank: 3, platform: "ReelShort" },
  { name: "The Mafia Boss's Unexpected Bride", rank: 4, platform: "DramaBox" },
  { name: "Claimed by My Enemy's Twin!", rank: 5, platform: "DramaBox" },
  { name: "The Island King", rank: 6, platform: "DramaBox" },
  { name: "Defying the Heavens: The Slum Kid's Apotheosis", rank: 7, platform: "ReelShort" },
  { name: "The Ugly Girl's Glow-Up Revenge", rank: 8, platform: "DramaBox" },
  { name: "The Dragon King Bound by Love", rank: 9, platform: "DramaBox" },
  { name: "I Hired My Inmate to Play Christmas Daddy", rank: 10, platform: "ReelShort" },
];

/** Normalise a title name for chart↔catalogue matching. */
export function normalizeTitleName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
