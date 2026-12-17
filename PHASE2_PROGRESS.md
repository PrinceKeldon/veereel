# Veereel / Kilig — Phase 2 Progress Report

**Date:** 17 December 2026 (evening)
**Scope:** Landing-page redesign + SEO + discovery. Frank approved proceeding. No titles published/unpublished in this phase, no money spent, no deep links/synopses/episode counts/view numbers fabricated.
**Repo:** `~/workspace/github-projects/veereel`, branch `main`
**Plan:** [TAKEOVER_PLAN.md](sandbox://workspace/github-projects/veereel/TAKEOVER_PLAN.md) · Phase 1: [PHASE1_PROGRESS.md](sandbox://workspace/github-projects/veereel/PHASE1_PROGRESS.md)
**Live catalogue at start of Phase 2:** 111 published titles, 1 draft (Mommy, Wolfless Daddy Is Really the King — no official page).

## 1. Landing-page redesign — DONE in code, NOT yet deployed

File changed: `apps/web/src/app/page.tsx` — full rewrite (325 lines), syntax-checked clean (0 errors via bundled TypeScript `transpileModule`). No other code files changed in Phase 2; no new dependency, migration, or env var.

The landing is now the "cable guide", in Frank's framing:
- **Hero — "What drama is this?"** — the existing `SearchBar` (plain GET form to `/search`, which rewrites to `/kilig/search`; no new search backend), with copy explaining plot-description search. Below it, the prominent gold CTA **"Open Kilig — find your next obsession →"** (`/kilig`) plus a quiet "Browse all titles" link. **No pitches in the hero.**
- **Rails, in order** (each a server component querying Prisma, in `<Suspense>`, `force-dynamic`):
  1. **Trending Now** — `clicked_out`, last 7 days, 5-click floor, badge "Trending". Same query as Kilig's TrendingRail; renders nothing if empty.
  2. **Most Viewed This Week** — `viewed_detail` (logged by `ViewLogger` on title pages), last 7 days, 5-view floor. A genuinely distinct signal from click-throughs, labelled "Most viewed" (not "Most watched") because the signal is detail-page views.
  3. **Trending in the Fandom · reactions, last 48h** — `reacted`, 5-reaction floor, badge "In the Fandom". Same query as Kilig's FandomTrendingRail; renders nothing if empty.
  4. **Latest Drops** — newest 10 published titles; guarantees the page is never blank below the header.
  5. **Mood rails** — `Because you want {revenge / longing / butterflies…}`, from the selected `?mood=` chips or the 3 defaults; same logic as Kilig home.
- **How Veereel works** — 3 static steps (describe it → follow the guide → watch where it streams) plus a "Where to watch" strip. The platform list is **derived from the live catalogue, not hardcoded**: distinct `Availability.platform` values on active rows for published titles, with a per-platform title count. (The seed contains no platforms, so hardcoding names would have been invented data.) Names render as plain text, not links — `Availability.platform` is a free string, not a Platform FK, so `/platform/[slug]` could 404 for a name with no Platform row. Renders nothing if the catalogue has no availability rows.
- **Footer** — Kilig, Titles, Buzz, Curators, Pitches, Pitch your story. Pitches appear only here (and in SiteNav, which has no pitches link added) — nav/footer only, per Frank's decision, until `/pitches` has real volume (currently 0 stories).
- **SEO metadata** — `title: { absolute: "Veereel — the cable guide for vertical micro-drama" }` (absolute, so the root layout's `%s · Kilig` template doesn't brand the Veereel landing as Kilig), description, `alternates.canonical: "/"`, OG with `siteName: "Veereel"`, `url: "/"`, `metadataBase` inherited from the root layout's `getSiteUrl()`.

Deliberately omitted: no duplicate "Most Watched" rail from the same `clicked_out` query; no HomeHero/featured carousel on the landing (hero is search-first; admin-picks carousel stays on the Kilig home); no CollectionsRail on the landing (collections are surfaced on the Kilig home); no hardcoded platform names; no pitches in the hero.

**Unverified:** full `next build` / typecheck in Vercel. Same environmental blockers as Phase 1 — committed `node_modules` is broken (no `react`, no generated Prisma client), and `npm install` was not run in this sandbox. The `Availability.groupBy` with a nested `title` relation filter and the `groupBy … having` rail queries need a real build + live DB to confirm; they mirror patterns already used in `kilig/page.tsx` and `lib/seo.ts`, so risk is low but not zero.

## 2. SEO — env var set in Vercel; live still shows the old broken state (deploy pending)

Checked 17 Dec 2026 ~21:53 CET:
- `https://www.veereel.tv/` — loads, still the **old** landing page (splash, "ENTER KILIG →").
- `https://www.veereel.tv/sitemap.xml` — fetch failed, "not found" (not present).
- `https://www.veereel.tv/robots.txt` — same "not found" (not present).
- `https://www.veereel.tv/kilig/sitemap.xml` — fetched OK, **empty `<urlset>` — 0 URLs.**

This is expected: Phase 1 SEO code is in the commit below but not yet deployed.

**Vercel env — project `veereel` (`prj_k9yUAJtXAKFdKNlAeC3D6GETa8py`):** `NEXT_PUBLIC_SITE_URL` **set to `https://www.veereel.tv`** on 17 Dec 2026 at 21:55 CET, target production + preview (it existed since 10 Sep 2026, never updated before today; the API redacts values in reads, so the updated timestamp is the proof the change landed). No other env var touched. Vercel Web Analytics is **not enabled** (`enabledAt: null`); SSO protection on for all except custom domains; no password protection. Domains: `veereel.tv`, `www.veereel.tv`, plus `vercel.app` aliases.

**Deployment state:** latest production deployment `dpl_3Hsq89BC9z6KHjEV4T3JaBWJ1fnk`, READY, **10 Sep 2026** — no deployment in over 3 months. The project is Git-connected to GitHub `PrinceKeldon/veereel` on `main`, so pushing to `main` should auto-trigger a production deploy. Post-deploy verification to run: (a) `/sitemap.xml` non-empty and listing titles, (b) `/robots.txt` live with a sitemap line and `/admin` disallowed, (c) canonical + `TVSeries` JSON-LD on a title page.

**Search Console / analytics — none available:** no direct Google Search Console or Google Analytics connector in this environment. The only connector mentioning them is Ryze AI, which is **not connected**. Still needed from Frank:
1. Google Search Console: verify `veereel.tv` (Google account + DNS/HTML verification — only he can do this) and submit `https://www.veereel.tv/sitemap.xml` *after* the deploy makes it non-empty.
2. Analytics: either connect Ryze AI (`https://agent.meta.ai/connectors/connect/ryze_ai`) if he wants Search Console/Analytics checked from here, or enable Vercel Web Analytics in the Vercel dashboard (one toggle, no code). Currently there is no traffic analytics at all.

## 3. Discovery — next batch of 30 candidate titles, prepared (not entered)

File: `catalogue-import/phase2-titles.json` — 30 titles, validated JSON, same shape as Phase 1. All checked against the live 111-title catalogue and the 44 Phase 1 titles — **zero collisions**. Deep links: null for all 30 (never fabricated). Format (AI/live-action): null for all 30 (no source states it per title). Episode counts: 21 known, 9 null (never guessed). Viewing language: EN for 9 only (8 NetShort titles + 1 HaveDrama "(English)" version); null for the other 21 — stricter than Phase 1's presumed-EN approach.

Coverage: 10 platforms — ReelShort 11, NetShort 8, DramaBox 4, QuickTV 2, GoodShort / JoyReels / FlickReels / PineDrama / ShortMax / Kuku TV 1 each. New platforms for the catalogue: JoyReels, FlickReels, PineDrama, QuickTV, Kuku TV. New trope tags: fantasy, music, superpower, vampire.

Highlights (full list in the file): Guess Who They Miss Now (DramaBox, rebirth/sports, 58 eps); From F-Rank Snake to SSS-Rank Hydra King (NetShort, cultivation, 35); Before We Break: Playing Dirty (ReelShort, sports/revenge, 55); Agent of Shadows (ReelShort, action thriller, 72); I am Kaiju (NetShort, sci-fi/mecha, 41); I Became the Doomsday Villainess (ReelShort, sci-fi/rebirth, 20); The Return of the Lost Striker (ReelShort, sports underdog, 81); My X-Ray Vision Sees Right Through You (ReelShort, superpower, 62); Massimo (ReelShort, mafia); My CEO and His Cleaning Fiancée (PineDrama, billionaire, 50); Never Kiss Your Straight Roommate (JoyReels — would be the catalogue's first BL title and first JoyReels title; genre/language unverified, inferred from title only); Shadi By Chance / Ishq Samundar (QuickTV — Hindi by name only, not stated in source; "Shaadi by Chance" appears as a separate row, likely the same show — entry must not create both); I Married a Broken Soldier. He was a Duke (Kuku TV).

Sources: VerticalDrama.tv week 2026-12-14 chart + Owl & Co Vertical Index 7–13 Dec + Short Drama Data ad-exposure lists; ShortScore/ShortDramaRanking daily Top 10 (updated 12 Dec); GASP December 2026 new releases (295 titles); Dramadex best short dramas by trope (Nov 2026); DramaScout Christmas list (15 Dec 2026) and mid-Dec Top 10; HaveDrama Week 50 charts (week ending 13 Dec 2026). Lantern Pop has published no new Top 10 since 9–15 Nov; GASP has no December monthly research report yet.

**Unverified / flags for entry:** language of the two QuickTV titles; "My X-Ray Vision Sees Right Through You" (62 eps, ShortScore) vs GASP's "My X-Ray Eyes See Right Through You" (61 eps) — likely the same show under a variant title, confirm before entering; no per-title AI/live-action for any of the 30; no episode counts for the 9 null titles.

**Gaps still thin after Phase 2:** non-English titles (live catalogue near-all EN; the two QuickTV titles are the first Hindi candidates, unverified); BL/LGBTQ+ (zero live); music-led stories (zero live); comedy-forward titles; pure sci-fi/mecha (only Tempest live); NetShort depth (8 added here).

## 4. Commit — done locally; PUSH BLOCKED (needs Frank)

- Commit `29cf6a3f` — "Phase 1+2: SEO fixes, public Collections, cable-guide landing, Phase 2 title candidates" — includes all Phase 1 + Phase 2 code, LICENSE, `.env.example`, progress reports, and `catalogue-import/` (Phase 1 titles, Phase 2 titles, Skip Meter editorial data, collections seed). Working tree is clean after the commit.
- **Push failed:** `fatal: could not read Username for 'https://github.com': No such device or address`. `gh` is not logged in (`gh auth status`: not logged into any GitHub host), and the remote is HTTPS (`https://github.com/PrinceKeldon/veereel.git`), so there is no credential for the push. **No credentials were invented.** What Frank needs to do: either run `gh auth login` / provide a GitHub token via a secure page, or push commit `29cf6a3f` from a machine where he is logged into GitHub. Until the push lands, Vercel will not auto-deploy, and the live site stays on the 10 Sep 2026 deployment.
- **Repo cleanup (REPO_CLEANUP.md) NOT executed:** the safe untracking step (`git rm -r --cached apps/web/node_modules`) was not run — it changes what every clone contains and the original Phase 1 note says to wait for Frank's approval. Still pending his decision; the history rewrite (Step 4) remains optional and destructive, requiring his explicit approval.

## 5. What still needs Frank

1. **GitHub push** — authenticate (`gh auth login` or a token via a secure page) or push commit `29cf6a3f` himself, so Vercel auto-deploys.
2. **After deploy, verify live** — `/sitemap.xml` non-empty, `/robots.txt` live with `/admin` disallowed, canonical + TVSeries JSON-LD on a title page, new landing page rendering with rails.
3. **Google Search Console** — verify `veereel.tv` and submit the sitemap after deploy (only he can do the verification).
4. **Analytics** — connect Ryze AI or enable Vercel Web Analytics (one dashboard toggle).
5. **Decisions:** confirm MIT license (added in Phase 1); approve the REPO_CLEANUP untracking step; decide on the history rewrite separately; confirm the "fast"→`hooks_fast` / "medium"→`slow_burn` Skip Meter mapping.
6. **Next catalogue batch:** the 30 Phase 2 titles are prepared in `catalogue-import/phase2-titles.json` — entering them (admin, drafts first, then enrichment with official deep links, then publish) is the next job once the deploy is live.
