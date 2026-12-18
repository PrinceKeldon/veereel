import {
  hasCostData,
  isFreeToFinish,
  formatCost,
  formatVerifiedDate,
  cheapestAvailability,
  cheapestRouteLabel,
  type AvailabilityCostRow,
  type CostFields,
} from "@/lib/costToFinish";

interface CostToFinishSectionProps {
  cost: CostFields;
  /** Active Availability rows for this title — the cheapest route is derived from these, never invented. */
  availability: AvailabilityCostRow[];
}

/**
 * "Cost to finish" on the title page (Phase 2, Dec 2026).
 *
 * Renders NOTHING unless there is something honest to say: at least
 * one manually verified cost field, or a cheapest route derivable
 * from the title's own Availability rows. A title with no cost data
 * shows no section at all — no fake "free" claim, no placeholder
 * numbers. The cost figure itself is only ever the admin-verified
 * one, with its note (platform + pack/price basis) and last-checked
 * date shown alongside it.
 */
export function CostToFinishSection({ cost, availability }: CostToFinishSectionProps) {
  const cheapest = cheapestAvailability(availability);
  if (!hasCostData(cost) && !cheapest) return null;

  const freeToFinish = isFreeToFinish(cost);

  return (
    <section className="mb-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
        Cost to finish
      </p>

      {freeToFinish && cost.episodeCount != null && (
        <p className="mb-2 text-sm font-semibold text-[var(--text)]">
          Free to finish — all {cost.episodeCount} episodes are free.
        </p>
      )}

      {!freeToFinish && cost.freeEpisodeCount != null && (
        <p className="mb-1.5 text-sm text-[var(--text)]">
          <span className="font-semibold">{cost.freeEpisodeCount} free episode{cost.freeEpisodeCount === 1 ? "" : "s"}</span>
          {cost.episodeCount != null && ` of ${cost.episodeCount}`}
        </p>
      )}

      {cost.firstLockedEpisode != null && (
        <p className="mb-1.5 text-sm text-[var(--text)]">
          First locked episode: <span className="font-semibold">{cost.firstLockedEpisode}</span>
        </p>
      )}

      {cost.costToFinishCents != null && (
        <p className="mb-1.5 text-sm text-[var(--text)]">
          About <span className="font-semibold">{formatCost(cost.costToFinishCents, cost.costCurrency)}</span> to
          finish
        </p>
      )}

      {cost.costNote && (
        <p className="mb-1.5 text-sm text-[var(--text-muted)]">{cost.costNote}</p>
      )}

      {cheapest && (
        <p className="mb-1.5 text-sm text-[var(--text)]">
          Cheapest way in: <span className="font-semibold">{cheapestRouteLabel(cheapest)}</span>
        </p>
      )}

      {cost.costLastVerifiedAt && (
        <p className="mt-2 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
          Last checked {formatVerifiedDate(cost.costLastVerifiedAt)}
        </p>
      )}
    </section>
  );
}
