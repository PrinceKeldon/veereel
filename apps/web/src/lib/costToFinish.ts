// Cost to finish (Phase 2, Dec 2026) — pure helpers shared by the
// title page, its metadata and the admin forms. Nothing here touches
// the database and nothing here guesses: every figure comes from a
// Title row an admin filled in from an official platform page, or
// from an Availability row already in the DB. Unknown stays blank.
//
// The two cost sources are deliberately separate:
//  - Title.freeEpisodeCount / firstLockedEpisode / costToFinishCents:
//    manually verified per title (it changes — promotions move the
//    free-episode count and coin/pack prices change), with costNote
//    naming the platform and pack/price the figure is based on and
//    costLastVerifiedAt saying when it was checked.
//  - Availability.priceModel / priceAmountCents: the cheapest route
//    among the title's own rows, derived at render time (never
//    stored), so it follows whatever the DB actually has. A
//    cost-to-finish figure is NEVER auto-derived from a single
//    per-episode price here — that arithmetic lives in costNote, where
//    the assumption is stated in words next to the number.

export interface CostFields {
  freeEpisodeCount: number | null;
  firstLockedEpisode: number | null;
  costToFinishCents: number | null;
  costCurrency: string | null;
  costNote: string | null;
  costLastVerifiedAt: Date | null;
  episodeCount: number | null;
}

/** True when at least one manually verified cost field is set. */
export function hasCostData(cost: CostFields): boolean {
  return (
    cost.freeEpisodeCount != null ||
    cost.firstLockedEpisode != null ||
    cost.costToFinishCents != null
  );
}

/**
 * True only when the free-episode count covers the whole series —
 * i.e. the title is free to finish. Needs a known episodeCount;
 * without one there is no honest "free to finish" claim.
 */
export function isFreeToFinish(cost: CostFields): boolean {
  return (
    cost.episodeCount != null &&
    cost.freeEpisodeCount != null &&
    cost.freeEpisodeCount >= cost.episodeCount
  );
}

/** "$26.35" — falls back to a plain "26.35 USD" for unknown codes. */
export function formatCost(cents: number, currency: string | null): string {
  const code = (currency ?? "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${code}`;
  }
}

/** "18 Dec 2026" — the date a cost figure was last checked. */
export function formatVerifiedDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * One-line cost summary for page metadata ("11 free episodes, about
 * $26.35 to finish"). Null when there is nothing honest to say.
 */
export function costSummaryForMetadata(cost: CostFields): string | null {
  const parts: string[] = [];
  if (isFreeToFinish(cost)) {
    parts.push("free to finish");
  } else {
    if (cost.freeEpisodeCount != null) {
      parts.push(`${cost.freeEpisodeCount} free episode${cost.freeEpisodeCount === 1 ? "" : "s"}`);
    }
    if (cost.costToFinishCents != null) {
      parts.push(`about ${formatCost(cost.costToFinishCents, cost.costCurrency)} to finish`);
    }
  }
  return parts.length > 0 ? parts.join(", ") : null;
}

// ---- Cheapest route, derived from the title's Availability rows ----

export interface AvailabilityCostRow {
  platform: string;
  priceModel: "free" | "pay_per_unlock" | "subscription" | "ad_supported" | null;
  priceAmountCents: number | null;
  currency: string;
}

export type CheapestRoute =
  | { kind: "free"; platform: string }
  | { kind: "ad_supported"; platform: string }
  | { kind: "pay_per_unlock"; platform: string; priceAmountCents: number; currency: string }
  | { kind: "subscription"; platform: string };

/**
 * The cheapest way in among the title's own Availability rows —
 * caller passes only active rows. Ranked free > free-with-ads >
 * cheapest pay-per-unlock > subscription, and only from rows that
 * actually carry the price data (a pay_per_unlock row with no
 * priceAmountCents can't be ranked, so it is skipped, not assumed).
 * Null when no row says anything about price.
 */
export function cheapestAvailability(rows: AvailabilityCostRow[]): CheapestRoute | null {
  const free = rows.find((r) => r.priceModel === "free");
  if (free) return { kind: "free", platform: free.platform };

  const adSupported = rows.find((r) => r.priceModel === "ad_supported");
  if (adSupported) return { kind: "ad_supported", platform: adSupported.platform };

  const paid = rows
    .filter((r) => r.priceModel === "pay_per_unlock" && r.priceAmountCents != null)
    .sort((a, b) => (a.priceAmountCents ?? Infinity) - (b.priceAmountCents ?? Infinity));
  const cheapestPaid = paid[0];
  if (cheapestPaid && cheapestPaid.priceAmountCents != null) {
    return {
      kind: "pay_per_unlock",
      platform: cheapestPaid.platform,
      priceAmountCents: cheapestPaid.priceAmountCents,
      currency: cheapestPaid.currency,
    };
  }

  const subscription = rows.find((r) => r.priceModel === "subscription");
  if (subscription) return { kind: "subscription", platform: subscription.platform };

  return null;
}

export function cheapestRouteLabel(route: CheapestRoute): string {
  switch (route.kind) {
    case "free":
      return `Free on ${route.platform}`;
    case "ad_supported":
      return `Free with ads on ${route.platform}`;
    case "pay_per_unlock":
      return `From ${formatCost(route.priceAmountCents, route.currency)} per episode on ${route.platform}`;
    case "subscription":
      return `Included with a ${route.platform} subscription`;
  }
}
