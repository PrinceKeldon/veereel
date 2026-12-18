# Veereel — data niggles + plot search + analytics — progress report

**Date:** 18 December 2026 (morning)
**Repo:** `~/workspace/github-projects/veereel`, branch `main`
**Scope:** Fix the two live data niggles ("? eps", platform casing split), enable analytics, build "Find that drama" plot-description search. Frank approved all three. No title data, episode counts, cast, or view/click numbers invented. No new paid service, no new API key.

## 1. "? eps" — fixed

`TitleCard.tsx` rendered `{episodeCount ?? "?"} eps` and the title page rendered `{episodeCount ?? "?"} episodes`. Both now build the meta line from the segments that actually exist and omit the episode segment entirely when `episodeCount` is null — never "?", never a guessed count.

- `apps/web/src/components/TitleCard.tsx` — hover detail line is now `LANGUAGE · [N eps] · pacing`, episode segment dropped when null.
- `apps/web/src/app/kilig/title/[id]/page.tsx` — meta line is now `LANGUAGE · STATUS · [N episodes]`, episode segment dropped when null.
- "Only Love Can Hurt Like This" was NOT given a count: it is coming soon (available 20 Dec 2026) and its count is genuinely unknown.
- Other `?? "?"` hits in the codebase: only `seasonNumber ?? "?"` in the two admin title pages (`admin/titles/[id]/page.tsx`, `kilig/admin/titles/[id]/page.tsx`) — that is a season number, not an episode count, and it is admin-only, so it was left as-is.

## 2. Platform casing split — fixed in code, not in the database

The landing's "Where to Watch" strip grouped `Availability.platform` (a free string, not a FK) and listed both "goodShort" (14) and "GoodShort" (10).

- New `apps/web/src/lib/platforms.ts`:
  - `CANONICAL_PLATFORM_NAMES` — ReelShort, DramaBox, GoodShort, NetShort, ShortMax, QuickTV, JoyReels, FlickReels, PineDrama, Kuku TV (GoodShort is the canonical casing).
  - `canonicalPlatformName()` — maps a known name to its canonical casing (case/whitespace-insensitive); genuinely new names are kept exactly as entered, only trimmed.
  - `mergePlatformCounts()` — merges count rows case-insensitively, canonical display name, counts summed, sorted by count desc; for an unknown name the most frequent casing wins.
- `apps/web/src/app/page.tsx` (`HowItWorks`) now merges the `groupBy` rows through `mergePlatformCounts()` — GoodShort renders once with the summed count (24).
- Write point normalised so new rows can't recreate the split: `lib/actions.ts` `addAvailability()` / `updateAvailability()` canonicalise `platform` before the Prisma write (the only two places Availability rows are created/updated — both admin form paths go through these). `lib/availabilityActions.ts` `getKnownPlatforms()` also canonicalises + dedupes, so the admin autocomplete no longer suggests both casings.
- The live database was NOT edited directly (no direct Postgres; the connection string is vault-only). The two existing rows ("goodShort" / "GoodShort") stay as stored; the merge is done at read time, and any future edit/save of those rows will canonicalise them.

## 3. Analytics — Vercel Web Analytics wired in code; dashboard toggle still needed

- Checked first: `get_project` for `veereel` showed `webAnalytics: { enabledAt: null }` — **it was NOT enabled**.
- No Vercel API/CLI toggle for Web Analytics is exposed by the connector tools, so it was enabled the standard code way: `@vercel/analytics@^1.5.0` added to `apps/web/package.json` and `<Analytics />` added to **both** root layouts (`apps/web/src/app/layout.tsx` and `apps/web/src/app/kilig/layout.tsx` — the app has two root layouts, one for `/` and one for `/kilig`).
- **But:** after both deploys `get_project` still shows `webAnalytics: { enabledAt: null }`. The component is live, but the project flag has not flipped — so this is NOT confirmed enabled. Frank needs to flip the dashboard toggle (Vercel → project `veereel` → Analytics → Enable); the code is already in place, so nothing else is needed once he does. See §6.5.

## 4. "Find that drama" — plot-description search

There is no embeddings API key and no paid service, so this is NOT embedding-based semantic search and the UI never claims it is. New `apps/web/src/lib/plotSearch.ts`:

- Tokenises the query, strips stopwords.
- Expands each token through a small trope/synonym map derived from the catalogue's own `tropeTags`/`moodTags` (e.g. `ceo`/`billionaire` → billionaire, hidden_billionaire; `pregnant`/`twins` → secret_baby; `divorce` → divorce_revenge, second_chance_love; `werewolf`/`alpha` → werewolf; `reborn` → rebirth).
- Scores each published title: synopsis token matches weigh highest (3), then trope/mood concept matches (2) and name matches (2), then cast matches (1). A title scores only on evidence in its own row.
- Each result carries a short honest explanation — "Matched on: Billionaire, Secret Baby; 'pregnant' in synopsis" — naming the actual tropes/moods/keywords; never an unexplained percentage.
- Titles with no evidence score 0 and are never surfaced; the search page falls back to the existing keyword search (name / synopsis / language) when the plot scorer finds nothing, and labels which mode produced the results ("plot matches" vs "name & synopsis matches"). No synopses, plots, or SEO pages are fabricated for queries with no real match.
- Wired into the existing flow: `apps/web/src/app/kilig/search/page.tsx` runs the plot scorer first; the hero "WHAT DRAMA IS THIS?" box on veereel.tv (`SearchBar` GETs `/search?q=…`, rewritten to `/kilig/search`) now does plot search. Server-side only, no new env vars, no new tables, no new dependency.
- Follow-up fix (found during live verification): a query that IS a title name was outranked by plot-similar titles on tags alone — "Only Love Can Hurt Like This" came 2nd. Added a large exact-name bonus, labelled "exact title match" in the explanation; the title now ranks 1st for its own name. Local commit `a3efbcd7`, pushed as remote `ca37605e`.
- Local logic test against the 74 candidate titles (phase 1 + phase 2 JSON): "CEO divorces wife who is secretly pregnant with twins" → My CEO and His Cleaning Fiancée, Nights With My CEO, The Supreme Billionaire Ex-Wife's Regret; "werewolf alpha mate" → Christmas Miracle: Twin Babies & My Billionaire Alpha, The Alpha King's Human Nanny; "reborn revenge heiress" → The Divorced Billionaire Heiress, Reborn to Escape My Mafia Stepbrother; nonsense query ("purple giraffe quantum knitting") → 0 results, correctly falling back to keyword search (also 0).

## 5. Checks, commit, push

- All 10 changed TS/TSX files transpile clean (bundled TypeScript `transpileModule`, 0 errors). Full `tsc --noEmit` still fails locally on every file with "Cannot find module 'react'" — the known pre-existing broken committed `node_modules`, same on untouched files; the Vercel build is the real check, as in Phase 2.
- Local commit `d1db1d53` — "Fix '? eps' + platform casing split; plot-description search; Vercel Analytics" — 12 files, +444/−27. (Rebased onto origin/main `4d4367bc`, the 18 Dec morning trending-refresh commit, which the remote had under a different SHA than the identical local commit `a6e2a788`; no content lost, no force-push.)
- Push: via `github_push.py` (GitHub API git-data endpoints, token from Secure Vault `custom.github`) — local `d1db1d53` → remote `7626e09864b40a39f9208231cd3b888e2c37b409` on `origin/main`, verified by `git fetch`. No force-push, no history rewrite.
- Follow-up commit `a3efbcd7` (exact title-name ranking bonus, 1 file) → remote `ca37605e15f79cddeaf67664d9d1a9288f496f04`, verified by `git fetch`.
- This report file itself was committed separately afterwards (see git log).

## 6. Deploy + live verification

- Vercel deploy 1: `dpl_3xV3r8K77tJJ6xpc64twcm4cRbca`, commit `7626e098`, production, state **READY**.
- Vercel deploy 2 (exact-name fix): `dpl_ATbXomupa8rfZDDHGz6eoKpLeZW4`, commit `ca37605e`, production, state **READY**. Latest production deployment at time of writing.
- Live checks (18 Dec 2026, ~07:15 CET; text fetches of `/` served a cached crawl from 06:01 UTC, pre-deploy, so the landing and search checks below were done against the live server directly with curl):
  1. **"? eps" — VERIFIED.** Search for "Only Love Can Hurt Like This" shows its card as `EN · —` — episode segment omitted, no "?". (Its title page carries the same fix; the card is the rendering that was verified.)
  2. **GoodShort merge — VERIFIED.** Live landing HTML shows GoodShort once with **24 titles**; zero occurrences of the lowercase `goodShort` string anywhere in the page. (ReelShort 42, DramaBox 37, FlareFlow 11 — FlareFlow is a platform not in the canonical map; it is kept as entered, per the fallback rule.)
  3. **Plot search — VERIFIED.** `https://www.veereel.tv/search?q=CEO%20divorces%20wife%20who%20is%20secretly%20pregnant%20with%20twins` returns **20 results — plot matches**, e.g. Nights With My CEO ("Matched on: Billionaire, Office Romance, Fake Marriage; 'ceo' in synopsis"), Christmas Miracle: Twin Babies & My Billionaire Alpha ("Matched on: Secret Baby; 'divorces', 'twins' in synopsis"), The Supreme Billionaire Ex-Wife's Regret ("Matched on: Billionaire, Divorce Revenge, Second Chance Love"). Searching "Only Love Can Hurt Like This" now returns that title **1st**, "Matched on: exact title match; Romance".
  4. **Sitemap / robots — VERIFIED.** `https://www.veereel.tv/sitemap.xml` is live and non-empty (100+ `/title/<id>` URLs, crawled 06:06 UTC); `https://www.veereel.tv/robots.txt` is live: `Allow: /`, `Disallow: /admin`, `/admin/`, `/kilig/admin`, `/kilig/admin/`, `Sitemap: https://www.veereel.tv/sitemap.xml`.
  5. **Vercel Web Analytics — NOT confirmed enabled.** `get_project` for `veereel` still shows `webAnalytics: { enabledAt: null }` after both deploys, even though `@vercel/analytics` + `<Analytics />` are deployed in both root layouts. The code route alone has not flipped the project flag (it may flip on first real browser pageview, but that is unconfirmed). **Frank still needs to enable it with the dashboard toggle** — Vercel dashboard → project `veereel` → Analytics → Enable. No code change needed from him; the `<Analytics />` component is already in place and will start reporting once the toggle is on.

## 7. Still outstanding — for Frank

- **Google Search Console (only Frank can do this):** see the handoff in the report to the parent agent — verify veereel.tv, submit `https://www.veereel.tv/sitemap.xml`, and send back what verification method he used so the tag/file can be added in a follow-up deploy if needed.
- **Decisions still pending from Phase 2:** confirm MIT licence; approve REPO_CLEANUP `node_modules` untracking; confirm Skip Meter "fast"→`hooks_fast` / "medium"→`slow_burn` mapping.
- **The 6 remaining drafts** (Ishq Samundar, Never Kiss Your Straight Roommate, My CEO and His Cleaning Fiancée, Deep Dive with My BFF's Groom, Crypto Jackpot After Life Failure, Mommy, Wolfless Daddy Is Really the King) — Frank is working on these manually.
- **Next Phase 2 features after plot search:** actor model, cost-to-finish + free episodes, language-first browse + dubbed/subtitled filter, live-action vs AI filter.
