// Moment-led guide pages (Discovery, Dec 2026) — "best short dramas
// for your commute", "short dramas to fall asleep to".
//
// One record per guide. Unlike the "What drama is this?" pages, a
// guide names its titles explicitly: the titles are an editorial pick
// for a viewing moment (commute, bedtime), chosen from titles already
// verified live on veereel.tv. The per-title facts — platform,
// episode count, verified cost to finish, cheapest route — still come
// from the live catalogue at request time, never from this file, so a
// cost re-check or a catalogue change shows up on the page without an
// edit here. Anything unknown is left out, never guessed.
//
// Rules for adding a guide:
//  - Every title ID must be a published, non-draft title, verified
//    live (episode count, platform, cost where claimed).
//  - Free-episode / cost claims only where the catalogue carries a
//    verified cost-to-finish figure (last checked date on the page
//    comes from the title row). No verified cost: no claim.
//  - The intro sells the moment (DISCOVERY_PLAN.md), in plain words.
//    No invented plot details — the only plot facts on the page are
//    the titles' own synopses.
//  - publishDate gates the page exactly like the what-drama pages
//    (lib/publishDate.ts): hidden until its date, then live.

import { isLiveOn } from "@/lib/publishDate";

export interface GuidePage {
  /** URL slug, e.g. "commute-micro-dramas". */
  slug: string;
  /** H1, in the dramatic voice. */
  h1: string;
  /** Short intro: what the moment is and how the list is ordered. */
  intro: string;
  /** Title IDs in display order. */
  titleIds: string[];
  /** ISO publish date, e.g. "2026-12-27". The guide is hidden until
      this date (see lib/publishDate.ts). */
  publishDate: string;
  /**
   * Optional FAQ. Every answer must come from a verified fact — the
   * title's own cost row, the platform's own FAQ, or the catalogue —
   * never invented.
   */
  faq?: { question: string; answer: string }[];
}

export const GUIDE_PAGES: GuidePage[] = [
  // SEO Batch 1, day 1 (approved 26 Dec 2026). Titles ordered by how
  // much you can watch free before you get off — most free first.
  // All four verified live 26 Dec 2026 (episode counts, platforms,
  // cost figures); Silver Fox's 12 free kept through the 26 Dec
  // catalogue dedupe (duplicate row merged into this row).
  {
    slug: "commute-micro-dramas",
    h1: "Your stop is coming. The secret isn't out yet.",
    intro:
      "One more episode before your stop. These are the short dramas built for a commute — episodes run a minute or two, cliffhangers pull you to the next gap — ordered by how much you can watch free before you get off. Download before you go underground, headphones on; subtitles help on a loud line.",
    titleIds: [
      "f75606f0-47cc-42ae-b440-134d3dd2825a", // How to Tame a Silver Fox — 12 free
      "23ffe603-bbce-4435-bd7f-ec6664aa2e93", // Before We Break: Playing Dirty — 11 free
      "b07d0063-7a6f-4a5e-92ba-e785fe9deed4", // Agent of Shadows — 10 free
      "166586a1-072c-418e-9630-46833fd09ae7", // At the Edge of Speed — no verified free count
    ],
    publishDate: "2026-12-27",
    faq: [
      {
        question: "How many episodes of How to Tame a Silver Fox are free?",
        answer:
          "12 of its 71 episodes are free — episode 13 is the first locked one. About $35.33 finishes the rest on ReelShort (cost last checked 21 Dec 2026); the weekly VIP pass is cheaper.",
      },
      {
        question: "How much of Before We Break: Playing Dirty can I watch free?",
        answer:
          "11 of its 56 episodes are free, with episode 12 the first locked one. About $26.35 finishes it on ReelShort (cost last checked 21 Dec 2026).",
      },
      {
        question: "How much of Agent of Shadows is free?",
        answer:
          "10 of its 73 episodes are free, with episode 11 the first locked one. About $37.13 finishes it on ReelShort (cost last checked 21 Dec 2026).",
      },
      {
        question: "What about At the Edge of Speed — how much is free?",
        answer:
          "No verified free-episode count exists for it yet. Veereel's cost checks cover ReelShort titles, and this one is on My Muse — check the episode list on My Muse before you start.",
      },
    ],
  },
  // Day 3 — bedtime guide ("Sleep can wait. He still doesn't know.")
  // NOT built in this batch: no title list was specified for it in
  // the queue, the data pack, the repo or the Vera conversation, and
  // a guide with invented picks would break the no-invention rule.
  // Add its record here once Vera / Keldon name the titles.
];

export function getGuidePage(slug: string): GuidePage | null {
  const guide = GUIDE_PAGES.find((g) => g.slug === slug) ?? null;
  // Future-dated guides stay hidden until their publish date arrives
  // (the route 404s; the sitemap omits them — see lib/seo.ts).
  if (!guide || !isLiveOn(guide.publishDate)) return null;
  return guide;
}
