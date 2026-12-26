"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Follow / unfollow a curator from My VeeWatch — the viewer-side
 * counterpart to the curator-to-curator FollowButton. Optimistic
 * toggle against /api/my-veewatch/curator-follows; a 401 (session
 * expired) sends the viewer to sign in again, and any other
 * failure reverts the toggle.
 */
export function ViewerFollowCuratorButton({
  curatorId,
  initialFollowing,
  tone = "paper",
}: {
  curatorId: string;
  initialFollowing: boolean;
  // The surface the button sits on: "paper" is My VeeWatch's light
  // dashboard; "dark" is the curators directory. Only the
  // Following state's fill changes — the Follow state is solid
  // accent on both.
  tone?: "paper" | "dark";
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !following;
    setFollowing(next); // optimistic — reverted below if the request didn't land
    setBusy(true);
    const res = await fetch(
      next
        ? "/api/my-veewatch/curator-follows"
        : `/api/my-veewatch/curator-follows?curatorId=${encodeURIComponent(curatorId)}`,
      next
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ curatorId }),
          }
        : { method: "DELETE" }
    );
    setBusy(false);
    if (res.status === 401) {
      router.push("/my-veewatch/signin");
      return;
    }
    if (!res.ok) {
      setFollowing(!next);
      return;
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={`rounded-full border px-5 py-2 text-base font-semibold transition-colors disabled:opacity-50 ${
        following
          ? tone === "dark"
            ? "border-white/25 bg-white/10 text-white/85 hover:border-[var(--accent)] hover:text-[var(--accent)]"
            : "border-[var(--paper-line)] bg-[var(--paper)] text-[var(--paper-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          : "border-[var(--accent)] bg-[var(--accent)] text-white hover:opacity-90"
      }`}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
