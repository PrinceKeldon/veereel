import type { Metadata } from "next";
import { Oswald, Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { IntroSplash } from "@/components/IntroSplash";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

// Display: condensed bold sans, film-poster register — reserved for
// titles and hero statements only (see ARCHITECTURE.md typography rules).
const oswald = Oswald({
  variable: "--font-oswald",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

// Body: humanist sans, quiet and readable.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Metadata: taxonomy, tags, episode counts — used sparingly.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const SITE_NAME = "Kilig";
const SITE_DESCRIPTION = "Vertical micro-drama, curated for the in-between moments — the commute, the queue, the five minutes you've got.";

export const metadata: Metadata = {
  // Resolves every relative canonical / OG URL against the production
  // origin. Falls back to https://www.veereel.tv when
  // NEXT_PUBLIC_SITE_URL is unset (see lib/site.ts) — set the env var
  // in Vercel; the fallback is a safety net, not the configuration.
  metadataBase: getSiteUrl(),
  title: {
    default: "Kilig — find your next obsession",
    template: "%s · Kilig",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary",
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
      className={`${oswald.variable} ${inter.variable} ${jetbrainsMono.variable} h-full overflow-x-hidden antialiased`}
    >
      <body className="min-h-full overflow-x-hidden">
        <IntroSplash />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
