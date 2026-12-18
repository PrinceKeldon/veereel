# Veereel Phase 2 — Actor model

**Date:** 18 December 2026
**Status:** Built, pushed, deployed READY, verified live. Migration applied automatically on deploy. Two actor pages, actor-name search and the sitemap are all confirmed live (see "Live verification"). Exact total backfill counts (all distinct actors incl. draft-only, total title-actor links) are still unconfirmed — no live DB query route exists in this session; see "Backfill counts (production)".

## What was built

Cast was a plain `String[]` on `Title` (`castNames`) — "more from this actor" was impossible. It is now relational.

### Schema (`apps/web/prisma/schema.prisma`)

- **Actor** — `id` uuid (PK, `gen_random_uuid()`), `name` TEXT, `slug` TEXT unique, `createdAt` / `updatedAt`.
- **TitleActor** — join: `id` uuid, `titleId` + `actorId` (FKs, cascade on delete), `position` INTEGER (billing order), optional `characterName` TEXT (nullable — never invented; only set when a caller passes one from a real source), `createdAt`. Unique `(titleId, actorId)`, indexes on both FKs.
- **Title** gains the `actors` relation. **`Title.castNames` is KEPT** — it is the backfill source and a safety net. It is not dropped in this change.

### Normalisation (`apps/web/src/lib/actors.ts`)

Single place that keeps `castNames` and the join in sync. Every title write path goes through `syncTitleCast()`.

- Names are normalised on write: trim + collapse internal whitespace.
- Dedupe is case-insensitive, first occurrence wins the billing position.
- One Actor per person: the slug is the identity key. An Actor already on file keeps its name — a later title spelling the same person differently does NOT rename them (renames and alias-merges are human decisions, see "What remains").
- Slug collisions between genuinely different names get `-2`, `-3` suffixes.
- Slugifier strips diacritics (NFD), lowercases, collapses non-alphanumeric runs to `-`. A name with no Latin characters at all (e.g. CJK-only) falls back to a deterministic hash slug (`actor-<hex>`).
- `syncTitleCast` rewrites the join for a title, then sets `castNames` to the canonical Actor names, so the two representations never drift. Repeated saves with the same list produce the same rows — no orphans, no duplicates.

### Migration (`apps/web/prisma/migrations/20261218080000_add_actor_model/migration.sql`)

- Creates `actors` and `title_actors` (+ unique indexes).
- **Backfill in SQL, in the migration itself:** one Actor per distinct normalised cast name already in `titles.cast_names` (published AND drafts — the actor page itself only ever shows published titles), and one TitleActor link per (title, actor) in `cast_names` order (first occurrence wins if a title lists the same actor twice).
- Canonical name = the most frequent trimmed form of the name (ties break alphabetically — deterministic). Names are grouped case-insensitively.
- Idempotent: both INSERTs use `ON CONFLICT DO NOTHING`, so a re-run is a no-op.
- One real bug was found and fixed before pushing: the second INSERT originally referenced the first statement's CTEs — CTEs do not carry across statements, so the WITH block is repeated in the link INSERT.
- Backfill logic was verified against a scratch Postgres (pgserver) before pushing: 5 actors / 7 links on test data, case-variant dedupe, slug fallbacks for non-ASCII/CJK names, re-run a no-op. **Those are test-data numbers, not production counts** (see below).

### How the migration reached production

No direct Postgres access from here and no `DATABASE_URL` was invented — the DB connection string is vault-only. The migration runs as part of the Vercel deploy: `apps/web/package.json` `prebuild` runs `prisma migrate deploy` when `VERCEL_ENV=production`, using the `DATABASE_URL` Vercel already holds. No manual DB step and no Frank step was needed.

**Outcome: applied.** The first deploy's build log shows it directly:

```
Applying migration `20261218080000_add_actor_model`
The following migration(s) have been applied:
  └─ 20261218080000_add_actor_model/migration.sql
All migrations have been successfully applied.
```

### Backfill counts (production)

**Partially confirmed from the live sitemap.** There is no live DB query route available in this session (no direct Postgres, the Supabase connector doc is an unfilled template with no query helper, and the Kilig admin needs a live browser sign-in). The migration applied without error, so the tables and links exist.

What the fresh live sitemap proves (crawled 07:50 UTC, 18 Dec 2026): **79 `/actor/<slug>` URLs** — i.e. 79 distinct actors with at least one published title. The list runs alphabetically from `addison-bowman` to `zachary-shadrin` and includes `cody-christian` and `julia-goldani-telles`. That is a lower bound on distinct Actors overall: draft-only actors have no sitemap entry and no public page, so the true distinct-actor count is ≥ 79. **The total title-actor link count is still unconfirmed** — fill it in from the admin or a DB query when one is available.

### Actor pages (`apps/web/src/app/kilig/actor/[slug]/page.tsx`, pretty URL `/actor/<slug>` via `next.config.ts` rewrite)

- Shows the actor's name and their filmography — **published titles only** (drafts excluded). Each title uses the normal `TitleCard` linking to its title page, with a "Watch on …" line from real active Availability rows (platform names never guessed).
- Ordered most recently added first, same as `/platform/[slug]`.
- An actor with no published titles 404s (no empty public page).
- SEO: title = actor name, description lists the title count and first three titles, canonical `/actor/<slug>`, Open Graph + Twitter cards, `Person` JSON-LD (name + URL).
- Sitemap (`apps/web/src/lib/seo.ts`): actor URLs included, only for actors with ≥1 published title.

### Title pages (`apps/web/src/app/kilig/title/[id]/page.tsx`)

Cast renders as links to the actor pages, in the same cast order, with the `castNames` text as fallback if an actor row is missing.

### Admin + submissions

Saving cast in admin title editing (create/update, `lib/actions.ts`, transactional) updates both `castNames` and the TitleActor links. Same wiring in curator submissions (`lib/curator-actions.ts`) and platform submissions (`lib/platform-actions.ts`).

### Search (`apps/web/src/lib/plotSearch.ts`, `apps/web/src/app/kilig/search/page.tsx`)

- Plot search gains actor-name matching (weight 15, labelled `Actor: <name>`), case-insensitive.
- Keyword fallback also matches `castNames` exactly, so a query that is just an actor name still finds their titles.
- The honest "Matched on…" labelling from plot search is kept.

## Checks

- All 10 changed TS/TSX files transpile clean (bundled TypeScript `transpileModule`). Full `tsc` still fails locally on missing `react` — a known pre-existing broken committed `node_modules`, unrelated to this change. No repo tests cover this area.
- No Prisma binary locally; the migration was verified against a scratch Postgres instead (see above).

## Commits pushed (no force-push, no history rewrite)

| Local | Remote | Content |
|---|---|---|
| `87856be3` | `cc54d6b8` | Actor model: schema, migration + backfill, `lib/actors.ts`, actor page, title cast links, admin/search wiring |
| `223d9aeb` | `e25d596b` | Fix: remove `mode` from the search fallback's `castNames: { has }` filter (see below) |

Pushes via the GitHub API helper (`workspace/custom-connectors/custom.github/bin/github_push.py`, token in Secure Vault as `custom.github`), same as the 17 Dec pushes.

## Deploy history — one failed build, then READY

1. **Deploy `dpl_6cQk1ePCtF1yihy8Xfv4TpzbQ1oi` (commit `cc54d6b8`) — ERROR.** The migration applied cleanly in `prebuild` (see log above), but `next build` failed type-checking:
   `src/app/kilig/search/page.tsx(110,36): error TS2353: 'mode' does not exist in type 'StringNullableListFilter<"Title">'`.
   Prisma's String-list `has` filter takes no `mode`. The site stayed on the previous READY deployment throughout — nothing user-visible broke.
2. **Fix commit `223d9aeb` → remote `e25d596b`.** Dropped `mode` from the fallback; the plot search above already handles actor names case-insensitively, so the fallback keeps the exact (case-sensitive) cast-name match. (The first attempt at this commit accidentally swept in `catalogue-import/discovery-2026-12-18.json`, written by the daily discovery watch running concurrently — it was un-staged and the commit redone with only the search fix. The discovery file stays untracked for its own job.)
3. **Deploy `dpl_FYmGYXNkYyav8r2GuedRwe9EjNEs` (commit `e25d596b`) — READY.** Production deploy, `veereel.tv`. The migration was a no-op the second time (already applied).

## Live verification (all checked 18 Dec 2026, ~08:50 CET)

- **Deploy READY:** confirmed via Vercel `list_deployments` — `dpl_FYmGYXNkYyav8r2GuedRwe9EjNEs`, state READY, commit `e25d596b`.
- **Actor page loads with a real filmography: YES.** `https://www.veereel.tv/actor/cody-christian` (crawled 07:49 UTC) renders "Cody Christian · Kilig" with a Filmography section: "Only Love Can Hurt Like This" (heartbreak, longing, EN · —) and "Watch on ReelShort". `https://www.veereel.tv/actor/julia-goldani-telles` (crawled 07:50 UTC) renders the same filmography for the co-lead. Cast names came from public reporting of the ReelShort cast (Deadline, 8 Dec 2026: Cody Christian as Anders, Julia Goldani Telles as Wren) — used only to pick a real slug to check, not as data written anywhere.
- **Search by actor name returns their titles: YES.** `https://www.veereel.tv/kilig/search?q=Cody%20Christian` (crawled 07:49 UTC) returns "Only Love Can Hurt Like This" with the honest label "Matched on: Actor: Cody Christian".
- **Sitemap includes actor URLs: YES.** Fresh sitemap (crawled 07:50 UTC) lists **79 `/actor/<slug>` URLs**, including `cody-christian` and `julia-goldani-telles`. (An earlier cached copy from 07:19 UTC predated the READY deploy and showed none — that was fetcher caching, not a missing feature.)
- **Title page links to the actor page: NOT re-checked live in this session.** One title-page fetch (`/title/2df6550b-4b28-46cd-b874-715c70b885852`) returned HTTP 500 and must not be re-fetched here; the cast-as-links rendering is code-verified in `apps/web/src/app/kilig/title/[id]/page.tsx`, and Vercel runtime errors show no new title-page error groups since the READY deploy (still only the one pre-existing group below). A live-browser click-through from a title page to an actor page is the remaining one-line check.
- **The one 500 is not this change:** Vercel runtime errors show a single `PrismaClientKnownRequestError` P2007 group, first seen 24 Nov 2026 — that title's id in the sitemap is not a valid UUID (its last group has 13 hex characters, `715c70b885852`), so `prisma.title.findUnique()` rejects it. Pre-existing bad data in the DB, worth fixing separately; it also means the sitemap lists a URL that 500s. No actor-page errors exist.

## What remains

- **Confirm the total backfill counts** (distinct actors incl. draft-only, total title-actor links) from the admin or a DB query. Known so far: 79 actors with ≥1 published title (live sitemap, 07:50 UTC).
- **One-line live-browser check:** click a cast name on a title page (e.g. "Only Love Can Hurt Like This") and confirm it lands on the actor page — the rendering is code-verified, but no live title-page fetch was possible in this session after the 500 on the bad-UUID title.
- **Fix the pre-existing bad-UUID title** (`2df6550b-4b28-46cd-b874-715c70b885852`, 13 hex chars in the last group) — its sitemap URL 500s; it predates this work (first error 24 Nov 2026).
- **Dropping `castNames` later:** possible once the join has proven itself in admin use; not done now on purpose (safety net + backfill source).
- **Actor aliases / disambiguation:** same person spelled differently across titles becomes separate Actors (slug is the identity key); merging is a human decision — no auto-merge. A later pass could add an alias table or a manual merge tool in the admin.
- **Character names:** `TitleActor.characterName` exists but is always null — only fill it from a real source, never invented.
- **Non-ASCII slugs from the backfill:** the SQL slug degrades non-ASCII letters to `-` instead of stripping diacritics (no `unaccent` assumed); the app slugifier in `lib/actors.ts` does it properly for names written after this migration. Backfilled non-ASCII names may have uglier slugs — a cleanup pass could re-slug them to match the app logic.
- **Draft-only actors** have no public page and no sitemap entry by design; they appear automatically once one of their titles is published.
