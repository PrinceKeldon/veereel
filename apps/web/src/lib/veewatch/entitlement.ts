/**
 * Entitlement — who may play an episode. VeeWatch never decides
 * access itself: the content owner does, and VeeWatch obeys (v1
 * plan §2, standing rules). This function is the hook where each
 * owner's answer is consulted.
 *
 * Kipenzi, Inc. is partner zero — Keldon's own series, open for the
 * prototype, so it is allowed for any viewer (signed in or guest,
 * subject to the guest gate in playback-gate.ts). Any future series
 * fails closed here until its owner supplies an entitlement check
 * (partner account linking + per-episode answer, per the playback
 * roadmap §3). Add that branch here — never in the route handler —
 * so every playback path goes through the same decision.
 */

export type EntitlementResult =
  | { allowed: true; reason: string }
  | { allowed: false; reason: string };

export function checkPlaybackEntitlement(
  episode: { series: string; status: string },
  viewer: { id: string } | null,
): EntitlementResult {
  void viewer; // Kipenzi's open rule doesn't depend on who is asking.
  if (episode.series === "Kipenzi, Inc." && episode.status === "PUBLISHED") {
    return { allowed: true, reason: "partner-zero-open" };
  }
  return {
    allowed: false,
    reason: "This series isn't open for playback yet — its owner hasn't supplied an entitlement check.",
  };
}
