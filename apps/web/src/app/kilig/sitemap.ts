import type { MetadataRoute } from "next";
import { buildSitemapEntries } from "@/lib/seo";

// force-dynamic: the entries come from the live database (new titles
// should appear without a rebuild, same reason /titles is
// force-dynamic) — without this Next would try to prerender the
// sitemap at build time, when no database is reachable. The entries
// are the same list the root /sitemap.xml serves; see lib/seo.ts.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemapEntries();
}
