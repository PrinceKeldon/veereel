// Chart-driven hero slides for the PUBLIC landing
// (apps/web/src/app/page.tsx's PublicHero).
//
// Three slides, each the highest-ranked published title from one of
// the landing's external charts — never a static pick, so the hero
// refreshes itself whenever the daily discovery watch refreshes the
// charts below. The slide TITLES come from the chart data files at
// render time (rank 1, or the next highest published title if #1 is
// a draft or missing); this file holds only the per-slide STAT LINES,
// each a figure checked live against the source it names.
//
// Honesty contract (same as lib/externalTrends.ts):
// - A slide shows only a title that is actually in the published
//   catalogue. The matcher (page.tsx's titlesInChartOrder) drops
//   anything that isn't — never padded, never added to the
//   catalogue for this.
// - A slide carries a stat line ONLY where the figure was verified
//   live. A slide with no verified figure renders with no stat line
//   at all — the title and its rank still stand, the number doesn't.
// - No Veereel traffic is used anywhere here: every figure is
//   external, from the public chart named in the line.
//
// Refresh cadence (the daily discovery watch refreshes these with
// the rails): Vertical 52 weekly, Thursdays (next 24 Dec 2026);
// the 3-day velocity list every 3 days (next ~21 Dec 2026); the
// most-played snapshot per refresh. When a chart refresh changes
// its #1 title, the stat line below must be re-checked from the new
// #1's source — the figure is tied to the title, not the slot.
//
// THE +124M FIGURE — VERIFIED WRONG, DO NOT QUOTE:
// Vertical Dramas Official lists The Heiress Strikes Back at #1
// hottest with "+124M views in 3 days". Checked live 20 Dec 2026
// against three independent sources, that figure is impossible:
// the title's TOTAL lifetime views on ReelShort are ~130M
// (dramacatalog.com: 129,733,419, latest 19 Dec 2026; GASP:
// 129.6M; ReelShort's own search pages: 129.4–129.7M), it gained
// only +76K in the whole Dec 10–19 window (dramacatalog) and
// +29.9K in the last 7 days (GASP), and it was released in July
// 2024 — a two-and-a-half-year-old title, not a new-release spike.
// The +124M is a data error on the source (off by ~1000x). The
// title keeps its #1 slot on the strength of the source's rank, but
// its slide — like its rail card — carries NO number. If a later
// ranking publishes a sane figure for it, the tag can be added then.

/** Slide 1 — #1 Trending Now this week (Vertical 52, 17 Dec 2026).
    How to Tame a Silver Fox, ReelShort, 71 eps, VertiScore 85.0.
    Figure: 637.8M plays, from Vertical Charts' Dec 17 data
    (Dec 17 chart recap + retention piece, both 18 Dec 2026).
    Refresh with the chart: take the new #1's plays figure from its
    Vertical Charts show page / the weekly recap. */
export const TRENDING_SLIDE_STAT = "637.8M plays — #1 on the Vertical 52, 17 Dec 2026";

/** Slide 2 — #1 Hot right now (3-day velocity, updated 18 Dec 2026).
    The Heiress Strikes Back. NO number: the source's +124M figure
    is verified wrong (see the header note above), so the slide
    carries its rank and source only. */
export const HOT_SLIDE_STAT = "#1 hottest right now — Vertical Dramas Official, updated 18 Dec 2026";

/** Slide 3 — #1 Most played of all time. The plays figure is taken
    from the most-played entry's own tag (lib/mostPlayed.ts — one
    consistent snapshot, 19 Dec 2026), so it can never drift from the
    strip below the hero. */
export function mostPlayedSlideStat(tag: string): string {
  return `${tag} — #1 most played of all time, 19 Dec 2026`;
}
