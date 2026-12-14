"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { openLightbox } from "@/components/Lightbox";
import { T } from "@/components/T";
import type { SideProject } from "@/content";
import { useHtmlAttr } from "@/lib/html-attr";

/**
 * Side projects as one line each under the last stage. A line opens a short card in the shape of a
 * stage: title, role, summary, result rows and pictures (a picture opens enlarged in the lightbox).
 */
export function SideProjects({ projects, variant = "list" }: { projects: SideProject[]; variant?: "list" | "cards" }) {
  const lang = useHtmlAttr("lang", "ko") as "ko" | "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<SideProject | null>(null);

  const show = (project: SideProject) => {
    setOpen(project);
    dialog.current?.showModal();
  };

  const more = (
    <span className="side-more">
      <T t={{ ko: "자세히", en: "Details" }} />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );

  const name = (project: SideProject, height: number) => (
    <span className="side-name">
      {!project.wordmark && <Image src={project.icon} alt="" width={height + 4} height={height + 4} />}
      {project.wordmark ? (
        <Image src={project.wordmark} alt={project.title[lang]} className="side-wordmark" style={{ height, width: "auto" }} />
      ) : (
        <T t={project.title} />
      )}
    </span>
  );

  return (
    <div className={variant === "cards" ? "side-projects side-projects-cards" : "side-projects"} data-reveal>
      {variant === "cards" ? (
        <>
          <p className="eyebrow">
            <span className="eyebrow-stage">SIDE PROJECT</span>
          </p>
          {/* One card per project: its picture, name, one line and result; the card opens the details. */}
          <ul className="side-cards">
            {projects.map((project) => (
              <li key={project.title.en}>
                <button type="button" className="side-card" aria-haspopup="dialog" onClick={() => show(project)}>
                  <span className="side-card-picture">
                    <Image src={project.pictures[0].src} alt="" sizes="(max-width: 900px) 90vw, 600px" />
                  </span>
                  <span className="side-card-head">
                    {name(project, 22)}
                    <span className="side-year">{project.year}</span>
                  </span>
                  <span className="side-summary">
                    <T t={project.summary} />
                  </span>
                  <span className="side-card-foot">
                    <span className="side-facts">
                      <T t={project.facts} />
                    </span>
                    {more}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className="side-label">SIDE PROJECT</p>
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
                  {more}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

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
                  // Whole pictures in one row: each as wide as its shape, so the heights match and nothing is cropped.
                  style={{ aspectRatio: `${picture.src.width} / ${picture.src.height}`, flexGrow: picture.src.width / picture.src.height }}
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
