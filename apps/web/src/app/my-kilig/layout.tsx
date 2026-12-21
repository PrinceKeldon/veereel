import Link from "next/link";

/**
 * My Kilig's own chrome — a quiet header above the dashboard,
 * sign-in and settings pages. The discovery app lives at /kilig
 * with its own layout; this is the personal half, so it gets its
 * own header and keeps the two identities visibly separate.
 */
export default function MyKiligLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 pb-16">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/my-kilig"
          className="font-mono text-[13px] uppercase tracking-wide text-[var(--accent-marigold)]"
        >
          My Kilig
        </Link>
        <nav className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-wide text-[var(--accent-marigold)]">
          <Link href="/kilig" className="hover:text-[var(--text)]">
            Discover
          </Link>
          <Link href="/my-kilig/settings" className="hover:text-[var(--text)]">
            Settings
          </Link>
        </nav>
      </header>
      {children}
    </main>
  );
}
