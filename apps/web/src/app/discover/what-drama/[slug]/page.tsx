import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { getWhatDramaPage } from "@/lib/whatDrama";
import { scorePlotQuery, tokenizePlotQuery } from "@/lib/plotSearch";
import { canonicalPlatformName } from "@/lib/platforms";
import { languageLabel } from "@/lib/languages";
import { costSummaryForMetadata, formatVerifiedDate, cheapestAvailability, cheapestRouteLabel } from "@/lib/costToFinish";
import { WatchButton } from "@/components/WatchButton";
import type { Availability, Title } from "@/generated/prisma/client";

export const dynamic = "force-dynamic"; // answers come from the live catalogue

interface WhatDramaDetailPageProps {
  params: Promise<{ slug: string }>;
}

// React's cache() dedupes this within a single request —
// generateMetadata and the page component both call it, but Prisma
// only actually runs once per request instead of twice (same pattern
// as the title page).
const getPageData = cache(async (slug: string) => {
  const page = getWhatDramaPage(slug);
  if (!page) return null;

  const published = await prisma.title.findMany({
    where: { isPublished: true, curatorDraft: false },
  });
  const scored = scorePlotQuery(page.query, published);
  // Re-rank for an answer page. scorePlotQuery's raw score treats
  // every token alike, so a title sharing only generic tropes
  // ("billionaire", "CEO") can outrank the title that actually
  // contains the query's distinctive words. That is fine for a
  // search-results list, but an answer page crowns one title as the
  // most likely match — so here a title whose synopsis literally
  // contains the query's rare words outranks one that merely shares
  // common tropes. Rarity is measured across the catalogue's own
  // synopses (inverse document frequency): "divorces" and "twins"
  // appear in a handful of synopses, "ceo" and "wife" in dozens.
  // This re-rank is page-local — /search keeps its existing order.
  // Verified on page 1's query: without it, "Nights With My CEO"
  // (CEO only) outranked "Christmas Miracle" (divorce + twins +
  // secret pregnancy); with it, the plot-true match comes first.
  const tokens = tokenizePlotQuery(page.query);
  const wordSet = (text: string) =>
    new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const synopsisWords = published.map((t) => wordSet(t.synopsis ?? ""));
  const idf = new Map<string, number>();
  for (const token of tokens) {
    const df = synopsisWords.filter((w) => w.has(token)).length;
    idf.set(token, Math.log(published.length / Math.max(df, 1)));
  }
  const byId = new Map(published.map((t) => [t.id, t]));
  const results = scored
    .map((r) => {
      const words = wordSet(byId.get(r.title.id)?.synopsis ?? "");
      const distinctive = tokens
        .filter((t) => words.has(t))
        .reduce((sum, t) => sum + (idf.get(t) ?? 0), 0);
      return { ...r, distinctive };
    })
    .sort((a, b) => b.distinctive - a.distinctive || b.score - a.score)
    .slice(0, 6);
  const ids = results.map((r) => r.title.id);
  const availability =
    ids.length > 0
      ? await prisma.availability.findMany({
          where: { titleId: { in: ids }, isActive: true },
        })
      : [];
  const availabilityByTitle = new Map<string, Availability[]>();
  for (const row of availability) {
    const list = availabilityByTitle.get(row.titleId) ?? [];
    list.push(row);
    availabilityByTitle.set(row.titleId, list);
  }
  // Full Title rows for the matches (scorePlotQuery returns a Pick —
  // cost/audio fields live on the full row).
  const fullById = new Map(published.map((t) => [t.id, t]));
  return { page, results, fullById, availabilityByTitle };
});

// Facts Veereel actually has for a title — platform, episode count,
// verified cost to finish, language/audio. Anything unknown is left
// out, never guessed.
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

export async function generateMetadata({ params }: WhatDramaDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) return {};
  const { page, results, fullById } = data;
  const top = results[0] ? fullById.get(results[0].title.id) : undefined;
  const description = top
    ? `Most likely match: ${top.name} — ${top.synopsis ?? "a vertical drama in Veereel's catalogue"}. See why it matches and where to watch it.`
    : `No drama in Veereel's catalogue confidently matches "${page.query}" yet — see the closest matches and how to search.`;
  return {
    title: `${page.question} | Veereel`,
    description,
    alternates: { canonical: `/what-drama-is-this/${page.slug}` },
    openGraph: {
      title: `${page.question} | Veereel`,
      description,
      type: "website",
    },
    twitter: { card: "summary", title: `${page.question} | Veereel`, description },
  };
}

export default async function WhatDramaPage({ params }: WhatDramaDetailPageProps) {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data) notFound();
  const { page, results, fullById, availabilityByTitle } = data;
  const siteUrl = getSiteUrl();
  const top = results[0] ?? null;
  const rest = results.slice(1);
  const searchHref = `/search?q=${encodeURIComponent(page.query)}`;

  // Structured data: the question as an FAQ (the answer names the
  // top match, when there is one) plus the match list, so search
  // engines can show the answer directly. Both are built from the
  // same live results the page renders — never from a separate,
  // possibly drifting source.
  const topTitle = top ? fullById.get(top.title.id) : undefined;
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: page.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: topTitle
                ? `The most likely match is ${topTitle.name}. ${topTitle.synopsis ?? ""} See the full match on Veereel.`
                : `No drama in Veereel's catalogue confidently matches this plot yet. Try the plot search on Veereel for the closest matches.`,
            },
          },
        ],
      },
      {
        "@type": "ItemList",
        name: page.question,
        itemListElement: results.map((r, i) => {
          const t = fullById.get(r.title.id);
          return {
            "@type": "ListItem",
            position: i + 1,
            url: `${siteUrl}/title/${r.title.id}`,
            name: t?.name ?? r.title.name,
          };
        }),
      },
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
        What drama is this?
      </p>
      <h1 className="mb-4 max-w-3xl text-2xl font-bold leading-tight sm:text-3xl">{page.question}</h1>
      <p className="mb-10 max-w-3xl text-[var(--text-muted)]">{page.intro}</p>

      {!top ? (
        <section className="mb-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h2 className="mb-2 text-lg font-bold">No confident match yet</h2>
          <p className="text-[var(--text-muted)]">
            Nothing in Veereel&apos;s catalogue matches this plot closely enough to name it. That
            usually means the drama isn&apos;t in the catalogue yet, or it is listed under a
            different plot. Try the plot search — it scores every title against your description —
            or browse by mood to find something in the same spirit.
          </p>
          <Link
            href={searchHref}
            className="mt-4 inline-block rounded-full bg-[var(--accent-marigold)] px-4 py-2 text-sm font-semibold text-[var(--bg)]"
          >
            Try the plot search
          </Link>
        </section>
      ) : (
        <>
          <section className="mb-10">
            <p className="mb-3 font-mono text-xs uppercase tracking-wide text-[var(--accent-marigold)]">
              Most likely match
            </p>
            {(() => {
              const title = fullById.get(top.title.id);
              if (!title) return null;
              const rows = availabilityByTitle.get(title.id) ?? [];
              return (
                <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                  <h2 className="mb-1 text-xl font-bold">
                    <Link href={`/title/${title.id}`} className="hover:text-[var(--accent-marigold)]">
                      {title.name}
                    </Link>
                  </h2>
                  <p className="mb-3 font-mono text-xs uppercase tracking-wide text-[var(--accent-marigold)]">
                    {top.matchedOn}
                  </p>
                  {title.synopsis && <p className="mb-4 max-w-3xl">{title.synopsis}</p>}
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
                </article>
              );
            })()}
          </section>

          {page.notTheOne &&
            (() => {
              const guessed = results.find((r) => fullById.get(r.title.id)?.name === page.notTheOne?.name);
              return (
                <section className="mb-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
                  <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">
                    The title everyone guesses — and why it isn&apos;t the one
                  </p>
                  <h2 className="mb-2 text-lg font-bold">
                    {guessed ? (
                      <Link
                        href={`/title/${guessed.title.id}`}
                        className="hover:text-[var(--accent-marigold)]"
                      >
                        {page.notTheOne.name}
                      </Link>
                    ) : (
                      page.notTheOne.name
                    )}
                  </h2>
                  <p className="text-[var(--text-muted)]">{page.notTheOne.reason}</p>
                </section>
              );
            })()}

          {rest.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-lg font-bold">Other dramas that match this plot</h2>
              <ol className="space-y-4">
                {rest.map((r) => {
                  const title = fullById.get(r.title.id);
                  if (!title) return null;
                  const rows = availabilityByTitle.get(title.id) ?? [];
                  return (
                    <li
                      key={title.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                    >
                      <h3 className="mb-1 text-base font-bold">
                        <Link
                          href={`/title/${title.id}`}
                          className="hover:text-[var(--accent-marigold)]"
                        >
                          {title.name}
                        </Link>
                      </h3>
                      <p className="mb-2 font-mono text-xs uppercase tracking-wide text-[var(--accent-marigold)]">
                        {r.matchedOn}
                      </p>
                      {title.synopsis && (
                        <p className="mb-3 text-sm text-[var(--text-muted)]">{title.synopsis}</p>
                      )}
                      <p className="text-sm text-[var(--text-muted)]">
                        {factsFor(title, rows).join(" · ")}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-2 text-lg font-bold">Still not the one?</h2>
        <p className="mb-4 text-[var(--text-muted)]">
          Plots get retitled and re-dubbed across platforms, so the drama you remember may be
          listed under a different name. Describe it in your own words and the plot search will
          score every title in the catalogue against it — or browse by mood and language instead.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={searchHref}
            className="rounded-full bg-[var(--accent-marigold)] px-4 py-2 text-sm font-semibold text-[var(--bg)]"
          >
            Search this plot
          </Link>
          <Link
            href="/language"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent-marigold)]"
          >
            Browse by language
          </Link>
          <Link
            href="/"
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent-marigold)]"
          >
            Back to the guide
          </Link>
        </div>
      </section>
    </main>
  );
}
