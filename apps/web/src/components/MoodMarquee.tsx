import Link from "next/link";
import { MOOD_CHIPS } from "@/lib/moodChips";

/**
 * The mood marquee — a scrolling strip of the real mood/trope
 * taxonomy, each word followed by a pink ✳. Clicking a word filters
 * the page's rails to that mood (?mood=<value>), exactly like
 * MoodChipBar. The list is duplicated so the 30s loop is seamless;
 * it stops for prefers-reduced-motion (see globals.css).
 *
 * The words are the real MOOD_CHIPS labels — never invented filter
 * values. A word that isn't in the taxonomy can't be a filter.
 */
export function MoodMarquee({ basePath = "/kilig" }: { basePath?: string }) {
  const words = [...MOOD_CHIPS, ...MOOD_CHIPS];
  return (
    <div className="overflow-hidden border-y border-[var(--line)] py-4" aria-hidden="false">
      <div className="marquee-track flex w-max items-center gap-8">
        {words.map((chip, i) => (
          <Link
            key={`${chip.value}-${i}`}
            href={`${basePath}?mood=${chip.value}`}
            className="display flex shrink-0 items-center gap-8 text-[28px] text-[var(--text)] transition-colors hover:text-[var(--accent)]"
          >
            {chip.label}
            <span aria-hidden="true" className="text-[var(--accent)]">
              ✳
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
