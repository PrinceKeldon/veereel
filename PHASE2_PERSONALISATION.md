# Veereel Phase 2 — Light personalisation

**Date:** 18 December 2026
**Status:** Built, pushed, deployed READY, verified live as far as a text fetch can go. No migration was needed. This is the last Phase 2 feature before the building pause — next focus is discovery/traffic.

## How it works (one paragraph)

There is no account, no login, and no new storage: the site already gave every visitor an anonymous session cookie (`kilig_session_id`, 1 year, this device only) and already logged their views, emoji reactions and watch-out clicks in `UserInteraction`. Light personalisation reads only that session's own rows, weights a deliberate like (emoji reaction, 3) above a watch-out click (2) above a passing view (1), and recommends titles similar — same tropes, moods, cast, language and audio type — to the ones that visitor actually engaged with. The recommendations appear as a "Picked for you" rail at the top of the landing page, each card saying which title it is based on ("Like “Agent of Shadows”: revenge, secret identity"). A new visitor, or someone who opened a single title once, sees nothing different: the rail only appears after a real signal (a reaction/click, or 3+ distinct viewed titles) and otherwise renders nothing. A visible "Clear my history" control (landing footer + privacy page) deletes everything that session logged and rotates the cookie.

## What was built

### Recommendations (`apps/web/src/lib/personalisation.ts`, new)

- `PERSONALISATION_ACTION_WEIGHTS`: reacted 3, saved 3, clicked_out 2, viewed_detail 1.
  - `saved` is in the table for when a save action is actually written — today nothing writes a `UserInteraction` row with action `saved` (saving goes through curator collections), so in practice the rail is driven by reacted / clicked_out / viewed_detail. `hook_vote` is deliberately NOT a signal: a Skip Meter vote is a community data point, not a taste statement.
- `getPersonalisedRecommendations(sessionId, limit = 8)`: takes the visitor's top 5 seed titles (strongest action, recency breaks ties), scores every published, not-yet-interacted title against each seed with `matching.ts`'s tag similarity plus small bonuses (shared actor up to +15, same language +5, same audio type +5), ranks by score × seed weight, returns the top 8 with the seed title, the verb ("reacted to" / "saved" / "started watching" / "viewed") and a per-card reason string. The displayed matchScore is the unweighted similarity (0–100, comparable to the title page's similar-titles scores); the seed weight only decides ranking.
- Honesty gate: no rail unless the visitor has at least one strong signal (weight ≥ 2) or ≥ 3 distinct viewed titles. A single view produces `[]`.
- Zero-overlap guard (found by the logic test, see Checks): language/audio are tie-breakers only — a title sharing no tropes, moods or cast scores 0 even if it is also in English, so a merely "also in English" title can never surface with a meaningless "because you liked X" reason.
- `getSessionActivitySummary(sessionId)`: distinct-title counts (liked / viewed) for the footer note — counts only, never the titles themselves.

### Landing page (`apps/web/src/app/page.tsx`)

- `PersonalisedRail` as the first rail (before Latest drops), inside Suspense. It uses `peekSessionId()` — read-only, never creates a session — so a visitor with no cookie gets no rail and no cookie set as a side effect of looking. Note line: "Because you reacted to “X” — more with the same tropes, cast and mood. Your activity stays on this device; see Privacy below to clear it."
- `HistoryFooterNote` in the footer: only renders for visitors who actually have history ("Picked for you is shaped by your visits here — you reacted to N titles, viewed M — and stays on this device") with a "Clear my history" button (server-action form). Footer nav also links to /privacy.

### Clear history (`clearMyHistory` server action, `apps/web/src/lib/actions.ts`)

- Deletes all `UserInteraction` rows and all `SearchLog` rows for the session, then rotates the session cookie (new random UUID, same 1-year settings) so the cleared history can't be re-linked to the browser. Revalidates `/` and `/privacy`.
- One honest side effect, stated on /privacy: a cleared Skip Meter hook vote disappears from that title's community tally too (it was this session's vote), and a cleared reaction can simply be tapped again. Nothing else is touched — no other session's rows, no titles, no collections.
- Supporting change: `SESSION_COOKIE` exported from `apps/web/src/lib/session.ts` (was module-private) so the action uses the same constant instead of a duplicated literal.

### Privacy page (`apps/web/src/app/privacy/page.tsx`, new)

- Static page: what is remembered (titles opened / reacted to / tapped Watch on; searches), how it is stored (anonymous session cookie, 1 year, this device only, cannot be tied to you), what it is used for (only the Picked for you rail, every recommendation names its seed title), and clearing (button on the page + footer link, with the hook-vote side effect stated). Linked from the landing footer; added to the sitemap (`/privacy`, monthly, 0.3).

### Rail plumbing (`apps/web/src/components/TitleRail.tsx`)

- `TitleRail` titles now accept an optional `matchedOn` string, passed through to `TitleCard`'s existing explanation line — the same honest-explanation contract as plot search's "Matched on:".

## What was deliberately NOT built

- No accounts / login, no email capture, no push, no cross-device sync, no third-party analytics or trackers, no new env vars, no new paid service. No migration — everything rides on the existing session cookie and `UserInteraction` table.
- No personalised rail on title pages: the title page already has a similar-titles rail; the landing rail is the one new surface. No personalisation on the Kilig home page either — same reason, keep it to one surface.

## Checks

- All 7 changed/new TS/TSX files transpile clean (bundled TypeScript `transpileModule`). Full `tsc` still can't run locally — no generated Prisma client and a known pre-existing broken committed `node_modules`, same as the actor/cost/language work. Vercel's `next build` is the real type gate and passed (deploy READY).
- Runtime logic test (scratch, `/tmp/pers-test/`, transpiled `matching.ts` + `personalisation.ts` against an in-memory stub Prisma — 6 assertions, all pass):
  - similar titles score 83 with shared tropes/moods/actor named; zero-overlap titles score 0;
  - no session → no recommendations; a single view → no recommendations (honesty gate);
  - a reacted seed recommends the best match first, excludes already-interacted titles, and names the seed in the reason;
  - 3 distinct views pass the gate; activity summary counts liked/viewed correctly.
  - The test caught one real bug before shipping: the language bonus alone could surface a zero-overlap title. Fixed by the zero-overlap guard above; the test was updated to assert 0 for that case.
- The 6 drafts were not touched; nothing was published; discovery/cost-sweep files left untracked and out of the commit; the Search Console verification file `apps/web/public/google1250459503825311.html` was not touched and still returns the verification line live.

## Commits pushed (no force-push, no history rewrite)

| Local | Remote | Content |
|---|---|---|
| `2aa98514` | `4264c8691f5d3b19bb761303ce1e9d73966531be` | Light personalisation: Picked for you rail, privacy page, clear history (7 files, +496/−3) |
| `7432f471` | `f5a8be3ca66b9fb2f62bb3efc503b1bb69580852` | Add report: Phase 2 light personalisation (this file) |

Push via the GitHub API helper (`workspace/custom-connectors/custom.github/bin/github_push.py`, token in Secure Vault as `custom.github`), same as the actor/cost/language work. Local main had diverged from remote by recreated identical report commits — verified, rebased cleanly onto origin/main `4c61802d` first (two language-browse report commits skipped as already applied).

## Deploy history

1. **Deploy `dpl_FUkeLxipkaqYvfeQWEWU4eeeLP4v` (commit `4264c869`) — READY.** Production deploy, `veereel.tv`. No migration in this change, so no `migrate deploy` step.

## Live verification

- **Deploy READY:** confirmed via Vercel `get_deployment` — `dpl_FUkeLxipkaqYvfeQWEWU4eeeLP4v`, state READY, commit `4264c869`.
- **Privacy page live:** `https://www.veereel.tv/privacy` (fresh crawl 18 Dec 2026 ~18:00 CET) renders the full page — what is remembered, how it is stored, what it is used for, clearing, and the hook-vote side effect.
- **Sitemap:** fresh sitemap lists `https://www.veereel.tv/privacy` (monthly, 0.3).
- **Landing, fresh visitor:** `https://www.veereel.tv/` (fresh crawl) shows the normal rails (Latest drops, Trending now, Most viewed, mood rails) with NO "Picked for you" rail — the correct state for a visitor with no session/history. (Text-fetch crawls show "Loading..." for the Suspense rails; that is pre-existing fetch behaviour, not a regression.)
- **Search Console file intact:** `https://www.veereel.tv/google1250459503825311.html` still returns exactly `google-site-verification: google1250459503825311.html`.
- **Not verifiable from this session (needs a live browser):** react to a title, then confirm the "Picked for you" rail appears on the landing naming that title, and that "Clear my history" removes it. The recommendation logic is unit-tested (see Checks) and the rail renders from the same data path as the other rails, but the end-to-end click-through is the one remaining check — for the parent agent's browser.

## What remains

- **Live-browser check (parent):** like/react to a title → rail appears with that title as the reason → clear history → rail gone. See above.
- **Filling the unknown audio data:** unchanged from the language work — 131 titles have unknown dubbed/original status; the personalisation bonuses simply don't fire for them until that data exists.
- **What a fuller personalisation would need later (deliberately NOT built now):** accounts (to carry taste across devices), email (for "new drops for you" digests), and a real save/like action writing `UserInteraction` rows with action `saved` (the weight table already has it at 3 — wire the save path to log it and the rail picks it up with no other change). None of that is needed while the focus is discovery/traffic.
- **Pre-existing, unrelated:** the bad-UUID title (`2df6550b-4b28-46cd-b874-715c70b885852`) still 500s from the sitemap (first error 24 Nov 2026) — not touched here.
