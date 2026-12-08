"use client";

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { sceneState } from "@/lib/scene-state";

type ScrollAPI = {
  scrollTo: (target: string | number) => void;
  /** Pause/resume scrolling — used to lock the page behind the mobile menu. */
  stop: () => void;
  start: () => void;
};

const NOOP: ScrollAPI = { scrollTo: () => {}, stop: () => {}, start: () => {} };
const ScrollContext = createContext<ScrollAPI>(NOOP);

export const useSmoothScroll = () => useContext(ScrollContext);

/**
 * Wires Lenis and GSAP into a single render loop.
 *
 * The critical detail is that Lenis is stepped from GSAP's ticker rather than
 * its own rAF: two independent loops would let ScrollTrigger read a scroll
 * position one frame stale, which shows up as pinned elements jittering.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  // The API reads the instance through a ref rather than living in state: the
  // context value stays referentially stable, so nothing below re-renders when
  // Lenis is created, and consumers can safely list these in effect deps.
  const api = useMemo<ScrollAPI>(
    () => ({
      scrollTo: (target) => {
        const lenis = lenisRef.current;
        if (!lenis) return;
        // A stopped instance ignores scrollTo, so resume before jumping — this
        // is the path taken when a link inside the mobile menu is tapped.
        lenis.start();
        // On the stage a section is a fixed panel, so "#about" means the point
        // in its track where it has just finished dissolving in.
        const slide =
          typeof target === "string"
            ? document.querySelector<HTMLElement>(`.stage[data-staged] > [data-slide="${target.slice(1)}"]`)
            : null;
        if (slide) {
          const top = slide.getBoundingClientRect().top + window.scrollY;
          const lead = slide.previousElementSibling ? window.innerHeight * 0.4 : 0;
          lenis.scrollTo(top + lead, { duration: 1.4 });
          return;
        }
        lenis.scrollTo(target, { offset: typeof target === "string" ? -80 : 0, duration: 1.4 });
      },
      stop: () => lenisRef.current?.stop(),
      start: () => lenisRef.current?.start(),
    }),
    [],
  );

  useEffect(() => {
    // Plugins are registered at import time in @/lib/gsap — see the note there.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const lenis = new Lenis({
      // Lerp rather than a fixed duration: each wheel/trackpad tick blends into
      // the current glide instead of restarting a tween, so rapid input and
      // trackpads stay continuous instead of stepping.
      lerp: 0.12,
      smoothWheel: !reduced,
      // Left false deliberately: native touch scrolling is smoother and far
      // cheaper on mobile than a JS-driven one.
      syncTouch: false,
      touchMultiplier: 1.6,
      wheelMultiplier: 1,
    });
    lenisRef.current = lenis;

    const onScroll = ({ scroll, limit }: { scroll: number; limit: number }) => {
      sceneState.scrollY = scroll;
      sceneState.scroll = limit > 0 ? Math.min(1, Math.max(0, scroll / limit)) : 0;
      ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // Let ScrollTrigger measure once fonts have settled, or headings that
    // reflow will leave triggers anchored to stale positions.
    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts?.ready) document.fonts.ready.then(refresh);
    const t = window.setTimeout(refresh, 600);

    return () => {
      window.clearTimeout(t);
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(raf);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((s) => s.kill());
      lenisRef.current = null;
    };
  }, []);

  return <ScrollContext.Provider value={api}>{children}</ScrollContext.Provider>;
}
