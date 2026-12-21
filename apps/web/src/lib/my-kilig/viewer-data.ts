import { prisma } from "@/lib/prisma";
import {
  cheapestAvailability,
  cheapestRouteLabel,
  formatCost,
  type AvailabilityCostRow,
} from "@/lib/costToFinish";
import type { WatchStatus } from "@/generated/prisma/client";

/**
 * Shared reads for My Kilig — one place that knows what a saved
 * title looks like to its viewer, so the API routes (for the future
 * VeeWatch app) and the web pages never drift apart. Every saved
 * title carries its cost to finish and cheapest platform (the
 * differentiator): both come from data already on the title —
 * never guessed, never invented; a title with no cost data simply
 * shows no cost line.
 */

export interface SavedTitleCost {
  /** "about $26.35 to finish" / "Free to finish" / null when nothing honest can be said. */
  costLine: string | null;
  /** "Free on ReelShort" / "From $0.99 per episode on DramaBox" / null when no priced route exists. */
  cheapestLine: string | null;
}

export interface SavedTitle {
  id: string;
  name: string;
  language: string;
  moodTags: string[];
  tropeTags: string[];
  pacing: "fast" | "medium" | "slow" | null;
  coverImageUrl: string | null;
  episodeCount: number | null;
  cost: SavedTitleCost;
}

function toSavedTitleCost(
  cost: {
    freeEpisodeCount: number | null;
    firstLockedEpisode: number | null;
    costToFinishCents: number | null;
    costCurrency: string | null;
    episodeCount: number | null;
  },
  availability: AvailabilityCostRow[]
): SavedTitleCost {
  let costLine: string | null = null;
  const freeToFinish =
    cost.episodeCount != null && cost.freeEpisodeCount != null && cost.freeEpisodeCount >= cost.episodeCount;
  if (freeToFinish) {
    costLine = "Free to finish";
  } else if (cost.costToFinishCents != null) {
    costLine = `About ${formatCost(cost.costToFinishCents, cost.costCurrency)} to finish`;
  } else if (cost.freeEpisodeCount != null) {
    costLine = `${cost.freeEpisodeCount} free episode${cost.freeEpisodeCount === 1 ? "" : "s"}`;
  }
  const cheapest = cheapestAvailability(availability);
  return { costLine, cheapestLine: cheapest ? cheapestRouteLabel(cheapest) : null };
}

const titleSelect = {
  id: true,
  name: true,
  language: true,
  moodTags: true,
  tropeTags: true,
  pacing: true,
  coverImageUrl: true,
  episodeCount: true,
  freeEpisodeCount: true,
  firstLockedEpisode: true,
  costToFinishCents: true,
  costCurrency: true,
  availability: {
    where: { isActive: true },
    select: { platform: true, priceModel: true, priceAmountCents: true, currency: true },
  },
} as const;

type TitleRow = {
  id: string;
  name: string;
  language: string;
  moodTags: string[];
  tropeTags: string[];
  pacing: "fast" | "medium" | "slow" | null;
  coverImageUrl: string | null;
  episodeCount: number | null;
  freeEpisodeCount: number | null;
  firstLockedEpisode: number | null;
  costToFinishCents: number | null;
  costCurrency: string | null;
  availability: AvailabilityCostRow[];
};

function toSavedTitle(row: TitleRow): SavedTitle {
  return {
    id: row.id,
    name: row.name,
    language: row.language,
    moodTags: row.moodTags,
    tropeTags: row.tropeTags,
    pacing: row.pacing,
    coverImageUrl: row.coverImageUrl,
    episodeCount: row.episodeCount,
    cost: toSavedTitleCost(
      {
        freeEpisodeCount: row.freeEpisodeCount,
        firstLockedEpisode: row.firstLockedEpisode,
        costToFinishCents: row.costToFinishCents,
        costCurrency: row.costCurrency,
        episodeCount: row.episodeCount,
      },
      row.availability
    ),
  };
}

export interface WatchEntry {
  title: SavedTitle;
  status: WatchStatus;
  currentEpisode: number;
  updatedAt: Date;
}

export async function getViewerWatchStates(viewerId: string): Promise<WatchEntry[]> {
  const rows = await prisma.watchState.findMany({
    where: { viewerId },
    orderBy: { updatedAt: "desc" },
    include: { title: { select: titleSelect } },
  });
  return rows.map((row) => ({
    title: toSavedTitle(row.title),
    status: row.status,
    currentEpisode: row.currentEpisode,
    updatedAt: row.updatedAt,
  }));
}

export interface FollowEntry {
  title: SavedTitle;
  notifyEmail: boolean;
  /** Episodes added since the follow was created — null when the count was unknown then or now. */
  newEpisodes: number | null;
  createdAt: Date;
}

export async function getViewerFollows(viewerId: string): Promise<FollowEntry[]> {
  const rows = await prisma.titleFollow.findMany({
    where: { viewerId },
    orderBy: { createdAt: "desc" },
    include: { title: { select: titleSelect } },
  });
  return rows.map((row) => ({
    title: toSavedTitle(row.title),
    notifyEmail: row.notifyEmail,
    newEpisodes:
      row.episodeCountAtFollow != null && row.title.episodeCount != null
        ? Math.max(0, row.title.episodeCount - row.episodeCountAtFollow)
        : null,
    createdAt: row.createdAt,
  }));
}

export interface ShelfSummary {
  id: string;
  name: string;
  itemCount: number;
  shareToken: string | null;
  updatedAt: Date;
}

export async function getViewerShelves(viewerId: string): Promise<ShelfSummary[]> {
  const rows = await prisma.viewerShelf.findMany({
    where: { viewerId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { items: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    itemCount: row._count.items,
    shareToken: row.shareToken,
    updatedAt: row.updatedAt,
  }));
}

export interface ShelfDetail extends ShelfSummary {
  items: { title: SavedTitle; note: string; createdAt: Date }[];
}

export async function getViewerShelf(viewerId: string, shelfId: string): Promise<ShelfDetail | null> {
  const shelf = await prisma.viewerShelf.findFirst({
    where: { id: shelfId, viewerId },
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: { title: { select: titleSelect } },
      },
      _count: { select: { items: true } },
    },
  });
  if (!shelf) return null;
  return {
    id: shelf.id,
    name: shelf.name,
    itemCount: shelf._count.items,
    shareToken: shelf.shareToken,
    updatedAt: shelf.updatedAt,
    items: shelf.items.map((item) => ({ title: toSavedTitle(item.title), note: item.note, createdAt: item.createdAt })),
  };
}

/** The public, read-only view of a shelf shared by link — no owner identity is ever exposed. */
export async function getSharedShelf(
  shareToken: string
): Promise<{ name: string; items: { title: SavedTitle; note: string }[] } | null> {
  const shelf = await prisma.viewerShelf.findUnique({
    where: { shareToken },
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: { title: { select: titleSelect } },
      },
    },
  });
  if (!shelf) return null;
  return {
    name: shelf.name,
    items: shelf.items.map((item) => ({ title: toSavedTitle(item.title), note: item.note })),
  };
}

/** One-tap export (GDPR Art. 20): everything the account holds, in one JSON document. */
export async function buildViewerExport(viewerId: string): Promise<Record<string, unknown> | null> {
  const viewer = await prisma.viewer.findUnique({
    where: { id: viewerId },
    select: { email: true, displayName: true, emailVerifiedAt: true, createdAt: true },
  });
  if (!viewer) return null;
  const [watchStates, follows, shelves] = await Promise.all([
    prisma.watchState.findMany({
      where: { viewerId },
      include: { title: { select: { name: true, episodeCount: true } } },
    }),
    prisma.titleFollow.findMany({
      where: { viewerId },
      include: { title: { select: { name: true, episodeCount: true } } },
    }),
    prisma.viewerShelf.findMany({
      where: { viewerId },
      include: { items: { include: { title: { select: { name: true } } } } },
    }),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    viewer: {
      email: viewer.email,
      displayName: viewer.displayName,
      emailVerifiedAt: viewer.emailVerifiedAt?.toISOString() ?? null,
      createdAt: viewer.createdAt.toISOString(),
    },
    watchStates: watchStates.map((w) => ({
      title: w.title.name,
      titleEpisodeCount: w.title.episodeCount,
      status: w.status,
      currentEpisode: w.currentEpisode,
      updatedAt: w.updatedAt.toISOString(),
    })),
    follows: follows.map((f) => ({
      title: f.title.name,
      notifyEmail: f.notifyEmail,
      episodeCountAtFollow: f.episodeCountAtFollow,
      createdAt: f.createdAt.toISOString(),
    })),
    shelves: shelves.map((s) => ({
      name: s.name,
      items: s.items.map((i) => ({ title: i.title.name, note: i.note })),
    })),
  };
}

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/** The same export as CSV — one section per list, so it opens cleanly in a spreadsheet. */
export async function buildViewerExportCsv(viewerId: string): Promise<string | null> {
  const data = await buildViewerExport(viewerId);
  if (!data) return null;
  const lines: string[] = [];
  const viewer = data.viewer as { email: string; displayName: string | null };
  lines.push(`viewer,${csvEscape(viewer.email)},${csvEscape(viewer.displayName ?? "")}`);
  lines.push("");
  lines.push("watchStates");
  lines.push("title,status,currentEpisode,titleEpisodeCount");
  for (const w of data.watchStates as { title: string; status: string; currentEpisode: number; titleEpisodeCount: number | null }[]) {
    lines.push(
      [csvEscape(w.title), w.status, String(w.currentEpisode), w.titleEpisodeCount == null ? "" : String(w.titleEpisodeCount)].join(",")
    );
  }
  lines.push("");
  lines.push("follows");
  lines.push("title,notifyEmail");
  for (const f of data.follows as { title: string; notifyEmail: boolean }[]) {
    lines.push([csvEscape(f.title), String(f.notifyEmail)].join(","));
  }
  lines.push("");
  lines.push("shelves");
  lines.push("shelf,title,note");
  for (const s of data.shelves as { name: string; items: { title: string; note: string }[] }[]) {
    for (const item of s.items) {
      lines.push([csvEscape(s.name), csvEscape(item.title), csvEscape(item.note)].join(","));
    }
  }
  return lines.join("\n");
}
