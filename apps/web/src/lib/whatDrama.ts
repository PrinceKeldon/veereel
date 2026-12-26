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
//
// Publish dates (Batch 1, approved 26 Dec 2026): each record carries
// a publishDate, and the page stays hidden — its route 404s and the
// sitemap omits it — until that date arrives (lib/publishDate.ts).
// One push carries the whole batch; the pages release one a day
// without further deploys. The 10-day rotation runs 27 Dec 2026 –
// 5 Jan 2027 (commute guide day 1, bedtime guide day 3 — the bedtime
// guide itself rides a later push: no title list was specified for
// it anywhere in the batch, so it is not in this registry yet).

import { isLiveOn } from "@/lib/publishDate";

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
  /** ISO publish date, e.g. "2026-12-27". The page is hidden until
      this date (see lib/publishDate.ts). */
  publishDate: string;
  /**
   * Optional correction: a title searchers will guess that is NOT
   * the answer, with the reason why. Rendered as a callout naming
   * it explicitly, so the page answers the guess instead of hiding
   * it. The reason must come from the title's own verified synopsis
   * (its platform page), never invented.
   */
  notTheOne?: { name: string; reason: string };
}

export const WHAT_DRAMA_PAGES: WhatDramaPage[] = [
  {
    slug: "ceo-divorces-wife-secretly-pregnant-with-twins",
    query: "CEO divorces wife who is secretly pregnant with twins",
    question: "What drama is this? A CEO divorces his wife, who is secretly pregnant with twins",
    intro:
      "You remember a short drama where a powerful CEO divorces his wife — and she is secretly pregnant with twins. The husband does not know, or does not believe her, and the pregnancy is the secret at the heart of the story. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2026-12-18",
  },
  {
    slug: "billionaire-ex-husband-regrets-divorcing-his-wife",
    query: "billionaire ex-husband regrets divorcing his wife",
    question: "What drama is this? A billionaire ex-husband regrets divorcing his wife",
    intro:
      "He divorced her, then realised what he lost — and now he's trying to win her back. Here is the drama most people mean, and the ones that look like it.",
    publishDate: "2026-12-19",
    // The title everyone guesses is the wrong story: GoodShort's own
    // synopsis says the wife dumps the husband on their wedding
    // anniversary and he returns for revenge — not a billionaire
    // ex-husband regretting divorcing his wife. Name it explicitly
    // (verified 19 Dec 2026) instead of hiding it.
    notTheOne: {
      name: "The Supreme Billionaire Ex-Wife's Regret",
      reason:
        "The title everyone guesses — but the story is the opposite of this query. In it, the wife dumps her husband on their wedding anniversary, and he comes back to take revenge — not a billionaire ex-husband regretting divorcing his wife.",
    },
  },
  // --- SEO Batch 1 (approved 26 Dec 2026, rotation days 2, 4–10) ---
  // Day 2 — Q1. Re-rank confirmed 26 Dec 2026: the re-rank crowns
  // Fiancée's Betrayal, Dante's Inferno (ReelShort, 68 eps, 12 free,
  // ~$33.53 to finish, last checked 21 Dec 2026).
  {
    slug: "fiancee-pregnant-with-his-brothers-baby",
    query: "fiancée pregnant with his brother's baby",
    question: "He's home. She's pregnant. It's his brother's baby.",
    intro:
      "You remember a short drama where a man's fiancée is pregnant — and the baby is his brother's. The betrayal is the whole story. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2026-12-28",
  },
  // Day 4 — Q2. Re-rank confirmed 26 Dec 2026: the re-rank crowns
  // Good to See You Again My Billionaire Baby Daddy (DramaBox,
  // 63 eps). No verified cost — the page makes no free-episode claim.
  {
    slug: "she-secretly-had-the-billionaires-baby",
    query: "she secretly had the billionaire's baby",
    question: "She had his baby. He never knew.",
    intro:
      "You remember a short drama where a woman secretly had a billionaire's baby — and he never knew. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2026-12-30",
  },
  // Day 5 — Q3. Keldon's decision (26 Dec 2026): the headline is
  // The Rejected Ex-mate's Secret Identity — Ember, an omega rejected
  // by Alpha Paris, who rejects him back and reclaims her hidden
  // identity as a princess (45 eps, verified synopsis). It is
  // re-rank #5 (8.207), so it surfaces natively — no headline
  // override. The page still crowns the re-rank #1, After Betrayal,
  // My Fated Mate, as "Most likely match"; that is the honest
  // behaviour of the no-hardcode design, and the Ex-mate title is in
  // the match list. No verified cost for it.
  {
    slug: "rejected-luna-werewolf-mate",
    query: "rejected luna werewolf mate",
    question: "Rejected by her Alpha. She comes back as a princess.",
    intro:
      "You remember a short drama where an omega is rejected by her Alpha — and then rejects him back, reclaiming the hidden identity she never knew she had. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2026-12-31",
    // The title everyone guesses is the wrong story: its synopsis is
    // a mistaken-identity jealousy plot — Luna Willow mistakes the
    // Alpha's pregnant sister for a rogue mistress — and no Luna is
    // rejected herself (verified 26 Dec 2026). It sits at re-rank #7,
    // just outside the page's top 6, so the callout renders by name
    // without a link — the designed fallback (same as page 2's
    // Supreme callout).
    notTheOne: {
      name: "Mistaken as His Mate: The Luna's Regret",
      reason:
        "The title everyone guesses — but the story is a mistaken-identity jealousy plot. Luna Willow mistakes the Alpha's pregnant sister for a rogue mistress — no Luna is rejected herself.",
    },
  },
  // Day 6 — Q4. Re-rank confirmed 26 Dec 2026: Love by Contract
  // (GoodShort, 65 eps — platform verified via the active
  // availability row and GoodShort's live episode page). No verified
  // cost — the page makes no cost claim. Note for the copy: the CEO
  // is her becoming CEO, not marrying one.
  {
    slug: "contract-marriage-with-the-ceo",
    query: "contract marriage with the CEO",
    question: "A fake marriage. A real empire.",
    intro:
      "You remember a short drama about a contract marriage with a CEO — a fake marriage, and the woman at the centre of it becomes a CEO herself. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2027-01-01",
  },
  // Day 7 — Q5. Re-rank confirmed 26 Dec 2026: the re-rank crowns
  // My Vampire Husband Left Me to Die. I Came Back for Revenge
  // (DramaBox, 50 eps). No verified cost.
  {
    slug: "reborn-to-take-revenge-on-her-husband",
    query: "reborn to take revenge on her husband",
    question: "He left her to die. She woke up married to him.",
    intro:
      "You remember a short drama where a woman is left for dead — and wakes up reborn, married to the same husband, out for revenge. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2027-01-02",
  },
  // Day 8 — Q6. Re-rank confirmed 26 Dec 2026: the re-rank crowns
  // One Fateful Night with My Boss (DramaBox, 56 eps). No verified
  // cost.
  {
    slug: "one-night-stand-baby-six-years-later",
    query: "one night stand baby six years later",
    question: "One night. Six years. His son.",
    intro:
      "You remember a short drama where a one-night stand leaves a woman pregnant — and six years later she comes back with his son. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2027-01-03",
  },
  // Day 9 — Q7. Re-rank confirmed 26 Dec 2026: the re-rank crowns
  // My Secret Lover Is His Brother (ReelShort, 74 eps, 13 free,
  // ~$36.53 to finish, last checked 21 Dec 2026), clear of #2.
  {
    slug: "promised-to-marry-one-of-two-brothers",
    query: "promised to marry one of two brothers",
    question: "Promised to one brother. Looking at the other.",
    intro:
      "You remember a short drama where a woman is promised to marry one of two brothers — and her eyes are on the other one. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2027-01-04",
    // The title everyone guesses is the wrong story: a rebirth family
    // drama about a "two homes" promise — no marriage, no two
    // brothers (verified 26 Dec 2026). It is re-rank #5, so the
    // callout links to its title page.
    notTheOne: {
      name: "They Promised Me Two Homes, but Neither Was Mine",
      reason:
        "The title everyone guesses — but it is a rebirth family drama about a “two homes” promise. No marriage, no two brothers.",
    },
  },
  // Day 10 — Q8. Re-rank confirmed 26 Dec 2026, re-verified at build
  // time and again after the 247-title publish (2,007-title
  // catalogue): The Real Daughter Is Back, and the Whole Family
  // Regrets It (DramaBox, 51 eps) still #1 at 9.603. The tie is
  // broken — My Stolen Billionaire Life is out of the top 6 entirely
  // (raw rank #22); new #2 is Baby's Inner Voice Crowned Me The
  // Mafia's First Lady at 9.052, so the crown now leads by 0.551 on
  // distinctive alone. Re-verify again if the catalogue changes
  // before the page goes live (5 Jan 2027). No verified cost.
  {
    slug: "switched-at-birth-heiress",
    query: "switched at birth heiress",
    question: "Switched at birth. Back for power, not love.",
    intro:
      "You remember a short drama where an heiress was switched at birth — and comes back for power, not love. Here are the dramas in Veereel's catalogue that actually match that plot, with the reason each one matched.",
    publishDate: "2027-01-05",
    // The title everyone guesses is the wrong story: a pregnant
    // heiress / hidden identity plot, with no switched-at-birth in it
    // (verified 26 Dec 2026). It is re-rank #3, so the callout links
    // to its title page.
    notTheOne: {
      name: "Don't Mess with the Airline Heiress",
      reason:
        "The title everyone guesses — but it is a pregnant-heiress hidden-identity story, with no switched-at-birth plot.",
    },
  },
];

export function getWhatDramaPage(slug: string): WhatDramaPage | null {
  const page = WHAT_DRAMA_PAGES.find((p) => p.slug === slug) ?? null;
  // Future-dated pages stay hidden until their publish date arrives
  // (the route 404s; the sitemap omits them — see lib/seo.ts).
  if (!page || !isLiveOn(page.publishDate)) return null;
  return page;
}
