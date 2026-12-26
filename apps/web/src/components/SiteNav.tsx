import { Suspense } from "react";
import { IdentityNavLink } from "@/components/IdentityNavLink";
import { SiteNavBar } from "@/components/SiteNavBar";

/**
 * The site's one nav bar, new look — minimal, brand-led, sticky.
 *
 * Stays a Server Component: the curator identity link is an async
 * Server Component, and Client Components can't import one directly.
 * The interactive shell (scroll blur, active tab, mobile tab bar)
 * lives in SiteNavBar and receives the identity link as children.
 *
 * `overlay` is for pages whose first section is a full-bleed hero
 * (the landing, /discover): the fixed nav sits on top of the hero art,
 * so no spacer is rendered and the hero starts at the very top.
 */
export function SiteNav({ overlay = false }: { overlay?: boolean }) {
  return (
    <SiteNavBar overlay={overlay}>
      <Suspense fallback={null}>
        <IdentityNavLink />
      </Suspense>
    </SiteNavBar>
  );
}
