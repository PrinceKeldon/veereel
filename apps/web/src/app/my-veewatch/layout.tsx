import Link from "next/link";
import { MobileTabBar } from "@/components/MobileTabBar";

/**
 * My VeeWatch's own chrome — a quiet header above the dashboard,
 * sign-in and settings pages. The discovery app lives at /discover
 * with its own layout; this is the personal half, so it gets its
 * own header and keeps the two identities visibly separate.
 *
 * The layout stays dark: sign-in, settings and the shelf pages
 * under it use dark tokens. Only the dashboard page renders its
 * own light paper section (the mockup's paper treatment) inside
 * this shell — the paper lives in my-veewatch/page.tsx, not here.
 */
export default function MyKiligLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 pb-28 sm:pb-16">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link href="/my-veewatch" className="display text-[26px] text-[var(--text)]" aria-label="My VeeWatch — home">
          My VeeWatch
        </Link>
        <nav className="flex items-center gap-1" aria-label="My VeeWatch">
          <Link
            href="/discover"
            className="rounded-full px-4 py-2 text-base font-bold text-[var(--text-muted)] transition-colors hover:bg-white/5 hover:text-[var(--text)]"
          >
            Discover
          </Link>
          <Link
            href="/my-veewatch/settings"
            className="rounded-full px-4 py-2 text-base font-bold text-[var(--text-muted)] transition-colors hover:bg-white/5 hover:text-[var(--text)]"
          >
            Settings
          </Link>
        </nav>
      </header>
      {children}
      <MobileTabBar />
    </main>
  );
}
