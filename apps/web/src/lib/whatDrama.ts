// "What drama is this?" SEO pages (Discovery, Dec 2026).
//
// One record per page. Each page answers a single plot-description
// query — the kind of thing people type when they half-remember a
// drama ("CEO divorces wife who is secretly pregnant with twins") —
// by running the catalogue's own plot search (lib/plotSearch.ts) at
// request time and showing the honest matches with their "Matched on"
// explanations. The answer is never hardcoded here: if the catalogue
// changes, the page's answer changes with it, and if nothing matches
// confidently the page says so instead of forcing an answer.
//
// Rules for adding a page (see DISCOVERY_SEO_PAGE_1.md):
//  - The query must be one the plot search already answers well —
//    check it live on /search first; a page whose top match is weak
//    is worse than no page.
//  - The intro describes the plot in plain words taken from the
//    query itself. It must not invent plot details — the only plot
//    facts on the page are the matched titles' own synopses.
//  - One page a week, in the order the discovery plan sets.

export interface WhatDramaPage {
  /** URL slug, e.g. "ceo-divorces-wife-secretly-pregnant-with-twins". */
  slug: string;
  /** The plot description, as a searcher would type it. This is the
      query run through scorePlotQuery at request time. */
  query: string;
  /** H1 question, in the searcher's voice. */
  question: string;
  /** Short intro: what the searcher is trying to remember, in plain
      words taken from the query. No invented plot details. */
  intro: string;
}

export const WHAT_DRAMA_PAGES: WhatDramaPage[] = [
  {
    slug: "ceo-divorces-wife-secretly-pregnant-with-twins",
    query: "CEO divorces wife who is secretly pregnant with twins",
    question: "What drama is this? A CEO divorces his wife, who is secretly pregnant with twins",
    intro:
      "You remember a short drama where a powerful CEO divorces his wife — and she is secretly pregnant with twins. The husband does not know, or does not believe her, and the pregnancy is the secret at the heart of the story. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
  },
];

export function getWhatDramaPage(slug: string): WhatDramaPage | null {
  return WHAT_DRAMA_PAGES.find((p) => p.slug === slug) ?? null;
}
