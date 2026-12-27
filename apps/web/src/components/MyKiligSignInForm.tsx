"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

/**
 * My VeeWatch sign-in — magic link by email, no password. Posts to
 * the API route (the same route the future VeeWatch app calls), so
 * the web form is a thin client of the API, not a second auth
 * implementation. The response never reveals whether the email was
 * already known; the success line is the same either way.
 */
export function MyKiligSignInForm() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  // returnTo comes from a locked watch page (?returnTo=/watch/…)
  // and rides along into the emailed link so the viewer lands back
  // on the episode after signing in.
  const returnTo = searchParams.get("returnTo");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string | null>(urlError);
  const [emailSent, setEmailSent] = useState(true);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    setMessage(null);
    try {
      const res = await fetch("/api/my-veewatch/auth/request-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, returnTo: returnTo ?? undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; emailSent?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setState("error");
        setMessage(data.error ?? "Something went wrong — try again.");
        return;
      }
      setEmailSent(data.emailSent ?? true);
      setMessage(data.message ?? "Check your inbox for your sign-in link.");
      setState("sent");
    } catch {
      setState("error");
      setMessage("Something went wrong — try again.");
    }
  }

  if (state === "sent") {
    return (
      <div>
        <p className="mb-2 text-base text-[var(--text)]">{message}</p>
        {!emailSent && (
          <p className="text-base text-[var(--text-muted)]">
            The link was created but email sending isn&apos;t set up on the site yet — it will go out
            once that&apos;s finished. Nothing about your account changes in the meantime.
          </p>
        )}
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-4 text-base text-[var(--accent-marigold)] underline underline-offset-2 hover:text-[var(--text)]"
        >
          Send another link
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div>
        <label htmlFor="my-veewatch-email" className="mb-1.5 block text-base text-[var(--text)]">
          Email
        </label>
        <input
          id="my-veewatch-email"
          name="email"
          type="email"
          required
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-marigold)] focus:outline-none"
        />
      </div>
      {message && <p className="text-base text-[var(--accent-rose)]">{message}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-xl bg-[var(--accent-marigold)] px-4 py-2.5 text-base font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {state === "sending" ? "Sending…" : "Email me a sign-in link"}
      </button>
      <p className="text-base text-[var(--text-muted)]">
        No password to remember. The link works once and expires in 30 minutes — and once
        you&apos;re in, you stay signed in until you hit logout.
        {returnTo && " You'll land back on the episode after signing in."}
      </p>
    </form>
  );
}
