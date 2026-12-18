import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { clearMyHistory } from "@/lib/actions";

export const metadata: Metadata = {
  title: "Privacy — what we remember",
  description:
    "Veereel remembers what you viewed and reacted to on this device, only to shape the Picked for you rail. No account, no name, no email, no third-party trackers.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 pb-16">
      <SiteNav />

      <header className="mb-8 max-w-2xl">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.35em] text-[var(--text-muted)]">
          Veereel.tv
        </p>
        <h1 className="mb-4 font-[var(--font-display)] text-3xl font-semibold uppercase leading-none text-[var(--text)] sm:text-4xl">
          Privacy — what we remember
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-muted)]">
          Short version: Veereel remembers what you watched and liked <em>on this device</em>, only so
          it can pick better dramas for you. There is no account, no name, no email — and nothing is
          shared with anyone.
        </p>
      </header>

      <section className="mb-8 max-w-2xl space-y-4 text-base leading-relaxed text-[var(--text)]">
        <h2 className="font-[var(--font-display)] text-xl font-semibold uppercase tracking-wide">
          What is remembered
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-[var(--text-muted)]">
          <li>Titles you opened, reacted to with an emoji, or tapped “Watch on” for.</li>
          <li>Searches you ran on the site.</li>
          <li>
            Nothing else. No name, email, or account; no location, no device fingerprint, no
            third-party trackers.
          </li>
        </ul>

        <h2 className="pt-4 font-[var(--font-display)] text-xl font-semibold uppercase tracking-wide">
          How it is stored
        </h2>
        <p className="text-[var(--text-muted)]">
          Your browser holds one anonymous session cookie (<span className="font-mono text-sm">kilig_session_id</span>,
          kept for a year). The site stores your views and reactions against that random ID — it
          cannot be tied to you, and it does not follow you to another device or browser.
        </p>

        <h2 className="pt-4 font-[var(--font-display)] text-xl font-semibold uppercase tracking-wide">
          What it is used for
        </h2>
        <p className="text-[var(--text-muted)]">
          Only the “Picked for you” rail on the home page: dramas similar — same tropes, moods,
          cast, language — to the ones you actually reacted to or watched. Every recommendation
          says which title it is based on. If you have not reacted to or watched much yet, the rail
          simply does not appear and you see the same trending and latest rails as everyone else.
        </p>

        <h2 className="pt-4 font-[var(--font-display)] text-xl font-semibold uppercase tracking-wide">
          Clearing it
        </h2>
        <p className="text-[var(--text-muted)]">
          You can erase everything this session has logged, any time — use the button below, or the
          “Clear my history” link in the footer of the home page. That deletes your logged views,
          reactions, watch-out clicks and searches, and gives your browser a fresh anonymous
          session, so the cleared history cannot be linked back to you.
        </p>
        <p className="text-[var(--text-muted)]">
          One honest side effect: if you voted in a title’s Skip Meter (“when did it hook you?”),
          that vote disappears from that title’s community tally too — it was your vote. And a
          reaction you clear can simply be tapped again.
        </p>
        <form action={clearMyHistory}>
          <button
            type="submit"
            className="inline-block rounded-full bg-[var(--accent-marigold)] px-7 py-3.5 text-sm font-bold tracking-wide text-[var(--bg)] transition-transform hover:scale-105"
          >
            Clear my history
          </button>
        </form>

        <p className="pt-4 text-sm text-[var(--text-muted)]">
          Questions? <Link href="/kilig" className="underline underline-offset-2">Open Kilig</Link> or
          head back to the <Link href="/" className="underline underline-offset-2">home page</Link>.
        </p>
      </section>
    </main>
  );
}
