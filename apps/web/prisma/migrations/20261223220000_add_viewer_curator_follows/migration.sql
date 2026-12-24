-- My Kilig "Curators I follow" (Dec 2026) — a viewer can follow
-- real curators (ViewerCuratorFollow) and like one curator's pick
-- (ViewerCollectionItemLike). CollectionItemLike already exists
-- but is curator-scoped, so viewers need their own like table;
-- the like count a post shows is the sum of both tables.
--
-- Migration files only — this has NOT been applied to any
-- database. It applies automatically on the next production deploy
-- via the app's `prebuild` script (`prisma migrate deploy`).
--
-- HAND-FIX (same as 20261221190000_add_my_kilig): the schema says
-- plain String for every id, but production `curators.id` and
-- `collection_items.id` are UUID (as are every existing FK to
-- them: follows, collection_item_likes, ...), so `curator_id`
-- and `collection_item_id` below are UUID, not TEXT. `viewer_id`
-- stays TEXT — production `viewers.id` is TEXT, per the My Kilig
-- migration. Only this SQL is fixed; the schema is untouched.
--
-- CreateTable
CREATE TABLE "viewer_curator_follows" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "curator_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "viewer_curator_follows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viewer_collection_item_likes" (
    "id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "collection_item_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "viewer_collection_item_likes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "viewer_curator_follows_viewer_id_idx" ON "viewer_curator_follows"("viewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "viewer_curator_follows_viewer_id_curator_id_key" ON "viewer_curator_follows"("viewer_id", "curator_id");

-- CreateIndex
CREATE INDEX "viewer_curator_follows_curator_id_idx" ON "viewer_curator_follows"("curator_id");

-- CreateIndex
CREATE INDEX "viewer_collection_item_likes_viewer_id_idx" ON "viewer_collection_item_likes"("viewer_id");

-- CreateIndex
CREATE UNIQUE INDEX "viewer_collection_item_likes_viewer_id_collection_item_id_key" ON "viewer_collection_item_likes"("viewer_id", "collection_item_id");

-- CreateIndex
CREATE INDEX "viewer_collection_item_likes_collection_item_id_idx" ON "viewer_collection_item_likes"("collection_item_id");

-- AddForeignKey
ALTER TABLE "viewer_curator_follows" ADD CONSTRAINT "viewer_curator_follows_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_curator_follows" ADD CONSTRAINT "viewer_curator_follows_curator_id_fkey" FOREIGN KEY ("curator_id") REFERENCES "curators"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_collection_item_likes" ADD CONSTRAINT "viewer_collection_item_likes_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "viewers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viewer_collection_item_likes" ADD CONSTRAINT "viewer_collection_item_likes_collection_item_id_fkey" FOREIGN KEY ("collection_item_id") REFERENCES "collection_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
