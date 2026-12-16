import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { WritingList } from "@/components/WritingList";
import { WritingSearch } from "@/components/WritingSearch";
import { assetUrl, getPosts } from "@/lib/writings";

const title = "Writing — 강주영";
const description = "강주영이 만들고, 배우고, 생각한 것들.";

export const metadata: Metadata = {
  title,
  description,
  // Its own preview when shared, not the portfolio's (card.png/route.tsx draws the picture).
  openGraph: { type: "website", title, description, url: "./", images: ["writing/card.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["writing/card.png"] },
};

/** A plain list of posts: date and title, newest first. */
export default function WritingsPage() {
  const posts = getPosts();

  return (
    <>
      <SiteHeader brandHref="/" writings={false} />
      <main className="writing-page">
        <div className="writing-wrap">
          <p className="writing-back writing-back-top">
            <Link href="/">
              ← <T t={{ ko: "포트폴리오", en: "Portfolio" }} />
            </Link>
          </p>
          <p className="eyebrow">
            <span className="eyebrow-stage">WRITING</span>
          </p>
          <h1 className="writing-index-title">
            <T t={{ ko: "만들고, 배우고, 생각한 것들", en: "Things I build, learn and think about" }} />
          </h1>

          {posts.length > 1 && <WritingSearch />}

          {posts.length > 0 ? (
            <WritingList
              posts={posts.map(({ slug, title, date, summary, location, tags, cover, lang }) => ({
                slug,
                title,
                date,
                summary,
                location,
                tags,
                cover: cover ? assetUrl(cover) : undefined,
                lang,
              }))}
            />
          ) : (
            <p className="writing-empty">
              <T t={{ ko: "첫 글을 준비하고 있습니다.", en: "The first post is on its way." }} />
            </p>
          )}

          <p className="writing-back">
            <Link href="/">
              ← <T t={{ ko: "포트폴리오", en: "Portfolio" }} />
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
