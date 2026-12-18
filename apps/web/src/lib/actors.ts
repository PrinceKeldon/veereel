// Actor identity — the relational cast layer (Phase 2, Dec 2026).
//
// Title.castNames stays in place as the backfill source and safety
// net; this module is the single place that keeps castNames and the
// Actor/TitleActor join in sync. Every title write path goes through
// syncTitleCast(): admin create/update (lib/actions.ts), curator
// submissions (lib/curator-actions.ts) and platform submissions
// (lib/platform-actions.ts). Never write castNames without syncing
// the join, and never write the join without updating castNames.
//
// Rules:
//   - Names are normalised on write: trim + collapse internal
//     whitespace. Dedupe is case-insensitive, first occurrence wins
//     the billing position.
//   - One Actor per person: the slug is the identity key. An Actor
//     already on file keeps its name — a later title spelling the
//     same person differently does NOT rename them (renames and
//     alias-merges are human decisions; see PHASE2_ACTOR_MODEL.md).
//   - Slug collisions between genuinely different names get "-2",
//     "-3" suffixes, so no two people ever share a URL.
//   - No character names are invented: characterName is only ever
//     set when a caller passes one from a real source; syncTitleCast
//     leaves it null.

import type { PrismaClient } from "@/generated/prisma/client";

/** A Prisma client or a transaction client — both expose the same delegates. */
export type ActorStore = Pick<PrismaClient, "actor" | "titleActor" | "title">;

/** Trim + collapse internal whitespace; "" stays "" (caller filters it). */
export function normalizeActorName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Dedupe a cast list case-insensitively, preserving first-occurrence
 * order (the billing order as entered). Empty names are dropped.
 */
export function dedupeActorNames(castNames: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of castNames) {
    const name = normalizeActorName(raw);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * URL slug for an actor name: strip diacritics, lowercase, collapse
 * non-alphanumeric runs to "-". A name with no Latin characters at
 * all (e.g. CJK-only) falls back to a deterministic hash slug so it
 * still gets a stable, unique URL instead of an empty one.
 */
export function actorSlug(name: string): string {
  const base = normalizeActorName(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (base) return base;
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return `actor-${hash.toString(16)}`;
}

/**
 * Find the Actor for a name, creating it if needed. The slug is the
 * identity key: an existing Actor with the same slug and the same
 * name (case-insensitively) is reused as-is; a different name that
 * slugs identically gets a "-2"/"-3" slug instead of colliding.
 */
export async function findOrCreateActor(store: ActorStore, rawName: string) {
  const name = normalizeActorName(rawName);
  const baseSlug = actorSlug(name);
  let slug = baseSlug;
  let n = 2;
  for (;;) {
    const existing = await store.actor.findUnique({ where: { slug } });
    if (!existing) break;
    if (existing.name.toLowerCase() === name.toLowerCase()) return existing;
    slug = `${baseSlug}-${n}`;
    n += 1;
  }
  return store.actor.upsert({
    where: { slug },
    update: {},
    create: { name, slug },
  });
}

/**
 * Replace a title's cast links with exactly the given names, in
 * order, and return the canonical names (the Actor rows' names, in
 * the same order). Idempotent: repeated saves with the same list
 * produce the same rows — no orphans, no duplicates.
 */
export async function syncTitleActors(
  store: ActorStore,
  titleId: string,
  castNames: string[]
): Promise<string[]> {
  const names = dedupeActorNames(castNames);
  await store.titleActor.deleteMany({ where: { titleId } });
  const canonical: string[] = [];
  for (let i = 0; i < names.length; i++) {
    const actor = await findOrCreateActor(store, names[i]);
    await store.titleActor.create({
      data: { titleId, actorId: actor.id, position: i },
    });
    canonical.push(actor.name);
  }
  return canonical;
}

/**
 * Full cast sync for a title: rewrite the join, then set castNames to
 * the canonical Actor names so the two representations never drift.
 * Call after every title create/update that touches cast.
 */
export async function syncTitleCast(
  store: ActorStore,
  titleId: string,
  castNames: string[]
): Promise<string[]> {
  const canonical = await syncTitleActors(store, titleId, castNames);
  await store.title.update({ where: { id: titleId }, data: { castNames: canonical } });
  return canonical;
}

/** Public actor lookup by slug (case-insensitive, like /platform/[slug]). */
export async function getActorBySlug(prisma: PrismaClient, slug: string) {
  return prisma.actor.findFirst({
    where: { slug: { equals: slug, mode: "insensitive" } },
  });
}
