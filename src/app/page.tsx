import Image from "next/image";
import Link from "next/link";

import { Frame, FrameCycle, FrameSlider } from "@/components/Frame";
import { GalleryButton } from "@/components/GalleryButton";
import { Lightbox } from "@/components/Lightbox";
import { Sponsors } from "@/components/Sponsors";
import { StageNav } from "@/components/StageNav";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { contact, profileIntro, stages } from "@/content";
import { getPosts } from "@/lib/writings";

const stageNo = (i: number) => `STAGE ${String(i).padStart(2, "0")}`;

const navItems = [
  { id: profileIntro.id, label: profileIntro.nav, title: { ko: "소개", en: "About" } },
  ...stages.map(({ id, nav, title }) => ({ id, label: nav, title })),
  { id: contact.id, label: contact.nav, title: { ko: "다음 스테이지 · 연락하기", en: "Next stage · Contact" } },
];

export default function Home() {
  const lastNo = stages.length + 1;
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
                <span className="eyebrow-stage">{stageNo(0)}</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span className="eyebrow-role">{profileIntro.nav}</span>
              </p>
              <h1 className="intro-name" data-reveal>
                <T t={profileIntro.name} />
              </h1>
              <p className="intro-alias" data-reveal>
                <T t={profileIntro.alias} />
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

          <a className="start-hint" href={`#${stages[0].id}`}>
            PRESS <span aria-hidden="true">↓</span> TO START
          </a>
        </section>

        {stages.map((stage, i) => {
          const no = i + 1;
          return (
            <section key={stage.id} id={stage.id} className="stage">
              <div className="stage-inner">
                <div className="stage-text">
                  <p className="eyebrow" data-reveal>
                    <span className="eyebrow-stage">{stageNo(no)}</span>
                    <span className="eyebrow-rule" aria-hidden="true" />
                    <span>
                      <T t={stage.period} />
                    </span>
                    <span className="eyebrow-badge">
                      <T t={stage.badge} />
                    </span>
                  </p>
                  <h2 className={`stage-title${stage.title.en.length > 20 ? " stage-title-long" : ""}`} data-reveal>
                    {stage.icon && <Image className={`stage-icon${stage.iconPlain ? " stage-icon-plain" : ""}`} src={stage.icon} alt="" />}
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
                    {stage.gallery && <GalleryButton pictures={stage.gallery} />}
                  </div>
                  {stage.sponsors && <Sponsors sponsors={stage.sponsors} placement="end" />}
                </div>

                <figure className={`stage-media media-pair${stage.media.inset ? "" : " media-solo"}`} data-reveal>
                  <div className="media-main">
                    <FrameSlider pictures={stage.media.main} variant="wide" sizes="(max-width: 900px) 90vw, 680px" zoomable />
                  </div>
                  {stage.media.inset && (
                    <div className="media-inset">
                      <FrameCycle pictures={stage.media.inset} variant="tall" sizes="(max-width: 900px) 30vw, 200px" zoomable />
                    </div>
                  )}
                  {stage.sponsors && <Sponsors sponsors={stage.sponsors} placement="media" />}
                </figure>
              </div>
            </section>
          );
        })}

        <section id={contact.id} className="stage stage-contact">
          <div className="stage-inner contact-inner">
            <div className="contact-text">
              <p className="eyebrow" data-reveal>
                <span className="eyebrow-stage">{stageNo(lastNo)}</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span>{contact.nav}</span>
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
                {hasPosts && (
                  <Link className="contact-writings" href="/writings/">
                    <T t={{ ko: "글 보러 가기", en: "Read my writings" }} />
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                )}
              </div>
            </div>

            <figure className="stage-media contact-media" data-reveal>
              <Frame picture={contact.photo} variant="wide" sizes="(max-width: 900px) 90vw, 680px" />
              <figcaption className="contact-media-caption">{contact.photoCaption}</figcaption>
            </figure>

            <footer className="contact-foot" data-reveal>
              <p className="copyright">© {new Date().getFullYear()} Juyeong Kang</p>
            </footer>
          </div>
        </section>
      </main>

      <Lightbox />
    </>
  );
}
