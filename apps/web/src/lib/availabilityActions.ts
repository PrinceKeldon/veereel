"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { canonicalPlatformName } from "@/lib/platforms";

/**
 * Returns all unique platform names that have been used in Availability
 * records, sorted alphabetically. Used for autocomplete/suggestions in
 * the availability form so admins don't have to retype platform names
 * they've already entered. Names are canonicalised (see
 * lib/platforms.ts) so a casing split doesn't surface as two
 * suggestions for the same platform.
 */
export async function getKnownPlatforms(): Promise<string[]> {
  await requireAdmin();

  const availabilities = await prisma.availability.findMany({
    distinct: ["platform"],
    select: { platform: true },
    orderBy: { platform: "asc" },
  });

  return [...new Set(availabilities.map((a) => canonicalPlatformName(a.platform)).filter(Boolean))].sort();
}
