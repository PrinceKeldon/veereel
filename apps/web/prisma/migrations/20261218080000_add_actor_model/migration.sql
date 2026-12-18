-- Actor model (Phase 2, Dec 2026) — replaces the plain-string
-- Title.castNames list with a real identity per actor, so "more from
-- this actor" and /actor/[slug] filmographies are possible.
--
-- castNames is KEPT (see schema.prisma) — this migration only ADDS
-- tables and backfills them from the names already in cast_names.
-- No cast name is invented here: every Actor row comes from a name
-- already stored on a title.
--
-- How it reaches production: Vercel runs `prisma migrate deploy` in
-- the app's `prebuild` script (package.json) on every production
-- deploy, using DIRECT_URL/DATABASE_URL from the Vercel env — so
-- this migration (tables + backfill below) applies automatically on
-- the next deploy. Nothing in this file needs a manual DB step.

-- CreateTable
CREATE TABLE "actors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "actors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "title_actors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "character_name" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "title_actors_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "title_actors_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "title_actors_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "actors" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "actors_slug_key" ON "actors"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "title_actors_title_id_actor_id_key" ON "title_actors"("title_id", "actor_id");

-- CreateIndex
CREATE INDEX "title_actors_title_id_idx" ON "title_actors"("title_id");

-- CreateIndex
CREATE INDEX "title_actors_actor_id_idx" ON "title_actors"("actor_id");

-- Backfill: one Actor per distinct normalised cast name already in
-- titles.cast_names (published AND drafts — the actor page itself
-- only ever shows published titles), and one TitleActor link per
-- (title, actor) in cast_names order (first occurrence wins if a
-- title lists the same actor twice).
--
-- Canonical name = the most frequent trimmed form of the name
-- (ties break alphabetically — deterministic). Names are grouped
-- case-insensitively, so "Jane Doe" and "jane doe" become one Actor.
-- Slug = lowercased name with non-alphanumeric runs collapsed to
-- "-". Two different names that slug identically get "-2", "-3"
-- suffixes in lower_name order. Names with no Latin characters at
-- all (slug would be empty) fall back to "actor-<md5 prefix>".
-- Known limit, documented in PHASE2_ACTOR_MODEL.md: the SQL slug
-- degrades non-ASCII letters to "-" instead of stripping diacritics
-- (no unaccent extension is assumed); the app-level slugifier in
-- lib/actors.ts strips diacritics properly for names written after
-- this migration, so this only affects backfilled non-ASCII names.
-- Idempotent: both INSERTs use ON CONFLICT DO NOTHING, so a manual
-- re-run is a no-op rather than a duplicate.
WITH raw_names AS (
  SELECT t."id" AS title_id, c.name AS raw_name, c.ord AS position
  FROM "titles" t
  CROSS JOIN LATERAL unnest(t."cast_names") WITH ORDINALITY AS c(name, ord)
  WHERE btrim(c.name) <> ''
),
norm_names AS (
  SELECT title_id,
         regexp_replace(btrim(raw_name), '\s+', ' ', 'g') AS name,
         lower(regexp_replace(btrim(raw_name), '\s+', ' ', 'g')) AS lower_name,
         position
  FROM raw_names
),
ranked AS (
  SELECT lower_name, name,
         count(*) AS cnt,
         btrim(regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'), '-') AS base_slug
  FROM norm_names
  GROUP BY lower_name, name
),
picked AS (
  SELECT DISTINCT ON (lower_name) lower_name, name AS canonical_name, base_slug
  FROM ranked
  ORDER BY lower_name, cnt DESC, name
),
numbered AS (
  SELECT lower_name, canonical_name, base_slug,
         row_number() OVER (PARTITION BY NULLIF(base_slug, '') ORDER BY lower_name) AS rn
  FROM picked
),
canonical AS (
  SELECT lower_name, canonical_name,
         CASE
           WHEN base_slug = '' THEN 'actor-' || substr(md5(lower_name), 1, 8)
           WHEN rn = 1 THEN base_slug
           ELSE base_slug || '-' || rn
         END AS slug
  FROM numbered
)
INSERT INTO "actors" ("id", "name", "slug", "created_at", "updated_at")
SELECT gen_random_uuid(), canonical_name, slug, now(), now()
FROM canonical
ON CONFLICT ("slug") DO NOTHING;

-- NOTE: the WITH block is repeated in the second INSERT — CTEs are
-- scoped to a single statement, so the link insert recomputes the
-- same canonical mapping (deterministically) rather than reusing the
-- first statement's CTEs.
WITH raw_names AS (
  SELECT t."id" AS title_id, c.name AS raw_name, c.ord AS position
  FROM "titles" t
  CROSS JOIN LATERAL unnest(t."cast_names") WITH ORDINALITY AS c(name, ord)
  WHERE btrim(c.name) <> ''
),
norm_names AS (
  SELECT title_id,
         regexp_replace(btrim(raw_name), '\s+', ' ', 'g') AS name,
         lower(regexp_replace(btrim(raw_name), '\s+', ' ', 'g')) AS lower_name,
         position
  FROM raw_names
),
ranked AS (
  SELECT lower_name, name,
         count(*) AS cnt,
         btrim(regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'), '-') AS base_slug
  FROM norm_names
  GROUP BY lower_name, name
),
picked AS (
  SELECT DISTINCT ON (lower_name) lower_name, name AS canonical_name, base_slug
  FROM ranked
  ORDER BY lower_name, cnt DESC, name
),
numbered AS (
  SELECT lower_name, canonical_name, base_slug,
         row_number() OVER (PARTITION BY NULLIF(base_slug, '') ORDER BY lower_name) AS rn
  FROM picked
),
canonical AS (
  SELECT lower_name, canonical_name,
         CASE
           WHEN base_slug = '' THEN 'actor-' || substr(md5(lower_name), 1, 8)
           WHEN rn = 1 THEN base_slug
           ELSE base_slug || '-' || rn
         END AS slug
  FROM numbered
)
INSERT INTO "title_actors" ("id", "title_id", "actor_id", "position", "created_at")
SELECT gen_random_uuid(), n.title_id, a."id", min(n.position), now()
FROM norm_names n
JOIN canonical c ON c.lower_name = n.lower_name
JOIN "actors" a ON a."slug" = c.slug
GROUP BY n.title_id, a."id"
ON CONFLICT ("title_id", "actor_id") DO NOTHING;
