import Link from "next/link";

import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";

/** Any address that doesn't exist: the site's own look, and a way back. */
export default function NotFound() {
  return (
    <>
      <SiteHeader brandHref="/" writings />
      <main id="main" tabIndex={-1} className="writing-page">
        <div className="writing-wrap not-found">
          <p className="eyebrow">
            <span className="eyebrow-stage">404</span>
          </p>
          <h1 className="writing-title">
            <T t={{ ko: "페이지를 찾을 수 없습니다", en: "Page not found" }} />
          </h1>
          <p className="writing-summary">
            <T
              t={{
                ko: "주소가 바뀌었거나 없는 페이지입니다.",
                en: "This page may have moved or no longer exists.",
              }}
            />
          </p>
          <p className="not-found-links">
            <Link href="/">
              ← <T t={{ ko: "포트폴리오", en: "Portfolio" }} />
            </Link>
            <Link href="/writing/">
              <T t={{ ko: "글 목록", en: "All posts" }} /> →
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
