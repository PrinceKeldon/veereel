import Image from "next/image";
import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/discover", label: "Discover" },
  { href: "/titles", label: "Titles" },
  { href: "/buzz", label: "Buzz" },
  { href: "/curators", label: "Curators" },
  { href: "/pitches", label: "Pitches" },
  { href: "/pitch/new", label: "Pitch your story" },
  { href: "/privacy", label: "Privacy — what we remember" },
];

/**
 * The shared footer — new look: the VeeWatch gold V mark above a
 * giant VEEREEL.TV wordmark in VeeWatch gold, then the fine print
 * and the section links, all in big readable type. `children` is for
 * page-specific footer notes (the landing's session-history note).
 * The extra bottom padding on phones clears the floating tab bar.
 */
export function SiteFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="mt-14 border-t border-[var(--border)] pb-28 pt-10 sm:pb-10">
      <Image
        src="/v-mark.png"
        alt=""
        width={72}
        height={66}
        className="mx-auto mb-6 h-[64px] w-auto"
      />
      <p aria-hidden="true" className="mb-8 text-center text-[clamp(56px,13vw,200px)] font-black leading-none tracking-tight text-[var(--gold)]">
        VEEREEL.TV
      </p>
      <p className="mb-4 text-base font-semibold text-[var(--text-muted)]">
        Veereel — the cable guide for vertical micro-drama.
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
