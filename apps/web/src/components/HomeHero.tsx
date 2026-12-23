"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TitleCoverArt } from "@/components/TitleCoverArt";
import type { HeroTitle } from "@/lib/hero";

interface HomeHeroProps {
  titles: HeroTitle[];
  /** Screen-reader label for the carousel. Defaults to the Kilig
      wording; the public landing passes its own ("Featured on
      Veereel"). */
  ariaLabel?: string;
  /** Live published-title count for the stats row — the mockup's
      Kipenzi-hero stats (catalogue count / 90s per episode / 0
      boring bits) run on every slide. Omit it and the stats row
      is skipped. */
  catalogueCount?: number;
}

const ROTATE_MS = 6000;

function hasFineHoverPointer(): boolean {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function HeroTags({ title }: { title: HeroTitle }) {
  // The mockup's Kipenzi chip row: episode count first, then the
  // real trope/mood tags. Five chips max, with a +N overflow — the
  // row stays one tidy line, never a wall of pills.
  const chips: { label: string; tone: "neutral" | "mood" | "episodes" }[] = [];
  if (title.episodeCount != null) {
    chips.push({ label: `${title.episodeCount} episodes`, tone: "episodes" });
  }
  chips.push(...title.tropeTags.map((tag) => ({ label: tag, tone: "neutral" as const })));
  chips.push(...title.moodTags.map((tag) => ({ label: tag, tone: "mood" as const })));
  const visibleChips = chips.slice(0, 5);
  const hiddenCount = Math.max(0, chips.length - visibleChips.length);

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {visibleChips.map(({ label, tone }) => (
        <span
          key={`${tone}-${label}`}
          className={`rounded-full border bg-black/40 px-3.5 py-1.5 text-[15px] font-bold text-white backdrop-blur ${
            tone === "mood" ? "border-[var(--accent)]/60" : "border-white/30"
          }`}
        >
          {label.replace(/_/g, " ")}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span className="rounded-full border border-white/20 bg-black/30 px-3.5 py-1.5 text-[15px] font-bold text-white/80 backdrop-blur">
          +{hiddenCount}
        </span>
      )}
    </div>
  );
}

/**
 * The homepage hero — new look: a full-height takeover. The art does
 * double duty as before (a blurred, scaled-up copy fills the screen
 * behind a sharp poster on the right), but the content is now
 * bottom-left at poster scale: a pink-✳ eyebrow, the title in huge
 * Anton, a two-line hook from the real synopsis (clamped so the art
 * stays visible — the full synopsis lives on the title page), the
 * real trope/mood tags as chips, and one saturated accent CTA. Rotation (6s), pause on
 * hover/focus, the next button and the dots all carry over.
 *
 * Fed by honesty-gated sources, as before: on /kilig, lib/hero.ts's
 * admin picks or most-collected titles (Kipenzi, Inc. first — it's
 * Veereel's own show); on the public landing, lib/heroSlides.ts's
 * chart #1s. Whatever's shown here is either the admin's own pick,
 * a title real curators have actually collected, or a real chart #1
 * — never fabricated urgency. A slide's stat line, when present, is
 * a figure checked live against the source it names (see HeroTitle
 * in lib/hero.ts).
 *
 * Every slide gets the mockup's Kipenzi-hero treatment: huge title,
 * hook, chips (episode count + tropes/moods), the stats row (live
 * catalogue count, 90s per episode, 0 boring bits) and the primary
 * + ghost button pair — Kipenzi doesn't monopolise the hero, every
 * chart slide is built the same bold way.
 *
 * Slide changes crossfade: every slide stays mounted, stacked, and
 * the active one fades in over 700ms while the rest fade out, so
 * the hero never jumps. Inactive slides are inert and
 * pointer-events-none, so their links can't be tabbed to or tapped
 * mid-fade.
 */
function HeroPoster({ title }: { title: HeroTitle }) {
  if (title.coverImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- external, unoptimized producer art (same rationale as TitleCoverArt)
      <img
        src={title.coverImageUrl}
        alt={title.name}
        className="h-full w-full rounded-[20px] object-cover shadow-2xl"
      />
    );
  }
  return (
    <div className="flex h-full w-full overflow-hidden rounded-[20px]">
      <TitleCoverArt title={title} showTitleOverlay={false} />
    </div>
  );
}

export function HomeHero({ titles, ariaLabel = "Featured on Kilig", catalogueCount }: HomeHeroProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (paused || titles.length <= 1) return;
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % titles.length);
    }, ROTATE_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [paused, titles.length]);

  if (titles.length === 0) return null;

  const showNext = () => setIndex((i) => (i + 1) % titles.length);

  return (
    <section
      className="relative mb-16 min-h-[100svh] w-screen max-w-none overflow-hidden sm:mb-20"
      style={{ marginLeft: "calc(50% - 50vw)" }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setPaused(false);
      }}
      onFocus={() => {
        if (hasFineHoverPointer()) setPaused(true);
      }}
      onBlur={() => {
        if (hasFineHoverPointer()) setPaused(false);
      }}
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      {titles.map((title, i) => {
        const isActive = i === index;
        const isKipenzi = title.name.toLowerCase().includes("kipenzi");
        return (
          <div
            key={title.id}
            aria-hidden={!isActive}
            inert={!isActive}
            className={`absolute inset-0 flex flex-col justify-end overflow-hidden transition-opacity duration-700 ease-in-out ${
              isActive ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
            }`}
          >
            {/* Blurred copy of the same art, filling the whole screen so
                the takeover never shows dead space around the upright
                poster. */}
            <div className="absolute inset-0 scale-110 opacity-60 blur-3xl" aria-hidden="true">
              <TitleCoverArt title={title} showTitleOverlay={false} />
            </div>
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,15,0.88)_0%,rgba(10,10,15,0.45)_55%,rgba(10,10,15,0.25)_100%),linear-gradient(180deg,transparent_40%,rgba(10,10,15,0.92)_100%)]" />

            <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-20 pt-32 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex max-w-2xl flex-col gap-5">
                <p className="label text-[var(--accent)]">
                  <span aria-hidden="true">✳ </span>
                  {isKipenzi ? "Veereel Original · Nairobi" : "Featured on Veereel"}
                </p>
                <Link href={`/title/${title.id}`} className="block">
                  <h2 className="display h-display-hero text-white transition-opacity hover:opacity-90">
                    {title.name}
                    <span className="text-[var(--accent)]">*</span>
                  </h2>
                </Link>
                {title.synopsis && (
                  // Two lines max over the art — title plus a sentence
                  // or two, so the key art stays visible. The full
                  // synopsis lives on the title page.
                  <p className="line-clamp-2 max-w-xl text-xl font-semibold leading-relaxed text-white/85">{title.synopsis}</p>
                )}
                <HeroTags title={title} />
                <div className="flex flex-wrap items-center gap-3">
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
                {/* The mockup's Kipenzi-hero stats row, on every slide:
                    the live catalogue count, the format's 90s per
                    episode, and the house line — big Anton numbers,
                    small labels, same as the approved mockup. */}
                {catalogueCount != null && (
                  <div className="mt-2 flex flex-wrap gap-8 sm:gap-10">
                    <div>
                      <p className="display text-5xl leading-none text-white">
                        {catalogueCount.toLocaleString("en-US")}
                      </p>
                      <p className="mt-1 text-[15px] font-bold uppercase tracking-wide text-white/60">Titles</p>
                    </div>
                    <div>
                      <p className="display text-5xl leading-none text-white">90s</p>
                      <p className="mt-1 text-[15px] font-bold uppercase tracking-wide text-white/60">Per episode</p>
                    </div>
                    <div>
                      <p className="display text-5xl leading-none text-white">0</p>
                      <p className="mt-1 text-[15px] font-bold uppercase tracking-wide text-white/60">Boring bits</p>
                    </div>
                  </div>
                )}
                {/* Only ever rendered for a title that genuinely came from the
                    most-collected query — collectCount is undefined for admin
                    picks and the newest-titles fallback, see HeroTitle's own
                    comment in lib/hero.ts. */}
                {typeof title.collectCount === "number" && (
                  <p className="text-[15px] font-bold uppercase tracking-wide text-white/60">
                    Collected by {title.collectCount} curator{title.collectCount === 1 ? "" : "s"}
                  </p>
                )}
                {/* A verified external figure with its source named in the
                    line — only ever set by callers that checked the figure
                    live (see lib/heroSlides.ts). A slide with no verified
                    number renders no stat line at all. */}
                {title.statLine && (
                  <p className="text-[15px] font-bold uppercase tracking-wide text-[var(--accent)]">{title.statLine}</p>
                )}
              </div>

              <div className="hidden shrink-0 lg:block">
                <Link href={`/title/${title.id}`} className="block h-[62svh] w-[300px] xl:w-[340px]" aria-label={`Open ${title.name}`}>
                  <HeroPoster title={title} />
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      {titles.length > 1 && (
        <>
          <button
            type="button"
            onClick={showNext}
            aria-label="Next featured title"
            className="absolute right-4 top-1/2 z-30 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-black/65 text-white shadow-2xl backdrop-blur transition-colors hover:bg-black/80"
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
          <div className="absolute inset-x-0 bottom-6 z-30 flex justify-center gap-1.5">
            {titles.map((t, i) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show ${t.name}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
