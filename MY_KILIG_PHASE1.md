# My Kilig — Phase 1 build report

Date: Mon 21 Dec 2026 · Branch: `my-kilig` · Status: built, **not committed, not deployed, migration not applied**
Decisions: KILIG_PERSONALISATION_BRAINSTORM_2026-12-20.md, all 8 open questions decided 21 Dec 2026
(see MEMORY.md): diary + shelves both at once; accounts from day one; magic link by email;
Resend; "My Kilig" (the future store app is VeeWatch — not used here); persistent login until
logout; private by default, shareable by link; free now, paid tier later if it earns it;
differentiate on cost-to-finish and discovery; API-first.

## What was built

**Schema + migration (files only — NOT applied to any database)**
- `prisma/schema.prisma`: new enum `WatchStatus` (QUEUED / WATCHING / FINISHED / DROPPED) and
  models `Viewer`, `MagicLinkToken`, `ViewerSession`, `WatchState`, `TitleFollow`,
  `ViewerShelf`, `ViewerShelfItem`; back-relations on `Title`. Viewer is a NEW model,
  separate from `User` (curators/platforms/writers).
- `prisma/migrations/20261221190000_add_my_kilig/migration.sql`: generated with
  `prisma migrate diff --from-schema <main schema> --to-schema <new schema>` (no live DB
  was available for a shadow-database diff). Applies automatically on the next production
  deploy via the app's `prebuild` script (`prisma migrate deploy`).
- Notes: `ViewerSession` is one row per logged-in device (not in the brainstorm's model
  sketch) so a viewer stays signed in on phone AND laptop, and logging out on one doesn't
  kill the other. `TitleFollow.episodeCountAtFollow` is the honest baseline for "N new
  episodes since you followed".

**Auth — magic link, no passwords**
- `src/lib/my-kilig/session.ts`: persistent session cookie (`my_kilig_viewer_session`,
  httpOnly, 1-year max-age, cleared only on logout). Only the sha256 of the raw token is
  stored. `lastUsedAt` is touched at most hourly, so the homepage's per-render session
  read doesn't write on every view.
- `src/lib/my-kilig/magic-link.ts`: request/verify, mirroring `reset-actions.ts`'
  PasswordResetToken pattern (single-use, 30-min expiry, sha256-stored, one outstanding
  link per viewer). Always answers 200 for a well-formed email — no registration probing.
- `src/lib/my-kilig/mailer.ts`: Resend via plain fetch (no SDK). Degrades gracefully when
  `RESEND_API_KEY` is unset: returns `emailSent: false` and says so plainly; in
  non-production only, the link is logged to the server console so sign-in stays testable
  in dev. Never invents a key.
- Existing scrypt curator auth is untouched and separate (`/kilig/signin` is still the
  curator door; My Kilig sign-in lives at `/my-kilig/signin`).

**API-first backend — `src/app/api/my-kilig/`**
- `auth/request-link` (POST), `auth/verify` (GET, redirects), `auth/logout` (POST),
  `me` (GET), `watch` (GET/POST/DELETE), `follows` (GET/POST/DELETE),
  `shelves` (GET/POST), `shelves/[id]` (GET/PATCH/DELETE),
  `shelves/[id]/items` (POST/PATCH/DELETE), `shelves/[id]/share` (POST),
  `export` (GET ?format=json|csv), `account` (PATCH display name / DELETE erasure).
- Every route is scoped to the signed-in viewer; another viewer's id is a 404, never a
  leak. Episode bounds are checked against the title's own episode count; shelf names
  ≤80 chars, notes ≤140. Shared logic lives in `src/lib/my-kilig/viewer-data.ts`, used
  by both the API routes and the web pages so they can't drift apart.

**Web UI — `/my-kilig`**
- Dashboard (`/my-kilig`): Continue Watching / Queued / Finished / Dropped rails, Following
  list with new-episode counts, shelves list + create form. Empty diary points at the
  catalogue and suggests Kipenzi, Inc. as a first follow.
- Sign-in (`/my-kilig/signin`), settings (`/my-kilig/settings`: display name, one-tap
  export JSON/CSV, logout, one-tap account+history delete), shelf detail
  (`/my-kilig/shelves/[id]`: rename, share-by-link, delete, per-item notes),
  public shared shelf (`/my-kilig/shelf/[token]`: read-only, no owner identity shown).
- Title pages (`/kilig/title/[id]`): My Kilig block — status pills, "I'm on episode __"
  check-in, follow + email-alert opt-in, add-to-shelf with note; signed-out visitors get
  a sign-in prompt, never a dead form.
- `/kilig` homepage: Continue Watching rail for signed-in viewers (renders nothing for
  anyone else); SiteNav gains a "My Kilig" link (desktop + mobile).
- Every saved title shows cost to finish + cheapest platform (from `lib/costToFinish.ts`,
  data already on the title — never guessed; no cost line when unknown).

**Privacy** — `/privacy` gains a "My Kilig accounts" section (what's held, magic-link
sign-in, persistent login, private by default, email rules, self-serve export/erasure,
EU hosting, 16+). Metadata description updated to match. No new trackers, no ads SDKs,
no data selling.

**`.env.example`** — documents `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (default
`My Kilig <hello@veereel.tv>`).

## Verification (this VM)

- `npx prisma validate` — PASS (schema valid). Note: the Prisma CLI initially couldn't
  download its schema-engine (Node fetch through the VM proxy resets); fixed by fetching
  the binary with curl into the engine cache and the `@prisma/engines` dir, then fixing
  the cache `.sha256` to hold the bare hash. Local-environment workaround only.
- `npx prisma generate` — PASS (client 7.10.0 regenerated, includes the new models).
- `npx tsc --noEmit` — PASS.
- ESLint — the repo's `npm run lint` FAILS at config load, pre-existing: the root
  `eslint.config.mjs` imports `eslint/config` but the repo-root node_modules has no
  eslint installed (it lives in `apps/web/node_modules`). Verified instead with the same
  config mirrored to a temp file with absolute imports — **all My Kilig files pass, zero
  findings**. The `npm run lint` failure needs a workspace-install fix, unrelated to this
  branch.
- `npm run build` — compile + TypeScript PASS, but prerendering fails on
  `/kilig/curators` with a Prisma connection error. **Pre-existing, environmental:**
  there is no `.env` / `DATABASE_URL` on this VM and no database is reachable from it
  (direct Prisma query: ECONNREFUSED). Proved by stashing this branch and building
  `main`: identical failure, same page, same error digest (`950030850`). The build
  cannot fully succeed here until a database is reachable; Vercel (which has the env)
  is unaffected by this local limitation.
- **Not tested (no DB on this VM):** the live magic-link round-trip, session persistence
  across requests, export/download, account deletion, or any page that queries the DB.
  These need a database — run `prisma migrate deploy` against a scratch DB and exercise
  the flow before merging.

## Merged — Mon 21 Dec 2026 ~22:13 CET

- Keldon said "Merge it" after the Resend veereel.tv domain verified.
  Merged `my-kilig` into `main` (merge commit `00043e98`, pushed;
  branch also pushed as `my-kilig` for the record). The coverless-card
  text fallback merged earlier that evening was kept (its commits are
  ancestors of the merge; `TitleCard`/`TitleRail` untouched by the
  merge itself).
- Two merge fixes, both committed on main:
  - `faad2b4d` — the fallback work made `TitleCard`/`TitleRail`
    require `tropeTags`; `SavedTitle` didn't carry it, so the merged
    tree failed typecheck. `tropeTags` is now selected and mapped in
    `viewer-data.ts`; the poster chips work on My Kilig rails too.
  - `6cfd4346` — the first production deploy FAILED in `prebuild`:
    the diff-generated migration declared the three new `title_id`
    columns `TEXT`, but production `titles.id` is `UUID` (error
    42804 at the `watch_states_title_id` FK). The half-applied
    objects (7 empty tables + `WatchStatus` enum, no FKs) and the
    failed `_prisma_migrations` row were dropped from production,
    the three columns corrected to `UUID` in the migration SQL, and
    the redeploy applied it cleanly (`finished_at` 22:13:27 CET;
    all three `title_id` columns verified `uuid` in production).
- Live verification 21 Dec 2026 ~22:15 CET: homepage 200;
  `/my-kilig` 307 → `/my-kilig/signin` for a signed-out visitor;
  sign-in page renders ("No password, just your email");
  `/api/my-kilig/me` 200 `{"viewer":null}`; `/api/my-kilig/auth/request-link`
  405 on GET (POST-only route live); Kipenzi title page 200 with the
  My Kilig block's signed-out prompt ("Sign in with just your email").
- STILL OPEN: `RESEND_API_KEY` is NOT set in Vercel — the stored
  Resend key cannot be read back by design, so no agent-side flow
  can copy it into Vercel. Until it is set, My Kilig is live but
  magic-link emails cannot send (the mailer degrades gracefully:
  `emailSent: false`, no crash). Fix: Keldon adds the key in the
  Vercel dashboard (Project → Settings → Environment Variables →
  `RESEND_API_KEY`, production), or creates a fresh key in the
  Resend dashboard and adds that instead. No redeploy needed for
  the env var to take effect on the next deployment; a redeploy (or
  just waiting for the next push) picks it up.
- Follow-email digest still not built (as before).

## Still blocked / remaining

1. **Resend API key** — not available yet. Set `RESEND_API_KEY` in Vercel (and locally
   to test). Without it, request-link mints the link but can't deliver it.
2. **DNS records for veereel.tv** — verify the sending domain in Resend (SPF/DKIM) so
   magic links send from `hello@veereel.tv`; until then Resend rejects the send.
3. **Follow-digest job (email alerts)** — `TitleFollow.notifyEmail` is stored and shown
   in the UI, but no digest exists yet: the dashboard says so honestly ("the in-app list
   is the alert for now"). Needs a scheduled job that emails followers when a followed
   title's episode count grows.
4. **Device testing** — sign-in, check-in, shelves and share links on a real phone and
   laptop; the persistent session across devices; the new APK-style flow doesn't apply
   here (web only — VeeWatch is later).
5. **Merge decision** — changes are uncommitted on `my-kilig` for review. When merged,
   the migration applies automatically on the next production deploy (`prebuild`).
