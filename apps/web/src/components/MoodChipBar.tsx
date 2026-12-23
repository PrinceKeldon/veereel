"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MOOD_CHIPS } from "@/lib/moodChips";

/**
 * Mood selection lives in the URL (?mood=longing,revenge) rather than
 * client component state. This keeps the browse experience server-
 * rendered and shareable — toggling a chip is a navigation, not a
 * client-side fetch — while still feeling instant via Next.js's
 * client-side router cache.
 *
 * New look: a compact pill row, not a collapsible panel. Small pills
 * (one row on desktop, two rows max on phone) so the cards show
 * quickly; the active pill is solid ink. "All moods" clears the
 * filter.
 */
export function MoodChipBar({ basePath = "/" }: { basePath?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeMoods = searchParams.get("mood")?.split(",").filter(Boolean) ?? [];

  const goTo = (moods: string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    if (moods.length) {
      params.set("mood", moods.join(","));
    } else {
      params.delete("mood");
    }
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const toggleMood = (value: string) => {
    const next = activeMoods.includes(value)
      ? activeMoods.filter((v) => v !== value)
      : [...activeMoods, value];
    goTo(next);
  };

  return (
    <div className="mb-6 flex flex-wrap gap-1.5" role="group" aria-label="Filter by mood or trope">
      <button
        type="button"
        onClick={() => goTo([])}
        aria-pressed={activeMoods.length === 0}
        className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-[14.5px] font-extrabold transition-colors ${
          activeMoods.length === 0
            ? "bg-[var(--text)] text-[var(--bg)]"
            : "border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
        }`}
      >
        All moods
      </button>
      {MOOD_CHIPS.map((chip) => {
        const isActive = activeMoods.includes(chip.value);
        return (
          <button
            key={chip.value}
            type="button"
            onClick={() => toggleMood(chip.value)}
            aria-pressed={isActive}
            className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-[14.5px] font-extrabold transition-colors ${
              isActive
                ? "bg-[var(--text)] text-[var(--bg)]"
                : "border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            }`}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
