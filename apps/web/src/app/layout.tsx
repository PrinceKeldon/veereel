import type { Metadata } from "next";
import { Anton, Manrope, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { IntroSplash } from "@/components/IntroSplash";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

// Display: Anton, huge and loud — the new look's poster register.
// Reserved for headlines, hero statements and tile titles.
const anton = Anton({
  variable: "--font-anton",
  weight: ["400"],
  subsets: ["latin"],
});

// Body: Manrope, readable at 17px base — no tiny type anywhere.
const manrope = Manrope({
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

// Metadata: taxonomy, tags, episode counts — used sparingly.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const SITE_NAME = "Veereel";
const SITE_DESCRIPTION = "Vertical micro-drama, curated for the in-between moments — the commute, the queue, the five minutes you've got.";

export const metadata: Metadata = {
  // Resolves every relative canonical / OG URL against the production
  // origin. Falls back to https://www.veereel.tv when
  // NEXT_PUBLIC_SITE_URL is unset (see lib/site.ts) — set the env var
  // in Vercel; the fallback is a safety net, not the configuration.
  metadataBase: getSiteUrl(),
  title: {
    default: "Veereel — find your next obsession",
    template: "%s · Veereel",
  },
  description: SITE_DESCRIPTION,
  // Brand: the VeeWatch gold V mark is the favicon (src/app/favicon.ico)
  // and the Apple touch icon; /og.png is the default share image
  // (gold V + VEEREEL.TV on the site's near-black), added in the Dec
  // 2026 VeeWatch brand alignment.
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Veereel — the cable guide for vertical micro-drama",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${manrope.variable} ${jetbrainsMono.variable} h-full overflow-x-hidden antialiased`}
    >
      <body className="min-h-full overflow-x-hidden">
        <IntroSplash />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
