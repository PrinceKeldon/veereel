import { Suspense } from "react";
import { MyKiligSignInForm } from "@/components/MyKiligSignInForm";

export const metadata = { title: "Sign in to My Kilig" };

/**
 * My Kilig sign-in — magic link by email, no password. This page
 * is separate from /kilig/signin on purpose: that one signs a
 * curator in (scrypt password, curator identity); this one signs a
 * viewer in (magic link, viewer identity). Two identities, two
 * doors, no shared code path.
 */
export default function MyKiligSignInPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col justify-center px-2 py-14">
      <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">My Kilig</p>
      <h1 className="mb-2 font-[var(--font-display)] text-2xl font-semibold uppercase text-[var(--text)]">
        Sign in
      </h1>
      <p className="mb-6 text-sm text-[var(--text-muted)]">
        Your diary and shelves follow you — phone to laptop — once you&apos;re signed in. No
        password, just your email.
      </p>
      <Suspense fallback={null}>
        <MyKiligSignInForm />
      </Suspense>
    </div>
  );
}
