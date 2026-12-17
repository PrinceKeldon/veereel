# Veereel / Kilig — Phase 1 Progress Report

**Date:** 17 December 2026
**Scope:** Code and content work only. NO deploy, NO database writes, NO live changes, NO accounts, NO spend. Frank approved Phase 1.
**Repo:** `~/workspace/github-projects/veereel` (branch `main`, last commit 10 Sep 2026). All changes below are in the working tree, **uncommitted, unpushed**.
**Plan:** [TAKEOVER_PLAN.md](sandbox://workspace/github-projects/veereel/TAKEOVER_PLAN.md)

## 1. SEO fixes in code — DONE, ready to deploy

New files:
- `apps/web/src/lib/site.ts` — `getSiteUrl()` with fallback `https://www.veereel.tv` when `NEXT_PUBLIC_SITE_URL` is unset, so an unset env var can never empty the sitemap again. The Vercel env var should still be set; the fallback is a safety net, not the configuration.
- `apps/web/src/lib/seo.ts` — shared `buildSitemapEntries()` / `buildRobots()`, used by both root and `/kilig/` metadata routes so the lists can't drift. Sitemap now includes: `/`, `/kilig`, `/titles`, `/search`, `/buzz`, `/curators`, `/pitches`, all published non-draft titles (`/title/[id]`), curators in the `/curators` directory, curator-owned Collections with ≥1 published title, all platforms (`/platform/[slug]`), and active pitches (`/pitch/[id]`). Drafts, pending curator submissions and platform-owned Collections (no public page) are never listed.
- `apps/web/src/app/sitemap.ts` / `apps/web/src/app/robots.ts` — root `/sitemap.xml` and `/robots.txt`, which previously 404'd. No rewrite-map change needed; Next serves these natively at root.

Modified files:
- `apps/web/src/app/kilig/sitemap.ts` / `kilig/robots.ts` — thin wrappers over `lib/seo.ts`; both sitemap files are `force-dynamic` so entries come from the live DB instead of being prerendered at build time.
- `apps/web/src/app/layout.tsx` / `kilig/layout.tsx` — `metadataBase: getSiteUrl()` in both (the kilig layout is a duplicate root, so it needs its own copy).
- `apps/web/src/app/kilig/title/[id]/page.tsx` — `generateMetadata` now sets `alternates.canonical: /title/<id>` (pretty URL, not `/kilig/title/<id>`); page renders TVSeries JSON-LD (name, synopsis, URL, image, language, episode count, release date, trope+mood genres, cast as Persons — only fields the title actually has; `<` escaped against `</script>` breakout). Drafts still 404 before any of this renders.
- `apps/web/src/app/kilig/titles/page.tsx` — static metadata (title + canonical `/titles`) and ItemList JSON-LD built from the titles actually rendered (mood filter included).
- `apps/web/kilig/ARCHITECTURE.md` — SEO section corrected (domain is registered and live).

No DB migration needed; no new env vars needed.

## 2. Collections publicly browsable — DONE, ready to deploy

- `apps/web/src/app/kilig/collection/[id]/page.tsx` / `curator/[displayName]/page.tsx` — claim gate removed; both are now publicly browsable, with canonical URLs in their metadata. Unpublished items stay hidden from non-owners; owner-only UI (`SubmitTitleForm`, Remove) is unchanged.
- Real gap found and fixed while doing this: for anonymous visitors `followCurator`/`likeCollection` returned failure with `needsReclaim: false`, so Follow silently reverted and Like left a phantom optimistic like. `apps/web/src/lib/curator-actions.ts` + `FollowButton.tsx` + `LikeButton.tsx` now distinguish `needsClaim` (no curator → `/claim`) from `needsReclaim` (claimed, no User → `/reclaim`); both buttons revert optimistic state and route to the right page with `?next=` round-tripping. Claim-gating now lives only on follow/like/save/submit actions.
- `apps/web/src/lib/curator.ts` updated accordingly.

## 3. Catalogue — DONE, import data ready (not imported)

Files in `catalogue-import/` (all validated JSON):
- `phase1-titles.json` — 44 candidate titles from TAKEOVER_PLAN.md §8 (name, platform, trope/mood tags, episodeCount, viewingLanguage, audio, format, deepLinkUrl, sources, duplicate flag, notes).
  - **5 already live — do not re-enter:** *The Double Life of My Billionaire Husband* (60 eps), *Found A Homeless Billionaire Husband for Christmas* (72 eps), *No Escape From The Mafia King's Embrace* (54 eps), *Blood and Bones of the Disowned Daughter* (64 eps), *A Mistaken Surrogate for the Ruthless Billionaire* (75 eps).
  - **39 genuinely new titles** to enter.
  - **Deep links: 0 of 44.** No §8 source gives a platform title-page URL and none can be honestly derived — every `deepLinkUrl` is null, "needs admin to add via Discovery Engine". Never fabricated.
  - **Episode counts: 21 known, 23 unknown (null)** — not guessed. Viewing language presumed EN for all 44 (from English-language chart sources; verify at entry). Dubbed/subtitled unknown for all 44. AI vs live-action known for only 4 (*Deny Me, Dragon King*, *Tempest: The Last Mecha*, *Nights With My CEO* — AI; *God of Wrath* — live-action).
  - 26 new trope tags are used (werewolf, dragon_king, dark_academia, sci_fi, etc.); the schema auto-registers new tags via `createTitle()`, but they are new vocabulary beyond the 12 seeded tropes.
- `skip-meter-editorial.json` — editorial hook points for 117 titles (73 live + 44 candidates), each with basis and confidence.
  - **84 assigned / 33 unknown.** Live: 41 assigned (6 high-confidence — already displayed live as fast/medium; 35 low-confidence premise judgements), 32 unknown. Candidates: 43 assigned, 1 unknown.
  - **Zero assigned `filler_heavy`** — that judgement needs a real watch-through; premise alone cannot establish it.
  - Mapping assumption to confirm before import: the live page shows hook markers as "fast"/"medium"; mapped "fast"→`hooks_fast`, "medium"→`slow_burn` (the schema has no "medium" value).
  - Labelled editorial throughout; no viewer votes fabricated.
- `collections-seed.json` — 10 seed collections, 55 member slots (revenge arcs, werewolf for beginners, hidden billionaire, Christmas, live-action only, dragon kings & secret babies, mafia, second chances & groveling, non-romance action/sci-fi/sport, dark academia & fantasy). All 55 member titles verified to exist live or in the candidate list (23 live, 32 candidate — collections only become complete once those titles are entered). "Christmas micro-dramas" and "Live-action only" are thin by design (2 titles each) rather than padded.

## 4. Repo hygiene — DONE, cleanup prepared (not executed)

- `LICENSE` (new) — MIT, `Copyright (c) 2026 Frank Koine`. No license was stated anywhere in the repo/docs, so MIT was used as the default — Frank to confirm.
- `apps/web/.env.example` (new) — placeholder values only, no real secrets. Vars confirmed from code/docs: `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_PASSWORD`, `ADMIN_RECOVERY_KEY`; note that `VERCEL_URL` is platform-injected (do not set) and that `PASSWORD_SALT` from QUICK_START.md is obsolete (auth now uses a fresh per-user scrypt salt). No root `.env.example` — env is only consumed under `apps/web`.
- `.gitignore` (root, edited) — `/node_modules` → unanchored `node_modules` so it matches at every level; added `!.env.example` (the existing `.env*` rule was silently ignoring the new template). `apps/web/.gitignore` (edited) — added `node_modules` and `!.env.example`.
- `REPO_CLEANUP.md` (new) — exact commands for Frank/operator: `git rm -r --cached apps/web/node_modules`, commit, push, verify (`git ls-files | grep -c node_modules` → 0, ~229 files left), fresh-clone check, re-sync instructions for other clones. History rewrite (git filter-repo + force-push) is documented as **optional and destructive, requiring Frank's explicit approval**; it invalidates all existing clones.
- `vercel.json` — still missing; not created (deploy config lives in the Vercel dashboard + `prebuild` script; creating one without knowing dashboard settings could conflict with the live deploy).

Verified repo size: working tree 535 MB total; `apps/web/node_modules` is 451 MB; `.git` is 82 MB. **23,530 of 23,759 tracked files (99%) are inside `node_modules/`** — and the committed copy is incomplete and broken: `react`, `react-dom`, `@types/react`, `@prisma/client` are all absent (only 232 top-level entries). It was never a usable install.

## 5. Verification — what passes, what is blocked

All three checks were attempted; all failed for environmental reasons, not code defects:

| Check | Result | Blocker |
|---|---|---|
| `npm run lint` (apps/web) | Failed | ESLint's transitive dep `is-glob` missing from committed `node_modules`; also no `eslint.config.*` exists in the repo, so ESLint 9 errors "couldn't find an eslint.config file" (pre-existing, out of scope) |
| `npx tsc --noEmit` | Failed | 3,466 errors in-tree, dominated by missing React types (`react/jsx-runtime` not found) and `Cannot find module '@/generated/prisma/client'` (Prisma client never generated). In a scratch copy with a fresh `npm install`, the SEO work added only 8 new errors, all TS7006 implicit-`any` on `.map()` params over Prisma results in `seo.ts`, `titles/page.tsx`, `title/[id]/page.tsx` — the same cascade as 100+ pre-existing TS7006s, caused by the missing generated Prisma client; they resolve with a generated client. Zero new errors in layouts, buttons, `site.ts`, `curator-actions.ts`, or collection/curator pages. |
| `npm run build` / `next build` | Failed immediately | `react` / `react-dom` not found; never reached Prisma/DB/fonts/network. `prisma generate` is blocked in this sandbox: engine download fails (`ECONNRESET`, binaries.prisma.sh unreachable — same block noted in the takeover plan). Google Fonts was not reached, so font fetching is untested here. |

**Full `next build` is still unverified end-to-end.** The only way to get a real verification signal: after the REPO_CLEANUP untracking step, run a fresh `npm install` in `apps/web` from `package-lock.json`, then `npx prisma generate`, then lint/typecheck/build — ideally via Vercel's own build, where Prisma generate and font fetching work.

## 6. What is ready to deploy

- SEO code changes (§1) — no migration, no new env vars.
- Collections public browsing + follow/like fix (§2) — no migration.
- `.env.example`, LICENSE, `.gitignore` fixes (§4) — safe to commit as-is (Frank to confirm MIT).

## 7. What still needs Frank's credentials / access

1. **Commit + push the working-tree changes** (or have Frank review them first). Nothing was committed or pushed.
2. **Vercel project access** — set `NEXT_PUBLIC_SITE_URL=https://www.veereel.tv` in Production env (fallback covers a missing var, but the env var remains the source of truth); deploy via Vercel auto-deploy on push; verify live: `/sitemap.xml` and `/robots.txt` serve, `/kilig/sitemap.xml` is non-empty, `/admin` is disallowed, title pages carry canonical + TVSeries JSON-LD; confirm a full `next build` passes in Vercel.
3. **Supabase Postgres** (`DATABASE_URL` pooler + `DIRECT_URL` direct) and **admin password / `ADMIN_RECOVERY_KEY`** — needed before any catalogue population (39 new titles, Skip Meter editorial data, 10 seed collections) via `/kilig/admin` / Discovery Engine manual URLs.
4. **Google Search Console + analytics** — submit the sitemap; add analytics (none exists in the repo).
5. **Decisions for Frank:** confirm MIT license; approve the REPO_CLEANUP untracking step (safe, `--cached` only); decide separately on the optional history rewrite; confirm the "fast"→`hooks_fast` / "medium"→`slow_burn` Skip Meter mapping.
6. **After untracking:** fresh `npm install` in `apps/web`, then re-run lint/typecheck/build.
