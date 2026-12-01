"use client";

import { useEffect } from "react";

/**
 * Adds previous/next buttons and a "1 / 3" counter to each picture carousel in a post.
 * Without JavaScript the carousel still works by swiping or scrolling sideways.
 */
export function PostEnhancer({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const cleanups: (() => void)[] = [];

    root.querySelectorAll<HTMLElement>(".post-carousel").forEach((track) => {
      if (track.parentElement?.classList.contains("post-carousel-wrap")) return;
      const slides = track.querySelectorAll("figure");
      if (slides.length < 2) return;

      const wrap = document.createElement("div");
      wrap.className = "post-carousel-wrap";
      track.replaceWith(wrap);
      wrap.appendChild(track);

      const button = (label: string, cls: string, path: string) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `post-carousel-btn ${cls}`;
        b.setAttribute("aria-label", label);
        b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
        wrap.appendChild(b);
        return b;
      };
      const prev = button("Previous", "post-carousel-prev", "M15 5l-7 7 7 7");
      const next = button("Next", "post-carousel-next", "M9 5l7 7-7 7");
      const count = document.createElement("span");
      count.className = "post-carousel-count";
      wrap.appendChild(count);

      const index = () =>
        track.clientWidth ? Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))) : 0;
      const update = () => {
        const i = index();
        count.textContent = `${i + 1} / ${slides.length}`;
        prev.disabled = i === 0;
        next.disabled = i === slides.length - 1;
      };
      const go = (delta: number) => track.scrollTo({ left: (index() + delta) * track.clientWidth, behavior: "smooth" });
      prev.addEventListener("click", () => go(-1));
      next.addEventListener("click", () => go(1));
      track.addEventListener("scroll", update, { passive: true });
      update();
      cleanups.push(() => track.removeEventListener("scroll", update));
    });

    return () => cleanups.forEach((fn) => fn());
  }, [rootId]);

  return null;
}
