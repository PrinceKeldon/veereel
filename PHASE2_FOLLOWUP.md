# Veereel Phase 2 Follow-up — splash screen + prominent headings + external-chart rails

**Date:** 17 December 2026 (evening)
**Repo:** `~/workspace/github-projects/veereel`, branch `main`
**Scope:** Frank's two follow-up requests on the Phase 2 landing, plus his correction that Trending Now / Most Viewed This Week must come from public charts outside Veereel. No titles published/unpublished, no data changed, no money spent, no view/click counts fabricated.

## 1. Splash / transition screen — huge VEEREEL.TV title is back

Reworked the existing `IntroSplash` (`apps/web/src/components/IntroSplash.tsx`, rendered by both root layouts — `/` and `/kilig`, which has its own layout + `globals.css`).

- The old landing's exact style, recovered from git history (`bc0bf36e`, pre-redesign `page.tsx`): bg `#12131A`, text `#F1EEE6`, tagline `#8B8D98`, title `font-black tracking-tight`, `text-6xl md:text-8xl`, default body font (the old title did **not** use the Oswald display font).
- One difference, per Frank's wording: the old huge line read `VEEREEL` with `VEEREEL.TV` as a small eyebrow above it; here the huge line reads **`VEEREEL.TV`** itself, with the old tagline underneath — "Vertical stories. Made for the way we watch now."
- Scaled one step down on small screens (`text-5xl sm:text-7xl lg:text-8xl`) so the full 10-character title fits on a phone.
- Behaviour: full-screen overlay, ~1.4s total (was 2.5s for the old tiny "Kilig" label), fades out in the last 500ms, click/tap dismisses immediately, shown once per session via `sessionStorage` (`veereel-intro-shown` — new key, so everyone sees the new splash once). The CSS safety-net keyframes in both `globals.css` files were renamed to `veereel-intro-dismiss` and retimed to match, so a no-JS/hydration-failure load still dismisses the overlay instead of trapping the page.
- The new hero ("WHAT DRAMA IS THIS?") underneath is unchanged.

## 2. Section headings — prominent, not grey and small

`TitleRail` (`apps/web/src/components/TitleRail.tsx`) — used by the landing and by Kilig, so headings are consistent everywhere:
- Was: 11px grey mono uppercase label. Now: Oswald display font, `text-2xl sm:text-3xl`, semibold, uppercase, full-contrast text, with a gold/marigold bar at the left.
- New optional `note` prop: a readable sub-line under the heading, used for the honest source label on the two chart rails.
- `How Veereel works` heading bumped to the same treatment (gold bar + `text-2xl sm:text-3xl`); "In the guide — where to watch" is now a proper `text-xl` display subheading instead of an 11px grey label.
- Pitches still out of the hero and out of the top nav (footer only).

## 3. Trending Now + Most Viewed This Week — real public charts, matched to the catalogue

**Correction applied:** these rails no longer depend on Veereel's own clicks/views at all. They are populated from public external trending data, in a new snapshot file `apps/web/src/lib/externalTrends.ts` (checked 17 Dec 2026), matched to the live catalogue (111 published) by normalised name (case-insensitive, curly/straight apostrophes treated the same). Only a title actually on the cited chart is listed, in chart rank order. No rank, view count or chart presence invented; no padding with newest titles.

- **Trending Now** — Vertical 52 chart, 10 Dec 2026 (verticalcharts.com), ranked cross-platform. **10 of 10 in the catalogue:**
  1. Love Is A Dangerous Game (DramaBox) · 2. Five Years of Hate, a Lifetime of Regret (DramaBox) · 3. Falling for the Prince at Dark Arts Academy (DramaBox) · 4. Think Again! I'm the Hidden Boss Mom (DramaBox) · 5. Deny Me, Dragon King (DramaBox) · 6. American Sniper: The Last Round (ReelShort) · 7. My Secret Lover Is His Brother (ReelShort) · 8. Tempest: The Last Mecha (DramaBox) · 9. Fiancée's Betrayal, Dante's Inferno (ReelShort) · 10. I Wish It Were You (DramaBox).
  Label under the heading: "Vertical 52 chart, 10 Dec 2026 — trending on ReelShort & DramaBox this week".
- **Most Viewed This Week** — Owl & Co Vertical Index via The Hollywood Reporter, week 7–13 Dec 2026, updated 14 Dec 2026 (via verticaldrama.tv/top/) — weekly views across all paid platforms. **6 of 10 in the catalogue:**
  1. Rogue Hero: Drunk by Day, Savior by Night (ReelShort) · 2. The Dragon King's Secret Mute Twins (ReelShort) · 3. The Mafia Boss's Unexpected Bride (DramaBox) · 4. The Mermaid's Tear (ReelShort) · 5. Defying the Heavens: The Slum Kid's Apotheosis (ReelShort) · 8. Apex Academy: Trapping Three Predators (DramaBox).
  Excluded: chart #6 "Mommy, Wolfless Daddy Is Really the King" — in Veereel only as an unpublished DRAFT with no official page, so it must not be shown as watchable; #7 "Waking Up After 100 Years: My Pets Rule the World", #9 "The Demon Dragon's Substitute Bride", #10 "Never Mess with a Housewife" — not in the catalogue. The rail shows 6 real matches, unpadded.
  Label under the heading: "Owl & Co Vertical Index via The Hollywood Reporter, week 7–13 Dec 2026 — most viewed on ReelShort & DramaBox this week".
- Rail order on the landing is now: Latest Drops → Trending Now → Most Viewed This Week → Trending in the Fandom → mood rails. (Fandom still uses Veereel's own reaction data with its 5-reaction floor and stays hidden until that floor is met — no external equivalent exists for it.)
- Cross-checked against the DramaScout mid-December Top 10 (15 Dec 2026): it agrees on #1–3, #5–7, #9–10 with the Vertical 52 list and adds 600-Lb Loser to Boxing Champ at #4 and 7 True Loves for Christmas at #10 — both in the catalogue, but DramaScout is an editorial round-up, so the two ranked charts above were used as the rail sources instead. Its #8 "I'm the Hidden Boss Mom" is the same show as "Think Again! I'm the Hidden Boss Mom" under a shortened title.
- **Staleness warning:** `externalTrends.ts` is a snapshot. It goes stale when the next weekly charts publish (Vertical 52 weekly; Owl & Co weekly). The daily discovery watch should refresh it from the next chart — until then the rails show this week's real chart. No view counts are stored or shown anywhere.

## 4. Checks, commit, push, deploy

- All 4 changed/added TS/TSX files transpile clean (bundled TypeScript `transpileModule`, 0 errors). Full `tsc --noEmit` still fails locally on every file with "Cannot find module 'react'" — the known pre-existing environment issue (committed `node_modules` is broken, no `react` package); same errors on untouched files. The Vercel build (which installs deps) is the real check, as in Phase 2.
- Chart↔catalogue matching verified in code against the live 111-title list fetched from veereel.tv/titles: Trending 10/10, Most Viewed 6/6.
- Commit + push: local commit `fa4a079c` pushed via the GitHub API helper (`github_push.py`, token from Secure Vault `custom.github`) to remote `96251019` on `origin/main` — 8 files, verified by `git fetch` + API ref check. First push attempt aborted on a short-vs-full SHA comparison in the helper (remote had not moved); retried with the full base SHA and it succeeded. No force-push, no history rewrite.
- Vercel deploy: production deployment `dpl_61phaCyc26L9Mxqu6m88DacDNnmv`, commit `96251019`, state **READY** on veereel.tv / www.veereel.tv. The build succeeding also resolves the local `tsc` environment concern (committed `node_modules` lacks `react`).
- Live verification (text fetch ~22:29 CET): new code is deployed — headings render as prominent `##` sections in the order Latest Drops → Trending Now → Most Viewed This Week → mood rails → How Veereel Works, with the source notes under both chart rails ("Vertical 52 chart, 10 Dec 2026…" and "Owl & Co Vertical Index via The Hollywood Reporter, week 7–13 Dec 2026…"). The crawl snapshot caught the rails at their "Loading…" Suspense placeholders, so the rail *cards* (the 10 + 6 titles) were not visible in the fetch — they were verified by the chart↔catalogue match check, but a live-browser check should still confirm the cards render. The splash is JS/session-gated, so it cannot appear in a text fetch at all — **a live-browser visual check is still needed** for both the splash (huge VEEREEL.TV, ~1.4s, tap to skip) and the rail cards/headings styling.

## 5. Splash tweak — gold title, 3 seconds (17 Dec 2026, ~22:35 CET)

Frank asked for two changes to the splash, both done in `IntroSplash.tsx` and both `globals.css` files:

- **Gold title:** the huge `VEEREEL.TV` now uses `var(--accent-marigold)` (`#E8A33D`) — the same gold as the "Open Kilig" CTA and the rail heading bars — on the dark `#12131A` background. The tagline stays muted `#8B8D98`, unchanged. Font, weight, size and layout are otherwise exactly as before.
- **3 seconds:** `TOTAL_DURATION_MS` 1400 → 3000, fade in the last 500ms (overlay fades from 2.5s). Click/tap still dismisses immediately, still once per session via `sessionStorage` (`veereel-intro-shown`). The CSS safety-net keyframes in both `globals.css` files were retimed to match: full opacity until 83% (2.5s/3s), then fade to hidden — a no-JS load still dismisses instead of trapping the page.
- Checks: `IntroSplash.tsx` transpiles clean (0 diagnostics; the `Cannot find module 'react'` from a bare `tsc --noEmit` is the known pre-existing broken committed `node_modules`, same on untouched files).
- Commit + push: local commit `667c7556` pushed via `github_push.py` to remote `6c368893` on `origin/main` (3 files), verified by `git fetch`. No force-push.
- Vercel deploy: production deployment `dpl_AJqBtWcxa3EC8e8GrFttQG1WQvZU`, commit `6c368893`, state **READY** on veereel.tv / www.veereel.tv.
- Live verification: a text fetch after the deploy returned a cached crawl from 21:29 UTC (before this deploy finished), showing the landing structure but not the splash — the splash is JS/session-gated and cannot appear in a text fetch at all, and a fetch cannot show colour or timing. **A live-browser visual check is still needed** to confirm the gold title and the 3s duration. No titles, data or other pages touched.

## Still outstanding (unchanged from Phase 2)

- Search Console verification + sitemap submission; analytics (Ryze AI connect or Vercel Web Analytics toggle).
- Decisions: confirm MIT licence; approve REPO_CLEANUP node_modules untracking; confirm Skip Meter "fast"→`hooks_fast` / "medium"→`slow_burn` mapping.
- Next catalogue job: enter the 30 Phase 2 titles as drafts → enrichment → publish.
- Refresh `externalTrends.ts` from the next weekly charts (see §3 staleness warning).
