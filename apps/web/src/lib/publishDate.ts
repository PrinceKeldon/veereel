// Publish-date gating, shared by the SEO registries (what-drama pages
// in lib/whatDrama.ts, guides in lib/guides.ts).
//
// A record carries a plain ISO date, e.g. "2026-12-27". The page stays
// hidden — its route 404s and the sitemap omits it — until that date
// arrives. Dates compare as UTC calendar dates: a page dated 27 Dec
// goes live at 00:00 UTC on 27 Dec (01:00 CET). One push can therefore
// carry a whole batch, and the pages release one a day without further
// deploys or unlocks.

/** Today's date in UTC, YYYY-MM-DD. */
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** True once the record's publish date has arrived. */
export function isLiveOn(publishDate: string, today: string = todayUtc()): boolean {
  return publishDate <= today;
}
