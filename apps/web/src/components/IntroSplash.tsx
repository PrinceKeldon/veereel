"use client";

import Image from "next/image";
import { useLayoutEffect, useState } from "react";

const SESSION_KEY = "veereel-intro-shown";
// 3s by design: a flash of the old huge VEEREEL.TV title on first
// open, long enough to breathe, then out of the way. Click/tap
// dismisses immediately.
const TOTAL_DURATION_MS = 3000;
const OVERLAY_FADE_OUT_MS = 500;

/**
 * Starts visible on both the server-rendered HTML and the first
 * client render, on purpose — avoids a hydration mismatch and, more
 * importantly, avoids a flash of the real homepage before the splash
 * appears. useLayoutEffect (not useEffect) runs synchronously before
 * the browser paints, so a repeat view within the same session gets
 * suppressed with zero visible flash, rather than showing then
 * immediately hiding.
 *
 * The content recreates the pre-redesign landing (git bc0bf36e,
 * apps/web/src/app/page.tsx) in its exact style: bg #12131A,
 * text #F1EEE6, tagline #8B8D98, title font-black tracking-tight,
 * text-6xl md:text-8xl (scaled one step down on small screens so the
 * full "VEEREEL.TV" fits — the old title was the shorter "VEEREEL"
 * with "VEEREEL.TV" as the eyebrow above it; here the huge line reads
 * VEEREEL.TV itself, as Frank asked). Default body font, as before —
 * the old title did not use the Oswald display font. One deliberate
 * change from the old style: the title is gold
 * (var(--gold), #F2B33D — the VeeWatch gold, per the Dec 2026 brand
 * alignment), per Frank's request; the tagline stays muted (#8B8D98)
 * as before. The VeeWatch gold V mark sits above the title, mirroring
 * the VeeWatch app splash.
 */
export function IntroSplash() {
  const [visible, setVisible] = useState(true);
  const [textVisible, setTextVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useLayoutEffect(() => {
    // This can't move into a lazy useState initializer without
    // reintroducing the hydration mismatch this effect-based approach
    // exists to avoid (the server has no sessionStorage to agree with
    // the client on an initial value).
    //
    // sessionStorage can throw in private browsing and some in-app
    // mobile browsers; if it does we must still dismiss the overlay,
    // or it would cover the page forever.
    let alreadyShown = false;
    try {
      alreadyShown = !!sessionStorage.getItem(SESSION_KEY);
    } catch {
      alreadyShown = true;
    }
    if (alreadyShown) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deliberate, see comment above
      setVisible(false);
      return;
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Storage unavailable — show the splash once this load only.
    }

    const frame = requestAnimationFrame(() => setTextVisible(true));
    const fadeOutTimer = setTimeout(() => setFadingOut(true), TOTAL_DURATION_MS - OVERLAY_FADE_OUT_MS);
    const hideTimer = setTimeout(() => setVisible(false), TOTAL_DURATION_MS);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(fadeOutTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-[var(--bg)] transition-opacity duration-500 ease-out [animation:veereel-intro-dismiss_3000ms_ease-out_forwards] ${
        fadingOut ? "opacity-0" : "opacity-100"
      }`}
      aria-hidden="true"
      onClick={() => setVisible(false)}
    >
      <div className="px-6 text-center">
        <Image
          src="/v-mark.png"
          alt=""
          width={96}
          height={88}
          className={`mx-auto mb-6 h-[88px] w-auto transition-opacity duration-300 ${
            textVisible ? "opacity-100" : "opacity-0"
          }`}
        />
        <h1
          className={`text-5xl font-black tracking-tight text-[var(--gold)] transition-opacity duration-300 sm:text-7xl lg:text-8xl ${
            textVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          VEEREEL.TV
        </h1>
        <p
          className={`mt-6 text-lg text-[var(--text-muted)] transition-opacity delay-150 duration-300 md:text-xl ${
            textVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          Vertical stories. Made for the way we watch now.
        </p>
      </div>
    </div>
  );
}
