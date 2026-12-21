# Coverless card fallback — build note

Date: 21 Dec 2026 · Branch: `coverless-card-fallback` (from `main`) · Status: built, uncommitted, no push, no deploy

## The problem

Coverless titles rendered a bare gradient in the card's art box: `TitleCard`
passed `showTitleOverlay={false}` to `TitleCoverArt`, so the box showed no
title and no info at all — a blank card. The title only appeared in small
text below the box.

## What changed

- `apps/web/src/components/TitleCoverArt.tsx` — the coverless fallback is
  now a designed text poster instead of a bare gradient: the title set
  large in gold (`--accent-marigold` #E8A33D) on the same deterministic
  per-title gradient, plus "Watch on <platform>", a language/episode
  meta line, up to 2 trope chips, and a small VEEREEL.TV wordmark. Every
  line is omitted when its data is missing, so a title with only a name
  still reads as a poster, not a gap. The `showTitleOverlay={false}`
  path (detail-page hero, collection covers, hero poster — all places
  where the title sits adjacent) is unchanged: plain gradient.
- `apps/web/src/components/TitleCard.tsx` — passes the poster its info
  (platforms derived from the title's own active availability rows,
  deduplicated; trope tags, episode count, language from the row) and
  turns the overlay on only when there is no cover. Covered cards render
  exactly as before, including the hover/focus detail reveal — which is
  now skipped for coverless cards, since the poster already shows that
  info at rest.
- `apps/web/src/components/TitleRail.tsx` — item type carries the optional
  `tropeTags` / `availability` fields through to `TitleCard`.
- Queries — the title feeds for the card surfaces now also fetch active
  availability (platform only): homepage `newestPublished`,
  `titlesInChartOrder`, Fandom + Mood rails; Kilig Newest / Trending /
  Fandom / Mood rails; search (plot + keyword), titles browse, language
  browse; platform page select (+ `tropeTags`); actor page select
  (+ `tropeTags`; availability was already selected). Feeds that were
  not touched (personalised rail, collections, hero) still get the
  poster from the row's own title/tropes/episode count — just without
  the platform line.

## Verification

- `tsc --noEmit`: PASS (clean).
- `npm run build`: compiles; prerender fails on `/kilig/curators` with a
  Prisma connection error (ETIMEDOUT, no database reachable from this
  VM) — the same pre-existing failure as `main` (My Kilig Phase 1 notes
  the identical failure, same page). Vercel, which has the env, is
  unaffected.
- Live render check (dev server, temporary route, deleted afterwards):
  two real coverless published titles — "My Looks Only Work on Zombies"
  (DramaWave) and "Dumping My Quarterback After My Glow-up" (ShortMax),
  both with no episode count, no tags and no synopsis — rendered the
  poster with title, "Watch on DramaWave" / "Watch on ShortMax", the
  "EN" meta line and the wordmark. The covered control (Kipenzi, Inc.)
  rendered its `<img>` cover with the hover reveal, unchanged.
- ESLint: the repo's `npm run lint` fails at config load (root
  `eslint.config.mjs` imports `eslint/config`, which repo-root
  node_modules does not have) — pre-existing, same on `main`, not
  caused by this change.

## Worktree note

Built in a git worktree at `~/workspace/github-projects/veereel-coverless`
so the uncommitted My Kilig work on `my-kilig` in the main checkout
stayed untouched. The branch `coverless-card-fallback` lives in the
shared repo. `node_modules` in the worktree are hardlinked copies of the
main checkout's installs (symlinks break Turbopack's build); `src/generated`
was copied from the main checkout (same schema, no model changes here).

## Remaining

Merge/deploy decision (Keldon's). Nothing else is blocked: no migration,
no new env vars, no data changes.
