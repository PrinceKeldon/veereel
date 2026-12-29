// "Hot right now" — views gained in the last 3 days.
//
// Source: Vertical Dramas Official (verticaldramaofficial.com),
// homepage "Live ranking · updated Dec 27", ranked by "the views
// each series gained in the last three days on ReelShort, DramaBox
// and GoodShort. The list re-ranks itself every three days.
//
// Frank's rule, same as lib/externalTrends.ts: this rail comes from
// a public chart OUTSIDE Veereel — never from Veereel's own
// clicks/views. It is a separate rail (not a tag on Trending Now)
// because the 3-day list has zero overlap with the Vertical 52 top
// 10, so a tag on those cards would be blank on every one.
//
// Honesty contract:
// - A title is listed here ONLY if it actually appeared on the cited
//   list, in the list's own order. No rank or view figure is invented.
// - A card shows the figure exactly as the source quoted it: what
//   is quoted is what goes on it. A published figure is never
//   withheld on suspicion. A card shows no tag only where the
//   source published no figure for that title at all.
// - Titles are matched to the live catalogue by normalised name
//   (see normalizeTitleName in lib/externalTrends.ts). A list title
//   with no published catalogue row is simply not shown — never added
//   as a new title, never padded with newest titles to fill the rail.
// - This file is a snapshot, checked 28 Dec 2026. It goes stale:
//   the list re-ranks every 3 days, next refresh due ~30 Dec 2026,
//   so the daily discovery watch should refresh it from the next
//   ranking (same source, same 3-day window).
//
// The Dec 27 re-rank (checked 28 Dec 2026): new #1 "Bound by Honor"
// at +658.4M views in 3 days — roughly 270x the #2 figure (+2.4M),
// in the same character as the Dec 21 +124M outlier. Per Keldon's
// standing rule ("What is quoted is what should go on it") the
// figure is shown below exactly as the source published it, not
// withheld on suspicion. Dropped out of the top 10 vs Dec 24:
// "Before We Break: Two Against One", "Falling for the Prince at
// Dark Arts Academy", "Nero: Made Men", "Five Years of Hate, a
// Lifetime of Regret", "My X-Ray Vision Sees Right Through You".
// New entries: "Bound by Honor" (#1), "Blind Side" (#2), "Black
// Ties and White Lies" (#4), "Dante: Chicago Ruthless" (#5),
// "7 True Loves for Christmas" (#8). All 10 verified against the
// live catalogue 28 Dec 2026 — 10 of 10 published.
//
// The Dec 21 +124M outlier, kept on record: the Dec 21 ranking
// listed The Heiress Strikes Back at #1 hottest with "+124M views
// in 3 days" — roughly 56x the #2 figure (+2.2M). That looked like
// a new-release spike or a counting quirk, not a steady velocity,
// and the title's own series page on the same site publishes no
// total view count to check it against, so the figure was initially
// withheld (no tag) while the #1 rank itself was kept. Keldon
// corrected this on 25 Dec 2026 with the standing rule for all
// Veereel rails: "What is quoted is what should go on it" — a rail
// shows the figure exactly as the source quoted it, and a published
// figure is never withheld on suspicion. By then the list had
// already re-ranked (Dec 24): The Heiress Strikes Back is gone
// from the list entirely, and the new #1, Before We Break: One
// Last Shot, carries a normal figure (+2.3M) which is shown below
// exactly as the source published it. The +124M stays recorded
// here as context for the anomaly.

export interface HotRightNowEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited list (1-based; the source's "#1 hottest" is rank 1). */
  rank: number;
  /** Platform the source attributes the title to. */
  platform: string;
  /** Exact per-card label, e.g. "+2.2M views in 3 days". Absent only
      when the source published no figure for a title
      (see the Dec 21 +124M note in the header). */
  tag?: string;
}

export const HOT_RIGHT_NOW_CHECKED_AT = "2026-12-28";

export const HOT_RIGHT_NOW_SOURCE =
  "Views gained in the last 3 days, updated 27 Dec 2026 — Vertical Dramas Official (verticaldramaofficial.com)";
export const HOT_RIGHT_NOW_URL = "https://www.verticaldramaofficial.com/";

export const HOT_RIGHT_NOW: HotRightNowEntry[] = [
  { name: "Bound by Honor", rank: 1, platform: "ReelShort", tag: "+658.4M views in 3 days" },
  { name: "Blind Side", rank: 2, platform: "ReelShort", tag: "+2.4M views in 3 days" },
  { name: "Before We Break: One Last Shot", rank: 3, platform: "ReelShort", tag: "+2.3M views in 3 days" },
  { name: "Black Ties and White Lies", rank: 4, platform: "ReelShort", tag: "+2.3M views in 3 days" },
  { name: "Dante: Chicago Ruthless", rank: 5, platform: "ReelShort", tag: "+1.8M views in 3 days" },
  { name: "The Dragon's Bride", rank: 6, platform: "ReelShort", tag: "+1.6M views in 3 days" },
  { name: "I Accidentally Sexted My Enemy", rank: 7, platform: "ReelShort", tag: "+1.6M views in 3 days" },
  { name: "7 True Loves for Christmas", rank: 8, platform: "ReelShort", tag: "+1.5M views in 3 days" },
  { name: "You've Been Replaced, First Love", rank: 9, platform: "ReelShort", tag: "+1.5M views in 3 days" },
  { name: "Just One Kiss", rank: 10, platform: "ReelShort", tag: "+1.4M views in 3 days" },
];
