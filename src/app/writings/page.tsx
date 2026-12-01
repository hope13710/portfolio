import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { formatDate, getPosts } from "@/lib/writings";

export const metadata: Metadata = {
  title: "Writings — 강주영",
  description: "강주영이 만들고, 배우고, 생각한 것들.",
};

/** A plain list of posts: date and title, newest first. */
export default function WritingsPage() {
  const posts = getPosts();

  return (
    <>
      <SiteHeader brandHref="/" writings={false} />
      <main className="writing-page">
        <div className="writing-wrap">
          <p className="eyebrow">
            <span className="eyebrow-stage">WRITINGS</span>
          </p>
          <h1 className="writing-index-title">
            <T t={{ ko: "만들고, 배우고, 생각한 것들", en: "Things I build, learn and think about" }} />
          </h1>

          {posts.length > 0 ? (
            <ol className="writing-list">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link href={`/writings/${post.slug}/`}>
                    <time dateTime={post.date}>{formatDate(post.date)}</time>
                    <span className="writing-list-title" lang={post.lang}>
                      {post.title}
                    </span>
                    {post.summary && (
                      <span className="writing-list-summary" lang={post.lang}>
                        {post.summary}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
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
