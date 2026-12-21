import { redirect } from "next/navigation";
import { getViewerSession } from "@/lib/my-kilig/session";
import {
  MyKiligDisplayNameForm,
  MyKiligLogoutButton,
  MyKiligDeleteAccountForm,
} from "@/components/MyKiligSettingsForms";

export const dynamic = "force-dynamic";

export const metadata = { title: "My Kilig settings" };

/**
 * My Kilig settings — the viewer's own controls: display name,
 * one-tap export (JSON/CSV) and one-tap account+history delete,
 * both self-serve as GDPR requires. No curator settings live here;
 * those stay on /kilig/settings.
 */
export default async function MyKiligSettingsPage() {
  const viewer = await getViewerSession();
  if (!viewer) redirect("/my-kilig/signin");

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-1 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">My Kilig</p>
      <h1 className="mb-8 font-[var(--font-display)] text-2xl font-semibold uppercase text-[var(--text)]">
        Settings
      </h1>

      <section className="mb-8">
        <p className="mb-2 text-sm text-[var(--text)]">Signed in as {viewer.email}</p>
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          You stay signed in on this device until you sign out — no expiry timer.
        </p>
        <MyKiligLogoutButton />
      </section>

      <section className="mb-8">
        <p className="mb-1.5 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">Display name</p>
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          Optional — it&apos;s how your name shows on your shelf. Email alone is enough.
        </p>
        <MyKiligDisplayNameForm initialDisplayName={viewer.displayName} />
      </section>

      <section className="mb-8">
        <p className="mb-1.5 font-mono text-xs uppercase tracking-wide text-[var(--text-muted)]">Your data</p>
        <p className="mb-3 text-sm text-[var(--text-muted)]">
          Everything your account holds — diary, follows, shelves — in one file, yours to keep.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/my-kilig/export?format=json"
            className="rounded-xl border border-[var(--accent-marigold)] px-4 py-2 text-sm font-semibold text-[var(--accent-marigold)] transition-colors hover:bg-[var(--accent-marigold)]/10"
          >
            Download as JSON
          </a>
          <a
            href="/api/my-kilig/export?format=csv"
            className="rounded-xl border border-[var(--accent-marigold)] px-4 py-2 text-sm font-semibold text-[var(--accent-marigold)] transition-colors hover:bg-[var(--accent-marigold)]/10"
          >
            Download as CSV
          </a>
        </div>
      </section>

      <details className="mt-4">
        <summary className="cursor-pointer text-sm text-[var(--accent-rose)] hover:underline">
          Delete my account
        </summary>
        <div className="mt-3 rounded-xl border border-[var(--accent-rose)]/40 bg-[var(--surface)] p-4">
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Permanently deletes your account, your diary, your follows and your shelves, and signs
            you out on every device. Titles in the catalogue are untouched. This can&apos;t be
            undone.
          </p>
          <MyKiligDeleteAccountForm />
        </div>
      </details>
    </div>
  );
}
