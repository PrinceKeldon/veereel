import Link from "next/link";
import type { Title } from "@/generated/prisma/client";
import { TitleCoverArt } from "@/components/TitleCoverArt";

/**
 * The featured takeover — one title per section as a full-bleed
 * backdrop with big face-led key art: a pink-✳ eyebrow, the title
 * in huge Anton, a two-line hook from the real synopsis (clamped so
 * the art stays visible), and the same primary + ghost CTA pair as
 * the hero. The art is the title's real cover (or its gradient text
 * poster when coverless) — never generated art.
 *
 * Full-bleed like the hero: viewport-wide inside any container
 * (the margin-left calc breaks out of the max-w-6xl main).
 */
export function FeaturedTakeover({
  title,
  eyebrow = "Featured this week",
}: {
  title: Pick<Title, "id" | "name" | "synopsis" | "coverImageUrl" | "episodeCount" | "moodTags" | "tropeTags">;
  eyebrow?: string;
}) {
  return (
    <section
      className="relative mb-16 flex min-h-[82svh] w-screen max-w-none flex-col justify-end overflow-hidden sm:mb-20"
      style={{ marginLeft: "calc(50% - 50vw)" }}
    >
      <div className="absolute inset-0" aria-hidden="true">
        <TitleCoverArt title={title} showTitleOverlay={false} />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,15,0.15)_0%,rgba(10,10,15,0.55)_55%,rgba(10,10,15,0.94)_100%)]" />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-16 pt-32 sm:px-6">
        <p className="label mb-3 text-[var(--accent)]">
          <span aria-hidden="true">✳ </span>
          {eyebrow}
        </p>
        <h2 className="display h-display-takeover max-w-4xl text-white">
          {title.name}
          <span className="text-[var(--accent)]">*</span>
        </h2>
        {title.synopsis && (
          // Two lines max over the art — title plus a sentence or
          // two, so the key art stays visible. The full synopsis
          // lives on the title page.
          <p className="mt-5 line-clamp-2 max-w-[540px] text-xl font-semibold leading-relaxed text-white/85">{title.synopsis}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/title/${title.id}`}
            className="rounded-full bg-[var(--accent)] px-7 py-4 text-base font-extrabold text-white transition-colors hover:bg-[#ff557f]"
          >
            ▶ Watch
          </Link>
          {/* The real save lives on the title page (its My Kilig
              controls); this is the way into your Kilig. */}
          <Link
            href="/my-kilig"
            className="rounded-full border border-white/40 bg-black/30 px-7 py-4 text-base font-extrabold text-white backdrop-blur transition-colors hover:border-white hover:bg-black/50"
          >
            + My Kilig
          </Link>
        </div>
      </div>
    </section>
  );
}
