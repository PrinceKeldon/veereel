/**
 * The guest gate — the ONE place that decides whether a visitor
 * without a My VeeWatch session may play an episode.
 *
 * Open question 4 (VeeWatch v1 plan, §4) is UNDECIDED (26 Dec 2026):
 * Keldon has not ruled whether guests watch Ep 1 then get prompted
 * to sign in, or accounts are required before any playback. The
 * plan's recommendation is guest Ep 1, sign-in from Ep 2.
 *
 * Until he decides, the prototype is open: guests may play any
 * Kipenzi episode. When he rules, flip this ONE function — e.g.
 * `return episodeNumber === 1;` for "guest Ep 1 only" — and the
 * rule changes everywhere at once. Nothing else in the codebase
 * decides guest playback; /api/playback calls this and nothing else.
 */
export function guestMayPlayEpisode(episodeNumber: number): boolean {
  void episodeNumber;
  return true;
}
