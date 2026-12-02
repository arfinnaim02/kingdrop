"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/tracking";

/**
 * The runtime tracking configuration is injected after hydration.
 * Retry briefly if it has not loaded yet, without duplicating a page view
 * when React re-runs effects in development.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const trackedPath = useRef<string | null>(null);

  useEffect(() => {
    if (trackedPath.current === pathname) return;
    let cancelled = false;
    let attempts = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const trackWhenReady = () => {
      if (cancelled || trackedPath.current === pathname) return;
      if (trackPageView()) {
        trackedPath.current = pathname;
        return;
      }
      if (++attempts < 20) timeout = window.setTimeout(trackWhenReady, 150);
    };

    trackWhenReady();
    return () => {
      cancelled = true;
      if (timeout) window.clearTimeout(timeout);
    };
  }, [pathname]);

  return null;
}
