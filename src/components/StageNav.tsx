"use client";

import { useEffect, useRef, useState } from "react";

import { T } from "@/components/T";
import { useHtmlAttr } from "@/lib/html-attr";
import type { L } from "@/content";

type Item = { id: string; label: string; title: L };

/** Stage indicator: a segmented bar under the header. Also marks each section `data-active` once it is reached, which triggers its reveal. */
export function StageNav({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const sheet = useRef<HTMLDialogElement>(null);
  const ko = useHtmlAttr("lang", "ko") === "ko";

  // Jump from the list: close it first, then move, so the scroll isn't blocked by the open dialog.
  const goTo = (id: string) => {
    sheet.current?.close();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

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

  useKeepPlaceOnReload();
  useOneStagePerGesture(items);

  return (
    <nav className="stage-nav" aria-label={ko ? "목차" : "Contents"}>
      <ol>
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={i === active ? "step" : undefined}
              aria-label={item.label}
              onClick={(event) => {
                event.preventDefault();
                goTo(item.id);
              }}
            >
              <span className="stage-nav-label">
                {item.label}
              </span>
              <span className="stage-nav-dot" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>
      {/* Where you are out of how many, e.g. "2 / 6"; tapping it opens the list of stages by name. */}
      <button
        type="button"
        className="stage-nav-count"
        aria-haspopup="dialog"
        aria-label={`${active + 1} / ${items.length}`}
        onClick={() => sheet.current?.showModal()}
      >
        <span>{active + 1}</span>
        <i>/</i>
        {items.length}
      </button>

      <dialog
        ref={sheet}
        className="stage-sheet"
        aria-label={ko ? "목차" : "Contents"}
        onClick={(event) => {
          if (event.target === event.currentTarget) sheet.current?.close();
        }}
      >
        <div className="stage-sheet-panel">
          <div className="stage-sheet-head">
            <p>{ko ? "목차" : "CONTENTS"}</p>
            <button type="button" className="stage-sheet-close" aria-label={ko ? "닫기" : "Close"} onClick={() => sheet.current?.close()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <ol>
            {items.map((item, i) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={i === active ? "step" : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    goTo(item.id);
                  }}
                >
                  <span className="stage-sheet-title">
                    <T t={item.title} />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
    </nav>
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
