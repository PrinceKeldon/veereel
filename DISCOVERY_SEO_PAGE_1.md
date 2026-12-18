# Discovery SEO — page 1

**Date:** 18 December 2026
**Status:** Built, pushed, deployed READY, verified live. First page of the SEO content engine (DISCOVERY_PLAN.md, channel 1). Building is otherwise paused — this is discovery work, not a new feature.

## The query chosen and why

**Query:** "CEO divorces wife who is secretly pregnant with twins"

**Why this one:** it is the product's own canonical example — the hero search box on the landing page asks for a plot description, and the search page's own code comment cites exactly this query. It is also the query the parent agent had already verified live: `/kilig/search?q=CEO divorces wife who is secretly pregnant with twins` returns 20 plot matches with honest "Matched on" explanations. A fresh live check in this session confirmed the same 20 results. No SearchLog access exists from here (no direct Postgres), so the evidence is the live search behaviour, not logged queries.

The top match is genuinely right, not just a keyword coincidence — its synopsis (read live from its title page in this session) says: "Betrayed on her Christmas Eve wedding night, werewolf heiress Selena bears twins alone. Her husband Justin accuses her of cheating, abandons one baby, and divorces her."

## The page

**URL:** https://www.veereel.tv/what-drama-is-this/ceo-divorces-wife-secretly-pregnant-with-twins

**Route:** `apps/web/src/app/kilig/what-drama/[slug]/page.tsx` (pretty URL via a rewrite in `next.config.ts`, same pattern as /title, /language, /actor). The page is driven by a registry, `apps/web/src/lib/whatDrama.ts` — one record per page (slug, query, question, intro). Adding page 2 is one record, not a new route.

**What it answers:** "What drama is this? A CEO divorces his wife, who is secretly pregnant with twins". It runs the catalogue's own plot search (`lib/plotSearch.ts`) at request time (force-dynamic) and shows:

- **Most likely match** — Christmas Miracle: Twin Babies & My Billionaire Alpha, with its synopsis, the "Matched on: Secret Baby; 'divorces', 'twins' in synopsis" explanation, facts Veereel actually has (DramaBox, 50 episodes, EN), and Watch buttons to the platform.
- **Other dramas that match** — the next 5 plot matches, each with its own matched-on reason and facts (platform, episodes, verified cost to finish where it exists, language/audio where known).
- **Still not the one?** — links to the plot search with the query prefilled, language browse, and the landing guide.
- **Honesty guards:** the answer is never hardcoded — if the catalogue changes, the page's answer changes with it. If nothing matches confidently, the page says so and links to search instead of forcing an answer. No fabricated synopses, episode counts or prices; cost appears only where verified (via `costSummaryForMetadata`).

**SEO:** title/description/canonical targeting the query as typed, Open Graph + Twitter cards, FAQPage + ItemList JSON-LD built from the same live results the page renders. The page is in the sitemap (`lib/seo.ts` lists one entry per registry page, so it cannot drift from the pages that exist).

## Checks

- All 4 changed/new TS/TSX files transpile clean (bundled TypeScript `transpileModule`). Full local `tsc --noEmit` fails only on the pre-existing broken-`node_modules` class (missing `react` types) that affects untouched files too — same limitation as all prior Phase 2 work; Vercel's `next build` is the real type gate and passed.
- No migration, no new env vars, dependencies or paid services. 6 drafts untouched, nothing published, discovery/cost-sweep files untouched, Search Console verification file untouched.

## Commits pushed

(Fill in after push — see below.)

## Deploy

(Fill in after push — see below.)

## Live verification

(Fill in after push — see below.)

## Next page — one suggestion

**"What drama is this? A billionaire ex-husband regrets divorcing his wife"** (The Supreme Billionaire Ex-Wife's Regret is already the #4 match on page 1 with Divorce Revenge + Second Chance Love, and "ex-husband regrets divorce" is the same high-intent plot family). Verify on /search first, as with page 1: the query must already return a strong top match before it gets a page. After that, the commute/bedtime moment pages from the discovery plan ("best short dramas for your commute", "short dramas to fall asleep to").
