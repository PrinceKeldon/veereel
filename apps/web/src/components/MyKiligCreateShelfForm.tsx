"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** "New shelf" form on the My VeeWatch dashboard. Posts to the shelves API; on success it navigates to the new shelf. */
export function MyKiligCreateShelfForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/my-veewatch/shelves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = (await res.json()) as { shelf?: { id: string }; error?: string };
      setBusy(false);
      if (!res.ok || !data.shelf) {
        setError(data.error ?? "Something went wrong — try again.");
        return;
      }
      router.push(`/my-veewatch/shelves/${data.shelf.id}`);
    } catch {
      setBusy(false);
      setError("Something went wrong — try again.");
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={name}
        maxLength={80}
        onChange={(event) => setName(event.target.value)}
        placeholder="Name a new shelf…"
        aria-label="New shelf name"
        className="min-w-0 flex-1 rounded-xl border border-[var(--paper-line)] bg-white px-3 py-2 text-base text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] focus:border-[var(--accent)] focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy || !name.trim()}
        className="rounded-xl bg-[var(--accent)] px-4 py-2 text-base font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Creating…" : "Create shelf"}
      </button>
      {error && <p className="w-full text-base text-[var(--accent-rose)]">{error}</p>}
    </form>
  );
}
