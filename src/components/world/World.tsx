"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { profile } from "@/config/site";
import { sceneState } from "@/lib/scene-state";
import { captions } from "./captions";
import { Logo } from "./Logo";
import { STEPS, indexOf } from "./steps";
import "./world.css";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false });

const LINKS = [
  ["Home", indexOf("hero")],
  ["About", indexOf("about")],
  ["Work", indexOf("work")],
  ["Stack", indexOf("stack")],
  ["Contact", indexOf("contact")],
] as const;

const LAST = STEPS.length - 1;
const two = (n: number) => String(n).padStart(2, "0");

/**
 * Nothing on this page scrolls. One flick of the wheel, one swipe or one key
 * press picks the next stop, a spring carries the camera there in a single
 * movement, and the captions swap in place.
 */
export function World() {
  const boxes = useRef<(HTMLElement | null)[]>([]);
  const goal = useRef(0);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);

  const go = useCallback((step: number) => {
    const next = Math.min(LAST, Math.max(0, step));
    if (next === goal.current) return;
    goal.current = next;
    boxes.current[next]?.scrollTo(0, 0);
    setActive(next);
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const slides = useMemo(() => captions(go), [go]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(reduced);
    // Never leave the visitor behind a loader if the graphics card is slow to answer.
    const fallback = window.setTimeout(() => setReady(true), 7000);

    // Tell the camera where each caption card starts, so the scene fits above it.
    const measure = () => {
      boxes.current.forEach((box, i) => {
        if (!box) return;
        const gap = parseFloat(getComputedStyle(box).bottom);
        sceneState.tops[i] = Number.isNaN(gap) ? window.innerHeight : window.innerHeight - gap - box.offsetHeight;
      });
    };
    measure();
    const sizes = new ResizeObserver(measure);
    boxes.current.forEach((box) => box && sizes.observe(box));
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    let x = goal.current;
    let v = 0;
    let nudge = 0;
    let aim = goal.current;
    let span = 1;

    // A critically damped spring: quick to start, soft to land, and it can be
    // redirected half way without a jolt.
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms, 50) / 1000;
      if (aim !== goal.current) {
        aim = goal.current;
        span = Math.max(1, Math.abs(aim - x));
      }
      const target = aim + nudge;
      const k = (reduced ? 30 : 5.6) / (1 + 0.09 * (span - 1));
      const off = x - target;
      const temp = (v + k * off) * dt;
      const decay = Math.exp(-k * dt);
      v = (v - k * temp) * decay;
      x = target + (off + temp) * decay;
      sceneState.stage = x;
      sceneState.moving = Math.abs(x - target) > 0.03 || Math.abs(v) > 0.08;
    };

    const step = (dir: number) => go(goal.current + dir);

    /** Can the caption under the pointer still scroll this way? Then let it. */
    const scrolls = (el: EventTarget | null, dir: number) => {
      const box = (el as HTMLElement | null)?.closest?.<HTMLElement>(".w-step");
      if (!box || box.scrollHeight - box.clientHeight < 4) return false;
      return dir > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 2 : box.scrollTop > 2;
    };

    let lockedAt = 0;
    let lastWheel = 0;
    let lastSize = 0;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const size = Math.abs(e.deltaY);
      const quiet = e.timeStamp - lastWheel > 180;
      // A trackpad keeps sending a fading tail; only a fresh push counts.
      const again = e.timeStamp - lockedAt > 900 && size > lastSize + 1;
      const steady = e.timeStamp - lockedAt > 900 && size >= 80 && size >= lastSize;
      lastWheel = e.timeStamp;
      lastSize = size;
      if (size < 4 || scrolls(e.target, Math.sign(e.deltaY))) return;
      if (!quiet && !again && !steady) return;
      lockedAt = e.timeStamp;
      step(Math.sign(e.deltaY));
    };

    let from: { x: number; y: number; target: EventTarget | null; up: boolean; down: boolean } | null = null;
    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) return void (from = null);
      const { clientX, clientY } = e.touches[0];
      from = { x: clientX, y: clientY, target: e.target, up: scrolls(e.target, -1), down: scrolls(e.target, 1) };
    };
    const move = (e: TouchEvent) => {
      if (!from || e.touches.length > 1) return;
      const dy = from.y - e.touches[0].clientY;
      // The camera leans with the finger before the swipe is finished.
      nudge = (dy > 0 ? from.down : from.up) ? 0 : Math.max(-0.14, Math.min(0.14, (dy / window.innerHeight) * 0.5));
    };
    const end = (e: TouchEvent) => {
      nudge = 0;
      if (!from) return;
      const dy = from.y - e.changedTouches[0].clientY;
      const dx = from.x - e.changedTouches[0].clientX;
      const busy = dy > 0 ? from.down : from.up;
      from = null;
      if (!busy && Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) step(Math.sign(dy));
    };

    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " && (e.target as HTMLElement).closest("button, a")) return;
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) step(1);
      else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) step(-1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(LAST);
      else return;
      e.preventDefault();
    };

    const look = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      sceneState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    gsap.ticker.add(tick);
    const passive = { passive: true } as const;
    window.addEventListener("wheel", wheel, passive);
    window.addEventListener("touchstart", start, passive);
    window.addEventListener("touchmove", move, passive);
    window.addEventListener("touchend", end, passive);
    window.addEventListener("touchcancel", end, passive);
    window.addEventListener("keydown", key);
    window.addEventListener("pointermove", look, passive);
    return () => {
      window.clearTimeout(fallback);
      sizes.disconnect();
      window.removeEventListener("resize", measure);
      gsap.ticker.remove(tick);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchcancel", end);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointermove", look);
    };
  }, [go]);

  const accent = { ["--accent" as string]: STEPS[active].accent };

  return (
    <>
      <div className="w-canvas" aria-hidden>
        <WorldCanvas still={still} onReady={onReady} />
      </div>
      <div className="w-shade" aria-hidden />

      <header className="w-head" style={accent}>
        <button className="w-brand" onClick={() => go(0)} aria-label="Home">
          <i><Logo /></i>
          <span>
            <b>{profile.name}</b>
            <small>{profile.role}</small>
          </span>
        </button>
        <nav>
          {LINKS.map(([label, step], i) => {
            const end = LINKS[i + 1]?.[1] ?? STEPS.length;
            return (
              <button key={label} data-on={active >= step && active < end} onClick={() => go(step)}>
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main id="main">
        {slides.map((caption, i) => (
          <section
            key={STEPS[i].id}
            ref={(el) => void (boxes.current[i] = el)}
            className="w-step"
            data-id={STEPS[i].id}
            data-live={ready && active === i}
            style={{ ["--accent" as string]: STEPS[i].accent }}
          >
            {caption}
          </section>
        ))}
      </main>

      <footer className="w-bar" style={accent}>
        <span className="w-count">
          <b>{two(active + 1)}</b> / {two(STEPS.length)}
        </span>
        <div className="w-track">
          {STEPS.map((s, i) => (
            <button key={s.id} aria-label={`Go to ${s.label}`} data-on={i <= active} onClick={() => go(i)} />
          ))}
        </div>
        <button className="w-next" onClick={() => go(active === LAST ? 0 : active + 1)}>
          {active === LAST ? "Start over ↑" : `${STEPS[active + 1].label} ↓`}
        </button>
      </footer>

      <div className="w-loader" data-done={ready} aria-hidden>
        <i><Logo /></i>
        <p>{profile.name}</p>
        <span />
      </div>
    </>
  );
}
