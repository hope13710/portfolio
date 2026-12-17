"use client";

import { useEffect, useRef, useState } from "react";

import type { L } from "@/content";

type Item = { id: string; label: string; title: L };

/**
 * Stage indicator: a line under the header that fills as the page scrolls, with "2 / 6" at its end on
 * larger screens. Also marks each section `data-active` once it comes into view, which triggers its reveal.
 */
export function StageNav({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    // A section is "current" while it crosses the middle of the viewport,
    // which also works for sections taller than the screen on phones.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setActive(sections.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    // The reveal starts as soon as a section comes into view, not when it reaches the middle:
    // on phones the page scrolls freely, and the top of the next stage would otherwise sit there empty.
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) entry.target.setAttribute("data-active", "");
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    sections.forEach((section) => {
      observer.observe(section);
      reveal.observe(section);
    });
    return () => {
      observer.disconnect();
      reveal.disconnect();
    };
  }, [items]);

  // The line shows how much of the page has been seen: the bottom of the screen against the page's
  // height, so it starts partly filled (the first screen) and is full at the very end.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const seen = (window.scrollY + window.innerHeight) / root.scrollHeight;
      track.current?.style.setProperty("--progress", String(Math.min(1, Math.max(0, seen))));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useKeepPlaceOnReload();
  useOneStagePerGesture(items);

  // Purely a visual guide: the stages are headings, so screen readers move by those instead.
  return (
    <div className="stage-nav" aria-hidden="true">
      <div className="stage-nav-track" ref={track}>
        <span className="stage-nav-fill" />
      </div>
      <p className="stage-nav-count">
        <span>{active + 1}</span>
        <i>/</i>
        {items.length}
      </p>
    </div>
  );
}

const PLACE_KEY = "portfolio-scroll";

/**
 * A reload comes back to the same place. Some browsers (Safari in particular) lose the position on
 * snapping, full-screen pages and start again at the top, so the position is kept for the tab
 * and put back once on a reload. A link with #stage-… still wins.
 */
function useKeepPlaceOnReload() {
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(PLACE_KEY, String(Math.round(window.scrollY)));
      } catch {}
    };

    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(PLACE_KEY);
    } catch {}
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (saved !== null && navigation?.type === "reload" && !window.location.hash) {
      const top = Number(saved);
      if (top > 0 && Math.abs(window.scrollY - top) > 2) window.scrollTo({ top, behavior: "instant" });
    }

    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);
}

/**
 * CSS scroll snapping lets a hard mouse-wheel or trackpad flick skip past a stage.
 * For wheel input, move exactly one stage per gesture and stop there.
 * Touch and keyboard keep the native snapping, which already stops at each stage.
 */
function useOneStagePerGesture(items: Item[]) {
  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let moving = false;
    let lastWheel = 0;

    const finishMove = () => {
      moving = false;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      // While a popup is open the wheel belongs to the popup, not to the page behind it.
      if (document.querySelector("dialog[open]")) return;
      const dir = Math.sign(event.deltaY);
      if (!dir) return;

      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;

      const y = window.scrollY;
      let current = 0;
      sections.forEach((section, i) => {
        if (section.offsetTop <= y + 2) current = i;
      });
      const section = sections[current];

      // A stage taller than the screen scrolls normally until its edge is reached.
      const bottom = section.offsetTop + section.offsetHeight;
      if (dir > 0 && y + window.innerHeight < bottom - 2) return;
      if (dir < 0 && y > section.offsetTop + 2) return;

      event.preventDefault();
      // Ignore the rest of a gesture (including trackpad inertia) once a move has started.
      if (moving || gap < 150) return;

      const target = sections[current + dir];
      if (!target) return;

      moving = true;
      window.scrollTo({ top: target.offsetTop, behavior: reduceMotion ? "auto" : "smooth" });
      window.addEventListener("scrollend", finishMove, { once: true });
      window.setTimeout(finishMove, 1000);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [items]);
}
