// "Most played of all time" — the five highest total plays.
//
// Single as-of source: dramacatalog.com snapshot of 19 Dec 2026
// ("Most watched on ReelShort / DramaBox / GoodShort — Total views,
// Dec 19, 2026"), which snapshots the total-play counters the apps
// themselves display on each title's own page. One source, one date:
// no figure here comes from any other snapshot, so no chart dates
// are mixed.
//
// Why this source, not the Vertical Charts Dec 10 piece: that piece
// listed the most-watched shows *among the 52 charting shows* only.
// Three titles that were not on the Dec 10 chart outrank its #4 and
// #5 — The Double Life of My Billionaire Husband, True Heiress vs.
// Fake Queen Bee and Bound by Honor — so the Dec 10 list is not the
// five highest overall. The Dec 17 Vertical Charts figures we could
// verify live (Found 705.6M plays, Silver Fox 637.8M, Genie 602.2M,
// I Wish It Were You 441.3M) agree with this snapshot within a week
// of growth, and an independent second source (GASP's most-watched
// ReelShort list, Dec 10: 788.9M / 703.7M / 696.7M / 660.6M /
// 643.1M) gives the same five in the same order.
//
// Why all five are ReelShort: DramaBox's most-played title in the
// same snapshot is I Wish It Were You at 441M, below #5 here —
// that is a fact of the data, not a filter. GoodShort's top is 12M.
// No platform was excluded.
//
// Honesty contract (same as lib/externalTrends.ts):
// - A title is listed here ONLY if it is one of the five highest
//   totals in the cited snapshot. No total is invented or carried
//   across dates.
// - Titles are matched to the live catalogue by normalised name
//   (see normalizeTitleName in lib/externalTrends.ts). All five were
//   verified published on veereel.tv (live search, 20 Dec 2026). If
//   a future refresh finds a top-5 title that is a draft or missing,
//   show the next highest published title instead — never add a
//   title to the catalogue for this rail.
// - This file is a snapshot, checked 20 Dec 2026. Totals move
//   slowly for these mature titles (weekly gains are ~0.5M against
//   gaps of 10M+ between ranks), but the daily discovery watch
//   should still refresh it from the next snapshot rather than
//   letting the figures drift.

export interface MostPlayedEntry {
  /** Exact catalogue title name (Title.name) where known. */
  name: string;
  /** Rank by total plays in the cited snapshot (1-based). */
  rank: number;
  /** Platform the snapshot attributes the title to. */
  platform: string;
  /** Exact per-card label, e.g. "789M plays". */
  tag: string;
}

export const MOST_PLAYED_CHECKED_AT = "2026-12-20";

export const MOST_PLAYED_SOURCE =
  "Total plays as shown on ReelShort's own counters — dramacatalog.com snapshot, 19 Dec 2026";
export const MOST_PLAYED_URL = "https://dramacatalog.com/trending/";

export const MOST_PLAYED_ALL_TIME: MostPlayedEntry[] = [
  { name: "The Double Life of My Billionaire Husband", rank: 1, platform: "ReelShort", tag: "789M plays" },
  { name: "Found a Homeless Billionaire Husband for Christmas", rank: 2, platform: "ReelShort", tag: "706M plays" },
  { name: "True Heiress vs. Fake Queen Bee", rank: 3, platform: "ReelShort", tag: "697M plays" },
  { name: "Bound by Honor", rank: 4, platform: "ReelShort", tag: "662M plays" },
  { name: "My Sister Is the Warlord Queen", rank: 5, platform: "ReelShort", tag: "644M plays" },
];
