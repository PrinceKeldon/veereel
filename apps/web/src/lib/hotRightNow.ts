// "Hot right now" — views gained in the last 3 days.
//
// Source: Vertical Dramas Official (verticaldramaofficial.com),
// homepage "Live ranking · updated Dec 21", ranked by "the views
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
// - A card shows a velocity tag ONLY where the source published a
//   figure we can quote. A card with no verified figure shows no tag.
// - Titles are matched to the live catalogue by normalised name
//   (see normalizeTitleName in lib/externalTrends.ts). A list title
//   with no published catalogue row is simply not shown — never added
//   as a new title, never padded with newest titles to fill the rail.
// - This file is a snapshot, checked 24 Dec 2026. It goes stale:
//   the list re-ranks every 3 days, next refresh due ~24 Dec 2026,
//   so the daily discovery watch should refresh it from the next
//   ranking (same source, same 3-day window).
//
// The +124M outlier (see below): the source lists The Heiress Strikes
// Back at #1 hottest with "+124M views in 3 days" — in the Dec 21
// ranking that is roughly 56x the #2 figure (+2.2M). That looks like
// a new-release spike or a counting quirk, not a steady velocity,
// and the title's own series page on the same site publishes no
// total view count to check it against. The #1 rank itself is real
// and stated by the source, so the title stays in the rail in its
// #1 slot — but the figure is WITHHELD (no tag) rather than
// published as if it were a normal velocity. If a later ranking
// shows a sane figure for it, the tag can be added then.

export interface HotRightNowEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank on the cited list (1-based; the source's "#1 hottest" is rank 1). */
  rank: number;
  /** Platform the source attributes the title to. */
  platform: string;
  /** Exact per-card label, e.g. "+2.2M views in 3 days". Absent when
      the source's figure was withheld (see the +124M note above). */
  tag?: string;
}

export const HOT_RIGHT_NOW_CHECKED_AT = "2026-12-24";

export const HOT_RIGHT_NOW_SOURCE =
  "Views gained in the last 3 days, updated 21 Dec 2026 — Vertical Dramas Official (verticaldramaofficial.com)";
export const HOT_RIGHT_NOW_URL = "https://www.verticaldramaofficial.com/";

export const HOT_RIGHT_NOW: HotRightNowEntry[] = [
  // Rank 1: figure withheld — see the +124M note in the header.
  { name: "The Heiress Strikes Back", rank: 1, platform: "ReelShort" },
  { name: "Before We Break: One Last Shot", rank: 2, platform: "ReelShort", tag: "+2.2M views in 3 days" },
  { name: "You've Been Replaced, First Love", rank: 3, platform: "ReelShort", tag: "+1.6M views in 3 days" },
  { name: "The Dragon's Bride", rank: 4, platform: "ReelShort", tag: "+1.6M views in 3 days" },
  { name: "I Accidentally Sexted My Enemy", rank: 5, platform: "ReelShort", tag: "+1.6M views in 3 days" },
  { name: "The Moon Wolf Lord Hidden as a Janitor", rank: 6, platform: "ReelShort", tag: "+1.4M views in 3 days" },
  { name: "My X-Ray Vision Sees Right Through You", rank: 7, platform: "ReelShort", tag: "+1.4M views in 3 days" },
  { name: "Just One Kiss", rank: 8, platform: "ReelShort", tag: "+1.4M views in 3 days" },
  { name: "Before We Break: Two Against One", rank: 9, platform: "ReelShort", tag: "+1.4M views in 3 days" },
  { name: "Falling for the Prince at Dark Arts Academy", rank: 10, platform: "DramaBox", tag: "+1.2M views in 3 days" },
];
