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
      "/language/:path*",
      "/platform/:path*",
      "/reclaim",
      "/reset-password",
      "/search",
      "/settings",
      "/what-drama-is-this/:path*",
      "/signin",
      "/title/:path*",
      "/titles",
    ];

    return routes.map((source) => ({
      source,
      destination: `/kilig${source}`,
    }));
  },
};

export default nextConfig;
