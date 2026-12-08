"use client";

import { Children, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { sceneState } from "@/lib/scene-state";
import { useSmoothScroll } from "./SmoothScroll";

/** Scroll a slide rests on screen, as a share of the viewport height. */
const HOLD = 0.55;
/** Scroll spent dissolving out of, and again into, a slide. */
const FADE = 0.4;
/** The most a tall section is shrunk to fit before it pans instead. */
const MIN_SCALE = 0.7;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/**
 * Sections change in place instead of sliding up the page.
 *
 * Every section sits in a fixed, full-screen panel. The wrapper around it is an
 * empty "track" that only provides scroll distance: scrolling through a track
 * dissolves its panel in, holds it, and dissolves it out before the next one
 * starts. Narrow screens and reduced motion keep the ordinary page flow.
 *
 * Either way a `slide:enter` event fires on the panel the first time it shows,
 * which is what the entrance animations inside it wait for.
 */
export function Stage({ ids, children }: { ids: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const { scrollTo } = useSmoothScroll();

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;

    const slides = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-slide]"));
    const panels = slides.map((s) => s.firstElementChild as HTMLElement);
    const inners = panels.map((p) => p.firstElementChild as HTMLElement);

    const enter = (panel: HTMLElement) => {
      if (panel.dataset.shown !== undefined) return;
      panel.dataset.shown = "";
      panel.dispatchEvent(new Event("slide:enter"));
    };

    const flow = window.matchMedia("(max-width: 1023px), (prefers-reduced-motion: reduce)");
    if (flow.matches) {
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.isIntersecting && enter(e.target as HTMLElement)),
        { rootMargin: "0px 0px -12% 0px" },
      );
      panels.forEach((p) => io.observe(p));
      return () => io.disconnect();
    }

    el.dataset.staged = "";
    let layout: { start: number; length: number; scale: number; pan: number }[] = [];
    let last = -1;
    let idle = 0;

    const render = () => {
      const y = window.scrollY;
      if (y === last) return;
      last = y;

      const vh = window.innerHeight;
      const fade = vh * FADE;
      let position = 0;

      layout.forEach(({ start, length, scale, pan }, i) => {
        const end = start + length;
        const fadeIn = i === 0 ? 1 : clamp((y - start) / fade);
        const fadeOut = i === layout.length - 1 ? 1 : clamp((end - y) / fade);
        const alpha = smooth(Math.min(fadeIn, fadeOut));
        const panel = panels[i];

        panel.style.opacity = alpha.toFixed(3);
        panel.style.visibility = alpha > 0.002 ? "visible" : "hidden";
        panel.style.pointerEvents = alpha > 0.6 ? "auto" : "none";

        // Arrives from slightly behind, leaves slightly towards the viewer.
        const depth = fadeIn < 1 ? 0.94 + 0.06 * smooth(fadeIn) : 1 + 0.07 * (1 - smooth(fadeOut));
        // The last slide stops where the page does, so its pan must fit that.
        const room = Math.max(1, i === layout.length - 1 ? pan : length - fade * 2);
        const shift = pan * clamp((y - start - fade) / room);
        inners[i].style.transform = `translate3d(0, ${-shift}px, 0) scale(${(scale * depth).toFixed(4)})`;

        if (alpha > 0.15) enter(panel);
        // Continuous slide number for the camera: 2 → 3 across a changeover.
        if (y >= start - fade) position = i === 0 ? 0 : i - 1 + clamp((y - start + fade) / (fade * 2));
      });

      sceneState.stage = position;
    };

    const measure = () => {
      const vh = window.innerHeight;
      let start = el.getBoundingClientRect().top + window.scrollY;
      layout = slides.map((slide, i) => {
        const height = inners[i].offsetHeight;
        const scale = Math.max(MIN_SCALE, Math.min(1, vh / height));
        const pan = Math.max(0, height * scale - vh);
        // The first slide is already on screen: no way in, and a shorter rest.
        const length = vh * (i === 0 ? HOLD / 2 + FADE : HOLD + FADE * 2) + pan;
        // The last track ends with the page, so it needs no way out.
        const track = i === slides.length - 1 ? vh * (1 + FADE) + pan : length;
        slide.style.height = `${track}px`;
        const item = { start, length: track, scale, pan };
        start += track;
        return item;
      });
      last = -1;
      render();
      ScrollTrigger.refresh();
    };

    // Never leave the visitor parked halfway between two slides.
    const settle = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        const fade = window.innerHeight * FADE;
        const y = window.scrollY;
        for (let i = 1; i < layout.length; i++) {
          const edge = layout[i].start;
          if (y > edge - fade + 2 && y < edge + fade - 2) {
            scrollTo(y < edge ? edge - fade : edge + fade);
            return;
          }
        }
      }, 220);
    };

    const ro = new ResizeObserver(measure);
    inners.forEach((n) => ro.observe(n));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", settle, { passive: true });
    gsap.ticker.add(render);
    measure();

    return () => {
      window.clearTimeout(idle);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", settle);
      gsap.ticker.remove(render);
      delete el.dataset.staged;
    };
  }, [scrollTo]);

  return (
    <div ref={root} className="stage">
      {Children.toArray(children).map((child, i) => (
        <div key={ids[i]} data-slide={ids[i]}>
          <div data-panel>
            <div data-inner>{child}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
