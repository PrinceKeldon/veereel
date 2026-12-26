"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";

/**
 * Like / unlike one curator's pick (a CollectionItem) as a My
 * Veereel viewer. Optimistic toggle against
 * /api/my-veewatch/collection-item-likes; the count shown is the real
 * summed count (curator likes + viewer likes) from the feed, so
 * the optimistic step just moves it by one. A 401 (session
 * expired) sends the viewer to sign in again, and any other
 * failure reverts the toggle.
 */
export function ViewerCollectionItemLikeButton({
  collectionItemId,
  initialLiked,
  initialCount,
}: {
  collectionItemId: string;
  initialLiked: boolean;
  initialCount: number;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    setBusy(true);
    const res = await fetch(
      next
        ? "/api/my-veewatch/collection-item-likes"
        : `/api/my-veewatch/collection-item-likes?collectionItemId=${encodeURIComponent(collectionItemId)}`,
      next
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ collectionItemId }),
          }
        : { method: "DELETE" }
    );
    setBusy(false);
    if (res.status === 401) {
      router.push("/my-veewatch/signin");
      return;
    }
    if (!res.ok) {
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
      return;
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={liked}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-base font-semibold transition-colors disabled:opacity-50 ${
        liked
          ? "border-[var(--accent)] text-[var(--accent)]"
          : "border-[var(--paper-line)] text-[var(--paper-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
      }`}
    >
      <Heart size={18} aria-hidden="true" fill={liked ? "currentColor" : "none"} />
      {liked ? "Liked" : "Like"}
      {count > 0 && <span aria-label={`${count} likes`}>· {count}</span>}
    </button>
  );
}
