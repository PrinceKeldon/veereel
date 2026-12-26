"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The owner controls on a shelf page: rename, delete, share-by-link
 * and per-item note editing / removal. Share creates an unguessable
 * link (/my-veewatch/shelf/[token]); revoking it kills the old link
 * immediately. Nothing here ever reveals the owner's identity to a
 * link visitor — the public shelf page shows the shelf, not the
 * viewer.
 */
export function MyKiligShelfControls({
  shelfId,
  shelfName,
  shareToken,
}: {
  shelfId: string;
  shelfName: string;
  shareToken: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(shelfName);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shared, setShared] = useState(shareToken !== null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function callApi(path: string, init: RequestInit): Promise<{ error?: string; shareUrl?: string | null }> {
    const res = await fetch(path, init);
    try {
      return (await res.json()) as { error?: string; shareUrl?: string | null };
    } catch {
      return { error: "Something went wrong — try again." };
    }
  }

  async function rename() {
    if (!name.trim() || name.trim() === shelfName) return;
    setBusy(true);
    const data = await callApi(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    setBusy(false);
    if (data.error) return setMessage(data.error);
    setMessage("Renamed.");
    router.refresh();
  }

  async function toggleShare(enabled: boolean) {
    setBusy(true);
    const data = await callApi(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    setBusy(false);
    if (data.error) return setMessage(data.error);
    setShared(enabled);
    setShareUrl(data.shareUrl ?? null);
    setMessage(enabled ? "Share link created — anyone with it can view this shelf." : "Share link revoked.");
    router.refresh();
  }

  async function removeShelf() {
    setBusy(true);
    await callApi(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}`, { method: "DELETE" });
    router.push("/my-veewatch");
  }

  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          aria-label="Shelf name"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent-marigold)] focus:outline-none"
        />
        <button
          type="button"
          disabled={busy}
          onClick={rename}
          className="rounded-xl border border-[var(--accent-marigold)] px-3 py-2 text-sm font-semibold text-[var(--accent-marigold)] transition-colors hover:bg-[var(--accent-marigold)]/10 disabled:opacity-50"
        >
          Rename
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => toggleShare(!shared)}
          aria-pressed={shared}
          className={`rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase transition-colors disabled:opacity-50 ${
            shared
              ? "border-[var(--accent-marigold)] bg-[var(--accent-marigold)]/10 text-[var(--text)]"
              : "border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent-marigold)]"
          }`}
        >
          {shared ? "Shared by link ✓" : "Share by link"}
        </button>
        {shared && shareUrl && (
          <span className="break-all text-sm text-[var(--text-muted)]">
            {shareUrl}{" "}
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(shareUrl).catch(() => undefined)}
              className="text-[var(--accent-marigold)] underline underline-offset-2"
            >
              Copy
            </button>
          </span>
        )}
        {shared && !shareUrl && (
          <span className="text-sm text-[var(--text-muted)]">
            This shelf has a share link. Turn sharing off and on again to see a fresh link here.
          </span>
        )}
      </div>

      <div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="text-sm text-[var(--accent-rose)] hover:underline"
          >
            Delete this shelf
          </button>
        ) : (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[var(--text-muted)]">Delete this shelf and its notes? The titles stay on Veereel.</span>
            <button
              type="button"
              disabled={busy}
              onClick={removeShelf}
              className="rounded-xl bg-[var(--accent-rose)] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Yes, delete
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="text-[var(--text-muted)] underline underline-offset-2">
              Keep it
            </button>
          </span>
        )}
      </div>

      {message && <p className="text-sm text-[var(--text-muted)]">{message}</p>}
    </div>
  );
}

/** One item's note editor + remove button, used on the shelf page. */
export function MyKiligShelfItemControls({
  shelfId,
  titleId,
  initialNote,
}: {
  shelfId: string;
  titleId: string;
  initialNote: string;
}) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function saveNote() {
    setBusy(true);
    const res = await fetch(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}/items`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleId, note: note.trim() }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok || data.error) return setMessage(data.error ?? "Something went wrong.");
    setMessage("Note saved.");
    router.refresh();
  }

  async function removeItem() {
    setBusy(true);
    await fetch(`/api/my-veewatch/shelves/${encodeURIComponent(shelfId)}/items?titleId=${encodeURIComponent(titleId)}`, {
      method: "DELETE",
    }).catch(() => undefined);
    router.refresh();
  }

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input
          type="text"
          value={note}
          maxLength={140}
          onChange={(event) => setNote(event.target.value)}
          placeholder="One-line note…"
          aria-label="Note for this title"
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-marigold)] focus:outline-none"
        />
        <button
          type="button"
          disabled={busy || note.trim() === initialNote}
          onClick={saveNote}
          className="rounded-xl border border-[var(--accent-marigold)] px-3 py-1.5 text-sm font-semibold text-[var(--accent-marigold)] transition-colors hover:bg-[var(--accent-marigold)]/10 disabled:opacity-50"
        >
          Save note
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={removeItem}
          className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--text-muted)] transition-colors hover:border-[var(--accent-rose)] hover:text-[var(--accent-rose)] disabled:opacity-50"
        >
          Remove
        </button>
      </div>
      {message && <p className="text-sm text-[var(--text-muted)]">{message}</p>}
    </div>
  );
}
