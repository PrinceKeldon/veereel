import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// Base taxonomy — this is a real, useful starting vocabulary (not
// mock/placeholder content), so it stays seeded even after the
// fictional example titles were removed. New tags beyond this list
// get auto-registered as admins tag real titles — see
// normalizeAndRegisterTags() in lib/actions.ts.
const TAG_DEFINITIONS: Array<{ category: "trope" | "mood" | "cast_type" | "monetization_type"; value: string; label: string }> = [
  { category: "trope", value: "revenge", label: "Revenge" },
  { category: "trope", value: "billionaire", label: "Billionaire" },
  { category: "trope", value: "fake_marriage", label: "Fake Marriage" },
  { category: "trope", value: "secret_identity", label: "Secret Identity" },
  { category: "trope", value: "second_chance_love", label: "Second Chance Love" },
  { category: "trope", value: "love_triangle", label: "Love Triangle" },
  { category: "trope", value: "mafia", label: "Mafia / Crime Family" },
  { category: "trope", value: "diaspora_homecoming", label: "Diaspora Homecoming" },
  { category: "trope", value: "enemies_to_lovers", label: "Enemies to Lovers" },
  { category: "trope", value: "secret_baby", label: "Secret Baby" },
  { category: "trope", value: "forbidden_love", label: "Forbidden Love" },
  { category: "trope", value: "artist_muse", label: "Artist / Muse" },

  { category: "mood", value: "slow_burn", label: "Slow Burn" },
  { category: "mood", value: "high_drama", label: "High Drama" },
  { category: "mood", value: "comedic", label: "Comedic" },
  { category: "mood", value: "heartwarming", label: "Heartwarming" },
  { category: "mood", value: "dark_gritty", label: "Dark & Gritty" },
  { category: "mood", value: "feel_good", label: "Feel Good" },
  { category: "mood", value: "longing", label: "Longing" },
  { category: "mood", value: "butterflies", label: "Butterflies" },
  { category: "mood", value: "heartbreak", label: "Heartbreak" },
  { category: "mood", value: "guilty_pleasure", label: "Guilty Pleasure" },
  { category: "mood", value: "melancholic", label: "Melancholic" },

  { category: "cast_type", value: "unknown_cast", label: "Unknown Cast" },
  { category: "cast_type", value: "influencer_lead", label: "Influencer Lead" },
  { category: "cast_type", value: "established_actor", label: "Established Actor" },

  { category: "monetization_type", value: "free", label: "Free" },
  { category: "monetization_type", value: "pay_per_unlock", label: "Pay Per Unlock" },
  { category: "monetization_type", value: "subscription", label: "Subscription" },
];

// VeeWatch v1 (M1, Dec 2026) — Kipenzi, Inc. episodes. Fixed ids
// match the rows seeded in production on 26 Dec 2026, so a fresh
// `db seed` reproduces them exactly (upsert: re-seeding is a no-op
// unless a title/duration was corrected). Durations are the measured
// ffprobe values, rounded to whole seconds. videoObjectPath is the
// object path in the veewatch-media bucket, never a public URL.
const KIPENZI_TITLE_ID = "238a577b-48fc-463c-b850-3104da59932c";
const KIPENZI_EPISODES = [
  { id: "8deb79c7-a758-4811-96c7-183848d9df60", episodeNumber: 1, kind: "EPISODE" as const, title: "The 9-Second Bride", coverPath: "kipenzi/covers/ep1.jpg", videoObjectPath: "kipenzi/ep1.mp4", durationSeconds: 101 },
  { id: "b1ae7250-eb92-4c6b-a315-286dbc2e68ff", episodeNumber: 2, kind: "EPISODE" as const, title: "Kanairo Streets — Not for the weak", coverPath: "kipenzi/covers/ep2.jpg", videoObjectPath: "kipenzi/ep2.mp4", durationSeconds: 76 },
  { id: "540b71ad-1def-46ec-9710-a006cd4cd2ac", episodeNumber: 3, kind: "EPISODE" as const, title: "The Past Comes Calling", coverPath: "kipenzi/covers/ep3.jpg", videoObjectPath: "kipenzi/ep3.mp4", durationSeconds: 106 },
  { id: "1bc26b2e-f140-4c3a-8ab1-108cf5c4c23b", episodeNumber: 4, kind: "EPISODE" as const, title: "The Dossier Arrives", coverPath: "kipenzi/covers/ep4.jpg", videoObjectPath: "kipenzi/ep4.mp4", durationSeconds: 117 },
  { id: "ecc40996-735a-4807-95ae-1fb87b076d97", episodeNumber: 0, kind: "TRAILER" as const, title: "Kipenzi, Inc. — Trailer", coverPath: null, videoObjectPath: "kipenzi/trailer.mp4", durationSeconds: 15 },
];

async function main() {
  console.log("Seeding tag definitions...");
  for (const tag of TAG_DEFINITIONS) {
    await prisma.tagDefinition.upsert({
      where: { category_value: { category: tag.category, value: tag.value } },
      update: {},
      create: tag,
    });
  }
  console.log(`Seeded ${TAG_DEFINITIONS.length} tag definitions. No mock titles seeded — add real ones via /admin.`);

  console.log("Seeding Kipenzi, Inc. episodes...");
  for (const ep of KIPENZI_EPISODES) {
    await prisma.episode.upsert({
      where: { id: ep.id },
      update: {
        series: "Kipenzi, Inc.",
        titleId: KIPENZI_TITLE_ID,
        episodeNumber: ep.episodeNumber,
        kind: ep.kind,
        title: ep.title,
        coverPath: ep.coverPath,
        videoObjectPath: ep.videoObjectPath,
        durationSeconds: ep.durationSeconds,
        status: "PUBLISHED",
      },
      create: {
        id: ep.id,
        series: "Kipenzi, Inc.",
        titleId: KIPENZI_TITLE_ID,
        episodeNumber: ep.episodeNumber,
        kind: ep.kind,
        title: ep.title,
        coverPath: ep.coverPath,
        videoObjectPath: ep.videoObjectPath,
        durationSeconds: ep.durationSeconds,
        status: "PUBLISHED",
      },
    });
  }
  console.log(`Seeded ${KIPENZI_EPISODES.length} Kipenzi episodes.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
