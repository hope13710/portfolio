"use client";

import { useEffect } from "react";

import { clampRatio } from "@/lib/post-format";

/**
 * Turns each picture carousel in a post into an Instagram-style viewer: one frame shape for every
 * slide (the first photo's, kept between 4:5 and 1.91:1, unless the post fixes one), swipe to move,
 * dots underneath, "1/4" in the corner, arrows on hover for mouse users, and the caption of the
 * picture on screen below.
 * Without JavaScript the carousel still scrolls sideways.
 */
export function PostEnhancer({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const cleanups: (() => void)[] = [];
    root.querySelectorAll<HTMLElement>(".post-carousel").forEach((track) => {
      const cleanup = enhanceCarousel(track);
      if (cleanup) cleanups.push(cleanup);
    });
    return () => cleanups.forEach((fn) => fn());
  }, [rootId]);

  return null;
}

export function enhanceCarousel(track: HTMLElement) {
  if (track.parentElement?.classList.contains("post-carousel-wrap")) return;
  const slides = [...track.querySelectorAll("figure")];
  if (!slides.length) return;

  // The first photo decides the frame unless the post fixed one.
  if (track.dataset.ratio !== "fixed") {
    const first = slides[0].querySelector("img");
    const apply = () => {
      if (first?.naturalWidth) track.style.setProperty("--ratio", String(clampRatio(first.naturalWidth / first.naturalHeight)));
    };
    if (first?.complete) apply();
    else first?.addEventListener("load", apply, { once: true });
  }

  const wrap = document.createElement("div");
  wrap.className = "post-carousel-wrap";
  track.replaceWith(wrap);
  wrap.appendChild(track);

  // Captions: the one for the picture on screen shows under the carousel.
  const captions = slides.map((s) => s.querySelector("figcaption")?.textContent ?? "");
  let caption: HTMLParagraphElement | null = null;
  if (captions.some(Boolean)) {
    caption = document.createElement("p");
    caption.className = "post-carousel-caption";
    caption.setAttribute("aria-live", "polite");
    caption.textContent = captions[0];
  }
  if (slides.length < 2) {
    if (caption) wrap.after(caption);
    return;
  }

  const button = (label: string, cls: string, path: string) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `post-carousel-btn ${cls}`;
    b.setAttribute("aria-label", label);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    wrap.appendChild(b);
    return b;
  };
  // Name the arrows in the post's own language (a Korean post reads 이전/다음).
  const ko = (track.closest("[lang]")?.getAttribute("lang") ?? "ko").startsWith("ko");
  const prev = button(ko ? "이전 사진" : "Previous photo", "post-carousel-prev", "M15 5l-7 7 7 7");
  const next = button(ko ? "다음 사진" : "Next photo", "post-carousel-next", "M9 5l7 7-7 7");
  const count = document.createElement("span");
  count.className = "post-carousel-count";
  wrap.appendChild(count);
  const dots = document.createElement("div");
  dots.className = "post-carousel-dots";
  dots.setAttribute("aria-hidden", "true");
  slides.forEach(() => dots.appendChild(document.createElement("span")));
  wrap.appendChild(dots);
  if (caption) wrap.appendChild(caption);

  const index = () =>
    track.clientWidth ? Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))) : 0;
  const update = () => {
    const i = index();
    count.textContent = `${i + 1}/${slides.length}`;
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
    [...dots.children].forEach((d, j) => d.toggleAttribute("data-on", j === i));
    if (caption) caption.textContent = captions[i];
  };
  const go = (delta: number) => track.scrollTo({ left: (index() + delta) * track.clientWidth, behavior: "smooth" });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  track.addEventListener("scroll", update, { passive: true });
  update();
  const stopScrub = scrubDots(dots, track, slides.length, index);
  return () => {
    track.removeEventListener("scroll", update);
    stopScrub();
  };
}

/**
 * As on Instagram: press and hold the dots (or start dragging along them), then slide left or
 * right to flip through the pictures quickly; lift to stay on the one shown.
 */
function scrubDots(dots: HTMLElement, track: HTMLElement, total: number, index: () => number) {
  const HOLD_MS = 250;
  const STEP_PX = 18; // finger travel per picture
  let drag: { id: number; x: number; y: number; from: number; on: boolean; timer: number } | null = null;

  const show = (i: number) => {
    // Jump without the smooth scroll so fast scrubbing keeps up with the finger.
    track.style.scrollBehavior = "auto";
    track.scrollLeft = i * track.clientWidth;
    track.style.scrollBehavior = "";
  };
  const start = () => {
    if (!drag || drag.on) return;
    drag.on = true;
    drag.from = index();
    dots.setAttribute("data-scrubbing", "");
    navigator.vibrate?.(8);
  };
  const end = () => {
    if (!drag) return;
    window.clearTimeout(drag.timer);
    drag = null;
    dots.removeAttribute("data-scrubbing");
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    dots.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: index(), on: false, timer: window.setTimeout(start, HOLD_MS) };
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      // A clear sideways drag starts scrubbing at once; anything else waits for the hold.
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
        start();
        if (drag) drag.x = e.clientX;
      }
      return;
    }
    e.preventDefault();
    const i = Math.min(total - 1, Math.max(0, drag.from + Math.round(dx / STEP_PX)));
    if (i !== index()) show(i);
  };

  dots.addEventListener("pointerdown", down);
  dots.addEventListener("pointermove", move);
  dots.addEventListener("pointerup", end);
  dots.addEventListener("pointercancel", end);
  dots.addEventListener("lostpointercapture", end);
  return () => {
    end();
    dots.removeEventListener("pointerdown", down);
    dots.removeEventListener("pointermove", move);
    dots.removeEventListener("pointerup", end);
    dots.removeEventListener("pointercancel", end);
    dots.removeEventListener("lostpointercapture", end);
  };
}
