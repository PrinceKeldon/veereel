import { prisma } from "@/lib/prisma";
import { computeMatchScore } from "@/lib/matching";
import type { Title, InteractionAction } from "@/generated/prisma/client";

/**
 * Light personalisation — no accounts, no new storage, no third-party
 * trackers. It reads only what the site already logs for the visitor's
 * own anonymous session (see lib/session.ts: the `kilig_session_id`
 * cookie, 1 year, this device only) and turns it into a "Picked for
 * you" rail on the landing page.
 *
 * Signals, weighted so a deliberate like counts more than a passing
 * view — only titles this visitor actually interacted with count, and
 * the rail says which title each recommendation is based on:
 *
 *   reacted    (emoji tap on a title page — the "like")   weight 3
 *   saved      (save to a collection)                     weight 3
 *   clicked_out (tapped Watch on, left for a platform)    weight 2
 *   viewed_detail (opened a title page)                   weight 1
 *
 * NOTE: `saved` is in the weight table for when a save action is
 * actually written — today nothing writes a UserInteraction row with
 * action "saved" (saving goes through curator collections), so in
 * practice the rail is driven by reacted / clicked_out / viewed_detail.
 * hook_vote is deliberately NOT a signal: a Skip Meter vote is a
 * community data point, not a taste statement.
 *
 * Gating (no fake personalisation): the rail only appears when the
 * visitor has at least one strong signal (reacted / saved /
 * clicked_out) or at least 3 distinct viewed titles. A new visitor, or
 * someone who opened a single title once, sees the normal rails
 * unchanged — getPersonalisedRecommendations() returns [] and the rail
 * renders nothing.
 *
 * Scoring: for each seed title the visitor engaged with, candidates
 * are scored with matching.ts's tag similarity (tropes/moods/pacing)
 * plus small bonuses for a shared actor, the same language, and the
 * same audio type (original/dubbed) — all from data already on the
 * titles, nothing invented. The displayed matchScore is the unweighted
 * similarity (0–100, comparable to the title page's similar-titles
 * scores); the seed weight only decides ranking.
 */

export const PERSONALISATION_ACTION_WEIGHTS: Partial<Record<InteractionAction, number>> = {
  reacted: 3,
  saved: 3,
  clicked_out: 2,
  viewed_detail: 1,
};

const PERSONALISATION_ACTIONS = Object.keys(
  PERSONALISATION_ACTION_WEIGHTS
) as InteractionAction[];

// A seed needs a strong signal, or the visitor needs this many
// distinct viewed titles, before the rail shows at all.
const MIN_STRONG_SEED_WEIGHT = 2;
const MIN_VIEWED_TITLES_WITHOUT_STRONG_SIGNAL = 3;
const MAX_SEEDS = 5;

// Bonus caps, in match-score points (on top of computeMatchScore's
// 0–100). Small on purpose: tropes/moods stay the main signal, cast
// and language only break ties between otherwise similar titles.
const ACTOR_BONUS_MAX = 15;
const SAME_LANGUAGE_BONUS = 5;
const SAME_AUDIO_TYPE_BONUS = 5;

type SeedCandidate = Pick<
  Title,
  "id" | "name" | "tropeTags" | "moodTags" | "pacing" | "language" | "audioType"
> & { actorNames: string[] };

export interface PersonalisedRecommendation {
  title: Title;
  /** Unweighted similarity to the seed title, 0–100. */
  matchScore: number;
  seedTitle: string;
  /** "reacted to" / "saved" / "started watching" / "viewed" — the verb for the rail note. */
  seedVerb: string;
  /** Short per-card reason, e.g. `Like "Agent of Shadows": revenge, secret identity`. */
  matchedOn: string;
}

function jaccard(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  let intersection = 0;
  for (const item of setB) if (setA.has(item)) intersection++;
  return intersection / union.size;
}

function humanizeTagValue(value: string): string {
  return value
    .split("_")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Pure similarity between a seed and a candidate — the part that is
 * unit-testable without a database (see the scratch test run for this
 * feature; production calls it from getPersonalisedRecommendations).
 */
export function scoreAgainstSeed(
  seed: SeedCandidate,
  candidate: SeedCandidate
): {
  score: number;
  sharedTropes: string[];
  sharedMoods: string[];
  sharedActors: string[];
  sameLanguage: boolean;
} {
  const { score, matchedOn } = computeMatchScore(seed, candidate);
  const actorOverlap = jaccard(seed.actorNames, candidate.actorNames);
  const sharedActors = seed.actorNames.filter((a) => candidate.actorNames.includes(a));
  const sameLanguage = seed.language === candidate.language;
  const sameAudioType =
    seed.audioType != null && candidate.audioType != null && seed.audioType === candidate.audioType;

  // Language/audio are tie-breakers only: a title with zero trope,
  // mood or cast overlap scores 0 even if it shares a language, so a
  // merely "also in English" title can never surface as a
  // recommendation with a meaningless "because you liked X" reason.
  if (score === 0 && actorOverlap === 0) {
    return { score: 0, sharedTropes: matchedOn.sharedTropes, sharedMoods: matchedOn.sharedMoods, sharedActors, sameLanguage };
  }

  const total = Math.min(
    100,
    score +
      Math.round(actorOverlap * ACTOR_BONUS_MAX) +
      (sameLanguage ? SAME_LANGUAGE_BONUS : 0) +
      (sameAudioType ? SAME_AUDIO_TYPE_BONUS : 0)
  );

  return {
    score: total,
    sharedTropes: matchedOn.sharedTropes,
    sharedMoods: matchedOn.sharedMoods,
    sharedActors,
    sameLanguage,
  };
}

function seedVerbFor(action: InteractionAction): string {
  switch (action) {
    case "reacted":
      return "reacted to";
    case "saved":
      return "saved";
    case "clicked_out":
      return "started watching";
    default:
      return "viewed";
  }
}

function buildMatchedOn(
  seedTitle: string,
  seedVerb: string,
  sharedTropes: string[],
  sharedMoods: string[],
  sharedActors: string[]
): string {
  const bits = [
    ...sharedTropes.slice(0, 2).map(humanizeTagValue),
    ...sharedMoods.slice(0, 1).map(humanizeTagValue),
    ...sharedActors.slice(0, 1),
  ].slice(0, 3);
  return bits.length > 0
    ? `Like “${seedTitle}”: ${bits.join(", ")}`
    : `Because you ${seedVerb} “${seedTitle}”`;
}

export async function getPersonalisedRecommendations(
  sessionId: string | null,
  limit = 8
): Promise<PersonalisedRecommendation[]> {
  if (!sessionId) return [];

  // This visitor's own interaction history, strongest first.
  const rows = await prisma.userInteraction.findMany({
    where: { sessionId, action: { in: PERSONALISATION_ACTIONS } },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: { titleId: true, action: true, createdAt: true },
  });
  if (rows.length === 0) return [];

  // One entry per title: its strongest action wins, recency breaks ties.
  const perTitle = new Map<string, { weight: number; action: InteractionAction; at: Date }>();
  for (const row of rows) {
    const weight = PERSONALISATION_ACTION_WEIGHTS[row.action] ?? 0;
    const existing = perTitle.get(row.titleId);
    if (!existing || weight > existing.weight) {
      perTitle.set(row.titleId, { weight, action: row.action, at: row.createdAt });
    }
  }

  const seeds = [...perTitle.entries()]
    .map(([titleId, info]) => ({ titleId, ...info }))
    .sort((a, b) => b.weight - a.weight || b.at.getTime() - a.at.getTime())
    .slice(0, MAX_SEEDS);

  // Honesty gate: no rail off a single passing view.
  const strongest = seeds[0]?.weight ?? 0;
  if (strongest < MIN_STRONG_SEED_WEIGHT && perTitle.size < MIN_VIEWED_TITLES_WITHOUT_STRONG_SIGNAL) {
    return [];
  }

  const interactedIds = [...perTitle.keys()];
  const seedTitles = await prisma.title.findMany({
    where: { id: { in: seeds.map((s) => s.titleId) }, isPublished: true, curatorDraft: false },
    include: { actors: { include: { actor: true } } },
  });
  const seedById = new Map(
    seedTitles.map((t) => [
      t.id,
      {
        ...t,
        actorNames: t.actors.map((ta) => ta.actor.name),
      },
    ])
  );

  const candidates = await prisma.title.findMany({
    where: { id: { notIn: interactedIds }, isPublished: true, curatorDraft: false },
    include: { actors: { include: { actor: true } } },
  });

  const scored: { rec: PersonalisedRecommendation; ranked: number }[] = [];
  for (const candidate of candidates) {
    const cand: SeedCandidate = {
      ...candidate,
      actorNames: candidate.actors.map((ta) => ta.actor.name),
    };
    let best: { rec: PersonalisedRecommendation; ranked: number } | null = null;
    for (const seed of seeds) {
      const seedTitle = seedById.get(seed.titleId);
      if (!seedTitle) continue; // seed was a draft/unpublished title — skip, don't invent
      const { score, sharedTropes, sharedMoods, sharedActors } = scoreAgainstSeed(seedTitle, cand);
      if (score <= 0) continue;
      const verb = seedVerbFor(seed.action);
      const ranked = score * seed.weight;
      if (!best || ranked > best.ranked) {
        best = {
          rec: {
            title: candidate,
            matchScore: score,
            seedTitle: seedTitle.name,
            seedVerb: verb,
            matchedOn: buildMatchedOn(seedTitle.name, verb, sharedTropes, sharedMoods, sharedActors),
          },
          ranked,
        };
      }
    }
    if (best) scored.push(best);
  }

  scored.sort((a, b) => b.ranked - a.ranked || b.rec.matchScore - a.rec.matchScore);
  return scored.slice(0, limit).map((s) => s.rec);
}

/**
 * What this session has actually done, for the privacy note on the
 * landing page ("You reacted to N titles, viewed M") — counts of
 * distinct titles, never the titles themselves.
 */
export async function getSessionActivitySummary(
  sessionId: string | null
): Promise<{ likedTitles: number; viewedTitles: number } | null> {
  if (!sessionId) return null;
  const rows = await prisma.userInteraction.findMany({
    where: { sessionId, action: { in: PERSONALISATION_ACTIONS } },
    select: { titleId: true, action: true },
  });
  if (rows.length === 0) return null;
  const liked = new Set<string>();
  const viewed = new Set<string>();
  for (const row of rows) {
    if (row.action === "reacted" || row.action === "saved") liked.add(row.titleId);
    if (row.action === "viewed_detail") viewed.add(row.titleId);
  }
  return { likedTitles: liked.size, viewedTitles: viewed.size };
}
