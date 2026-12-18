# Veereel Phase 2 — Cost to finish

**Date:** 18 December 2026
**Status:** Built, pushed, deployed READY, verified live. Migration applied automatically on deploy. No cost data is in the live DB yet — the feature renders nothing until an admin enters verified figures (see "Verified cost data — ready for admin entry" below). The 6 drafts were not touched and nothing was published.

## What was built

### Schema (`apps/web/prisma/schema.prisma`, `Title`)

Six new nullable columns — unknown stays blank, never guessed:

| Field | Type | Meaning |
|---|---|---|
| `freeEpisodeCount` | `Int?` | Episodes free before any paywall |
| `firstLockedEpisode` | `Int?` | First episode that costs (null when fully free / unknown) |
| `costToFinishCents` | `Int?` | Cheapest verified per-title cost to finish, in minor units |
| `costCurrency` | `String?` | Currency for that figure (e.g. `USD`) |
| `costNote` | `String?` | Short note: which platform and pack/price the figure is based on |
| `costLastVerifiedAt` | `DateTime?` | When the figure was checked |

Design decision: the cheapest route is NOT stored. It is derived at render time from the title's own `Availability` rows (`priceModel` / `priceAmountCents`) — see `lib/costToFinish.ts` — so it follows whatever the DB actually has. A cost-to-finish number is never auto-derived from a single per-episode price: the coin arithmetic lives in `costNote`, where the assumption is stated in words next to the number.

### Migration (`apps/web/prisma/migrations/20261218160000_add_cost_to_finish/migration.sql`)

Six plain `ALTER TABLE "titles" ADD COLUMN` statements. **No backfill** — no cost figure exists anywhere in the DB today, and inventing one would be worse than none.

**Outcome: applied.** The production deploy's build log shows it directly:

```
Applying migration `20261218160000_add_cost_to_finish`
The following migration(s) have been applied:
  └─ 20261218160000_add_cost_to_finish/migration.sql
All migrations have been successfully applied.
```

Same route as the actor model: Vercel runs `prisma migrate deploy` in `prebuild` (production only), using the `DATABASE_URL` Vercel already holds. No direct Postgres access, no `DATABASE_URL` invented, no manual DB step.

### Title page (`apps/web/src/app/kilig/title/[id]/page.tsx`, `src/components/CostToFinish.tsx`)

A "Cost to finish" section right after Watch on (after identification, this is the highest-intent question), rendered **only** when there is something honest to say: at least one verified cost field, or a cheapest route derivable from the title's own Availability rows. Otherwise nothing renders — no fake "free" claim, no placeholder numbers. When data exists it shows:

- "Free to finish — all N episodes are free." (only when `freeEpisodeCount >= episodeCount` with a known episode count)
- "X free episodes" (+ "of N" when the episode count is known)
- "First locked episode: Y"
- "About $Z to finish" (+ the `costNote` line naming the platform and pack/price basis)
- "Cheapest way in: …" — from Availability rows only, e.g. "Free on ReelShort", "From $0.60 per episode on ReelShort", "Free with ads on GoodShort", "Included with a ReelShort subscription"
- "Last checked 18 Dec 2026"

WatchButton / Availability rendering is untouched.

### Cheapest-route derivation (`src/lib/costToFinish.ts`)

Pure helpers, ranked free > free-with-ads > cheapest pay-per-unlock > subscription, only from rows that actually carry the price data (a `pay_per_unlock` row with no `priceAmountCents` is skipped, not assumed). 20 runtime assertions pass (see "Checks").

### SEO (`generateMetadata` in the title page)

When a title has cost data, the page description gains a one-liner ("11 free episodes, about $26.35 to finish" / "free to finish"). No new SEO pages. No cost data → description unchanged.

### Admin

- **Create + edit forms** (`lib/adminForms.ts` shared parser, `components/admin/NewTitleForm.tsx`, both `admin/titles/[id]/edit/page.tsx` trees — the `/admin` and `/kilig/admin` trees are byte-identical duplicates and were edited identically): a "Cost to finish" fieldset — free episodes, first locked episode, cost to finish (cents), currency, cost note, last checked. Help text says blank means unknown, never guessed.
- **Clear-to-blank works:** the parser sends `null` (not `undefined`) for empty cost fields, so emptying them on edit actually clears the DB value — Prisma ignores `undefined` on update, which would have silently kept a stale figure. `costLastVerifiedAt` defaults to today when cost data is entered without a date, and clears when all cost fields are cleared.
- **Cast/actor sync untouched:** `createTitle`/`updateTitle` still run `syncTitleCast` in the same transaction; the cost fields just ride along in the same `...data` spread. Curator and platform submission paths don't go through `createTitle`/`updateTitle` and never set cost fields, so saving from those flows leaves cost data untouched.
- **Admin title detail page** (both trees) shows a read-only "Cost to finish" summary when any cost field is set, so the admin can see what's on file without opening edit.

## Verified cost data — ready for admin entry

**4 of 136 published titles** got real verifiable data. Each figure below was read off the title's official ReelShort page in this session (18 Dec 2026, `browser.open` on reelshort.com — the page's own FAQ states "Premium episodes begin at episode N"). The dollar figures are straight-line coin arithmetic — locked episodes × 60 coins at $4.99 per 500 coins, per ReelShort's coin guide as reported by GASP (checked 10 Dec 2026); two of the four match GASP's own published cost-to-finish figures exactly. The weekly VIP pass ($14.99 on the web, $19.99 in-app) is cheaper than coins for all four, so the note names it as the cheaper route. In-app prices can be higher than web prices; free-episode counts move with promotions — re-check monthly (see "What remains").

Note on episode counts: Veereel lists these titles at 56 / 73 / 82 / 63 episodes because its count includes the trailer; ReelShort's numbered episodes are 55 / 72 / 81 / 62. The free/locked counts below refer to numbered episodes, so they are correct either way — and the "free to finish" rule compares against Veereel's own `episodeCount`, which can only make it stricter, never looser.

| Title (Veereel ID) | Free eps | First locked | Cost to finish | Currency | Cost note (enter verbatim) | Source (official ReelShort page) | Verified |
|---|---|---|---|---|---|---|---|
| Before We Break: Playing Dirty (`23ffe603-bbce-4435-bd7f-ec6664aa2e93`) | 11 | 12 | 2635 | USD | ReelShort: 44 locked eps × 60 coins at $4.99/500 coins; weekly VIP pass ($14.99 web) is cheaper | https://www.reelshort.com/movie/before-we-break-playing-dirty-6ad924c6202e410449026da9 | 18 Dec 2026 |
| Agent of Shadows (`b07d0063-7a6f-4a5e-92ba-e785fe9deed4`) | 10 | 11 | 3713 | USD | ReelShort: 62 locked eps × 60 coins at $4.99/500 coins; weekly VIP pass ($14.99 web) is cheaper | https://www.reelshort.com/movie/agent-of-shadows-6abfeb8375b6b07d830d6b99 | 18 Dec 2026 |
| The Return of the Lost Striker (`2b055afa-6710-40c4-8c31-7b49db3f516d`) | 13 | 14 | 4072 | USD | ReelShort: 68 locked eps × 60 coins at $4.99/500 coins; weekly VIP pass ($14.99 web) is cheaper | https://www.reelshort.com/movie/the-return-of-the-lost-striker-6a210e9bdd61d087070d184f | 18 Dec 2026 |
| My X-Ray Vision Sees Right Through You (`aa24b64e-b47e-43bb-abbf-f93aa62996d7`) | 10 | 11 | 3114 | USD | ReelShort: 52 locked eps × 60 coins at $4.99/500 coins; weekly VIP pass ($14.99 web) is cheaper | https://www.reelshort.com/movie/my-x-ray-vision-sees-right-through-you-6a331cd1d5cb2422d00af359 | 18 Dec 2026 |

**132 of 136 published titles remain blank** — correctly so. Only ReelShort publishes a per-title free-episode count on its own pages ("Premium episodes begin at episode N"); DramaBox, GoodShort and the other platforms do not publish one, so their titles cannot be filled from an official page. Titles to try next, in order: other ReelShort titles in the catalogue (same page pattern works for each), then any title whose platform page states a free count. Do not fill a title from a third-party aggregator alone — the official page is the source; aggregators (GASP, ShortDramaDesk, DramaCatalog) are corroboration only. "Only Love Can Hurt Like This" premieres 20 Dec 2026, so it has no free-episode data yet — check after launch.

## Checks

- All 10 changed TS/TSX files transpile clean (bundled TypeScript `transpileModule`). Full `tsc` still can't run locally — no generated Prisma client and a known pre-existing broken committed `node_modules`, same as the actor-model work. No repo tests cover this area.
- Runtime smoke test of `lib/costToFinish.ts` (compiled with the bundled TypeScript, 20 assertions): blank → no data / no section / no metadata; free-to-finish detection (incl. the unknown-episode-count guard); currency formatting (USD/EUR, null → USD); cheapest-route ranking (free wins, lowest pay-per-unlock, unpriced rows skipped, nothing-priced → null). All pass.
- No Prisma binary locally and no Postgres to test the migration against; the SQL is six plain `ALTER TABLE … ADD COLUMN` statements in the same style as the existing migrations, and the production deploy log confirms it applied cleanly.
- The two admin trees (`src/app/admin` vs `src/app/kilig/admin`) were diffed after editing: identical.

## Commits pushed (no force-push, no history rewrite)

| Local | Remote | Content |
|---|---|---|
| `51d44174` | `1c06d282ae9942cb84738704e2b5ee1ff23a64d1` | Cost to finish: schema, migration, `lib/costToFinish.ts`, `CostToFinishSection`, title-page + metadata wiring, admin create/edit/detail forms (12 files, +599/−3) |
| `88457cdb` | `cce8086ab1a6a2a0bc0bacdf43a119501c8a763e` | Add report: Phase 2 cost to finish (this file) |

Pushes via the GitHub API helper (`workspace/custom-connectors/custom.github/bin/github_push.py`, token in Secure Vault as `custom.github`), same as the actor-model work. The untracked `catalogue-import/discovery-2026-12-18.json` (another job's file) was left untracked and out of the commit.

## Deploy history

1. **Deploy `dpl_5ECeMmjyWDYwbo3xifMuk5XSZ4wa` (commit `1c06d282`) — READY.** Production deploy, `veereel.tv`. Build log shows the migration applied in `prebuild` (see "Migration" above); `next build` passed with no type errors, and the site stayed on the previous READY deployment until this one was ready — nothing user-visible broke.

## Live verification

- **Deploy READY:** confirmed via Vercel `get_deployment` — `dpl_5ECeMmjyWDYwbo3xifMuk5XSZ4wa`, state READY, commit `1c06d282`.
- **Landing loads:** `https://www.veereel.tv/` (fresh crawl 15:17 UTC, 18 Dec 2026, after the READY deploy) renders the cable-guide landing — Latest Drops, Trending Now (Vertical 52, 17 Dec 2026), Most Viewed This Week (Owl & Co, week 7–13 Dec 2026), mood rails, Where to Watch strip (ReelShort 42, DramaBox 37, GoodShort 24, …).
- **Title page without cost data shows no cost section:** the title-page text fetches available in this session served a cached crawl from 15:14 UTC (before the deploy finished), so the post-deploy render was not directly observed via text fetch. What those fetches do show — Agent of Shadows, Before We Break, Lost Striker, X-Ray Vision — is the correct expected state: no "Cost to finish" section and no cost numbers anywhere, because the DB holds no cost data yet. The no-section behaviour for that state is code-verified (`CostToFinishSection` returns null when `hasCostData` is false and no cheapest route exists, and the 20-assertion helper test covers it). A fresh post-deploy title-page fetch (or a live-browser visit) is still worth one check to confirm the new build renders the page identically.
- **Title page WITH cost data:** not verifiable until an admin enters the first row (see "What remains") — the section has no data to render yet by design.

## What remains

- **Admin entry (needs Frank / parent):** enter the 4 verified rows above via the admin edit form (or the Kilig admin). The feature shows nothing until then. Live-browser admin sign-in was not available in this session, so the forms were code-verified only — a live sign-in and one save (e.g. Agent of Shadows) is the remaining one-line check, plus confirming the section then renders on that title page.
- **Upkeep cadence:** re-check each filled title monthly — ReelShort moves the free-episode count during promotions, and coin/pack prices change by region and promotion. `costLastVerifiedAt` is the staleness signal; anything older than ~30 days should be re-checked before being trusted. The cheapest-route line follows Availability rows automatically, but those rows' `priceModel`/`priceAmountCents` are themselves only as fresh as the last admin edit.
- **Coin-pack pricing quirks:** `costToFinishCents` is a straight-line figure at the smallest pack rate ($4.99/500 coins). Buying bigger packs with bonus coins is cheaper per coin (e.g. a pack-mix calculation puts My X-Ray Vision at ~$29.94 vs the $31.14 straight-line figure), and the weekly VIP pass ($14.99 web / $19.99 in-app) beats coins outright for any title with more than ~25 locked episodes. The note names the pass so the reader isn't misled into buying coins; if Frank wants the figure to BE the cheapest route (i.e. the pass price) rather than the coin cost, that's a one-line policy change in how `costNote`/`costToFinishCents` are entered — the schema and UI don't care.
- **Coverage:** only ReelShort publishes per-title free counts. For DramaBox/GoodShort/NetShort titles the free-episode field can only be filled by opening the app and counting, not from a public page — that is manual work per title, not something to automate by scraping.
- **Pre-existing, unrelated:** the bad-UUID title (`2df6550b-4b28-46cd-b874-715c70b885852`) still 500s from the sitemap (first error 24 Nov 2026) — not touched here.
