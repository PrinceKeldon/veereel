"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Display-name form on My VeeWatch settings — optional, 80 chars max, empty clears it. */
export function MyKiligDisplayNameForm({ initialDisplayName }: { initialDisplayName: string | null }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/my-veewatch/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      setBusy(false);
      if (!res.ok || data.error) {
        setMessage(data.error ?? "Something went wrong — try again.");
        return;
      }
      setMessage("Saved.");
      router.refresh();
    } catch {
      setBusy(false);
      setMessage("Something went wrong — try again.");
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={displayName}
        maxLength={80}
        onChange={(event) => setDisplayName(event.target.value)}
        placeholder="Your name (optional)"
        aria-label="Display name"
        className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-marigold)] focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[var(--accent-marigold)] px-4 py-2 text-base font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save"}
      </button>
      {message && <p className="w-full text-base text-[var(--text-muted)]">{message}</p>}
    </form>
  );
}

/** Logout — ends this device's session only; other devices stay signed in. */
export function MyKiligLogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/my-veewatch/auth/logout", { method: "POST" }).catch(() => undefined);
        router.push("/my-veewatch/signin");
        router.refresh();
      }}
      className="rounded-xl border border-[var(--border)] px-4 py-2 text-base font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent-marigold)] disabled:opacity-50"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

/**
 * Delete account — the one-tap erasure (GDPR Art. 17). Two taps
 * in the UI (arm, then confirm) because it can't be undone: the
 * account, diary, follows, shelves and every session on every
 * device are deleted. Titles in the catalogue are untouched.
 */
export function MyKiligDeleteAccountForm() {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className="text-base text-[var(--accent-rose)] hover:underline"
      >
        Delete my account and everything on it
      </button>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-2 text-base">
      <span className="text-[var(--text-muted)]">
        This deletes your account, diary, follows, shelves and sign-ins on every device. It can&apos;t be undone.
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await fetch("/api/my-veewatch/account", { method: "DELETE" }).catch(() => null);
          if (!res || !res.ok) {
            setBusy(false);
            setError("Something went wrong — try again.");
            return;
          }
          router.push("/my-veewatch/signin");
          router.refresh();
        }}
        className="rounded-xl bg-[var(--accent-rose)] px-3 py-1.5 text-base font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Yes, delete everything"}
      </button>
      <button type="button" onClick={() => setArmed(false)} className="text-[var(--text-muted)] underline underline-offset-2">
        Keep my account
      </button>
      {error && <span className="w-full text-[var(--accent-rose)]">{error}</span>}
    </span>
  );
}
