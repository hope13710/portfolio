import Image from "next/image";
import Link from "next/link";

import { Frame, FrameCycle, FrameSlider } from "@/components/Frame";
import { GalleryButton } from "@/components/GalleryButton";
import { JourneyBand } from "@/components/JourneyBand";
import { Lightbox } from "@/components/Lightbox";
import { SideProjects } from "@/components/SideProjects";
import { Sponsors } from "@/components/Sponsors";
import { StageNav } from "@/components/StageNav";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { contact, profileIntro, sideProjects, sideProjectsIntro, stages, type Picture } from "@/content";
import { getPosts } from "@/lib/writings";

const navItems = [
  { id: profileIntro.id, label: profileIntro.nav, title: { ko: "소개", en: "About" } },
  ...stages.map(({ id, nav, title }) => ({ id, label: nav, title })),
  ...(sideProjects.length > 0
    ? [{ id: "side-projects", label: "SIDE PROJECT", title: { ko: "사이드 프로젝트", en: "Side projects" } }]
    : []),
  { id: contact.id, label: contact.nav, title: { ko: "다음 스테이지 · 연락하기", en: "Next stage · Contact" } },
];

export default function Home() {
  const hasPosts = getPosts().length > 0;

  return (
    <>
      <SiteHeader brandHref={`#${profileIntro.id}`} writings={hasPosts} />

      <StageNav items={navItems} />

      <main>
        <section id={profileIntro.id} className="stage stage-intro">
          <div className="stage-inner">
            <div className="stage-text">
              <p className="eyebrow" data-reveal>
                <span className="eyebrow-role">{profileIntro.role}</span>
              </p>
              <h1 className="intro-name" data-reveal>
                <T t={profileIntro.name} />
              </h1>
              <p className="intro-alias" data-reveal>
                <T t={profileIntro.alias} />
              </p>
              <p className="intro-lead" data-reveal>
                <T t={profileIntro.lead} />
              </p>
              <figure className="intro-quote" data-reveal>
                <blockquote className="intro-headline">
                  <p>{profileIntro.quote.text}</p>
                </blockquote>
                <figcaption className="intro-quote-cite">
                  — {profileIntro.quote.author}, <cite>{profileIntro.quote.source}</cite>
                </figcaption>
              </figure>
              <div className="intro-body" data-reveal>
                {profileIntro.body.map((paragraph) => (
                  <p key={paragraph.en}>
                    <T t={paragraph} />
                  </p>
                ))}
              </div>
              <ul className="proofs" data-reveal>
                {profileIntro.proofs.map((proof) => (
                  <li key={proof.value.en}>
                    <strong className="proof-value">
                      <T t={proof.value} />
                    </strong>
                    <span className="proof-detail">
                      <T t={proof.detail} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <figure className="stage-media media-intro" data-reveal>
              <Frame picture={profileIntro.photo} variant="tall" sizes="(max-width: 900px) 60vw, 420px" priority />
            </figure>
          </div>

        </section>

        {stages.map((stage) => {
          // A stage with on-site photos: the gallery button and every picture on the stage open one shared set.
          const photoSet = stage.gallery && uniquePictures([stage.media.main, stage.media.inset ?? [], stage.gallery].flat());
          return (
            <section key={stage.id} id={stage.id} className="stage">
              <div className="stage-inner">
                <div className="stage-text">
                  <p className="eyebrow" data-reveal>
                    <span className="eyebrow-period">
                      <T t={stage.period} />
                    </span>
                    <span className="eyebrow-badge">
                      <T t={stage.badge} />
                    </span>
                  </p>
                  <h2 className={`stage-title${stage.title.en.length > 20 ? " stage-title-long" : ""}${stage.title.ko.length > 20 ? " stage-title-long-ko" : ""}`} data-reveal>
                    {stage.icon && <Image className={`stage-icon${stage.iconPlain ? " stage-icon-plain" : ""}${stage.iconMono ? " stage-icon-mono" : ""}`} src={stage.icon} alt="" />}
                    <T t={stage.title} />
                  </h2>
                  <p className="stage-role" data-reveal>
                    <T t={stage.role} />
                  </p>
                  <p className="stage-summary" data-reveal>
                    <T t={stage.summary} />
                  </p>

                  <ol className="highlights" data-reveal>
                    {stage.highlights.map((h) => (
                      <li key={h.value.en} className={Array.isArray(h.detail) ? "highlight-wide" : undefined}>
                        <strong className="highlight-value">
                          <T t={h.value} />
                        </strong>
                        {Array.isArray(h.detail) ? (
                          <ul className="highlight-list">
                            {h.detail.map((item) => (
                              <li key={item.en}>
                                <T t={item} />
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="highlight-detail">
                            <T t={h.detail} />
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>

                  {(stage.tag || stage.links.length > 0 || stage.gallery) && (
                    <div className="stage-foot" data-reveal>
                      {stage.tag && (
                        <span className="tag">
                          <span aria-hidden="true">★</span>
                          <T t={stage.tag} />
                        </span>
                      )}
                      {stage.links.map((link) => (
                        <a key={link.href} className="link" href={link.href} target="_blank" rel="noopener noreferrer">
                          <T t={link.label} />
                          <span aria-hidden="true">↗</span>
                        </a>
                      ))}
                      {photoSet && <GalleryButton pictures={photoSet} />}
                    </div>
                  )}
                  {stage.sponsors && <Sponsors sponsors={stage.sponsors} placement="end" />}
                </div>

                <figure className={`stage-media media-pair${stage.media.inset ? "" : " media-solo"}`} data-reveal>
                  <div className="media-main">
                    <FrameSlider pictures={stage.media.main} variant="wide" sizes="(max-width: 900px) 90vw, 680px" zoomable set={photoSet} />
                  </div>
                  {stage.media.inset && (
                    <div className="media-inset">
                      <FrameCycle pictures={stage.media.inset} variant="tall" sizes="(max-width: 900px) 30vw, 200px" zoomable set={photoSet} />
                    </div>
                  )}
                  {stage.sponsors && <Sponsors sponsors={stage.sponsors} placement="media" />}
                </figure>
              </div>
            </section>
          );
        })}

        {/* Side projects: their own screen between the record of work and the next stage. */}
        {sideProjects.length > 0 && (
          <section id="side-projects" className="stage stage-side">
            <div className="stage-inner side-inner">
              <div className="side-intro">
                <p className="eyebrow" data-reveal>
                  <span className="eyebrow-stage">SIDE PROJECT</span>
                </p>
                <h2 className="contact-headline side-headline" data-reveal>
                  <T t={sideProjectsIntro.headline} />
                </h2>
              </div>
              <SideProjects projects={sideProjects} label={false} />
            </div>
          </section>
        )}

        <section id={contact.id} className="stage stage-contact">
          <div className="stage-inner contact-inner">
            <div className="contact-text">
              <p className="eyebrow" data-reveal>
                {/* The one stage word left on the page: what comes next, after "life is a game". */}
                <span className="eyebrow-stage">{contact.nav}</span>
              </p>
              <h2 className="contact-headline" data-reveal>
                <T t={contact.headline} />
              </h2>
              <div className="contact-body" data-reveal>
                {contact.body.map((sentence) => (
                  <p key={sentence.en}>
                    <T t={sentence} />
                  </p>
                ))}
              </div>
              <div className="contact-beliefs" data-reveal>
                <p className="contact-audience-label">
                  <T t={contact.beliefs.label} />
                </p>
                <ul>
                  {contact.beliefs.items.map((item) => (
                    <li key={item.en}>
                      <T t={item} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="contact-audience" data-reveal>
                <p className="contact-audience-label">
                  <T t={contact.audience.label} />
                </p>
                <ul>
                  {contact.audience.items.map((item) => (
                    <li key={item.en}>
                      <T t={item} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="contact-actions" data-reveal>
                <a className="contact-email" href={`mailto:${contact.email}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="M4 7l8 6 8-6" />
                  </svg>
                  {contact.email}
                </a>
                <a
                  className="contact-linkedin"
                  href={contact.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
                  </svg>
                </a>
                {hasPosts && (
                  <Link className="contact-writings" href="/writing/">
                    <T t={{ ko: "글 보러 가기", en: "Read my writing" }} />
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                )}
              </div>
            </div>

            <JourneyBand steps={contact.journey} />

          </div>
        </section>
      </main>

      <Lightbox />
    </>
  );
}

/** Each picture once, in first-seen order. */
function uniquePictures(pictures: Picture[]): Picture[] {
  const seen = new Set<string>();
  return pictures.filter((p) => !seen.has(p.src.src) && seen.add(p.src.src));
}
