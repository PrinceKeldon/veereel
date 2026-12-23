import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/kilig", label: "Kilig" },
  { href: "/titles", label: "Titles" },
  { href: "/buzz", label: "Buzz" },
  { href: "/curators", label: "Curators" },
  { href: "/pitches", label: "Pitches" },
  { href: "/pitch/new", label: "Pitch your story" },
  { href: "/privacy", label: "Privacy — what we remember" },
];

/**
 * The shared footer — new look: a giant outlined VEEREEL* wordmark,
 * then the fine print and the section links, all in big readable
 * type. `children` is for page-specific footer notes (the landing's
 * session-history note). The extra bottom padding on phones clears
 * the floating tab bar.
 */
export function SiteFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="mt-14 border-t border-[var(--border)] pb-28 pt-10 sm:pb-10">
      <p aria-hidden="true" className="display text-outline mb-8 text-center text-[clamp(72px,17.5vw,270px)] leading-none">
        Veereel<span className="text-[var(--accent)] [-webkit-text-stroke:0px]">*</span>
      </p>
      <p className="mb-4 text-base font-semibold text-[var(--text-muted)]">
        Veereel — the cable guide for vertical micro-drama. Feel it in ninety seconds.
      </p>
      <nav className="flex flex-wrap gap-x-6 gap-y-2 text-base" aria-label="Footer">
        {FOOTER_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      {children}
    </footer>
  );
}
