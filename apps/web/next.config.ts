import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't advertise the framework version in the X-Powered-By header.
  poweredByHeader: false,

  async headers() {
    // Security headers (added 29 Dec 2026 security sweep). No
    // behaviour change: the site loads no iframes, no external
    // scripts (only same-origin Vercel Analytics) and no YouTube
    // embeds, so this CSP is permissive where the app needs it
    // (remote poster art over https, signed Supabase media URLs,
    // Next.js inline scripts/styles) and strict everywhere else.
    // Strict-Transport-Security is already set by Vercel.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https:",
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: https:",
      "font-src 'self' data: https:",
      "media-src 'self' https:",
      "connect-src 'self' https:",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },

  async redirects() {
    // Kilig consumer-side retirement (26 Dec 2026): the discovery
    // home moved /kilig -> /discover and the personal space
    // /my-kilig/* -> /my-veewatch/*. These are permanent (308) and
    // stay indefinitely — shared shelf links are already in the wild.
    // The /api redirect keeps in-flight magic links working (they
    // carry a 30-minute TTL, so it is only a short bridge).
    return [
      { source: "/kilig", destination: "/discover", permanent: true },
      { source: "/kilig/:path*", destination: "/discover/:path*", permanent: true },
      { source: "/my-kilig", destination: "/my-veewatch", permanent: true },
      { source: "/my-kilig/:path*", destination: "/my-veewatch/:path*", permanent: true },
      { source: "/api/my-kilig/:path*", destination: "/api/my-veewatch/:path*", permanent: true },
    ];
  },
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
      "/watch/:path*",
    ];

    // Every route above keeps its name under /discover, so the map just
    // prefixes it. /what-drama-is-this is the exception: the pretty
    // URL differs from the route (/discover/what-drama/:slug), so it
    // needs its own rewrite — putting it in the array above would
    // map it to /discover/what-drama-is-this/:path*, which does not
    // exist (that exact mistake shipped in the first SEO-page deploy
    // and 404d until this fix).
    return [
      ...routes.map((source) => ({
        source,
        destination: `/discover${source}`,
      })),
      {
        source: "/what-drama-is-this/:path*",
        destination: "/discover/what-drama/:path*",
      },
    ];
  },
};

export default nextConfig;
