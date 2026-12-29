import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { getGuidePage } from "@/lib/guides";
import { canonicalPlatformName } from "@/lib/platforms";
import { languageLabel } from "@/lib/languages";
import { costSummaryForMetadata, formatVerifiedDate, cheapestAvailability, cheapestRouteLabel } from "@/lib/costToFinish";
import { WatchButton } from "@/components/WatchButton";
import type { Availability, Title } from "@/generated/prisma/client";

export const dynamic = "force-dynamic"; // titles and facts come from the live catalogue

interface GuideDetailPageProps {
  params: Promise<{ slug: string }>;
}

// React's cache() dedupes this within a single request —
// generateMetadata and the page component both call it, but Prisma
// only actually runs once per request instead of twice (same pattern
// as the title and what-drama pages).
const getPageData = cache(async (slug: string) => {
  const guide = getGuidePage(slug);
  if (!guide) return null;

  // Titles in the registry's display order; a title that stopped
  // being published (or was merged away) simply drops out of the
  // list instead of breaking the page.
  const titles = await prisma.title.findMany({
    where: { id: { in: guide.titleIds }, isPublished: true, curatorDraft: false },
  });
  const byId = new Map(titles.map((t) => [t.id, t]));
  const ordered = guide.titleIds
    .map((id) => byId.get(id))
    .filter((t): t is Title => t !== undefined);
  if (ordered.length === 0) return null;
  const ids = ordered.map((t) => t.id);
  const availability = await prisma.availability.findMany({
    where: { titleId: { in: ids }, isActive: true },
  });
  const availabilityByTitle = new Map<string, Availability[]>();
  for (const row of availability) {
    const list = availabilityByTitle.get(row.titleId) ?? [];
    list.push(row);
    availabilityByTitle.set(row.titleId, list);
  }
  return { guide, titles: ordered, availabilityByTitle };
});

// Facts Veereel actually has for a title — platform, episode count,
// verified cost to finish, language/audio. Anything unknown is left
// out, never guessed. (Mirrors the what-drama page's factsFor.)
function factsFor(title: Title, availability: Availability[]): string[] {
  const facts: string[] = [];
  const platforms = [...new Set(availability.map((a) => canonicalPlatformName(a.platform)))];
  if (platforms.length > 0) facts.push(`Watch on ${platforms.join(", ")}`);
  if (title.episodeCount != null) {
    facts.push(`${title.episodeCount} episode${title.episodeCount === 1 ? "" : "s"}`);
  }
  const cost = {
    freeEpisodeCount: title.freeEpisodeCount,
    firstLockedEpisode: title.firstLockedEpisode,
    costToFinishCents: title.costToFinishCents,
    costCurrency: title.costCurrency,
    costNote: title.costNote,
    costLastVerifiedAt: title.costLastVerifiedAt,
    episodeCount: title.episodeCount,
  };
  const costSummary = costSummaryForMetadata(cost);
  if (costSummary) {
    facts.push(costSummary);
    if (title.costLastVerifiedAt) facts.push(`cost last checked ${formatVerifiedDate(title.costLastVerifiedAt)}`);
  } else {
    // No verified cost-to-finish figure for this title — but the
    // title page shows a "Cheapest way in" line derived from the
    // title's own Availability rows, so show the same derived line
    // here. It is a cheapest-route fact, never presented as a
    // verified cost-to-finish figure.
    const cheapest = cheapestAvailability(
      availability.map((a) => ({
        platform: a.platform,
        priceModel: a.priceModel,
        priceAmountCents: a.priceAmountCents,
        currency: a.currency,
      })),
    );
    if (cheapest) facts.push(`Cheapest way in: ${cheapestRouteLabel(cheapest)}`);
  }
  const lang = languageLabel(title.language);
  const audio =
    title.audioType === "dubbed"
      ? "Dubbed"
      : title.audioType === "original"
        ? "Original audio"
        : null;
  const subs =
    title.subtitleLanguages.length > 0
      ? `Subtitles: ${title.subtitleLanguages.map((c) => languageLabel(c)).join(", ")}`
      : null;
  facts.push([lang, audio, subs].filter(Boolean).join(" · "));
  return facts;
}

export async function generateMetadata({ params }: GuideDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) return {};
  const { guide } = data;
  const description = guide.intro;
  return {
    title: `${guide.h1} | Veereel`,
    description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: {
      title: `${guide.h1} | Veereel`,
      description,
      type: "website",
    },
    twitter: { card: "summary", title: `${guide.h1} | Veereel`, description },
  };
}

export default async function GuidePage({ params }: GuideDetailPageProps) {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) notFound();
  const { guide, titles, availabilityByTitle } = data;
  const siteUrl = getSiteUrl();

  // Structured data: the FAQ plus the pick list, so search engines
  // can show the answers directly. Both are built from the same live
  // data the page renders — never from a separate, possibly drifting
  // source.
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: guide.h1,
        itemListElement: titles.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${siteUrl}/title/${t.id}`,
          name: t.name,
        })),
      },
      ...(guide.faq
        ? [
            {
              "@type": "FAQPage",
              mainEntity: guide.faq.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            },
          ]
        : []),
    ],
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
        <ArrowLeft size={14} aria-hidden="true" /> Back
      </Link>

      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
        Veereel guides
      </p>
      <h1 className="mb-4 max-w-3xl text-2xl font-bold leading-tight sm:text-3xl">{guide.h1}</h1>
      <p className="mb-10 max-w-3xl text-[var(--text-muted)]">{guide.intro}</p>

      <ol className="mb-10 space-y-4">
        {titles.map((title, i) => {
          const rows = availabilityByTitle.get(title.id) ?? [];
          return (
            <li
              key={title.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--accent-marigold)]">
                Pick {i + 1}
              </p>
              <h2 className="mb-1 text-base font-bold">
                <Link href={`/title/${title.id}`} className="hover:text-[var(--accent-marigold)]">
                  {title.name}
                </Link>
              </h2>
              {title.synopsis && (
                <p className="mb-3 text-sm text-[var(--text-muted)]">{title.synopsis}</p>
              )}
              <ul className="mb-4 space-y-1 text-sm text-[var(--text-muted)]">
                {factsFor(title, rows).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {rows.length > 0 && (
                <div className="max-w-md">
                  {rows.map((a) => (
                    <WatchButton key={a.id} availability={a} titleId={title.id} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {guide.faq && guide.faq.length > 0 && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="mb-4 text-lg font-bold">How much can I watch free?</h2>
          <dl className="space-y-4">
            {guide.faq.map((f) => (
              <div key={f.question}>
                <dt className="mb-1 font-semibold">{f.question}</dt>
                <dd className="text-[var(--text-muted)]">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </main>
  );
}
