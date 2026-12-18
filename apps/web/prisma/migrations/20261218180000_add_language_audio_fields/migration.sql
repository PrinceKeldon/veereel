-- Language & audio fields (Phase 2, Dec 2026) — per-title audio
-- languages, subtitle languages, and dubbed-vs-original audio type,
-- so Kilig can offer language-first browse and a dubbed/subtitled
-- filter. See PHASE2_LANGUAGE_BROWSE.md. All three columns are
-- nullable/empty-by-default: unknown stays unknown, never guessed.
--
-- How it reaches production: Vercel runs `prisma migrate deploy` in
-- the app's `prebuild` script (package.json) on every production
-- deploy, using DIRECT_URL/DATABASE_URL from the Vercel env — so this
-- migration applies automatically on the next deploy. Nothing in this
-- file needs a manual DB step.
--
-- Backfill (honest only, from evidence already in the DB):
-- 1. audio_languages from titles.language — the admin form defines
--    language as "what a viewer can actually watch this in", i.e.
--    the viewing/audio language. The legacy field is a free-text
--    string, so it is split on commas, trimmed, lowercased, and only
--    2-3 letter codes are kept. "CN" (a country code, not a language
--    code) is read as Chinese ("zh"): the one title carrying it,
--    "House Husband? Try Supreme Immortal (DUBBED)", is a Chinese
--    drama listed as "CN, EN". Known limit, stated in the report:
--    most titles were entered as "en" by default, so for older titles
--    audio_languages = ["en"] inherits that same unreliability —
--    it says "listed as English", not "verified English audio".
--    Expected result on the live catalogue: 135 titles get ["en"]
--    (134 "en" + the "CN, EN" one gets ["zh", "en"]), 1 gets ["hi"]
--    ("Shadi By Chance"), and every row gets a non-empty list.
-- 2. audio_type = 'dubbed' where the title name carries "(Dubbed)"
--    — the platform's own listing says so. Expected result: 5 titles
--    (Crowned in Love, Flash Marriage CEO Spoils Me a Lot, Forever
--    After, Never Again, House Husband? Try Supreme Immortal, The
--    Princess of His Heart). No title is marked 'original': nothing
--    in the DB evidences that.
-- 3. subtitle_languages is NOT backfilled — no subtitle evidence
--    exists anywhere in the DB or the import JSONs, so every title
--    stays empty (unknown) until an admin verifies it.
-- All three UPDATEs are idempotent: re-running them recomputes the
-- same values from the same source columns. (An admin edit made
-- after this migration would be overwritten by a re-run for
-- audio_languages/audio_type only if the admin also changed
-- language/name — the migration derives from those columns, so it
-- follows them; subtitle_languages is never touched here.)

-- CreateEnum
CREATE TYPE "AudioType" AS ENUM ('original', 'dubbed');

-- AlterTable
ALTER TABLE "titles" ADD COLUMN "audio_languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "titles" ADD COLUMN "subtitle_languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "titles" ADD COLUMN "audio_type" "AudioType";

-- Backfill 1: audio_languages from the legacy language string.
-- Split on commas, trim, lowercase; "cn" (country code as entered)
-- reads as Chinese "zh"; only 2-3 letter codes are kept, in the
-- order written, duplicates dropped.
UPDATE "titles"
SET "audio_languages" = (
  SELECT COALESCE(array_agg(code ORDER BY ord), ARRAY[]::TEXT[])
  FROM (
    SELECT DISTINCT ON (norm) norm AS code, ord
    FROM (
      SELECT
        CASE lower(btrim(part)) WHEN 'cn' THEN 'zh' ELSE lower(btrim(part)) END AS norm,
        ord
      FROM unnest(string_to_array("language", ',')) WITH ORDINALITY AS p(part, ord)
      WHERE btrim(part) ~ '^[A-Za-z]{2,3}$'
    ) codes
    ORDER BY norm, ord
  ) deduped
);

-- Backfill 2: audio_type = 'dubbed' where the platform's own
-- listing carries "(Dubbed)" in the title name. Case-insensitive;
-- matches "(DUBBED)" as listed live as well as "(Dubbed)".
UPDATE "titles"
SET "audio_type" = 'dubbed'
WHERE "name" ILIKE '%(dubbed)%';

-- Backfill 3: subtitle_languages — deliberately no UPDATE. No
-- subtitle evidence exists, so the column stays empty (unknown)
-- for every title until verified in the admin.
