"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Top loading bar for App Router navigation — the "next top loader" UX
 * without a dependency. App Router exposes no navigation-start event, so
 * this uses the standard trick:
 *
 * - start: a click on an internal link (same-origin, same tab, no modifier
 *   keys) begins the bar: a quick ease to ~70%, then a slow trickle toward
 *   90% while the server renders.
 * - finish: the pathname/searchParams change that a completed navigation
 *   produces snaps the bar to 100% and fades it out.
 *
 * Same-page anchors, new-tab clicks, and modifier clicks never start it.
 * The bar is hidden entirely under prefers-reduced-motion.
 */
function TopLoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTrickle = () => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
  };

  const start = () => {
    if (hideRef.current) {
      clearTimeout(hideRef.current);
      hideRef.current = null;
    }
    stopTrickle();
    setVisible(true);
    // Jump-start then ease toward 70% (CSS transition does the easing).
    setProgress(0);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setProgress(70));
    });
    trickleRef.current = setInterval(() => {
      setProgress((p) => (p >= 90 ? p : p + (90 - p) * 0.12));
    }, 250);
  };

  const finish = () => {
    stopTrickle();
    setProgress(100);
    hideRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 250);
  };

  // A completed navigation changes pathname and/or search params. The
  // finish is deferred a tick so the effect body itself never calls
  // setState synchronously (react-hooks/set-state-in-effect).
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!visible) return;
    const timer = setTimeout(finish, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // NOTE: do NOT skip defaultPrevented clicks — Next's <Link> handler
      // preventDefaults every client-side navigation before the event
      // bubbles here, so that guard silently disabled the bar for all
      // sidebar/header links (found by live verification 2026-10-26).
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement | null)?.closest?.("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (href.startsWith("/#")) return;
      start();
    };
    // Programmatic navigation (command palette uses router.push, which
    // produces no anchor click) starts the bar via a custom event.
    const onProgrammatic = () => start();
    document.addEventListener("click", onClick);
    window.addEventListener("top-loader:start", onProgrammatic);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("top-loader:start", onProgrammatic);
      stopTrickle();
      if (hideRef.current) clearTimeout(hideRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;
  return (
    <div
      aria-hidden
      className="top-loader"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        height: 3,
        width: `${progress}%`,
        zIndex: 100,
        background: "var(--primary)",
        boxShadow: "0 0 12px color-mix(in oklab, var(--primary) 70%, transparent)",
        transition: progress === 100 ? "width 200ms ease, opacity 250ms ease" : "width 800ms ease",
        opacity: progress === 100 ? 0 : 1,
        pointerEvents: "none",
      }}
    />
  );
}

export function TopLoader() {
  return (
    <Suspense fallback={null}>
      <TopLoaderInner />
    </Suspense>
  );
}
