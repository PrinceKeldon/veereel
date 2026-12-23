import Link from "next/link";
import { getCurrentCurator } from "@/lib/curator-actions";

/**
 * The Collections identity entry point inside SiteNav — "Claim a name"
 * for a first-time visitor, or a link straight to their own profile
 * once they've claimed one. Marigold text on the dark bar, matching the
 * rest of the nav's outline-highlight treatment.
 */
export async function IdentityNavLink() {
  const curator = await getCurrentCurator();
  const linkClass =
    "rounded-full px-3 py-2 text-base font-bold text-[var(--text-muted)] transition-colors hover:bg-white/5 hover:text-[var(--text)]";

  if (curator) {
    return (
      <span className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link href={`/curator/${curator.displayName}`} className={linkClass}>
          {curator.displayName}&rsquo;s Collections
        </Link>
        <Link href="/settings" className={linkClass}>
          Settings
        </Link>
      </span>
    );
  }

  return (
    <Link href="/claim" className={linkClass}>
      Claim a name → start curating
    </Link>
  );
}
