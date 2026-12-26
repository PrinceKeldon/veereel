"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

/**
 * "+ Shelf" on a curator post — save the post's title to one of
 * the viewer's own shelves via the existing
 * POST /api/my-veewatch/shelves/[id]/items (same call
 * MyKiligTitleControls makes). The note is the viewer's own line
 * for the title, optional, capped at 140 characters like the
 * shelf API enforces. A 401 (session expired) sends the viewer
 * to sign in again.
 */
export function CuratorPostShelfButton({
  titleId,
  shelves,
}: {
  titleId: string;
  shelves: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [shelfId, setShelfId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shelfId || busy) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, note: note.trim() }),
    });
    setBusy(false);
    if (res.status === 401) {
      router.push("/my-veewatch/signin");
      return;
    }
    let data: { error?: string } = {};
    try {
      data = (await res.json()) as typeof data;
    } catch {
      data = { error: "Something went wrong — try again." };
    }
    if (!res.ok) {
      setMessage(data.error ?? "Something went wrong — try again.");
      return;
    }
    setMessage("Saved to your shelf.");
    setNote("");
    router.refresh();
  }

  if (shelves.length === 0) {
    return (
      <p className="text-base text-[var(--paper-muted)]">
        No shelves yet —{" "}
        <Link href="/my-veewatch?tab=shelves" className="font-semibold text-[var(--accent)] underline underline-offset-2">
          create one on the Shelves tab
        </Link>
        .
      </p>
    );
  }

  return (
    <form onSubmit={save} className="flex flex-wrap items-center gap-2">
      <select
        value={shelfId}
        onChange={(event) => setShelfId(event.target.value)}
        aria-label="Add to shelf"
        className="rounded-full border border-[var(--paper-line)] bg-[var(--paper)] px-4 py-2 text-base text-[var(--paper-ink)] focus:border-[var(--accent)] focus:outline-none"
      >
        <option value="">+ Shelf…</option>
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
        className="min-w-0 flex-1 rounded-full border border-[var(--paper-line)] bg-[var(--paper)] px-4 py-2 text-base text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] focus:border-[var(--accent)] focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy || !shelfId}
        className="rounded-full border border-[var(--accent)] px-4 py-2 text-base font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
      >
        Save
      </button>
      {message && <p className="w-full text-base text-[var(--paper-muted)]">{message}</p>}
    </form>
  );
}
