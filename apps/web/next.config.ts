import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const routes = [
      "/actor/:path*",
      "/admin/:path*",
      "/buzz",
      "/claim",
      "/collection/:path*",
      "/curator/:path*",
      "/curators",
      "/guides/:path*",
      "/language/:path*",
      "/platform/:path*",
      "/reclaim",
      "/reset-password",
      "/search",
      "/settings",
      "/signin",
      "/title/:path*",
      "/titles",
    ];

    // Every route above keeps its name under /kilig, so the map just
    // prefixes it. /what-drama-is-this is the exception: the pretty
    // URL differs from the route (/kilig/what-drama/:slug), so it
    // needs its own rewrite — putting it in the array above would
    // map it to /kilig/what-drama-is-this/:path*, which does not
    // exist (that exact mistake shipped in the first SEO-page deploy
    // and 404d until this fix).
    return [
      ...routes.map((source) => ({
        source,
        destination: `/kilig${source}`,
      })),
      {
        source: "/what-drama-is-this/:path*",
        destination: "/kilig/what-drama/:path*",
      },
    ];
  },
};

export default nextConfig;
