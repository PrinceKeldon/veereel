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
// - This file is a snapshot, checked 20 Dec 2026. It goes stale:
//   the daily discovery watch should refresh it from the next
//   weekly chart (Vertical 52 updates weekly; Owl & Co via THR
//   weekly). Until then the rails show this week's real chart.
//
// Sources checked 20 Dec 2026:
// - Vertical 52, 17 Dec 2026 update (verticalcharts.com/charts/,
//   crawled 20 Dec 2026 05:57 UTC) — NO new chart since the 17 Dec
//   one; the top 10 is identical. Next chart expected Thu 24 Dec
//   2026 (Vertical 52 publishes every Thursday 9:00 AM ET). Ranked
//   cross-platform chart, VertiScore 0–100. Top 10: all 10 are now in
//   Veereel's live catalogue (260 published, up from 136 on 18 Dec —
//   the 19 Dec publish of 124 discovery titles added the 7 that were
//   missing). So the rail now shows the full top 10, in chart order.
//   Chart #1 is listed under the catalogue's exact name "How to Tame
//   a Silver Fox Movie Watch Online" (the "Movie Watch Online" suffix
//   comes from the source page the title was entered from); the title
//   page (veereel.tv/title/cd4478f0-1f39-4042-af83-d33bb6d7ec1e)
//   confirms it is the same ReelShort show (Harper Reeves / Chris
//   Collins, 71 eps).
// - Owl & Co Vertical Index via The Hollywood Reporter, week
//   7–13 Dec 2026, updated 14 Dec 2026 (via verticaldrama.tv/top/,
//   crawled 20 Dec 2026 05:57 UTC — still the latest table; no new
//   Owl chart has published yet, next expected ~21 Dec 2026) — weekly
//   views across all paid platforms. Top 10: 9 of 10 are now in the
//   live catalogue (was 8 of 10 on 18 Dec; #10 "Never Mess with a
//   Housewife" entered the catalogue with the 19 Dec publish).
//   Excluded, with reason: #6 "Mommy, Wolfless Daddy Is Really the
//   King" — still not in the published list (remains an unpublished
//   DRAFT with no official page), so it must not be shown as a
//   watchable title.

export interface ExternalTrendEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited chart (1-based). */
  rank: number;
  /** Platform the chart attributes the title to. */
  platform: string;
}

export const EXTERNAL_TRENDS_CHECKED_AT = "2026-12-20";

export const TRENDING_NOW_SOURCE =
  "Vertical 52 chart, 17 Dec 2026 — trending on ReelShort & DramaBox this week";
export const TRENDING_NOW_URL = "https://verticalcharts.com/charts/";

export const TRENDING_NOW: ExternalTrendEntry[] = [
  { name: "How to Tame a Silver Fox Movie Watch Online", rank: 1, platform: "ReelShort" },
  { name: "Watch Out, I'm The Lady Boss", rank: 2, platform: "DramaBox" },
  { name: "Think Again! I'm the Hidden Boss Mom", rank: 3, platform: "DramaBox" },
  { name: "Fortunes Unveiled: My Husband Is a Big Shot (DUBBED)", rank: 4, platform: "DramaBox" },
  { name: "Rejecting My Five Female Mates", rank: 5, platform: "ReelShort" },
  { name: "One Fateful Night with My Boss", rank: 6, platform: "DramaBox" },
  { name: "Revenge Puck", rank: 7, platform: "DramaBox" },
  { name: "Black Ties and White Lies", rank: 8, platform: "ReelShort" },
  { name: "The Great and Powerful Genie", rank: 9, platform: "ReelShort" },
  { name: "Forbidden Fling With My Bestie's Dad", rank: 10, platform: "DramaBox" },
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
  // DRAFT only — deliberately excluded, see header. So the rail shows
  // 9 real matches.
  { name: "Waking Up After 100 Years: My Pets Rule the World", rank: 7, platform: "ReelShort" },
  { name: "Apex Academy: Trapping Three Predators", rank: 8, platform: "DramaBox" },
  { name: "The Demon Dragon's Substitute Bride", rank: 9, platform: "ReelShort" },
  { name: "Never Mess with a Housewife", rank: 10, platform: "ReelShort" },
];

/** Normalise a title name for chart↔catalogue matching. */
export function normalizeTitleName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
