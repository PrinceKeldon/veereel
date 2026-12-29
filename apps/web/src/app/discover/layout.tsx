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
  // Same metadataBase as the root layout (see its comment) — this
  // layout is a second, duplicate root for the /discover subtree, so it
  // needs its own copy rather than inheriting the root's.
  metadataBase: getSiteUrl(),
  title: {
    // `absolute`, not `default`, on purpose. The root layout owns the
    // default ("Veereel — find your next obsession"); duplicating a
    // `default` in this layout made Next.js compose it against the
    // template and the tab read "… · Veereel" twice. An `absolute`
    // title is used verbatim for pages under /discover with no title
    // of their own, and is never passed through the template.
    // Child routes (e.g. title/[id]'s generateMetadata) set title to
    // just the title name; Next.js composes it against this template
    // automatically, so a title named "Second Chance" becomes
    // "Second Chance · Veereel" without repeating the suffix in every
    // generateMetadata call.
    absolute: "Veereel — find your next obsession",
    template: "%s · Veereel",
  },
  description: SITE_DESCRIPTION,
  // Default share image (gold V + VEEREEL.TV, /og.png) — this layout
  // is a second, duplicate root for the /discover subtree, so it
  // needs its own copy rather than inheriting the root's.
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
