"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { openLightbox } from "@/components/Lightbox";
import { T } from "@/components/T";
import type { SideProject } from "@/content";
import { useHtmlAttr } from "@/lib/html-attr";

/**
 * Side projects as one line each under the last stage. A line opens a short card in the shape of a
 * stage: title, role, summary, result rows and pictures (a picture opens enlarged in the lightbox).
 */
export function SideProjects({ projects, label = true }: { projects: SideProject[]; label?: boolean }) {
  const lang = useHtmlAttr("lang", "ko") as "ko" | "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<SideProject | null>(null);

  const show = (project: SideProject) => {
    setOpen(project);
    dialog.current?.showModal();
  };

  // On phones the card is a bottom sheet: pulling it down from the top closes it. A short pull
  // springs back; a long pull or a quick flick lets it go. While the content is scrolled, a pull
  // scrolls as usual, so reading never closes the sheet by accident.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const phone = window.matchMedia("(max-width: 900px)");
    let pull: { panel: HTMLElement; x: number; y: number; dy: number; lastY: number; lastT: number; speed: number; on: boolean } | null = null;

    const start = (e: TouchEvent) => {
      const panel = d.querySelector<HTMLElement>(".side-sheet-panel");
      if (!phone.matches || e.touches.length !== 1 || !panel) return;
      const { clientX: x, clientY: y } = e.touches[0];
      pull = { panel, x, y, dy: 0, lastY: y, lastT: performance.now(), speed: 0, on: false };
    };
    const move = (e: TouchEvent) => {
      if (!pull) return;
      const { clientX, clientY } = e.touches[0];
      const dy = clientY - pull.y;
      if (!pull.on) {
        if (Math.abs(dy) < 6 && Math.abs(clientX - pull.x) < 6) return;
        // Only a downward pull with the content at its top becomes a drag; anything else scrolls.
        if (dy > 0 && dy > Math.abs(clientX - pull.x) && pull.panel.scrollTop <= 0) {
          pull.on = true;
          pull.panel.style.transition = "none";
        } else {
          pull = null;
          return;
        }
      }
      e.preventDefault();
      const now = performance.now();
      pull.speed = (clientY - pull.lastY) / Math.max(1, now - pull.lastT);
      pull.lastY = clientY;
      pull.lastT = now;
      pull.dy = Math.max(0, dy);
      pull.panel.style.transform = `translateY(${pull.dy}px)`;
    };
    const end = () => {
      if (!pull?.on) {
        pull = null;
        return;
      }
      const { panel, dy, speed } = pull;
      pull = null;
      if (dy > 100 || (speed > 0.5 && dy > 30)) {
        panel.style.transition = "transform 0.2s ease-in";
        panel.style.transform = "translateY(100%)";
        window.setTimeout(() => d.close(), 200);
      } else {
        panel.style.transition = "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)";
        panel.style.transform = "";
      }
    };

    d.addEventListener("touchstart", start, { passive: true });
    d.addEventListener("touchmove", move, { passive: false });
    d.addEventListener("touchend", end);
    d.addEventListener("touchcancel", end);
    return () => {
      d.removeEventListener("touchstart", start);
      d.removeEventListener("touchmove", move);
      d.removeEventListener("touchend", end);
      d.removeEventListener("touchcancel", end);
    };
  }, []);

  return (
    <div className="side-projects" data-reveal>
      {label && <p className="side-label">SIDE PROJECT</p>}
      <ul>
        {projects.map((project) => (
          <li key={project.title.en}>
            <button type="button" className="side-row" aria-haspopup="dialog" onClick={() => show(project)}>
              <span className="side-year">{project.year}</span>
              <span className="side-name">
                {!project.wordmark && <Image src={project.icon} alt="" width={22} height={22} />}
                {project.wordmark ? (
                  <Image src={project.wordmark} alt={project.title[lang]} className="side-wordmark" style={{ height: 18, width: "auto" }} />
                ) : (
                  <T t={project.title} />
                )}
              </span>
              <span className="side-summary">
                <T t={project.summary} />
              </span>
              <span className="side-facts">
                <T t={project.facts} />
              </span>
              <span className="side-more">
                <T t={{ ko: "자세히", en: "Details" }} />
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="side-sheet"
        aria-label={open ? open.title[lang] : undefined}
        onClose={() => setOpen(null)}
        // A click on the dimmed area (the dialog itself, outside the panel) closes it.
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        {open && (
          <div className="side-sheet-panel">
            <span className="side-sheet-handle" aria-hidden="true" />
            <div className="side-sheet-head">
              <p>
                SIDE PROJECT<span aria-hidden="true"> · </span>
                {open.year}
              </p>
              <button
                type="button"
                className="stage-sheet-close"
                aria-label={lang === "ko" ? "닫기" : "Close"}
                onClick={() => dialog.current?.close()}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <h3 className="side-sheet-title">
              {!open.wordmark && <Image src={open.icon} alt="" width={34} height={34} />}
              {open.wordmark ? (
                <Image src={open.wordmark} alt={open.title[lang]} className="side-wordmark" style={{ height: 30, width: "auto" }} />
              ) : (
                <T t={open.title} />
              )}
            </h3>
            <p className="side-sheet-role">
              <T t={open.role} />
            </p>
            <p className="side-sheet-summary">
              <T t={open.summary} />
            </p>
            {open.story && (
              <p className="side-sheet-story">
                <T t={open.story} />
              </p>
            )}

            {open.highlights.length > 0 && (
              <ol className="highlights">
                {open.highlights.map((h) => (
                  <li key={h.value.en}>
                    <strong className="highlight-value">
                      <T t={h.value} />
                    </strong>
                    <span className="highlight-detail">
                      <T t={h.detail} />
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {open.links && open.links.length > 0 && (
              <div className="stage-foot side-sheet-links">
                {open.links.map((link) => (
                  <a key={link.href} className="link" href={link.href} target="_blank" rel="noopener noreferrer">
                    <T t={link.label} />
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}

            <div className="side-sheet-pictures">
              {open.pictures.map((picture) => (
                <button
                  key={picture.alt.en}
                  type="button"
                  aria-label={picture.alt[lang]}
                  // Each picture keeps its own shape, so nothing is cropped.
                  style={{ aspectRatio: `${picture.src.width} / ${picture.src.height}` }}
                  onClick={() => openLightbox(picture, lang)}
                >
                  <Image src={picture.src} alt="" sizes="(max-width: 900px) 45vw, 300px" />
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
