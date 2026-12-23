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
// - This file is a snapshot, checked 23 Dec 2026. It goes stale:
//   the daily discovery watch should refresh it from the next
//   weekly chart (Vertical 52 updates weekly; Owl & Co via THR
//   weekly). Until then the rails show this week's real chart.
//
// Sources checked 20 Dec 2026:
// - Vertical 52, 17 Dec 2026 update (verticalcharts.com/charts/,
//   crawled 23 Dec 2026 05:57 UTC) — NO new chart since the 17 Dec
//   one; the top 10 is identical. Next chart expected Thu 24 Dec
//   2026 (Vertical 52 publishes every Thursday 9:00 AM ET). Ranked
//   cross-platform chart, VertiScore 0–100. Top 10: all 10 are in
//   Veereel's live catalogue (1,184 published). So the rail still
//   shows the full top 10, in chart order.
//   Chart #1 is listed under the catalogue's exact name "How to Tame
//   a Silver Fox Movie Watch Online" (the "Movie Watch Online" suffix
//   comes from the source page the title was entered from); the title
//   page (veereel.tv/title/cd4478f0-1f39-4042-af83-d33bb6d7ec1e)
//   confirms it is the same ReelShort show (Harper Reeves / Chris
//   Collins, 71 eps).
// - Owl & Co Vertical Index via The Hollywood Reporter, week
//   14–20 Dec 2026, updated 21 Dec 2026 (via verticaldrama.tv/top/,
//   crawled 23 Dec 2026 05:57 UTC — NEW chart, the ~21 Dec update
//   that had not landed on 22 Dec) — weekly views across all paid
//   platforms. Top 10: 9 of 10 are in the live catalogue (verified
//   against the DB 23 Dec 2026). New entries vs the 7–13 Dec chart:
//   #2 "Sister, You Can Have It All", #5 "The Ugly Girl's Glow-Up
//   Revenge", #9 "Wed to the Ice Giant" (catalogue name "WED TO THE
//   ICE GIANT"), #10 "The Island King" — all published. Dropped off:
//   "The Mermaid's Tear", "Apex Academy: Trapping Three Predators",
//   "The Demon Dragon's Substitute Bride", "Never Mess with a
//   Housewife", and "Mommy, Wolfless Daddy Is Really the King".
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

export const EXTERNAL_TRENDS_CHECKED_AT = "2026-12-23";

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
