/**
 * The guest gate — the ONE place that decides whether a visitor
 * without a My VeeWatch session may play an episode.
 *
 * DECIDED by Keldon 26 Dec 2026: guests watch Episode 1 before
 * signing in; Episodes 2–4 need a session. The trailer (episode
 * number 0, the series preview) is open to guests too. /api/playback
 * calls this and nothing else, so the rule changes everywhere at
 * once when this function changes.
 */
export function guestMayPlayEpisode(episodeNumber: number): boolean {
  return episodeNumber <= 1;
}
