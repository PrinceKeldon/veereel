-- My Kilig (Phase 1, Dec 2026) — the viewer's personal space:
-- diary (WatchState) + shelves (ViewerShelf/ViewerShelfItem) +
-- follows (TitleFollow), accounts from day one via magic link
-- (MagicLinkToken, mirroring PasswordResetToken's single-use /
-- expiring / sha256-stored pattern) and long-lived per-device
-- sessions (ViewerSession — one row per login, persistent until
-- the viewer explicitly logs out; see schema.prisma's comments).
-- Viewer is deliberately a NEW model, separate from User
-- (curators/platforms/writers).
--
-- Generated with `prisma migrate diff --from-schema <main schema>
-- --to-schema prisma/schema.prisma` (no live DB was available for
-- a shadow-database diff, so the diff is between the two schema
-- files). Migration files only — this has NOT been applied to any
-- database. It applies automatically on the next production deploy
-- via the app's `prebuild` script (`prisma migrate deploy`).
--
-- HAND-FIX 21 Dec 2026: the diff generated `title_id TEXT`, but
-- production `titles.id` is UUID (as are every existing title_id
-- FK: availability, collection_items, title_actors, ...), so the
-- first deploy failed on the watch_states_title_id FK (42804).
-- The three title_id columns below are corrected to UUID. The
-- schema still says plain String (no @db.Uuid anywhere in this
-- repo — same as Availability.titleId, which is String in schema
-- and UUID in production and works fine); only this SQL is fixed.
-- The half-applied first attempt (tables + enum, no FKs, 0 rows)
-- was dropped from production before this fix, so the corrected
-- migration applies cleanly from scratch.
--
-- CreateEnum
CREATE TYPE "WatchStatus" AS ENUM ('QUEUED', 'WATCHING', 'FINISHED', 'DROPPED');

-- CreateTable
CREATE TABLE "viewers" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "email_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viewers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "magic_link_tokens" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "magic_link_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viewer_sessions" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "viewer_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watch_states" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "title_id" UUID NOT NULL,
    "status" "WatchStatus" NOT NULL DEFAULT 'QUEUED',
    "current_episode" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watch_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "title_follows" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "title_id" UUID NOT NULL,
    "notify_email" BOOLEAN NOT NULL DEFAULT false,
    "episode_count_at_follow" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "title_follows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viewer_shelves" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "share_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viewer_shelves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viewer_shelf_items" (
    "id" TEXT NOT NULL,
    "shelf_id" TEXT NOT NULL,
    "title_id" UUID NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "viewer_shelf_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "viewers_email_key" ON "viewers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "magic_link_tokens_token_hash_key" ON "magic_link_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "magic_link_tokens_viewer_id_idx" ON "magic_link_tokens"("viewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "viewer_sessions_token_hash_key" ON "viewer_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "viewer_sessions_viewer_id_idx" ON "viewer_sessions"("viewer_id");

-- CreateIndex
CREATE INDEX "watch_states_viewer_id_idx" ON "watch_states"("viewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "watch_states_viewer_id_title_id_key" ON "watch_states"("viewer_id", "title_id");

-- CreateIndex
CREATE INDEX "title_follows_viewer_id_idx" ON "title_follows"("viewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "title_follows_viewer_id_title_id_key" ON "title_follows"("viewer_id", "title_id");

-- CreateIndex
CREATE UNIQUE INDEX "viewer_shelves_share_token_key" ON "viewer_shelves"("share_token");

-- CreateIndex
CREATE INDEX "viewer_shelves_viewer_id_idx" ON "viewer_shelves"("viewer_id");

-- CreateIndex
CREATE INDEX "viewer_shelf_items_title_id_idx" ON "viewer_shelf_items"("title_id");

-- CreateIndex
CREATE UNIQUE INDEX "viewer_shelf_items_shelf_id_title_id_key" ON "viewer_shelf_items"("shelf_id", "title_id");

-- AddForeignKey
ALTER TABLE "magic_link_tokens" ADD CONSTRAINT "magic_link_tokens_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_sessions" ADD CONSTRAINT "viewer_sessions_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_states" ADD CONSTRAINT "watch_states_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_states" ADD CONSTRAINT "watch_states_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_follows" ADD CONSTRAINT "title_follows_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "title_follows" ADD CONSTRAINT "title_follows_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_shelves" ADD CONSTRAINT "viewer_shelves_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_shelf_items" ADD CONSTRAINT "viewer_shelf_items_shelf_id_fkey" FOREIGN KEY ("shelf_id") REFERENCES "viewer_shelves"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_shelf_items" ADD CONSTRAINT "viewer_shelf_items_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "titles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

