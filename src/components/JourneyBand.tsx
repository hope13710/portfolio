"use client";

import { useEffect, useRef } from "react";

import type { L } from "@/content";
import { T } from "@/components/T";

/** Seconds for the band to drift by one full set of words. */
const LOOP_SECONDS = 70;
/** Identical sets of words in the band: enough that one set plus the view always fits. */
const COPIES = 4;
/** How long the band waits after a swipe, drag or wheel before drifting again. */
const RESUME_MS = 1600;

/**
 * The artist's journey as one endless band that drifts slowly to the right. It is also a plain
 * horizontal scroller, so a swipe, a trackpad or a mouse drag moves it by hand; the drift pauses
 * while someone does and picks up from there. Four copies of the words make the loop seamless:
 * the view stays on the second copy and jumps back by exactly one copy when it leaves it.
 */
export function JourneyBand({ steps }: { steps: L[] }) {
  const band = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = band.current;
    const inner = track.current;
    if (!el || !inner) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let period = inner.scrollWidth / COPIES; // the width of one set of words
    let pos = period; // our own float position; scrollLeft rounds to whole pixels
    let pausedUntil = 0;
    let visible = false;
    let last = 0;
    let frame = 0;
    let dragging = false;
    let startX = 0;
    let startPos = 0;

    // Keep the view on the second copy; the copies are identical, so the jump can't be seen.
    const wrap = (x: number) => {
      if (period <= 0) return x;
      while (x < period) x += period;
      while (x >= period * 2) x -= period;
      return x;
    };

    const place = () => {
      pos = wrap(pos);
      el.scrollLeft = pos;
    };
    place();

    const pause = () => {
      pausedUntil = performance.now() + RESUME_MS;
    };

    // The loop runs only while the band is on screen; off screen it stops completely.
    const tick = (now: number) => {
      if (!visible) {
        frame = 0;
        last = 0;
        return;
      }
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (still.matches || now < pausedUntil || dragging) return;
      // Moving the view left makes the words travel right.
      pos -= (period / LOOP_SECONDS) * (dt / 1000);
      place();
    };

    // A hand-made scroll: follow it and keep the loop seamless.
    const onScroll = () => {
      if (performance.now() >= pausedUntil && !dragging) return;
      pos = el.scrollLeft;
      const wrapped = wrap(pos);
      if (wrapped !== pos) place();
    };

    // Mouse drag on desktop; touch and trackpads scroll natively.
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      startPos = el.scrollLeft;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const target = startPos - (e.clientX - startX);
      const wrapped = wrap(target);
      startPos += wrapped - target; // carry a wrap into the drag, so it never jumps
      pos = wrapped;
      el.scrollLeft = pos;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.releasePointerCapture(e.pointerId);
      el.classList.remove("is-dragging");
      pause();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(tick);
    });
    io.observe(el);

    // The words change width with the language and the font size.
    const ro = new ResizeObserver(() => {
      period = inner.scrollWidth / COPIES;
      place();
    });
    ro.observe(inner);

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", pause, { passive: true });
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchmove", pause, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", pause);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("touchmove", pause);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    // Decorative: the same words a screen reader skips.
    <div ref={band} className="contact-marquee" aria-hidden="true" data-reveal>
      <div ref={track} className="contact-marquee-track">
        {Array.from({ length: COPIES }, (_, copy) => (
          <ul key={copy}>
            {steps.map((step) => (
              <li key={step.en}>
                <T t={step} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
