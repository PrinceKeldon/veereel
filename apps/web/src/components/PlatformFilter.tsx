"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { PlatformCount } from "@/lib/platforms";

/**
 * The Browse All Titles platform filter — collapsed by default,
 * like the homepage "Where to watch" strip: a slim glass pill
 * showing the current selection and a way to expand, opening into
 * a vertical scrolling list of every platform with its live count.
 *
 * Selecting a platform navigates (?platform=) and preserves the
 * mood filter; "Any" clears it. After a pick the filter is
 * collapsed again, showing the selection in the pill.
 */
export function PlatformFilter({
  platforms,
  selected,
  moodValues,
}: {
  platforms: PlatformCount[];
  /** Canonical platform name currently selected, "" for Any. */
  selected: string;
  /** Active mood values to preserve in the filter links. */
  moodValues: string[];
}) {
  const [expanded, setExpanded] = useState(false);

  // Picking a platform navigates to the filtered list — the filter
  // must close on its own, so the results are what you land on, not
  // the open list. The row links also close it on tap for instant
  // feedback; this effect covers the navigation itself (App Router
  // keeps client state across same-route navigations, so without
  // it the panel would stay open over the results).
  useEffect(() => {
    setExpanded(false);
  }, [selected]);

  if (platforms.length === 0) return null;

  const hrefFor = (next: string | null) => {
    const qs = new URLSearchParams();
    if (moodValues.length) qs.set("mood", moodValues.join(","));
    if (next) qs.set("platform", next);
    const s = qs.toString();
    return `/titles${s ? `?${s}` : ""}`;
  };

  const selectedEntry = selected
    ? platforms.find((p) => p.platform.toLowerCase() === selected.toLowerCase())
    : undefined;
  const preview = platforms.slice(0, 3);

  return (
    <div className="mb-6" role="group" aria-label="Filter by platform">
      <div
        className={`border border-white/10 bg-white/[0.08] shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 ${
          expanded ? "rounded-[28px] p-4 sm:p-5" : "rounded-full px-4 py-2.5 sm:px-5"
        }`}
      >
        {!expanded ? (
          <div className="flex items-center gap-3">
            <p className="flex shrink-0 items-center gap-2 text-[15px] font-extrabold uppercase tracking-wide text-white">
              <span aria-hidden="true" className="text-[var(--accent)]">
                ✳
              </span>
              Platform
            </p>
            {/* The middle area never lets text slide under the button:
                preview chips only render where they fit (480px+), and
                a selected platform truncates with an ellipsis instead
                of clipping mid-word at the button's edge. */}
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
              {selectedEntry ? (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-[15px] font-bold text-white">
                  <span className="truncate">{selectedEntry.platform}</span>
                  <span className="shrink-0 font-extrabold text-white/60">
                    {selectedEntry.count} title{selectedEntry.count === 1 ? "" : "s"}
                  </span>
                </span>
              ) : (
                <div className="hidden min-[480px]:flex items-center gap-2 overflow-hidden">
                  {preview.map((p) => (
                    <span
                      key={p.platform}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-[15px] font-bold text-white"
                    >
                      {p.platform}
                      <span className="font-extrabold text-white/60">
                        {p.count} title{p.count === 1 ? "" : "s"}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded={false}
              aria-controls="platform-filter-list"
              className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-2 text-[15px] font-extrabold text-white transition-colors hover:bg-[#ff557f]"
            >
              <span className="hidden sm:inline">All {platforms.length} platforms</span>
              <span className="sm:hidden">All</span>
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] font-extrabold uppercase tracking-wide text-white">
                <span aria-hidden="true" className="text-[var(--accent)]">
                  ✳
                </span>
                Platform · {platforms.length} platforms
              </p>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-expanded={true}
                aria-controls="platform-filter-list"
                className="flex items-center gap-1 rounded-full bg-white/[0.08] px-4 py-2 text-[15px] font-extrabold text-white transition-colors hover:bg-white/[0.14]"
              >
                Show less
                <ChevronUp size={18} aria-hidden="true" />
              </button>
            </div>
            <div id="platform-filter-list" className="max-h-80 overflow-y-auto overscroll-y-contain pr-1">
              <ul className="space-y-1">
                <li>
                  <Link
                    href={hrefFor(null)}
                    onClick={() => setExpanded(false)}
                    aria-current={!selected ? "true" : undefined}
                    className={`flex items-center justify-between gap-3 rounded-full px-4 py-2 text-[15px] font-bold transition-colors ${
                      !selected
                        ? "bg-[var(--accent)] text-white"
                        : "bg-white/[0.06] text-white hover:bg-white/[0.12]"
                    }`}
                  >
                    <span>Any</span>
                    <span className="font-extrabold text-white/60">All titles</span>
                  </Link>
                </li>
                {platforms.map((p) => {
                  const isActive = selected.toLowerCase() === p.platform.toLowerCase();
                  return (
                    <li key={p.platform}>
                      <Link
                        href={hrefFor(p.platform)}
                        onClick={() => setExpanded(false)}
                        aria-current={isActive ? "true" : undefined}
                        className={`flex items-center justify-between gap-3 rounded-full px-4 py-2 text-[15px] font-bold transition-colors ${
                          isActive
                            ? "bg-[var(--accent)] text-white"
                            : "bg-white/[0.06] text-white hover:bg-white/[0.12]"
                        }`}
                      >
                        <span>{p.platform}</span>
                        <span className="font-extrabold text-white/60">
                          {p.count} title{p.count === 1 ? "" : "s"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
