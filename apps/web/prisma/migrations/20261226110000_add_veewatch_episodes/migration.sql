-- VeeWatch v1 M1 (Dec 2026) — playable episodes + true
-- continue-watching. Adds Episode (the unit the player plays:
-- videoObjectPath is the storage object path in the veewatch-media
-- bucket, never a public URL) and EpisodeProgress (one resume point
-- per viewer per episode). WatchState is untouched — it keeps
-- working as the diary's "which episode" pointer; EpisodeProgress
-- adds the "where in it".
--
-- HAND-FIX (same as 20261221190000_add_my_kilig and
-- 20261223220000_add_viewer_curator_follows): the schema says plain
-- String for every id, but production `titles.id` is UUID, so
-- `title_id` below is UUID, not TEXT. `viewer_id` stays TEXT —
-- production `viewers.id` is TEXT, per the My Kilig migration.
-- `episodes.id` / `episode_id` are TEXT (new tables, uuid() default
-- generates the string form). Only this SQL is fixed; the schema
-- is untouched.
--
-- APPLIED to production (Flowcast) on 26 Dec 2026 via SQL through
-- the repo's supa_query.py path, and recorded in _prisma_migrations
-- with this file's sha256 checksum, so `prisma migrate deploy` on
-- the next production deploy sees it as already applied and skips
-- it. Do NOT re-apply by hand.
--
-- CreateEnum
CREATE TYPE "EpisodeKind" AS ENUM ('EPISODE', 'TRAILER');

-- CreateEnum
CREATE TYPE "EpisodeStatus" AS ENUM ('PUBLISHED', 'DRAFT');

-- CreateTable
CREATE TABLE "episodes" (
    "id" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "title_id" UUID,
    "episode_number" INTEGER NOT NULL,
    "kind" "EpisodeKind" NOT NULL DEFAULT 'EPISODE',
    "title" TEXT NOT NULL,
    "cover_path" TEXT,
    "video_object_path" TEXT NOT NULL,
    "duration_seconds" INTEGER NOT NULL,
    "status" "EpisodeStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "episodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "episode_progress" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "episode_id" TEXT NOT NULL,
    "position_seconds" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "episode_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "episodes_series_episode_number_kind_key" ON "episodes"("series", "episode_number", "kind");

-- CreateIndex
CREATE INDEX "episodes_title_id_idx" ON "episodes"("title_id");

-- CreateIndex
CREATE INDEX "episodes_series_idx" ON "episodes"("series");

-- CreateIndex
CREATE UNIQUE INDEX "episode_progress_viewer_id_episode_id_key" ON "episode_progress"("viewer_id", "episode_id");

-- CreateIndex
CREATE INDEX "episode_progress_viewer_id_idx" ON "episode_progress"("viewer_id");

-- CreateIndex
CREATE INDEX "episode_progress_episode_id_idx" ON "episode_progress"("episode_id");

-- AddForeignKey
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "episode_progress" ADD CONSTRAINT "episode_progress_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "episode_progress" ADD CONSTRAINT "episode_progress_episode_id_fkey" FOREIGN KEY ("episode_id") REFERENCES "episodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
