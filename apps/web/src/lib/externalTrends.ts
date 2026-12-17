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
// - This file is a snapshot, checked 17 Dec 2026. It goes stale:
//   the daily discovery watch should refresh it from the next
//   weekly chart (Vertical 52 updates weekly; Owl & Co via THR
//   weekly). Until then the rails show this week's real chart.
//
// Sources checked 17 Dec 2026:
// - Vertical 52, 10 Dec 2026 update (verticalcharts.com) — ranked
//   cross-platform chart, VertiScore 0–100. Top 10: all 10 are in
//   Veereel's live catalogue (111 published).
// - Owl & Co Vertical Index via The Hollywood Reporter, week
//   7–13 Dec 2026, updated 14 Dec 2026 (via verticaldrama.tv/top/)
//   — weekly views across all paid platforms. Top 10: 6 of 10 are
//   in the live catalogue. Excluded, with reason:
//   #6 "Mommy, Wolfless Daddy Is Really the King" — in Veereel only
//   as an unpublished DRAFT with no official page, so it must not
//   be shown as a watchable title; #7 "Waking Up After 100 Years:
//   My Pets Rule the World", #9 "The Demon Dragon's Substitute
//   Bride", #10 "Never Mess with a Housewife" — not in the
//   catalogue at all.

export interface ExternalTrendEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited chart (1-based). */
  rank: number;
  /** Platform the chart attributes the title to. */
  platform: string;
}

export const EXTERNAL_TRENDS_CHECKED_AT = "2026-12-17";

export const TRENDING_NOW_SOURCE =
  "Vertical 52 chart, 10 Dec 2026 — trending on ReelShort & DramaBox this week";
export const TRENDING_NOW_URL = "https://verticalcharts.com/vertical-52-chart-recap-december-10-2026/";

export const TRENDING_NOW: ExternalTrendEntry[] = [
  { name: "Love Is A Dangerous Game", rank: 1, platform: "DramaBox" },
  { name: "Five Years of Hate, a Lifetime of Regret", rank: 2, platform: "DramaBox" },
  { name: "Falling for the Prince at Dark Arts Academy", rank: 3, platform: "DramaBox" },
  { name: "Think Again! I'm the Hidden Boss Mom", rank: 4, platform: "DramaBox" },
  { name: "Deny Me, Dragon King", rank: 5, platform: "DramaBox" },
  { name: "American Sniper: The Last Round", rank: 6, platform: "ReelShort" },
  { name: "My Secret Lover Is His Brother", rank: 7, platform: "ReelShort" },
  { name: "Tempest: The Last Mecha", rank: 8, platform: "DramaBox" },
  { name: "Fiancée's Betrayal, Dante's Inferno", rank: 9, platform: "ReelShort" },
  { name: "I Wish It Were You", rank: 10, platform: "DramaBox" },
];

export const MOST_VIEWED_SOURCE =
  "Owl & Co Vertical Index via The Hollywood Reporter, week 7–13 Dec 2026 — most viewed on ReelShort & DramaBox this week";
export const MOST_VIEWED_URL = "https://www.verticaldrama.tv/top/";

export const MOST_VIEWED_THIS_WEEK: ExternalTrendEntry[] = [
  { name: "Rogue Hero: Drunk by Day, Savior by Night", rank: 1, platform: "ReelShort" },
  { name: "The Dragon King's Secret Mute Twins", rank: 2, platform: "ReelShort" },
  { name: "The Mafia Boss's Unexpected Bride", rank: 3, platform: "DramaBox" },
  { name: "The Mermaid's Tear", rank: 4, platform: "ReelShort" },
  { name: "Defying the Heavens: The Slum Kid's Apotheosis", rank: 5, platform: "ReelShort" },
  // Chart #6 (Mommy, Wolfless Daddy Is Really the King) is a Veereel
  // DRAFT only — deliberately excluded, see header. Chart #7, #9, #10
  // are not in the catalogue. So the rail shows 6 real matches.
  { name: "Apex Academy: Trapping Three Predators", rank: 8, platform: "DramaBox" },
];

/** Normalise a title name for chart↔catalogue matching. */
export function normalizeTitleName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
