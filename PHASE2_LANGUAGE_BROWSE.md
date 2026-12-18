# Veereel Phase 2 — Language-first browse + dubbed/subtitled filter

**Status:** Built, pushed, deployed READY, verified live. Migration applied automatically on deploy (see "Migration"). The 6 drafts were not touched and nothing was published.

## 1. What language values exist (live catalogue, 18 Dec 2026)

Counted from the live published-titles listing (`https://veereel.tv/kilig/titles`, fetched 18 Dec 2026 ~17:11 CET, 136 published titles — every title's language badge read off the page, not invented). The `Title.language` field is a free-text string, and the admin form defines it as "what a viewer can actually watch this in — not original production language", i.e. the viewing language.

| Stored `language` value | Titles | Notes |
|---|---|---|
| `en` | 134 | English. Includes all 30 Phase 2 titles, entered as `en` because the form requires a value. |
| `CN, EN` (displayed uppercased by TitleCard) | 1 | "House Husband? Try Supreme Immortal (DUBBED)" — Chinese + English. Stored case unknown (TitleCard uppercases); read as Chinese + English, see backfill. |
| `hi` | 1 | "Shadi By Chance" (Hindi, corrected during Phase 2 enrichment). |

So in viewing-language terms: **English 135** (134 `en` + the `CN, EN` title), **Hindi 1**, **Chinese 1** (the same `CN, EN` title). No other language codes exist in the published catalogue. The 6 drafts (5 unenriched Phase 2 titles + Mommy) were entered as `en` when created; their stored values were not directly visible, but the form requires a language so they carry `en`.

**The data problem, stated honestly:** most titles were entered as `en` by default, so `language = "en"` means "listed as English", not "verified English audio". A Chinese drama dubbed into English and an English-original drama both show up as `en`. The new fields do not fix that retroactively — they make the gap visible (unknown state) and editable, instead of pretending the data is cleaner than it is. Dubbed/subtitled status was recorded nowhere before this change: the only evidence was `(Dubbed)` in 5 title names (see backfill) and mentions in `lib/discovery/duplicate.ts` (titles re-listed as "(Dubbed)") and `lib/externalTrends.ts`.

Catalogue-import JSONs (for reference only — they are not the DB): `phase1-titles.json` 44 titles, all `viewingLanguage: EN`; `phase2-titles.json` 30 titles, 9 `EN` / 21 blank; `discovery-2026-12-18.json` 76 titles, all blank, 1 named `(DUBBED)` ("Fortunes Unveiled: My Husband Is a Big Shot (DUBBED)", not in the DB). All three have `audio: null` throughout — no subtitle evidence anywhere.

## 2. Schema change

Per-title, not per-Availability. Dubbing does vary by platform, but no per-platform dub/sub data exists anywhere today, and a precise model with no data would be worse than an honest per-title one with an explicit unknown state. If per-platform data ever exists, these fields stay as the title-level summary and Availability gains its own columns then.

On `Title` (`apps/web/prisma/schema.prisma`):

```prisma
enum AudioType { original dubbed }   // null = unknown, never guessed

audioLanguages    String[]   @default([]) @map("audio_languages")
subtitleLanguages String[]   @default([]) @map("subtitle_languages")
audioType         AudioType? @map("audio_type")
```

- `audioLanguages` — languages the title can be heard in.
- `subtitleLanguages` — languages with subtitles available.
- `audioType` — `dubbed` only when a platform lists the title as dubbed; `original` only when verified as original-language audio; null = unknown.
- `Title.language` is kept as the admin-entered value and the backfill source; it is not replaced.

New shared helper: `apps/web/src/lib/languages.ts` — `LANGUAGE_NAMES` (28 codes), `normalizeLanguageCode` (lowercase/trim, `cn` → `zh`, non-2–3-letter codes dropped), `splitLanguageCodes`, `languageLabel`, `AudioFilter` (`all | original | dubbed | subtitled | unknown`) + `parseAudioFilter`, `matchesAudioFilter` (in-memory, used by the search plot path), `audioFilterWhere` (Prisma where fragment), `getPublishedLanguageCounts` (real counts over published titles; a title with two audio languages counts under both; titles with an empty list are the `unknownCount`).

## 3. Migration

`apps/web/prisma/migrations/20261218180000_add_language_audio_fields/migration.sql` — `CREATE TYPE "AudioType"`, three `ADD COLUMN`s, then the honest-only backfill (see §4). Same route as the actor model and cost-to-finish: Vercel runs `prisma migrate deploy` in the app's `prebuild` script (production only) on every production deploy, using the `DATABASE_URL` Vercel already holds. No direct Postgres access, no `DATABASE_URL` invented, no manual DB step.

**Local verification of the migration (before push):** no local Postgres or Prisma binary existed, so a local toolchain was assembled in `/tmp` (Prisma 7.9.1 CLI + a local engine mirror, since the sandbox proxy resets the engine download; PGlite 17.5 in-memory Postgres on port 54399). Against it:
- `prisma validate`: schema valid.
- `prisma generate`: client generated with the new fields (kept locally only — `src/generated/prisma` is gitignored; Vercel regenerates on deploy).
- All 30 prior migrations applied cleanly except the pre-existing `20260810_add_pitch_platform`, which fails with "relation producers already exists" — a pre-existing quirk, unrelated to this change (it fails the same way without this migration).
- The new migration applied cleanly, and the backfill was verified row-by-row on 12 representative rows (see §4): `en` → `["en"]`, `hi` → `["hi"]`, `CN, EN` → `["zh","en"]` + dubbed, `(DUBBED)`/`(dubbed)` → dubbed, `en-US` → `[]` (rejected, stays unknown), `""` → `[]`, `"en "` → `["en"]`, `"en,,hi"` → `["en","hi"]`. Column types verified: `audio_languages`/`subtitle_languages` `TEXT[] NOT NULL DEFAULT ARRAY[]`, `audio_type` nullable `AudioType`.
- A temporary tsx script exercised the real generated Prisma client + `lib/languages.ts` against that DB: counts `en 9 / hi 2 / zh 1 / unknown 14 / total 24` on the 24 test rows, and where-fragment results `en all 9, dubbed 6, original 0, unknown 3, subtitled 0, hi 2, zh 1` — all as expected. (Script deleted afterwards; it was never committed.)
- `tsc --noEmit` locally: 3,813 errors, all the pre-existing missing-dependency class (no react types, no `@prisma/client` in the repo's partial `node_modules` — the same errors the untouched tree produces). The only non-JSX error in the new/changed files is the `key`-prop TS2322 that identically affects every pre-existing `TitleCard` usage (`titles/page.tsx`, platform page, …) — an artifact of the missing React types, not a real mismatch. `lib/languages.ts`, `lib/seo.ts`, `lib/actions.ts`, `lib/adminForms.ts` and the language index page have zero non-JSX errors. The Vercel `next build` is the real type gate, as in previous phases.

**Deploy outcome: applied.** Production deploy `dpl_4m8GcXCL92QYWAyV1RYoYztimfD4` (commit `df248b14`), state **READY**, aliases veereel.tv / www.veereel.tv. The build log shows it directly: prebuild ran `prisma migrate deploy`, "30 migrations found in prisma/migrations", "Applying migration `20261218180000_add_language_audio_fields`", then "The following migration(s) have been applied:" — and the build completed with the new routes `ƒ /kilig/language` and `ƒ /kilig/language/[code]` in the route list. No errors in the build log.

## 4. Backfill (honest only)

All in the migration SQL, from evidence already in the DB. Expected results on the live catalogue (142 rows: 136 published + 6 drafts):

| Field | Backfilled | Evidence |
|---|---|---|
| `audioLanguages` | all 142 rows | Split from `Title.language` (the form defines it as the viewing/audio language): comma-split, trim, lowercase, only 2–3 letter codes kept, `cn` → `zh`. Expected: 140 rows get `["en"]` (134 published `en` + 6 drafts), 1 row gets `["hi"]` (Shadi By Chance), 1 row gets `["zh","en"]` (House Husband). **Caveat:** this inherits the "en by default" problem — for older titles `["en"]` means "listed as English", not "verified English audio". It is editable in the admin and will be corrected over time. |
| `audioType = 'dubbed'` | **5 titles** | Name carries `(Dubbed)` (case-insensitive) — the platform's own listing says so: Crowned in Love: The Mother of Three Big Shots (DUBBED), Flash Marriage CEO Spoils Me a Lot (DUBBED), Forever After, Never Again (DUBBED), House Husband? Try Supreme Immortal (DUBBED), The Princess of His Heart (DUBBED). |
| `audioType = 'original'` | **0 titles** | Nothing in the DB evidences original-audio status for any title. |
| `subtitleLanguages` | **0 titles** | No subtitle evidence exists anywhere in the DB or the import JSONs — every title stays empty (unknown) until an admin verifies it on a platform page. |

The three UPDATEs are idempotent (re-running recomputes the same values from the same source columns); the DDL itself is a normal one-shot Prisma migration. Dubbed status was NOT inferred from platform (ReelShort does not dub everything), and no subtitle language was guessed.

## 5. Browse + filter UI

- **`/language`** (`apps/web/src/app/kilig/language/page.tsx`, pretty URL via a new `/language/:path*` rewrite in `next.config.ts`) — language-first browse index: one card per language with real title counts (English, Hindi, Chinese today), each linking to that language's page; a dashed "Language unknown" card appears only when titles have no audio language recorded, linking to `/language/unknown`. SEO metadata + JSON-LD ItemList.
- **`/language/[code]`** (`apps/web/src/app/kilig/language/[code]/page.tsx`) — that language's titles A–Z with filter chips: All / Original audio / Dubbed / Subtitled in \<language\> / Audio unknown. The chips actually filter (Prisma `audioFilterWhere`). The page states the honest gap: "N titles with unknown audio info" in the count line, plus a note explaining those titles are filed here by audio language but their dubbed/original status is still unknown. A language selector ("Also: …") links to the other languages with counts. Codes with no titles 404 (same rule as draft-only actors); `/language/unknown` is a real bucket even when empty. SEO metadata per language ("Hindi short dramas" style) + JSON-LD ItemList + canonical pretty URL.
- **Search** (`/kilig/search/page.tsx`) — `?lang=` + `?audio=` params. They narrow both search paths: the plot scorer only ever sees titles that pass `matchesAudioFilter`, and the keyword fallback gets the same filter in its Prisma `where`. Filter row under the search box: language links with real counts + the same five audio chips; `SearchBar` now carries the active filters as hidden inputs so re-searching keeps them. Result count line names the active filters.
- **Title page** — a second muted line under the language/status line, only when something is actually known: "Dubbed", "Original audio", "Also in ZH, EN" (audio languages beyond the viewing language), "Subtitles: …". A title with no audio info and no recorded subtitles shows nothing there at all — unknown is blank, never labelled as either.
- **Nav** — "Languages" link next to "Browse all" in `SiteNav` (desktop + mobile dropdown).
- **Sitemap** (`lib/seo.ts`) — `/language` plus one entry per language with ≥1 published title (same `getPublishedLanguageCounts` source as the browse index, so the two can't drift). `/language/unknown` is deliberately not listed — it's a bucket for unfiled titles, not a destination to index.
- Landing page, plot search, actor pages: unchanged apart from the nav link.

## 6. Admin

- `TitleFields` (`lib/actions.ts`) + `parseTitleFields` (`lib/adminForms.ts`): `audioLanguages` / `subtitleLanguages` (comma-separated ISO codes, normalised: lowercase, `cn` → `zh`, non-codes dropped) and `audioType` (`original` | `dubbed` | null). Blank means unknown and **clears** on update (`[]` for lists, `null` for audioType — Prisma ignores `undefined`, so blank parses to a clearing value, same pattern as the cost fields).
- `createTitle` defaults an empty `audioLanguages` from the viewing language just entered (the admin's own statement, not a guess) — this covers the admin form and the Discovery Engine mission path, which both go through `createTitle`. `updateTitle` deliberately does **not** re-derive, so an edit that empties the field really clears it. Curator/platform submission paths never set these fields, so their titles keep the empty/unknown defaults until an admin fills them.
- Forms: new "Language & audio" section in the edit form (**both** `/admin` and `/kilig/admin` trees — byte-identical duplicates, edited identically, verified with `diff -r`) and in the shared `NewTitleForm` (create). Help text on every field says blank means unknown; "Dubbed only if the platform lists the title as dubbed. Unknown is the honest default."
- Saving does not disturb cast/actor sync, cost fields, or any other field — the new fields flow through the existing `...data` spread in `createTitle`/`updateTitle`.

## 7. Search Console verification file

Frank sent the Google Search Console verification file; it was placed at `apps/web/public/google1250459503825311.html` (content: `google-site-verification: google1250459503825311.html`) and is included in this same push. It deploys with the change and is served at `https://www.veereel.tv/google1250459503825311.html`. **It must stay live — do not remove it**, or verification breaks. Live check (18 Dec 2026, fresh crawl 16:29 UTC): the URL returns exactly `google-site-verification: google1250459503825311.html`. Frank can now verify the property in Search Console and submit the sitemap.

## 8. Commits pushed

- Local `719df243` → remote `df248b1490b2c4761d70288c43450c0dec44fe86` — "Language-first browse + dubbed/subtitled filter (Phase 2)", 18 files, +1091/−8. Base was remote `647a6fcc` (the cost-to-finish report commits, re-created via the API helper with new SHAs); the local commit was rebased onto it cleanly before pushing. Method: GitHub REST API Git Data endpoints via `~/workspace/custom-connectors/custom.github/bin/github_push.py`, token from Secure Vault connection `custom.github`. No `git push`, no token in any URL, no force-push, no history rewrite. Verified: API GET ref/heads/main = `df248b1490b2c4761d70288c43450c0dec44fe86`.
- Second commit (this report update) — local SHA and remote SHA to be filled here after pushing it: "Fill in report: deploy + live verification (Phase 2 language browse)".

## 9. Deploy + live verification

- **Deploy READY:** `dpl_4m8GcXCL92QYWAyV1RYoYztimfD4`, commit `df248b14`, state READY, target production, aliases veereel.tv / www.veereel.tv. Build log: migration applied (see §3), `next build` passed with no errors, routes `/kilig/language` and `/kilig/language/[code]` built as dynamic.
- **`/language` loads with real counts** (fresh crawl 16:29 UTC, 18 Dec 2026): "136 titles in total — every title has an audio language recorded." English EN · 135 titles, Hindi HI · 1 title, Chinese ZH · 1 title. No "Language unknown" card, because the backfill gave every published title an audio language.
- **Picking a language shows its titles:** `/language/hi` shows Shadi By Chance ("1 title · A–Z · 1 with unknown audio info") with the honest-gap note and the five filter chips (All / Original audio / Dubbed / Subtitled in Hindi / Audio unknown) plus "Also: English (135), Chinese (1)".
- **Dubbed filter changes results correctly:** `/language/en?audio=dubbed` shows "5 titles · dubbed" — exactly the 5 (DUBBED) titles (Crowned in Love, Flash Marriage CEO Spoils Me a Lot, Forever After, Never Again, House Husband? Try Supreme Immortal, The Princess of His Heart). `/language/en?audio=original` and `?audio=subtitled` return none (nothing verified as original or subtitled yet — correct, not a bug).
- **Search filter changes results correctly:** `/search?q=shadi&lang=en` → "No titles found for 'shadi'"; `/search?q=shadi&lang=hi` → "1 result for 'shadi' — plot matches · in Hindi" (Shadi By Chance, "Matched on: exact title match"). The filter bar renders with real counts (English 135, Hindi 1, Chinese 1) and all five audio chips.
- **Title page shows language/audio info where known:** Crowned in Love (`/title/325b7aa6-715f-4970-93e5-8c66c41ae450`) shows "EN · ongoing · 100 episodes" then a "Dubbed" line. Titles with no audio info show no extra line (nothing invented).
- **Sitemap:** `https://www.veereel.tv/sitemap.xml` now lists `/language` (weekly, 0.7) and `/language/en`, `/language/hi`, `/language/zh` (weekly, 0.6) with lastModified timestamps.
- **Search Console file:** `https://www.veereel.tv/google1250459503825311.html` returns exactly `google-site-verification: google1250459503825311.html` (fresh crawl 16:29 UTC, 18 Dec 2026).
- The 6 drafts were not touched and nothing was published. Landing, plot search and actor pages unchanged apart from the "Languages" nav link.

## 10. What remains

- **Fill in the unknown dub/sub data over time.** 131 of 136 published titles have `audioType = null` (unknown) and all 136 have empty `subtitleLanguages`. Prioritise: (1) the 5 dubbed titles are done; check the remaining ReelShort/DramaBox titles against their platform pages for dubbed vs original — the weekly cost sweep (Mondays ~07:00 CET) already visits ReelShort pages and could note dub status; (2) subtitles: most of these platforms show subtitle options on the title page — record them per title as they are checked; (3) `audioType = 'original'` for titles verified as original-language audio (English-original dramas first — they are the bulk of the catalogue).
- **The `en` default problem.** `audioLanguages = ["en"]` on older titles is inherited from the legacy field, not verified. When an admin opens a title for any other reason, correcting its audio languages is a one-field fix in the same form.
- **Curator/platform-submitted titles** land with empty audio data (unknown bucket) until an admin fills it — the create-form defaulting covers the admin path only. If that bucket grows, consider defaulting from the submission's language field too.
- **Per-platform dub/sub data** (dubbing varies by platform) is a future step if the data ever exists — see §2. Not built now, deliberately.
- **`/language/unknown` in the sitemap** was deliberately left out; revisit if the bucket ever holds real traffic.
