"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { WatchStatus } from "@/generated/prisma/client";

/**
 * The My VeeWatch controls on a title page: diary status, episode
 * check-in, follow, and add-to-shelf. All four talk to the same
 * /api/my-veewatch routes the future VeeWatch app will call — the
 * page is a client of the API, not a parallel implementation.
 *
 * The check-in is the viewer's own word ("I'm on ep 23") — no
 * platform sync exists to correct it, so the number is taken as
 * given and bounded only by the title's own episode count.
 */

const STATUSES: { value: WatchStatus; label: string }[] = [
  { value: "QUEUED", label: "Queued" },
  { value: "WATCHING", label: "Watching" },
  { value: "FINISHED", label: "Finished" },
  { value: "DROPPED", label: "Dropped" },
];

interface MyKiligTitleControlsProps {
  titleId: string;
  episodeCount: number | null;
  initialStatus: WatchStatus | null;
  initialEpisode: number;
  initialFollowed: boolean;
  initialNotifyEmail: boolean;
  shelves: { id: string; name: string }[];
}

export function MyKiligTitleControls({
  titleId,
  episodeCount,
  initialStatus,
  initialEpisode,
  initialFollowed,
  initialNotifyEmail,
  shelves,
}: MyKiligTitleControlsProps) {
  const router = useRouter();
  const [status, setStatus] = useState<WatchStatus | null>(initialStatus);
  const [episode, setEpisode] = useState(String(initialEpisode || ""));
  const [followed, setFollowed] = useState(initialFollowed);
  const [notifyEmail, setNotifyEmail] = useState(initialNotifyEmail);
  const [shelfId, setShelfId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function callApi(path: string, init: RequestInit): Promise<{ error?: string }> {
    const res = await fetch(path, init);
    try {
      return (await res.json()) as { error?: string };
    } catch {
      return { error: "Something went wrong — try again." };
    }
  }

  async function setWatch(next: { status?: WatchStatus; currentEpisode?: number }) {
    setBusy(true);
    setMessage(null);
    const data = await callApi("/api/my-veewatch/watch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, ...next }),
    });
    setBusy(false);
    if (data.error) {
      setMessage(data.error);
      return;
    }
    if (next.status) setStatus(next.status);
    if (next.currentEpisode !== undefined) {
      setEpisode(String(next.currentEpisode));
      if (status !== "FINISHED" && status !== "DROPPED") setStatus("WATCHING");
    }
    router.refresh();
  }

  async function toggleFollow() {
    setBusy(true);
    setMessage(null);
    if (followed) {
      const data = await callApi(`/api/my-veewatch/follows?titleId=${encodeURIComponent(titleId)}`, { method: "DELETE" });
      setBusy(false);
      if (data.error) return setMessage(data.error);
      setFollowed(false);
      setNotifyEmail(false);
    } else {
      const data = await callApi("/api/my-veewatch/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titleId, notifyEmail }),
      });
      setBusy(false);
      if (data.error) return setMessage(data.error);
      setFollowed(true);
    }
    router.refresh();
  }

  async function toggleNotifyEmail(next: boolean) {
    setNotifyEmail(next);
    if (!followed) return;
    const data = await callApi("/api/my-veewatch/follows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, notifyEmail: next }),
    });
    if (data.error) setMessage(data.error);
  }

  async function addToShelf(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shelfId) return;
    setBusy(true);
    setMessage(null);
    const data = await callApi(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, note }),
    });
    setBusy(false);
    if (data.error) return setMessage(data.error);
    setMessage("Saved to your shelf.");
    setNote("");
    router.refresh();
  }

  const episodeNumber = episode === "" ? null : Number(episode);

  return (
    <section className="mb-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-wide text-[var(--text-muted)]">My VeeWatch</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            disabled={busy}
            onClick={() => setWatch({ status: s.value })}
            aria-pressed={status === s.value}
            className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors disabled:opacity-50 ${
              status === s.value
                ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <form
        className="mb-4 flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (episodeNumber === null || !Number.isInteger(episodeNumber) || episodeNumber < 0) {
            setMessage("Enter a whole episode number, 0 or more.");
            return;
          }
          setWatch({ currentEpisode: episodeNumber });
        }}
      >
        <label htmlFor="my-veewatch-episode" className="text-sm text-[var(--text-muted)]">
          I&apos;m on episode
        </label>
        <input
          id="my-veewatch-episode"
          type="number"
          min={0}
          max={episodeCount ?? undefined}
          inputMode="numeric"
          value={episode}
          onChange={(event) => setEpisode(event.target.value)}
          placeholder="0"
          className="w-20 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)] focus:border-[var(--accent-marigold)] focus:outline-none"
        />
        {episodeCount != null && <span className="text-sm text-[var(--text-muted)]">of {episodeCount}</span>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-[var(--accent-marigold)] px-3 py-1.5 text-sm font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          Save
        </button>
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={toggleFollow}
          aria-pressed={followed}
          className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors disabled:opacity-50 ${
            followed
              ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
              : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
          }`}
        >
          {followed ? "Following ✓" : "Follow this title"}
        </button>
        {followed && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(event) => toggleNotifyEmail(event.target.checked)}
              className="accent-[var(--accent-marigold)]"
            />
            Email me when it updates
          </label>
        )}
      </div>

      {shelves.length > 0 && (
        <form onSubmit={addToShelf} className="flex flex-wrap items-center gap-2">
          <select
            value={shelfId}
            onChange={(event) => setShelfId(event.target.value)}
            aria-label="Add to shelf"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)] focus:border-[var(--accent-marigold)] focus:outline-none"
          >
            <option value="">Add to a shelf…</option>
            {shelves.map((shelf) => (
              <option key={shelf.id} value={shelf.id}>
                {shelf.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={note}
            maxLength={140}
            onChange={(event) => setNote(event.target.value)}
            placeholder="One-line note (optional)"
            aria-label="Note for this title"
            className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-marigold)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !shelfId}
            className="rounded-xl border border-[var(--accent-marigold)] px-3 py-1.5 text-sm font-semibold text-[var(--accent-marigold)] transition-colors hover:bg-[var(--accent-marigold)]/10 disabled:opacity-50"
          >
            Save
          </button>
        </form>
      )}

      {message && <p className="mt-3 text-sm text-[var(--text-muted)]">{message}</p>}
    </section>
  );
}
