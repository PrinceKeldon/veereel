/**
 * Canonical public origin of the live site.
 *
 * NEXT_PUBLIC_SITE_URL is the source of truth and should still be set
 * in Vercel (Production env) — see .env.example. The fallback exists
 * only so production SEO keeps working if that var is ever unset
 * again: before it existed, sitemap.xml served an empty <urlset> and
 * robots.txt omitted the sitemap line, which is how live SEO broke
 * (the domain is registered and live at https://www.veereel.tv/).
 * Never point the fallback at anything but the real production
 * origin — it is a safety net, not a way to run the site somewhere
 * else.
 */
export const SITE_URL_FALLBACK = "https://www.veereel.tv";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  return configured || SITE_URL_FALLBACK;
}
