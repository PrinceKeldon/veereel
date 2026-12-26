import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { getPublishedLanguageCounts, languageLabel } from "@/lib/languages";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic"; // counts come from the live database

export const metadata: Metadata = {
  title: "Browse by language",
  description:
    "Short dramas on Veereel by viewing language — English, Hindi, Chinese and more. Dubbed and subtitled titles included where that is known.",
  alternates: { canonical: "/language" },
};

export default async function BrowseByLanguagePage() {
  const { languages, unknownCount, total } = await getPublishedLanguageCounts();

  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Browse short dramas by language on Veereel",
    itemListElement: languages.map((lang, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteUrl}/language/${lang.code}`,
      name: `${languageLabel(lang.code)} short dramas`,
    })),
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--accent-marigold)]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back
      </Link>

      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">Veereel</p>
      <h1 className="mb-3 max-w-xl break-words font-[var(--font-display)] text-3xl font-semibold uppercase text-[var(--text)] sm:text-4xl">
        Browse by language
      </h1>
      <p className="mb-8 max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
        Every title on Veereel is filed under the language you can actually watch it in.{" "}
        {total} titles in total
        {unknownCount > 0 ? (
          <>
            {" "}
            — {unknownCount} {unknownCount === 1 ? "has" : "have"} no audio language recorded yet,
            so {unknownCount === 1 ? "it sits" : "they sit"} under{" "}
            <Link href="/language/unknown" className="text-[var(--accent-marigold)] hover:underline">
              Language unknown
            </Link>{" "}
            until an admin checks the platform page.
          </>
        ) : (
          <> — every title has an audio language recorded.</>
        )}
      </p>

      {languages.length === 0 && unknownCount === 0 && (
        <p className="text-[var(--text-muted)]">No titles yet — check back soon.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {languages.map((lang) => (
          <Link
            key={lang.code}
            href={`/language/${lang.code}`}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent-marigold)]"
          >
            <p className="font-[var(--font-display)] text-xl font-semibold uppercase text-[var(--text)]">
              {languageLabel(lang.code)}
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
              {lang.code.toUpperCase()} · {lang.count} {lang.count === 1 ? "title" : "titles"}
            </p>
          </Link>
        ))}

        {unknownCount > 0 && (
          <Link
            href="/language/unknown"
            className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent-marigold)]"
          >
            <p className="font-[var(--font-display)] text-xl font-semibold uppercase text-[var(--text)]">
              Language unknown
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
              {unknownCount} {unknownCount === 1 ? "title" : "titles"} · audio not recorded yet
            </p>
          </Link>
        )}
      </div>
    </main>
  );
}
