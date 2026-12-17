# Veereel / Kilig — Takeover Plan

**Date:** 17 December 2026
**Goal (Frank):** make Veereel/Kilig the go-to place for micro-drama (vertical drama) discovery.
**Scope of this plan:** research + audit only. No deployment, no live-site change, no database write, no accounts created, no money spent.
**Live site:** https://www.veereel.tv/ — landing page "Vertical stories. Made for the way we watch now." Kilig at https://www.veereel.tv/kilig
**Repo:** https://github.com/PrinceKeldon/veereel (branch `main`, last commit `bc0bf36e`, 10 Sep 2026, "Wire pitch form platform options")

---

## 1. Verdict in one paragraph

Veereel/Kilig is the most seriously built product Frank owns, and it is already live, deployed and populated — but it has never been marketed, and its SEO plumbing is broken in production. The single biggest win is not a new feature: it is fixing the live SEO (empty sitemap, no robots.txt, `NEXT_PUBLIC_SITE_URL` unset), then growing the catalogue from 73 titles to a few hundred real, well-tagged titles, in the tropes and languages the market actually searches for. The product's real edge — emotion-first discovery, honest match scores, Skip Meter ("when does it hook you?"), curator Collections — is exactly what every existing discovery layer misses. No other aggregator does mood search, hook-time, cross-platform availability, or cost-to-finish well. That is the positioning: **Kilig is where you find the drama by how you want to feel, and where to watch it cheapest — across every app, not inside one app.**

---

## 2. Audit: what is built

### Stack
- Monorepo (npm workspaces). Next.js **16.3.1** (App Router, Turbopack), React 19, Prisma **7.9.1** + Postgres (Supabase), Tailwind v4, TypeScript. No analytics, email, storage or third-party API dependency in `apps/web/package.json`. `prebuild` runs `prisma migrate deploy` only when `VERCEL_ENV=production`.

### Two products in one app
- **Root `/`** — Veereel landing page: "Vertical stories. Made for the way we watch now." Links to `/kilig`, `/pitch/new`, `/pitches`.
- **Kilig** — emotion-first vertical-drama discovery, under `src/app/kilig/`, exposed at pretty URLs via rewrites (`/title/*`, `/titles`, `/search`, `/buzz`, `/curators`, `/curator/*`, `/collection/*`, `/platform/*`, `/claim`, `/admin/*` → `/kilig/*`). Note: `/kilig` itself, `/sitemap.xml`, `/robots.txt` are **not** in the rewrite map — this matters for SEO (see §4).

### Kilig routes (repo)
`/kilig` (home), `/kilig/title/[id]`, `/kilig/titles` (A–Z), `/kilig/search`, `/kilig/buzz`, `/kilig/curators`, `/kilig/curator/[displayName]`, `/kilig/collection/[id]`, `/kilig/claim`, `/kilig/reclaim`, `/kilig/signin`, `/kilig/settings`, `/kilig/reset-password`, `/kilig/platform/[slug]`, `/kilig/admin` (+ login, titles/new, titles/[id], titles/[id]/edit, discovery, hero, platforms/new, content-daily-routine).

### Pitch platform (Veereel, root routes)
`/pitches` (browse/filter/sort/paginate), `/pitch/new` (writer-only), `/pitch/[id]`, `/writer/signup`, `/writer/login`, `/writer/[displayName]`, `/messages`, `/producer/login`. Auth is session-based via `src/lib/auth.ts` (node:crypto **scrypt**, per-user salt).

### Data model
`apps/web/prisma/schema.prisma`, **25 models**, 27 migration folders (latest `20260828120000_fix_pitch_platform_identity`): `TagDefinition`, `Producer`, `User`, `Admin`, `PasswordResetToken`, `Platform`, `Title`, `Availability`, `TitleReaction`, `UserInteraction`, `SearchLog`, `Curator`, `Collection`, `CollectionItem`, `Follow`, `CollectionLike`, `CollectionItemLike`, `PlatformAnnouncement`, `TrendPost`, `AppSetting`, `ContentPost`, `Writer`, `Pitch`, `PitchBookmark`, `Message`, `TrendingTrope`. Key Title fields: trope/mood tag arrays, pacing, castType, `castNames[]`, `episodeCount`, `editorialHookPoint`/`editorialEndingType` (Skip Meter stage 1), `seasonOfId`/`seasonNumber`, `isPublished`, `curatorDraft`, `heroRank` (1–5, unique), `submittedByCuratorId`/`submittedByPlatformId`, `trailerUrl`. `Availability` is free-text `platform` + `deepLinkUrl` + optional price model — **not** FK'd to `Platform`.

### Admin
Single-operator, DB-backed `Admin` model; password seeded once from `ADMIN_PASSWORD`, then changeable in-app; `ADMIN_RECOVERY_KEY` env escape hatch; deliberate delay on failed logins. Full CRUD on Title/Availability/TitleReaction, duplicate warning (bigram similarity, warn-not-block except curator submissions which block), season linking, tag picker, "fetch details from a link" (OG/JSON-LD metadata, SSRF guard), hero picks, platform accounts, content-daily-routine (caption generation + `ContentPost` posting history), password-reset panel.

### Curator / Collections
Deliberately curation-not-forum: claimed display name → optional email/password reclaim; Collections with 140-char notes, follow (count hidden as "New curator" until 5 followers), likes on collections and items, featured collection, `/curators` directory. **Trade-off:** `/collection/[id]` and `/curator/[displayName]` redirect to `/claim` unless the visitor has claimed a name — full collection contents are not anonymously browsable. Curators can submit a title from a link (unpublished/`curatorDraft`, admin-reviewed); verified Platforms can publish directly with no approval gate.

### Discovery Engine
`src/lib/discovery/`: plugin registry (ReelShort, ShortMax, DramaBox stub). **Manual-URLs only** — automated shelf/listing crawling was deliberately removed as a ToS/block risk to the platforms Kilig deep-links to. `importTitle()` fetches one human-chosen URL's OG/JSON-LD meta. Trend Scout reads public Reddit search RSS + Google News RSS (admin-only, 15-min cache) into hand-picked `TrendPost`s on `/buzz`; it never creates titles.

### Matching
`src/lib/matching.ts`: weighted Jaccard — `0.6·trope + 0.3·mood + 0.1·pacing`, top 6 "More like this", always labelled with the reference title. Behavioural blend (session co-occurrence, weight 0.5) only once a title has ≥5 qualifying sessions. `computeTagAlignment()` shows per-tag share. **Not personalised** to the viewing user — title-to-title only. Mood chips: 8 (`Longing, Revenge, Butterflies, Heartbreak, Guilty Pleasure, Billionaire Drama, Fake Marriage, Secret Identity`); homepage `?mood=` URL-driven filters.

### Trending
Two rails, both real-or-absent with a 5-interaction floor: `clicked_out` last 7 days ("Trending right now") and `reacted` last 48h ("Trending in the Fandom"). Hero: admin picks (`heroRank`) or most-collected mode (≥5 collects). "New on Kilig" rail (latest 10) guarantees a non-empty first open.

### Skip Meter
Stage 1 editorial (`editorialHookPoint`: hooks_fast / slow_burn / filler_heavy; optional `editorialEndingType`), Stage 2 community vote (exact episode number, one vote per session per title, partial unique index). Aggregate is the **median**, shown only at ≥5 votes.

### Interaction tracking
Anonymous session cookie, `UserInteraction` actions (`viewed_listing`, `viewed_detail`, `clicked_out`, `saved`, `searched`, `reacted`, `hook_vote`), `SearchLog` for queries; emoji reaction tap (one per session per title).

---

## 3. Audit: what is missing / broken

### Live SEO — broken in production (highest priority)
- **`/kilig/sitemap.xml` returns an empty `<urlset>`** despite 73 published titles — `sitemap.ts` returns `[]` when `NEXT_PUBLIC_SITE_URL` is unset, and it is evidently **unset in production**. The domain is registered and live (the repo doc saying it isn't is outdated), but the env var was never set.
- **`/robots.txt` → 404 and `/kilig/robots.txt` → 404.** No robots.txt is served at all, so the `/admin` disallow is not in effect anywhere. The rewrite map covers page routes but not `sitemap.xml`/`robots.txt`.
- Sitemap lists **only** `/`, `/search`, and published non-draft titles — it omits `/titles`, `/buzz`, `/curators`, `/curator/*`, `/collection/*`, `/platform/*`, and all pitch pages.
- No `metadataBase` in either layout; no JSON-LD/structured data observed on title pages; no canonical-URL handling seen.
- Live title URLs are `/title/<uuid>` (rewritten from `/kilig/title/<uuid>`) — the public URL scheme is fine, but the SEO files live only under the un-rewritten `/kilig/` prefix, which is inconsistent.
- Verified 17 Dec 2026 by direct fetch: `veereel.tv` 200, `/robots.txt` 404, `/sitemap.xml` 404 (at root; `/kilig/sitemap.xml` returns an empty urlset).

### Catalogue — real but thin and monocultural
- **73 published titles** ("73 titles · A–Z" on the live `/kilig/titles` page), all with name, tags, language, episode count.
- **Language: 72× EN, 1× "CN, EN"** (`House Husband? Try Supreme Immortal (DUBBED)`). No other languages at all.
- **Episodes: range 2–100** (most 50–90; 100-ep titles: `Flash Marriage CEO Spoils Me a Lot (DUBBED)`, `Crowned in Love: The Mother of Three Big Shots (DUBBED)`). **5 titles marked (DUBBED).**
- **Trope/mood coverage is near-monoculture romance:** "romance" on almost every title; tropes seen are modern, revenge, love triangle, hidden identity, sweet love, mafia, billionaire, family bonds, domestic life, divine tycoon, playing dumb, drama, melodrama, bitter love, high drama, feel good, heartbreak. No non-romance-led cluster (no thriller/horror/sci-fi/comedy-led titles visible). Seed taxonomy has only 12 tropes / 11 moods / 3 cast types / 3 monetization types (29 `TagDefinition` rows; `prisma/seed.ts` seeds **zero titles** — the 6 mock titles were removed).
- **Skip Meter editorial data is sparse:** only ~6 of 73 titles show a hook-point marker (`fast`/`medium`) in the browse list; the rest show "—".
- **Platforms linked — inconclusive from text crawl:** on two sampled title pages the "Watch on" section rendered no platform name or link text in the fetched text — but the expected "No active platform links yet." fallback was also absent, so the extractor may be dropping that block rather than the links being missing. Do not conclude zero availability from this. At least one title's cover art is served from a DramaBox CDN (`thwztchapter.dramaboxdb.com`). Homepage hero on 17 Dec: `His Love Was A Lie` (47 eps, EN, ongoing).

### Live staleness
- `/pitches` shows **"Browse 0 stories"**; `/buzz` has 14 TrendPosts, latest dated **5 Oct 2026** (~10 weeks stale); `/curators` shows **1 curator** (Maddam_Dussant, 2 Collections, "New curator"); `/kilig` homepage shows "Loading trending..." Suspense fallbacks and no trending rail content — consistent with both trending rails being below their 5-interaction floors.
- Last code activity ~3 months before this audit (10 Sep 2026); newest migration 28 Aug 2026. The clone has exactly one commit (`bc0bf36e`); docs cite commits not in this clone's history (squashed or shallow clone).

### Repo hygiene / gaps stated in docs
- **`apps/web/node_modules/` is committed** — repo is **535 MB** largely for this reason. Root `.gitignore` anchors `/node_modules` to the repo root only; `apps/web/.gitignore` does not exclude it.
- Root `README.md` is stock `create-next-app` boilerplate; real docs are `apps/web/kilig/README.md` + `apps/web/kilig/ARCHITECTURE.md`.
- **No `LICENSE` file. No `vercel.json`** — deploy config lives only in the Vercel dashboard + `prebuild` script. **No `.env.example`** anywhere, despite docs telling the operator to copy one.
- **Full `next build` has never been verified end-to-end** (blocked in sandbox reaching `binaries.prisma.sh` and Google Fonts; "worth confirming via Vercel's own build").
- **Duplicate nested layouts:** both `src/app/layout.tsx` and `src/app/kilig/layout.tsx` render `<html>`/`<body>`, fonts, metadata and `<IntroSplash />`, with two separate `globals.css` files.
- Email verification **never built** (`User.emailVerifiedAt` exists but is never set; verification-token migration added then dropped); no email provider at all — password-reset links are created by an admin and relayed out-of-band.
- No rate limiting on login/signup (only a deliberate delay on failed admin logins).
- `TrendingTrope` is **unpopulated by design** — a dead table.
- Pitch platform: no pitch editing/deletion, no email notifications, no producer self-signup page, no file uploads (video URL only); message thread view listed as not built.
- Curators: no moderation tooling beyond the 140-char note cap; no directory ranking/leaderboard; no private/collaborative collections; no comments.
- Discovery: DramaBox is a deliberate non-implementation (confirmed bot-detection block); ReelShort/ShortMax are manual-URL only; no official platform API/partnership exists.
- `countryOfOrigin` and availability regions are captured in admin but **not displayed anywhere publicly**; search is substring `contains` on name/synopsis/language only (no full-text); cast is a plain `String[]`, not a relational model ("more from this actor" impossible).
- Admin is a **single operator, one active session at a time**; no multi-admin accounts.
- Orphaned Supabase project named `flowcast` (nothing depends on it; safe to delete per docs). GitHub slug was originally `flowcast`.

---

## 4. Market research: vertical drama, Dec 2026

Sources: Media Partners Asia (MPA) *The Micro-Drama Economy 2026* via AVIA, 26 Nov 2026; Sensor Tower *State of Short Drama Apps 2026* (June 2026); Omdia (Feb 2026); Deloitte TMT Predictions 2026 (Nov 2025); COL Group filings for ReelShort. Most other Dec-2026 "ranking" sites (TopDrama.app, Vertical Charts, ShortScore, Vertical Observer) are secondary/affiliate SEO sites repackaging Sensor Tower / DataEye / Appfigures estimates — figures below are labelled by scope.

### Market size
| Source | Scope | Figure |
|---|---|---|
| MPA, 26 Nov 2026 | All revenue: viewers + advertisers + brands, before store fees | **$20.0bn global in 2026, +24% YoY; $32bn by 2031 (9.8% CAGR)**. China $15.2bn (76%); **dedicated apps outside China $4.87bn, +33% YoY; $11.0bn by 2031 (17.7% CAGR)** |
| Omdia, Feb 2026 | All revenue incl. China, ads, web | $11bn in 2025 → **$14bn in 2026**; $3bn of that outside China; >$22bn by 2030 |
| Sensor Tower, June 2026 | App Store + Google Play IAP only | **$2.98bn in 2025, +115% YoY**; Q1 2026 ~$750m IAP (+20% YoY), **850m+ downloads (+140% YoY)** |
| Deloitte, Nov 2025 | In-app micro-series revenue | $3.8bn in 2025 → **$7.8bn forecast 2026** |

Central fact: downloads exploding, revenue growth decelerating. Q1 2026 IAP +20% YoY vs downloads +140% YoY — growth is in lower-paying regions. MPA: US now *down* 2% YoY at $1.71bn, while Asia-Pacific ex-China ($1.44bn) overtakes it by 2029. Profitability thin outside China: **56c of every $1 goes to marketing, 18c to app stores/payments** — only 26c left for content, tech, staff and profit. ~1 in 12 users pays in a given month. DramaBox 3.2% net margin FY2025; ReelShort -$12m in 2025, +~$8m profit in Q1 2026.
Supply: 1,549 micro-drama apps tracked July 2026 vs 331 in April 2025. New listings ex-China ~100,000 (2025) → **440,000 (2026), 75% AI-generated** (a listing is one title × one language × one app, so duplicates inflate it). Live action still holds most top-50 titles on 5 of 6 platforms tracked. Engagement: 25 min/day average in short-drama apps April 2026, +85% since Jan 2025; ~40 min/day in Southeast Asia.

### Players (ex-China share, MPA Aug 2026: ReelShort 29%, DramaBox 21%, DramaWave 13%, NetShort 10%, GoodShort 6% — top 5 ≈79%)
- **ReelShort — #1 by downloads, tied #1 by revenue.** Crazy Maple Studio, COL Group ~49%; launched Aug 2022. COL Group: CNY 5.72bn (~$796–818m) FY2025, +96.6%; CNY 1.57bn Q1 2026. **70m+ MAU**; 286m cumulative downloads. North America 59% of revenue ($620m) but LatAm+APAC ~60% of users, only 19% of revenue. Note 11–13 Dec 2026: US App Store listing temporarily unavailable.
- **DramaBox — tied #1 by revenue.** StoryMatrix / Dianzhong; Apr 2023. $323m revenue, $10m profit in 2024; Q1 2026 IAP ~$140m, tied #1. 50m+ MAU; 90m registered users.
- **DramaBox + GoodShort — merged, announced 31 Oct 2026**, first merger among leading platforms, in part to stop bidding against each other for advertising. Both apps still separately listed Dec 2026.
- **GoodShort.** Singapore New Reading Technology / GoodNovel; Jun 2023. ~$220m reported annual revenue 2025; highest revenue/download of top 5 ($2.42).
- **NetShort — fastest-rising #2 tier.** NETSTORY, Singapore; Jul 2024. **~$180m ARR**; 217.8m downloads in 12mo (overtaking DramaBox on downloads). $29.99/week top VIP price — steepest in category.
- **ShortMax.** SHORTTV / Jiuzhou; Sep 2023. ~$99.6m in 12mo; 67.9m downloads. Only major app with dedicated TV apps.
- **DramaWave / FreeReels.** Skywork AI / Kunlun Tech. DramaWave 13% ex-China share; FreeReels #1 downloads Q1 2026, 100m+ installs, ad-supported/free-leaning.
- **FlexTV — shrinking listed one.** Mega Matrix (NYSE American); Oct 2022. $21.62m membership + top-up revenue FY2025, group revenue down 27.9% in 2025.
- **PineDrama — the disruptor.** TikTok / ByteDance; soft-launched Dec 2025, Jan 2026 US/Brazil. **>100m cumulative downloads by Sep 2026, ~7m DAU, >17m new users/month**; only standalone app launched in past year to pass 100m. Indonesia + Brazil = 82% of downloads. Launched free/ad-free; ads then added, TikTok Drama Pass added.
- Others: Melolo (ByteDance-affiliated), StardustTV (many series fully free), FlickReels, My Drama (Fox took equity stake 9 Oct 2025), Vigloo (Korea), Fuji TV FOD SHORT (Japan), Kuku TV / Story TV (India), JioStar Tadka on JioHotstar (Apr 2026).

### How people discover titles now
1. **Paid teaser clips on TikTok / Instagram Reels / Facebook — the dominant route.** Meta is chiefly where apps acquire users; TikTok sells the ads, carries the series, and competes via PineDrama. "90% of the budget goes to marketing" (COL Group International GM); acquisition $20–$30/install. Apps test thousands of trailer cuts. The clip deliberately often does *not* name the title — comments become the search engine.
2. **Comments / crowdsourced identification:** "what's this called / where can I watch the full version" under every ad. Methods: caption/hashtags/pinned comment, tap the sponsored handle, Google Lens a frame, Shazam the music, transcribe one line of dialogue and search it in quotes.
3. **YouTube — recaps, compilations, now full series:** **6.5bn micro-drama views on YouTube in H1 2026, watch time +50% YoY; TV views +90% YoY.** 40% of views occur >30 days after publication — long-tail discovery. YouTube launched **Shorts Series (seasons/episodes, sequential playback) 23 Sep 2026**.
4. **In-app trending / genre pages:** exist on every app, but reported as weak — "Discovery inside the app is weak — the trending page buries the good stuff" (DramaBox). No cross-app search exists: a ReelShort title never appears on DramaBox, because each app is also the studio.
5. **Google / web search — plot + trope, not title:** guides teach searching "the way a reviewer would describe it": core plot event + character + "short drama" — e.g. *"CEO divorces wife who is secretly pregnant with twins"*. A dialogue line in quotes + "short drama" is a standard method.
6. **Reddit / Facebook groups:** r/ShortDrama ([TOMT] posts, answer often within ~11 min–1 hr), r/CShortDramas, r/ReelShorts, r/HelpMeFind, r/tipofmytongue, plus Facebook fan groups.

### What search terms drive traffic — trope vocabulary
Trope words *are* the search keywords, because titles are near-identical and forgettable.
- Vertical Clap Index, 307 series / 35 platforms / 17 countries: Billionaire CEO 53, Hidden Identity 50, Revenge Glow-Up 48, Enemies to Lovers 47, Second Chance 39, Forced Marriage 37, Alpha Werewolf 23, Secret Baby 19, Royal Romance 19, Mafia Boss 11, Time Travel 6.
- EaseReel 10-day trend, 7–16 Dec 2026: Billionaire 58% of tagged chart-days, Mafia 19%, Werewolf 16%.
- VerticalDrama.tv catalogue counts (DramaBox only, 17 Dec 2026): Billionaire 846 titles, Werewolf 121, Mafia 73.
- High-intent query patterns: *"what short drama is this"*, *"[plot] short drama full movie"*, *"[title] where to watch free"*, *"billionaire / CEO / mafia / werewolf short drama"*, *"short drama recap"*, actor-name searches, *"free episodes / no coins"* queries.

### Existing discovery layers — and what they miss
| Layer | What it does | Scale |
|---|---|---|
| **VerticalDrama.tv** | Independent index: weekly per-platform charts, catalogue search, actor index, tropes, platform intelligence | **5,081 titles, 1,224 actors, 37 pitch places; last sync 17 Dec 2026, Edition №51** |
| **Vertical Charts — Vertical 52** | Weekly 26 ReelShort + 26 DramaBox chart by plays/saves; trope analysis | ReelShort 26 ≈4.66bn plays vs DramaBox 26 ≈2.36bn |
| **ShortScore / ShortDramaRanking.com** | Daily-tracked app + title guides, charts, pricing, AI-vs-live-action notes | Updated Dec 2026 |
| **TopDrama.app** | Market guides, app comparisons, store snapshots | Published 26 Sep 2026, updated 25 Oct 2026; affiliate-disclosed |
| **FindMyRomantasy** | App-by-app reviews, "free episodes tested" | Claims **122,625 series across 12 apps** |
| **DramaBreak** | App + web discovery, curated rankings, **AI search "describe a mood or trope instead of needing an exact title"**, character chat | Self-ranked #1 in its own list — vendor claim |
| **EaseReel, CherryBowl, Vertical Clap Index** | 10-day story-tag trends; weekly industry review; 307-series trope index | Dec 2026 |
| **Reddit / Facebook groups, TikTok/YouTube recap channels** | Human identification, recaps, compilations | See above |
| **Grey-area aggregators (e.g. HDrama)** | Aggregate/stream complete series free in browser | Copyright/licensing status unclear; not a licensed discovery layer |

**Gaps — what none of them does well:**
1. **Mood / emotion search:** essentially absent except DramaBreak's claimed AI search. No "I want to feel vindicated / cry in 10 minutes / cosy revenge" layer.
2. **Hook-time / skip-meter:** no public layer measures episode-1 hook, drop-off, or "when does it get good". Yet the format lives or dies on the first episodes (median 9 free episodes, first locked episode ~11) and no completion-rate, paywall-point, or cost-to-finish data per title exists.
3. **Cross-platform availability:** explicitly missing. "There is no Netflix of short drama. No single app carries everything, no cross-app search exists."
4. **Multilingual truth per title:** store language counts are misleading — app-level metadata, not per-title, and do not separate audio vs subtitles. No layer lets you filter "Spanish-dubbed, not subtitled" reliably.
5. **Collections / curators:** no trusted curator/collection layer. VerticalDrama.tv has an actor index — the closest — but no user collections, watchlists across apps, or "if you liked X" based on viewing.
6. **Title-variant / translation matching:** English ad titles ≠ catalogue titles ≠ Chinese originals. No aggregator systematically maps variants.
7. **Free / cost transparency:** free-episode counts vary per title and change; no layer tracks cost-to-finish or cheapest route per title in real time.
8. **AI vs live-action labelling:** 75% of new ex-China listings are AI-generated, but live action dominates top titles. No discovery layer filters reliably by AI/live-action, despite China NRTA Order No. 16 (effective 1 Sep 2026) requiring visible AI labels.
9. **Regional / local-original discovery:** Indian, Korean, Japanese, Thai, Indonesian originals are buried under US/Chinese romance in global charts; no language-first browsing.

### Biggest overlooked audiences / tropes / languages
- **Core audience is older women — underserved by discovery, not supply:** MPA: core US audience "affluent, urban women aged 30–60"; Digital i: women 35–44 are 20.8% of streams to top micro-drama YouTube channels (vs 11.5% of all YouTube), women 45–54 are 15.7%; men 18–24 only 6%. Plots follow them — marriage, divorce, family betrayal, second chances — not school romance. Yet most discovery UX is built for Gen-Z feed behaviour.
- **India — fastest growth, local-led:** MPA Nov 2026: India revenue **$322m in 2026, more than tripled**; now Asia's largest market outside China. Kuku TV and Story TV each ~tripled revenue; JioStar entered Apr 2026. 3 of India's 5 most-downloaded video apps in 2025 were short-drama apps. Shows in Hindi, Tamil, Telugu, Kannada, Marathi, Bengali.
- **Southeast Asia + Latin America — downloads, not yet revenue:** Q1 2026 downloads: **SEA 32%, LatAm 23%, India 22%** — >75% combined. SEA users spend ~40 min/day, highest globally. Revenue per download ~$0.70 in SEA vs ~$4.70 in the US. PineDrama's 82% Indonesia+Brazil concentration is the sharpest signal. These users are ad-funded/free-first, not coin buyers.
- **Men / non-romance:** barely measured. Male-skewed genres (action, thriller, fantasy/dragon, sports, apocalypse, system/level-up) exist in catalogues but are invisible in trope charts dominated by romance.
- **Saturated tropes:** billionaire/CEO romance, hidden identity, revenge glow-up, contract/forced marriage, secret baby, rejected mate/werewolf.
- **Relatively overlooked in discovery, present in catalogues:** time travel (only 6/307 in Vertical Clap index), survival (4/307), historical/palace, fantasy/dragon-king, sports (hockey/football romance is a visible DramaBox/DramaWave sub-trend in Dec 2026 charts), thriller/crime, family/mother-centred stories, non-English-original formats (Korean Vigloo, Japanese BUMP/FOD SHORT).
- **Languages / SEO:** Spanish + Portuguese (Brazil) for LatAm; Indonesian, Thai, Filipino for SEA; Hindi + Tamil/Telugu for India; Japanese ($4.20 CPM, highest in WeyDub's 14-language YouTube benchmark) and Korean for high-ARPU East Asia. ReelShort is the *only* top-5 app declaring Bulgarian, Czech, Romanian, Russian; NetShort the only one declaring Malay; Hindi only on ReelShort + NetShort. Central/Eastern Europe and Malay/Indonesian-language search are thinly covered.
- **SEO openings:** (a) "what [drama] is this" / plot-description pages in English *and* Spanish/Portuguese/Indonesian/Hindi; (b) trope + language pages ("werewolf short drama in Spanish dubbed", "billionaire revenge short drama free episodes"); (c) actor-name pages (actors recur across apps, no cross-app filmography exists); (d) "where to watch [title] free / cheapest / how many free episodes"; (e) Chinese-original-title ↔ English-title mapping pages; (f) "short drama recap / full movie" YouTube-companion pages.
- **Structural openings:** Free/ad-funded is winning downloads, paid is winning revenue — a discovery layer *not* tied to one paywalled app has no incumbent: the apps themselves cannot do cross-app search without undermining their studio model. Consolidation + platform risk (DramaBox–GoodShort merger, ReelShort's temporary US App Store absence Dec 2026, YouTube Shorts Series and TikTok Minis/PineDrama moving discovery *inside* the feed) — discovery is becoming the battleground, not the catalogue.

Key market sources: https://avia.org/micro-drama-revenue-reaches-us20-0-billion-in-2026-profit-margins-outside-china-remain-thin-media-partners-asia-report-finds/ ; https://topdrama.app/guides/short-drama-market-2026/ ; https://www.verticaldrama.tv/ ; https://verticalcharts.com/mpa-micro-drama-economy-report-20-billion-profits-reelshort-dramabox-vertical-52/ ; https://lens.streaming-radar.com/micro-drama-apps ; https://appark.ai/en/blog/dramabox-vs-reelshort ; https://www.verticaldrama.tv/apps/ ; https://shortdramatop.com/best/where-to-watch-short-dramas.html ; https://index.verticalclap.com/en/guide/ ; https://easereel.com/short-drama-genres ; https://tropelens.com/languages-dubbing-subtitles-short-drama-apps/

---

## 5. Biggest overlooked gaps (ranked)

1. **SEO is broken, not just weak.** Empty sitemap + no robots.txt + unset `NEXT_PUBLIC_SITE_URL` means Google cannot reliably find the 73 title pages that already exist. Fixing this is worth more than any new feature.
2. **"What drama is this?" identification.** The #1 discovery behaviour on the internet for this format is people posting a clip/plot and asking what it is. No page on Kilig answers plot-description searches. A "Find that drama" flow (plot → title) plus SEO pages for plot descriptions is the highest-traffic gap.
3. **Hook-time / cost-to-finish.** Nobody publishes "when does it get good", free-episode count, or cost to finish per title. Kilig already has Skip Meter built — it just has almost no data in it (6 of 73 titles). Filling it is a differentiator no competitor has.
4. **Cross-platform availability + cheapest route.** "Where to watch [title] free / cheapest" is the highest-intent query after identification. Kilig's `Availability` model exists; the data is the gap, and the live crawl could not confirm it is populated.
5. **Multilingual, per-title truth.** Catalogue is 72/73 English. Spanish/Portuguese/Indonesian/Hindi audiences are the growth, and no layer filters dubbed vs subtitled per title. Even English-first, adding dubbed titles and a language filter is a gap.
6. **Non-romance + underserved tropes.** Time travel, survival, sports/underdog, thriller/mystery, comedy, historical, BL/GL, family/mother-centred — present in catalogues, invisible in discovery. Kilig's catalogue has none of these as a led cluster.
7. **Actor cross-app filmographies.** Actors recur across apps; no cross-app filmography exists. Kilig's cast is a plain `String[]` — it cannot do "more from this actor" today. That is a Phase 2 data-model fix with big SEO upside (actor-name pages).
8. **Collections/curators as the social layer.** No competitor has a trusted curator layer. Kilig built it, but it has 1 curator, 2 collections, and collection pages redirect to `/claim` for anonymous visitors — so the feature is invisible to the public. Making collections publicly browsable is a quick win.
9. **Live-action vs AI filter.** 75% of new listings are AI-generated; live action dominates the top titles. No layer filters by it. Kilig could, with a single field per title.
10. **Regional originals.** Indian, Korean, Japanese, Thai, Indonesian originals buried in global charts. A language-first browse (not just a language filter) is unbuilt anywhere.

---

## 6. Cutting-edge tech that fits (honest limits)

| Technology | Fit for Kilig | Honest limit |
|---|---|---|
| **Semantic / embedding search ("describe the plot, find the drama")** | **High.** This is the "what drama is this?" product. Embed plot synopses + trope/mood tags, search by meaning, not keywords. Solves the #1 discovery behaviour. Cheap to run at this scale (hundreds of titles). | Needs a real synopsis per title; embeddings do not fix a thin catalogue. Start with a small model / hosted embeddings, not a custom model. |
| **Multilingual SEO + AI translation of title pages** | **High.** Trope + language pages in Spanish/Portuguese/Indonesian/Hindi are the cheapest traffic in the market. Translate metadata, not the video. | Machine-translated pages can read badly and hurt trust; human-review the top 20 pages per language. Do not auto-translate the whole catalogue at once. |
| **Metadata enrichment from OG/JSON-LD + public rankings** | **High, already half-built.** `fetchTitleMetadata()` + Discovery Engine already do this for one human-chosen URL. Extend to episode count, cast, release date, platform, free-episode count — all from public pages, no scraping of catalogues, no bot-detection bypass. | Platforms block automated crawling (DramaBox already did). Keep it manual-URL, human-chosen, one page at a time. Do not build a scraper. |
| **Personalised matching (behavioural)** | **Medium.** The code already blends session co-occurrence once a title has ≥5 sessions. Real personalisation needs per-user history and volume Kilig does not have yet. | Do not build ML personalisation before traffic exists. The honest tag-overlap score is the right product until then. |
| **AI-generated cover art / synopses** | **Low–medium.** Tempting, but the docs are explicit: real art should come from platform partners, not be generated. Generated synopses risk wrong plots and damage trust. | Use AI only for drafting editorial copy that a human reviews, never as the source of truth for plot/platform/episodes. |
| **Short-form video / TikTok automation** | **Medium.** Teaser clips are how the market discovers titles — but Kilig does not own the clips. A "share this title" clip maker (cover + hook text) is plausible; auto-posting platform clips is a copyright risk. | Do not repost platform clips. Make original discovery content (lists, "what drama is this" answers, Skip Meter explainers) instead. |
| **Analytics / Search Console / interaction logging** | **High, and missing.** No analytics dependency exists in the repo. Without Search Console + analytics, the takeover is flying blind. | Add privacy-light analytics (Plausible / Umami or Vercel Analytics) and Google Search Console first — before any feature work. |
| **AI dub/subtitle or AI video generation** | **No.** Out of scope, expensive, and not a discovery problem. | Skip. |

---

## 7. Takeover plan

### What Frank needs to provide (access)
| Access | Why | Can work start without it? |
|---|---|---|
| **GitHub repo** (`PrinceKeldon/veereel`, `main`) — already cloned here | Code changes, deploys via Vercel auto-deploy on push | Yes for research/planning; no for any code change |
| **Vercel project** (hosting, `veereel.tv`) | Deploy, env vars (`NEXT_PUBLIC_SITE_URL`), build logs | No — Phase 1 SEO fix needs a Vercel deploy |
| **Supabase Postgres** (`DATABASE_URL` pooler + `DIRECT_URL` direct) | Catalogue data, migrations, admin | No for catalogue work; yes for code-only SEO fixes |
| **Domain / DNS** (`veereel.tv`) | Already registered and live; confirm registrar access for any subdomain / redirect changes | Yes — no DNS change needed for Phase 1 |
| **Google Search Console + analytics** | See what Google indexes, what people search for, what the site actually gets | Phase 1 should add these; no access needed to *plan* them, access needed to *verify* them |
| **Admin password / `ADMIN_PASSWORD` + `ADMIN_RECOVERY_KEY`** | Admin panel (`/kilig/admin`) for title entry, hero picks, content routine | Needed before any catalogue population |
| **Supabase project cleanup** | Delete orphaned `flowcast` project (per docs, nothing depends on it) | Optional, low priority |

### Phase 1 — Quick wins: SEO + catalogue (Weeks 1–2)
*Goal: Google can find the site, and the site has enough real titles to rank for.*

1. **Fix live SEO (Day 1, highest value).** Set `NEXT_PUBLIC_SITE_URL=https://www.veereel.tv` in Vercel production env. Verify `/kilig/sitemap.xml` returns all published titles, `/robots.txt` serves (disallow `/admin`), and the rewrite map covers `sitemap.xml`/`robots.txt` at root. Add `metadataBase`, canonical URLs, JSON-LD (`TVSeries` / `ItemList`) to title pages. Submit sitemap to Google Search Console; add analytics (Plausible/Umami or Vercel Analytics).
2. **Repo hygiene (same week).** Remove committed `node_modules` from git (535 MB repo), add `apps/web/.gitignore` entry, add `.env.example`, add `LICENSE`, add `vercel.json` (or document deploy config), fix duplicate nested layouts if safe, verify a full `next build` via Vercel.
3. **Catalogue: 73 → 200+ real titles.** Use the candidate list in §8 (44 titles, multi-source trending late 2026) as the first batch, plus the titles already on the live site. For each: name, platform, deep link, episode count, trope/mood tags, viewing language, dubbed/subtitled, AI vs live-action, free-episode count where publicly known, Skip Meter editorial hook point (watch 1–2 episodes or judge from synopsis + reviews — never invent it). Enter via `/kilig/admin` / Discovery Engine manual URLs only — **no catalogue scraping, no bot-detection bypass**.
4. **Make Collections public.** Change `/collection/[id]` and `/curator/[displayName]` so anonymous visitors can browse collections (claim stays for following/liking). Seed 5–10 collections from the 1 existing curator + new ones: "Best revenge arcs of Dec 2026", "Werewolf for beginners", "Hidden billionaire, ranked", "Christmas micro-dramas", "Live-action only".
5. **Fill Skip Meter editorial data.** Hook point for every title in the catalogue (fast / slow burn / filler-heavy). This is the feature no competitor has; an empty field is worse than no field.
6. **Refresh `/buzz` and `/pitches`.** Trend Scout is stale (latest 5 Oct 2026). Hand-pick fresh TrendPosts weekly; `/pitches` is at 0 stories — decide: seed it with real pitches or hide it until there are some.
7. **Measure.** Baseline in Search Console + analytics: indexed pages, impressions, clicks, top queries, `/kilig` visits, `clicked_out` rate. Without this, Phase 2 is guesswork.

*Needs from Frank: Vercel + Supabase + admin access. Can be done without him: none of the deploys; the candidate list and SEO audit are already done.*

### Phase 2 — Features (Weeks 3–6)
*Goal: build the discovery features competitors don't have, on top of a catalogue that can support them.*

1. **"Find that drama" — semantic plot search.** Embed synopses + tags; a search box that takes a plot description ("CEO divorces wife who is secretly pregnant with twins") and returns titles. SEO pages for the top plot-description queries, in English first.
2. **Actor model.** Migrate cast from `String[]` to a relational model; actor pages ("more from this actor", cross-app filmography). Big SEO upside, no competitor does it.
3. **Cost-to-finish + free episodes.** Per-title: free episodes, first locked episode, cheapest route, platform price. Track it manually per title (it changes); show it on the title page. This is the highest-intent information after identification.
4. **Language-first browse + dubbed/subtitled filter.** Add dubbed titles (Spanish, Portuguese, Indonesian, Hindi first), a per-title audio/subtitle field, and language browse pages. Do not rely on app-level language metadata.
5. **Live-action vs AI filter.** One field per title; filter + label. Scarce live-action titles are more distinctive.
6. **Personalisation, lightly.** Keep the honest tag-overlap score; add the behavioural blend only when titles have ≥5 sessions (already coded). Do not build ML personalisation yet.
7. **Email (finally).** Add a real email provider so password reset and email verification work, instead of admin-relayed links. Needed before any real user accounts scale.
8. **Moderation + multi-admin.** Curator moderation tooling, directory ranking, multi-admin accounts (currently single operator, one session).

*Needs from Frank: same access as Phase 1, plus decisions on email provider and whether to allow user accounts. Can be done without him: code work, once access is granted.*

### Phase 3 — Growth / monetisation (Weeks 7–12)
*Goal: traffic in, money out, without becoming another paywalled app.*

1. **Content engine (weekly, human-led).** One trope/actor/plot SEO page per week + one short-form video per week (original discovery content: lists, "what drama is this" answers, Skip Meter explainers — **do not repost platform clips**). Publish via the existing content-daily-routine (`ContentPost`) and socials.
2. **Multilingual SEO.** Translate the top 20 title/trope pages into Spanish, Portuguese, Indonesian, Hindi — human-reviewed. This is where the growth is (SEA 32% + LatAm 23% + India 22% of Q1 2026 downloads).
3. **Monetisation, in order of fit:**
   a. **Affiliate / referral deep links** — the platforms already pay for installs; Kilig sends them high-intent clicks. Negotiate or use existing affiliate programmes (ReelShort/DramaBox partner programmes where available). This is the same muscle as Frank's Milo/Amazon affiliate work and dropclock.
   b. **Sponsored collections / hero placement** — a platform pays to feature a title/collection. Label it clearly.
   c. **Pitch platform fees / producer subscriptions** — only once `/pitches` has real volume; currently 0 stories.
   d. **Do not** charge users for discovery, and do not host video. The value is the discovery layer, not the content.
4. **Partnerships, not scraping.** Approach ReelShort/DramaBox/ShortMax/NetShort for official data / affiliate / deep-link partnerships. The Discovery Engine already draws the line correctly (manual URLs, no crawling); a partnership is what turns that into a real feed.
5. **Measure and kill criteria.** Monthly: indexed pages, organic clicks, `clicked_out` per title, cost per click-out, collections followed, Skip Meter votes. If organic traffic is not growing after 8 weeks of Phase 1+2, the bottleneck is catalogue/traffic, not features — do not build more features, fix distribution.
6. **What not to do:** do not build a scraper, do not bypass bot detection, do not host or repost platform video, do not auto-generate synopses/cover art as the source of truth, do not build ML personalisation before traffic exists, do not charge for discovery.

### Risks / honest limits
- **Google may not rank a 73-title site** against VerticalDrama.tv (5,081 titles) and the platforms themselves. Catalogue depth is the moat; 200+ titles is a floor, not a target.
- **Platforms can block deep links / change URLs.** Kilig depends on the platforms it links to. Partnerships reduce this risk; scraping increases it.
- **AI-generated supply floods the market** (75% of new listings). A human-curated, live-action-first catalogue is the counter-position, but it is slower to grow.
- **Revenue per click-out is unknown** until affiliate/partnership terms exist. Do not forecast income from traffic alone.
- **Frank's time is the bottleneck.** The bot, Milo, and dropclock are all live threads. Veereel needs a weekly cadence (titles + one content piece) or it goes stale again — exactly what happened Sep→Dec 2026.

---

## 8. Candidate titles for populating Kilig — 44 titles, late 2026

*Method: human-readable public sources only — verticaldrama.tv (week of 2026-12-14, Owl & Co / Hollywood Reporter Top 10, 7–13 Dec 2026), DramaScout mid-Dec 2026 Top 10, HaveDrama charts week 30 Nov–6 Dec 2026, ShortDramaUSA / Vertical 52 week of 10 Dec 2026, GASP Short Drama Report Nov 2026 (data as of 1 Dec 2026), Lantern Pop Top 10 week 2–8 Nov 2026, Dramadex Best Short Dramas by Trope (Nov 2026), StartupHub.ai Best Micro Dramas 2026. No platform catalogues scraped, no bot-detection bypass. Episode counts only where a source publicly listed them — otherwise n/l.*

| # | Title | Platform | Trope(s) | Episodes | Source(s) |
|---|---|---|---|---|---|
| 1 | Love Is A Dangerous Game | DramaBox | Romance thriller; couples-retreat / partner-swap mystery; 18+ | 43 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 2 | Five Years of Hate, a Lifetime of Regret | DramaBox | Groveling / regret romance; second-chance | n/l | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 ; https://verticalcharts.com/vertical-52-chart-recap-november-19-2026/ |
| 3 | Falling for the Prince at Dark Arts Academy | DramaBox | Dark academia; fantasy romance; enemies-to-lovers | n/l | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 ; https://www.dramadex.com/blog/best-short-dramas |
| 4 | Deny Me, Dragon King | DramaBox | Dragon-king fantasy; secret baby (half-dragon daughter); false prophecy; AI-generated | 50 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://www.dramadex.com/blog/best-short-dramas |
| 5 | Think Again! I'm the Hidden Boss Mom | DramaBox | Hidden billionaire identity; mom revenge; PTA comeback | 52 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://shortdramaranking.com/en/genres/drama |
| 6 | My Secret Lover Is His Brother | ReelShort | Forbidden / love-triangle; billionaire brothers; campus romance | 74 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 7 | Fiancée's Betrayal, Dante's Inferno | ReelShort | Betrayal / revenge; returning soldier; family drama | 68 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 8 | Tempest: The Last Mecha | DramaBox | Sci-fi / mecha; hidden-master comeback; AI-generated | 58 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://verticalcharts.com/vertical-52-chart-recap-november-19-2026/ |
| 9 | I Wish It Were You | DramaBox | Hidden husband; office romance; arranged marriage | 78 | https://shortdramausa.com/best/top-10-short-dramas-this-week/ |
| 10 | The Mafia Boss's Unexpected Bride | DramaBox | Mafia; forced / unexpected marriage | 52 | https://gasptv.com/research/2026-11/ ; https://www.verticaldrama.tv/top/ |
| 11 | Rogue Hero: Drunk by Day, Savior by Night | ReelShort | Action; hidden-hero / underdog savior | n/l | https://www.verticaldrama.tv/top/ — Owl & Co Vertical Index, week 7–13 Dec 2026, #1, 26.0M views/week |
| 12 | The Dragon King's Secret Mute Twins | ReelShort | Dragon-king fantasy; secret twins | n/l | https://www.verticaldrama.tv/top/ — Owl & Co, #2, 24.5M views/week |
| 13 | The Mermaid's Tear | ReelShort | Fantasy romance; mermaid | n/l | https://www.verticaldrama.tv/top/ — Owl & Co, #4, 18.3M/week ; http://havedrama.com/insights/charts-2026-w49 |
| 14 | Mommy, Wolfless Daddy Is Really the King | ReelShort | Werewolf / shifter; secret king dad; single mom | 50 | https://gasptv.com/research/2026-11/ ; https://www.verticaldrama.tv/top/ — Owl & Co, #6, 13.2M/week |
| 15 | Defying the Heavens: The Slum Kid's Apotheosis | ReelShort | Cultivation / ascension; underdog comeback | n/l | https://www.verticaldrama.tv/top/ — Owl & Co, #5, 15.6M/week |
| 16 | Apex Academy: Trapping Three Predators | DramaBox | Dark academia; revenge / trap | n/l | https://www.verticaldrama.tv/top/ — Owl & Co, #8, 11.7M/week |
| 17 | The Double Life of My Billionaire Husband | ReelShort | Secret billionaire; hidden identity | n/l | http://havedrama.com/insights/charts-2026-w49 — ReelShort #1 ; https://www.startuphub.ai/ai-news/insights/2026/best-micro-dramas-2026 |
| 18 | Found A Homeless Billionaire Husband for Christmas | ReelShort | Christmas; secret billionaire; holiday romance | n/l | http://havedrama.com/insights/charts-2026-w49 — ReelShort #2 ; https://www.startuphub.ai/ai-news/insights/2026/best-micro-dramas-2026 |
| 19 | True Heiress vs. Fake Queen Bee | ReelShort | Heiress; identity / impostor rivalry | n/l | http://havedrama.com/insights/charts-2026-w49 — ReelShort #3 |
| 20 | No Escape From The Mafia King's Embrace | DramaBox | Mafia; possessive romance | n/l | http://havedrama.com/insights/charts-2026-w49 — DramaBox #1 |
| 21 | Submitting to My Bestie's Dad | DramaBox | Forbidden / age-gap; bestie's dad; steamy | n/l | http://havedrama.com/insights/charts-2026-w49 — DramaBox #2 |
| 22 | Step Back! I'm the Hidden King | DramaBox | Hidden king / hidden identity; comeback | n/l | http://havedrama.com/insights/charts-2026-w49 — DramaBox #3 |
| 23 | Sweet Baby, Sweeter Love | DramaBox | Romance; baby / family — biggest climber w/e 6 Dec, +34 to #6 | n/l | http://havedrama.com/insights/charts-2026-w49 |
| 24 | Blood and Bones of the Disowned Daughter | GoodShort | Revenge; disowned daughter comeback | n/l | http://havedrama.com/insights/charts-2026-w49 — GoodShort #1 |
| 25 | A Mistaken Surrogate for the Ruthless Billionaire | GoodShort | Surrogate; billionaire; mistaken identity | n/l | http://havedrama.com/insights/charts-2026-w49 — GoodShort #2 |
| 26 | 600-Lb Loser to Boxing Champ | GoodShort | Underdog sports transformation; comeback; regret | 55 | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 ; https://lanternpop.com/top10/2026-11-09/ |
| 27 | The Divorced Billionaire Heiress | ShortMax | Divorce revenge; heiress comeback | n/l | http://havedrama.com/insights/charts-2026-w49 — ShortMax #1 |
| 28 | Medical Genius Is Not Someone to Mess with | ShortMax | Medical genius; hidden skill; comeback | n/l | http://havedrama.com/insights/charts-2026-w49 — ShortMax #2 |
| 29 | Chasing My Rejected Wife | ShortMax | Regret / groveling; rejected wife | n/l | http://havedrama.com/insights/charts-2026-w49 — ShortMax #3 |
| 30 | Reborn to Escape My Mafia Stepbrother | ShortMax | Mafia; rebirth / time-reset; revenge — Dramadex highest-rated in list, 9.3/10 (34 ratings) | 73 | https://www.dramadex.com/blog/best-short-dramas |
| 31 | The Raven's Bride | GoodShort / NetShort / DramaWave | Revenge; Russian nobility; amnesia | n/l | https://www.dramadex.com/blog/best-short-dramas — 9.0/10 |
| 32 | Nights With My CEO | ReelShort / NetShort / PineDrama | CEO; contract / no-feelings arrangement; office romance; AI | 60 | https://www.dramadex.com/blog/best-short-dramas — 9.1/10 |
| 33 | He Broke the Heart That Saved Him | DramaBox | Time travel; regret / heartbreak | 52 | https://www.verticaldrama.tv/top/ — Short Drama Data paid ad exposures #1, 16 Dec 2026 |
| 34 | From Best Friend To Fiancé | JoyReels | Friends-to-lovers; romance drama | 60 | https://www.verticaldrama.tv/top/ — Short Drama Data #2 ; JoyReels #1 |
| 35 | American Sniper: The Last Round | ReelShort | Action thriller; sniper | n/l | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 36 | Only Love Can Hurt Like This | ReelShort | Romance drama — Cody Christian, Dec breakout debut | n/l | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 37 | 7 True Loves for Christmas | ReelShort | Festive rom-com; Christmas | n/l | https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 |
| 38 | God of Wrath | ReelShort | Dark college romance; mafia heir love triangle; live-action | 73 | https://lanternpop.com/top10/2026-11-09/ |
| 39 | Married My Sister's Comatose Fiancé, Claimed by His Spirit | DramaBox | Supernatural romance; spirit / coma; sister's fiancé | 50 | https://lanternpop.com/top10/2026-11-09/ ; https://gasptv.com/research/2026-11/ — 21.4M views, Nov |
| 40 | After Giving Birth to Six Dragonborns, I Became the Dragon Queen | DramaBox | Dragon fantasy; dragonborn babies; queen comeback | 51 | https://gasptv.com/research/2026-11/ — 32.1M views, Nov |
| 41 | The Alpha King's Human Nanny | ReelShort | Werewolf / Alpha; human nanny; shifter romance | 50 | https://gasptv.com/research/2026-11/ — 36.9M views, Nov |
| 42 | The Supreme Billionaire Ex-Wife's Regret | GoodShort | Billionaire ex-wife; regret / divorce | 50 | https://gasptv.com/research/2026-11/ — GoodShort #1 new release, Nov, 986K views |
| 43 | My fiancée secretly married another man behind my back | ShortMax | Betrayal / cheating; revenge | 25 | https://gasptv.com/research/2026-11/ — ShortMax #2 new release, Nov |
| 44 | The Don's Secret | ShortMax | Mafia don; secret identity | 27 | https://gasptv.com/research/2026-11/ — ShortMax #1 new release, Nov, 308K views |

### Multi-source standouts (≥3 sources)
- **Love Is A Dangerous Game** — DramaScout #1, ShortDramaUSA/Vertical 52 #1 (3rd week, 134.5M), VerticalCharts recap.
- **Deny Me, Dragon King** — ShortDramaUSA #3 (311.8M), Dramadex, VerticalCharts.
- **Falling for the Prince at Dark Arts Academy** — DramaScout #3, Dramadex, VerticalCharts.
- **My Secret Lover Is His Brother** — DramaScout #6, ShortDramaUSA #4 (215.2M), VerticalDrama.tv most-searched.
- **The Mafia Boss's Unexpected Bride** — Owl & Co #3 (23.8M/week), GASP DramaBox #1 new release (34.5M), VerticalDrama.tv ad-exposure Top 20.
- **Mommy, Wolfless Daddy Is Really the King** — Owl & Co #6, GASP ReelShort #1 new release (52.6M).
- **600-Lb Loser to Boxing Champ** — DramaScout #4, Lantern Pop Top 10.

### Trope balance — over / under-represented in late-2026 trending lists
**Over-represented:** hidden/secret billionaire, hidden king, hidden identity; mafia/don/forced marriage; dragon-king/werewolf/Alpha fantasy + secret baby; regret/groveling/revenge comeback, especially mom/ex-wife/disowned daughter; forbidden dad/brother/brother-in-law. GASP Nov 2026: median new series 25–50 eps, revenge 48% of 2,907 Nov releases (1,405), underdog comeback 1,303, betrayal/cheating 1,087.
**Under-represented / gaps for Kilig differentiation:** sci-fi/mecha/cultivation beyond dragon/werewolf (only *Tempest* and *Defying the Heavens* in Top 10s); sports/underdog transformation (only *600-Lb Loser*); non-romance thriller/mystery (only *Love Is A Dangerous Game* and *American Sniper*); Christmas/seasonal (only 2 titles, despite December); comedy, historical, BL/GL (Dramadex notes BL dominates its ratings chart, 17 of top 20, yet excluded from its main list); live-action vs AI (ReelShort Nov 2026 releases were 97% AI-labelled; live-action standouts are scarcer and more distinctive).

**Caveats:** View counts are each platform's own / each tracker's measure and are **not comparable across apps**. Episode counts vary by source/date and by dubbed vs original versions; `n/l` means not listed on the cited public page checked 17 Dec 2026, not that the count does not exist.

---

## 9. Sources

- Audit: repo clone at `~/workspace/github-projects/veereel`, `apps/web/kilig/ARCHITECTURE.md`, `apps/web/kilig/README.md`, `apps/web/prisma/schema.prisma`; live fetches 17 Dec 2026 of https://www.veereel.tv/, https://www.veereel.tv/kilig, https://www.veereel.tv/robots.txt, https://www.veereel.tv/sitemap.xml
- MPA / AVIA, 26 Nov 2026: https://avia.org/micro-drama-revenue-reaches-us20-0-billion-in-2026-profit-margins-outside-china-remain-thin-media-partners-asia-report-finds/
- TopDrama market guide, updated 25 Oct 2026: https://topdrama.app/guides/short-drama-market-2026/
- VerticalDrama.tv: https://www.verticaldrama.tv/ ; https://www.verticaldrama.tv/tropes/ ; https://www.verticaldrama.tv/apps/
- Vertical Charts, MPA report, 7 Nov 2026: https://verticalcharts.com/mpa-micro-drama-economy-report-20-billion-profits-reelshort-dramabox-vertical-52/
- Streaming Lens: https://lens.streaming-radar.com/micro-drama-apps ; https://lens.streaming-radar.com/reelshort-revenue-2026
- Appark: https://appark.ai/en/blog/dramabox-vs-reelshort ; https://appark.ai/en/blog/best-vertical-drama-apps
- Vertical Observer: https://verticalobserver.com/guides/short-drama-app-rankings/ ; https://verticalobserver.com/companies/reelshort/
- ShortDramaRanking: https://shortdramaranking.com/en/guides/industry-overview
- Where-to-watch / no cross-app search, 25 Oct 2026: https://shortdramatop.com/best/where-to-watch-short-dramas.html
- Trope guides: https://shows.video/blog/revenge-ceo-mafia-werewolf-short-drama-tropes ; https://index.verticalclap.com/en/guide/ ; https://easereel.com/short-drama-genres
- Languages: https://tropelens.com/languages-dubbing-subtitles-short-drama-apps/
- Title sources: https://www.verticaldrama.tv/top/ ; https://dramascout.app/blog/top-10-vertical-short-dramas-chart-december-2026 ; http://havedrama.com/insights/charts-2026-w49 ; https://shortdramausa.com/best/top-10-short-dramas-this-week/ ; https://gasptv.com/research/2026-11/ ; https://lanternpop.com/top10/2026-11-09/ ; https://www.dramadex.com/blog/best-short-dramas ; https://www.startuphub.ai/ai-news/insights/2026/best-micro-dramas-2026

*No live changes were made. No catalogue was scraped and no paywalled / bot-protected source was bypassed.*
