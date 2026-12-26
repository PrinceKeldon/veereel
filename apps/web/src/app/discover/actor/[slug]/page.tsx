import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import { getActorBySlug } from "@/lib/actors";
import { TitleCard } from "@/components/TitleCard";

interface ActorPageProps {
  params: Promise<{ slug: string }>;
}

async function getActorTitles(actorId: string) {
  // Filmography: published, non-draft titles only — an actor whose
  // titles are all drafts has no public page (see below). Ordered by
  // most recently added first, same as /platform/[slug].
  // Availability is fetched only for the "Watch on …" line under each
  // title — platform names come from real Availability rows, never
  // guessed.
  const links = await prisma.titleActor.findMany({
    where: {
      actorId,
      title: { isPublished: true, curatorDraft: false },
    },
    orderBy: { title: { createdAt: "desc" } },
    select: {
      title: {
        select: {
          id: true,
          name: true,
          language: true,
          moodTags: true,
          tropeTags: true,
          coverImageUrl: true,
          episodeCount: true,
          pacing: true,
          availability: {
            where: { isActive: true },
            select: { platform: true },
          },
        },
      },
    },
  });
  return links.map((l) => l.title);
}

export async function generateMetadata({ params }: ActorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const actor = await getActorBySlug(prisma, slug);
  if (!actor) return {};
  const titles = await getActorTitles(actor.id);
  if (titles.length === 0) return {};
  const description =
    titles.length === 1
      ? `Dramas starring ${actor.name} on Veereel — ${titles[0].name}.`
      : `Dramas starring ${actor.name} on Veereel — ${titles.length} titles, including ${titles
          .slice(0, 3)
          .map((t) => t.name)
          .join(", ")}.`;
  return {
    title: actor.name,
    description,
    // Canonical is the pretty URL (/actor/<slug>), not the real route
    // (/discover/actor/<slug>) — same convention as title pages.
    alternates: { canonical: `/actor/${actor.slug}` },
    openGraph: { title: actor.name, description, type: "website" },
    twitter: { card: "summary", title: actor.name, description },
  };
}

export default async function ActorPage({ params }: ActorPageProps) {
  const { slug } = await params;
  const actor = await getActorBySlug(prisma, slug);
  if (!actor) notFound();

  const titles = await getActorTitles(actor.id);
  // No public filmography yet (all this actor's titles are drafts):
  // 404 rather than an empty page, so draft-only actors never get a
  // public URL — same rule as the sitemap, which only lists actors
  // with at least one published title.
  if (titles.length === 0) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: actor.name,
    url: `${getSiteUrl()}/actor/${actor.slug}`,
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-14 pb-20">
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

      <header className="mb-10">
        <p className="mb-1 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Actor</p>
        <h1 className="font-[var(--font-display)] text-2xl font-semibold uppercase text-[var(--text)] sm:text-3xl">
          {actor.name}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          {titles.length} {titles.length === 1 ? "title" : "titles"} on Veereel
        </p>
      </header>

      <section>
        <p className="mb-3 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
          Filmography
        </p>
        <div className="flex flex-wrap gap-4">
          {titles.map((title) => {
            const platforms = [...new Set(title.availability.map((a) => a.platform))];
            return (
              <div key={title.id} className="w-[164px] sm:w-[180px] lg:w-[200px]">
                <TitleCard title={title} />
                {platforms.length > 0 && (
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    Watch on {platforms.join(", ")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
