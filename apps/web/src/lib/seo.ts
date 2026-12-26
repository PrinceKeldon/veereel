import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { getPublishedLanguageCounts } from "@/lib/languages";
import { WHAT_DRAMA_PAGES } from "@/lib/whatDrama";
import { GUIDE_PAGES } from "@/lib/guides";
import { isLiveOn } from "@/lib/publishDate";

/**
 * Shared sitemap / robots builders, used by both the root
 * (src/app/sitemap.ts, /sitemap.xml) and discover
 * (src/app/discover/sitemap.ts, /discover/sitemap.xml) metadata routes —
 * the two files are thin wrappers so the URL list can't drift between
 * them. Only publicly browsable URLs are listed: published,
 * non-draft titles; curators in the /curators directory; curator-owned
 * Collections with at least one published title (platform-owned
 * Collections have no public page — see collection/[id]/page.tsx);
 * platforms; active pitches; actors with at least one published title.
 * Draft titles, pending curator submissions, and admin/auth pages are never listed.
 * Language browse pages are listed too — /language plus one entry per
 * language with at least one published title (see lib/languages.ts
 * getPublishedLanguageCounts, the same source the browse index uses,
 * so the sitemap can't drift from what the page shows). The
 * "What drama is this?" answer pages are listed the same way, from
 * the registry in lib/whatDrama.ts, as are the moment-led guide pages
 * (lib/guides.ts) — both gated by their publish dates, so a future
 * page gets no sitemap entry until its date arrives.
 */
export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const [titles, curators, collections, platforms, pitches, actors, languageCounts] =
    await Promise.all([
    prisma.title.findMany({
      where: { isPublished: true, curatorDraft: false },
      select: { id: true, updatedAt: true },
    }),
    // Same directory rule as getCuratorDirectory(): at least one
    // Collection with at least one item. lastModified is the
    // curator's most recently updated Collection (Curator itself
    // has no updatedAt).
    prisma.curator.findMany({
      where: { collections: { some: { items: { some: {} } } } },
      select: {
        displayName: true,
        collections: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 1 },
      },
    }),
    prisma.collection.findMany({
      where: {
        curatorId: { not: null },
        items: { some: { title: { isPublished: true, curatorDraft: false } } },
      },
      select: { id: true, updatedAt: true },
    }),
    prisma.platform.findMany({
      select: { slug: true, updatedAt: true },
    }),
    prisma.pitch.findMany({
      where: { status: "active" },
      select: { id: true, updatedAt: true },
    }),
    // Actors with at least one published title — draft-only actors
    // get no public page (see /actor/[slug]), so they get no sitemap
    // entry either. lastModified is the actor's most recently
    // updated linked title.
    prisma.actor.findMany({
      where: { titles: { some: { title: { isPublished: true, curatorDraft: false } } } },
      select: {
        slug: true,
        updatedAt: true,
        titles: {
          select: { title: { select: { updatedAt: true } } },
          orderBy: { title: { updatedAt: "desc" } },
          take: 1,
        },
      },
    }),
    getPublishedLanguageCounts(),
  ]);

  return [
    { url: siteUrl, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/discover`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/titles`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/language`, changeFrequency: "weekly", priority: 0.7 },
    ...languageCounts.languages.map((lang) => ({
      url: `${siteUrl}/language/${lang.code}`,
      lastModified: lang.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${siteUrl}/search`, changeFrequency: "weekly", priority: 0.5 },
    // "What drama is this?" answer pages — one entry per live page in
    // the registry (lib/whatDrama.ts), so the sitemap can't drift from
    // the pages that actually exist. Future-dated pages are omitted
    // until their publish date arrives (lib/publishDate.ts).
    ...WHAT_DRAMA_PAGES.filter((p) => isLiveOn(p.publishDate)).map((p) => ({
      url: `${siteUrl}/what-drama-is-this/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    // Moment-led guide pages — one entry per live guide in the
    // registry (lib/guides.ts), same publish-date gating.
    ...GUIDE_PAGES.filter((g) => isLiveOn(g.publishDate)).map((g) => ({
      url: `${siteUrl}/guides/${g.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${siteUrl}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/buzz`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/curators`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/pitches`, changeFrequency: "weekly", priority: 0.7 },
    ...titles.map((title) => ({
      url: `${siteUrl}/title/${title.id}`,
      lastModified: title.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...curators.map((curator) => ({
      url: `${siteUrl}/curator/${encodeURIComponent(curator.displayName)}`,
      lastModified: curator.collections[0]?.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...collections.map((collection) => ({
      url: `${siteUrl}/collection/${collection.id}`,
      lastModified: collection.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...platforms.map((platform) => ({
      url: `${siteUrl}/platform/${platform.slug}`,
      lastModified: platform.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...pitches.map((pitch) => ({
      url: `${siteUrl}/pitch/${pitch.id}`,
      lastModified: pitch.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...actors.map((actor) => ({
      url: `${siteUrl}/actor/${actor.slug}`,
      lastModified: actor.titles[0]?.title.updatedAt ?? actor.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}

/**
 * Crawlers may index everything except the admin surface, which
 * lives at both /admin/* (the pretty URL, rewritten to /discover/admin/*)
 * and /discover/admin/* (the real route). Both prefixes are disallowed
 * so the block holds whichever URL a crawler reaches.
 */
export function buildRobots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/discover/admin", "/discover/admin/"],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
