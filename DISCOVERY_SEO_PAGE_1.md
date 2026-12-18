# Discovery SEO — page 1

**Date:** 18 December 2026
**Status:** Built, pushed, deployed READY, verified live. First page of the SEO content engine (DISCOVERY_PLAN.md, channel 1). Building is otherwise paused — this is discovery work, not a new feature.

## The query chosen and why

**Query:** "CEO divorces wife who is secretly pregnant with twins"

**Why this one:** it is the product's own canonical example — the hero search box on the landing page asks for a plot description, and the search page's own code comment cites exactly this query. It is also the query the parent agent had already verified live: `/kilig/search?q=CEO divorces wife who is secretly pregnant with twins` returns 20 plot matches with honest "Matched on" explanations. A fresh live check in this session confirmed the same 20 results. No SearchLog access exists from here (no direct Postgres), so the evidence is the live search behaviour, not logged queries.

The top match is genuinely right, not just a keyword coincidence — its synopsis (read live from its title page in this session) says: "Betrayed on her Christmas Eve wedding night, werewolf heiress Selena bears twins alone. Her husband Justin accuses her of cheating, abandons one baby, and divorces her."

## The page

**URL:** https://www.veereel.tv/what-drama-is-this/ceo-divorces-wife-secretly-pregnant-with-twins

**Route:** `apps/web/src/app/kilig/what-drama/[slug]/page.tsx` (pretty URL via a rewrite in `next.config.ts`). The page is driven by a registry, `apps/web/src/lib/whatDrama.ts` — one record per page (slug, query, question, intro). Adding page 2 is one record, not a new route.

**What it answers:** "What drama is this? A CEO divorces his wife, who is secretly pregnant with twins". It runs the catalogue's own plot search (`lib/plotSearch.ts`) at request time (force-dynamic) and shows:

- **Most likely match** — Christmas Miracle: Twin Babies & My Billionaire Alpha, with its synopsis, the "Matched on: Secret Baby; 'divorces', 'twins' in synopsis" explanation, facts Veereel actually has (DramaBox, 50 episodes, EN), and Watch buttons to the platform.
- **Other dramas that match** — the next 5 plot matches, each with its own matched-on reason and facts (platform, episodes, verified cost to finish where it exists, language/audio where known). Cost shows where verified, e.g. The Dragon King's Secret Mute Twins: "10 free episodes, about $23.95 to finish · cost last checked 18 Dec 2026".
- **Still not the one?** — links to the plot search with the query prefilled, language browse, and the landing guide.
- **Honesty guards:** the answer is never hardcoded — if the catalogue changes, the page's answer changes with it. If nothing matches confidently, the page says so and links to search instead of forcing an answer. No fabricated synopses, episode counts or prices; cost appears only where verified (via `costSummaryForMetadata`).

**Ranking note (found live, fixed same session):** the raw plot-search score treats every token alike, so the first deployed version crowned "Nights With My CEO" as most likely match — it shares only "CEO" (Billionaire/Office Romance/Fake Marriage tags), while Christmas Miracle has the actual divorce + twins + secret pregnancy in its synopsis. The page now re-ranks matches page-locally by distinctive synopsis evidence (inverse document frequency across the catalogue's own synopses: "divorces" and "twins" are rare, "ceo" and "wife" are common), so the plot-true match comes first. /search keeps its existing order — this re-rank lives only in the answer page, and is documented in its code.

**SEO:** title/description/canonical targeting the query as typed, Open Graph + Twitter cards, FAQPage + ItemList JSON-LD built from the same live results the page renders. The page is in the sitemap (`lib/seo.ts` lists one entry per registry page, so it cannot drift from the pages that exist).

## Checks

- All changed/new TS/TSX files transpile clean (bundled TypeScript `transpileModule`). Full local `tsc --noEmit` fails only on the pre-existing broken-`node_modules` class (missing `react` types) that affects untouched files too — same limitation as all prior Phase 2 work; Vercel's `next build` is the real type gate and passed.
- No migration, no new env vars, dependencies or paid services. 6 drafts untouched, nothing published, discovery/cost-sweep files untouched, Search Console verification file untouched.

## Two bugs found live and fixed in this session

1. **Rewrite bug — the page 404d on first deploy.** The pretty URL `/what-drama-is-this/...` was added to the rewrites array in `next.config.ts`, whose map prefixes every source with `/kilig` — so it mapped to `/kilig/what-drama-is-this/...`, a route that does not exist (the route is `/kilig/what-drama/...`). The first deploy (READY) served a genuine 404. Fixed by giving the pretty URL its own rewrite object (`/what-drama-is-this/:path*` → `/kilig/what-drama/:path*`), with a comment in the config so the next person does not repeat it.
2. **Ranking bug — wrong headline answer (above).** Fixed with the page-local IDF re-rank; verified live afterwards.

## Commits pushed (no force-push; via the GitHub API helper)

| Local | Remote | Content |
|---|---|---|
| `cd3858b6` | `baee8b3a6db43399dd04e5c547b5b0677edd7a17` | Page 1: registry, what-drama route, rewrite, sitemap (4 files) |
| `b8c8eb2d` | `07a01bcf87a292d26276e361e950aad41c7e83d8` | This report (first version) |
| `0b8dfb5d` | `c9ca352f4f0abea034831e1e53be981305470859` | Fix the what-drama-is-this rewrite (bug 1) |
| `338fdbf4` | `7566c1deae2db851ffe27330e21d90afb8b9c63f` | Page-local IDF re-rank (bug 2) |

## Deploy

- Feature deploy `dpl_FMJSmuKP8q4suScHM1futj8mqgL4` (commit `07a01bcf`) — READY, but served the 404 from bug 1.
- Rewrite-fix deploy `dpl_92cxKJF4pAiySDCDVaijHFzYNv7k` (commit `c9ca352f`) — READY; the page then loaded.
- Re-rank deploy `dpl_45HJWi1VUm5J4xhbvi2UQKjQbKBP` (commit `7566c1de`) — READY, production.

## Live verification (fresh text crawls, 18 Dec 2026, ~18:26–18:30 CET)

- The page loads at its public URL with the correct title, intro, "Most likely match: Christmas Miracle: Twin Babies & My Billionaire Alpha" (Secret Baby; 'divorces', 'twins' in synopsis), its full synopsis, "Watch on DramaBox · 50 episodes · English", 5 further matches each with matched-on reasons and facts, and the "Still not the one?" section. (An earlier crawl at 17:23 UTC showed the pre-fix version with Nights With My CEO on top — that was the stale render before the re-rank deploy; the 17:26 UTC fresh crawl shows the corrected order.)
- The sitemap lists the new page: `https://www.veereel.tv/what-drama-is-this/ceo-divorces-wife-secretly-pregnant-with-twins` (weekly, 0.6), confirmed in a fresh crawl of `/kilig/sitemap.xml` at 17:26 UTC (the root sitemap.xml is generated by the same builder; its crawl at the time was the stale 17:00 copy).
- Title-page links on the page are the same `/title/<id>` links used everywhere on the site; the top match's title page was already verified live earlier in the day.

## Next page — one suggestion

**"What drama is this? A billionaire ex-husband regrets divorcing his wife"** (The Supreme Billionaire Ex-Wife's Regret is already the #4 match on page 1 with Divorce Revenge + Second Chance Love, and "ex-husband regrets divorce" is the same high-intent plot family). Verify on /search first, as with page 1: the query must already return a strong top match before it gets a page. After that, the commute/bedtime moment pages from the discovery plan ("best short dramas for your commute", "short dramas to fall asleep to").
