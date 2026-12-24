"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { PlatformCount } from "@/lib/platforms";

/**
 * The "Where to watch" platforms strip — floating glass, folding.
 *
 * Collapsed by default as a slim glass pill showing the first few
 * platforms with their live title counts and a clear way to expand;
 * expanding on tap into a wider glass panel with a vertical
 * scrolling list of every platform and its count. Glassmorphism,
 * not a flat bar or a bordered card: translucent, backdrop-blurred,
 * soft shadow, so the strip floats above the page surface.
 *
 * It behaves like the Browse All Titles platform filter: tapping a
 * platform takes you to the filtered titles
 * (/titles?platform=...), which matches the name case-insensitively
 * via canonicalPlatformName — so the rows are links, not plain
 * text. (They are not /platform/[slug] links: Availability.platform
 * is a free string, not a Platform FK, so that route would 404 for
 * a name with no Platform row.) Counts are the live merged counts
 * from the catalogue (see lib/platforms.ts).
 */
export function PlatformsStrip({ platforms }: { platforms: PlatformCount[] }) {
  const [expanded, setExpanded] = useState(false);
  if (platforms.length === 0) return null;

  const preview = platforms.slice(0, 4);

  return (
    <section aria-label="Where to watch" className="mb-16 sm:mb-20">
      <div
        className={`border border-white/10 bg-white/[0.08] shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 ${
          expanded ? "rounded-[28px] p-4 sm:p-5" : "rounded-full px-4 py-2.5 sm:px-5"
        }`}
      >
        {!expanded ? (
          <div className="flex items-center gap-3">
            <p className="flex shrink-0 items-center gap-2 text-[15px] font-extrabold uppercase tracking-wide text-white">
              Where to watch
            </p>
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
              {preview.map((p, i) => (
                <span
                  key={p.platform}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-[15px] font-bold text-white ${
                    i === 2 ? "hidden min-[480px]:inline-flex" : ""
                  } ${i === 3 ? "hidden md:inline-flex" : ""}`}
                >
                  {p.platform}
                  <span className="font-extrabold text-white/60">
                    {p.count} title{p.count === 1 ? "" : "s"}
                  </span>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded={false}
              aria-controls="platforms-strip-list"
              className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-2 text-[15px] font-extrabold text-white transition-colors hover:bg-[#ff557f]"
            >
              All {platforms.length} platforms
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] font-extrabold uppercase tracking-wide text-white">
                Where to watch · {platforms.length} platforms
              </p>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-expanded={true}
                aria-controls="platforms-strip-list"
                className="flex items-center gap-1 rounded-full bg-white/[0.08] px-4 py-2 text-[15px] font-extrabold text-white transition-colors hover:bg-white/[0.14]"
              >
                Show less
                <ChevronUp size={18} aria-hidden="true" />
              </button>
            </div>
            <div
              id="platforms-strip-list"
              className="max-h-80 overflow-y-auto overscroll-y-contain pr-1"
            >
              <ul className="space-y-1">
                {platforms.map((p) => (
                  <li key={p.platform}>
                    <Link
                      href={`/titles?platform=${encodeURIComponent(p.platform)}`}
                      className="flex items-center justify-between gap-3 rounded-full bg-white/[0.06] px-4 py-2 text-[15px] font-bold text-white transition-colors hover:bg-white/[0.12]"
                    >
                      <span>{p.platform}</span>
                      <span className="font-extrabold text-white/60">
                        {p.count} title{p.count === 1 ? "" : "s"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
