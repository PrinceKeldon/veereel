-- Cost to finish (Phase 2, Dec 2026) — per-title free episodes,
-- first locked episode and cheapest verified cost to finish. All
-- nullable: unknown stays blank, never guessed. No backfill — no cost
-- figure exists anywhere in the DB today, and inventing one would be
-- worse than none. Values are entered manually in the admin from
-- official platform pages; see PHASE2_COST_TO_FINISH.md for the first
-- four verified titles and the upkeep cadence.
--
-- How it reaches production: Vercel runs `prisma migrate deploy` in
-- the app's `prebuild` script (package.json) on every production
-- deploy, using DIRECT_URL/DATABASE_URL from the Vercel env — so this
-- migration applies automatically on the next deploy. Nothing in this
-- file needs a manual DB step.
ALTER TABLE "titles" ADD COLUMN "free_episode_count" INTEGER;
ALTER TABLE "titles" ADD COLUMN "first_locked_episode" INTEGER;
ALTER TABLE "titles" ADD COLUMN "cost_to_finish_cents" INTEGER;
ALTER TABLE "titles" ADD COLUMN "cost_currency" TEXT;
ALTER TABLE "titles" ADD COLUMN "cost_note" TEXT;
ALTER TABLE "titles" ADD COLUMN "cost_last_verified_at" TIMESTAMPTZ;
