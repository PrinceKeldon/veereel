import type { MetadataRoute } from "next";
import { buildRobots } from "@/lib/seo";

// Same robots rules as the root /robots.txt; see lib/seo.ts.
export default function robots(): MetadataRoute.Robots {
  return buildRobots();
}
