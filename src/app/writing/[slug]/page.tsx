import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PinIcon } from "@/components/PinIcon";
import { PostEnhancer } from "@/components/PostEnhancer";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { WritingSearch } from "@/components/WritingSearch";
import { assetUrl, formatDate, getPost, getPosts, type Post } from "@/lib/writings";

/**
 * The posts just before and after this one among posts with the same (first) tag, oldest to newest.
 * A post alone in its tag steps through all posts instead.
 */
function neighbours(post: Post) {
  const all = getPosts(); // newest first
  const tag = post.tags[0];
  const sameTag = tag ? all.filter((p) => p.tags.includes(tag)) : [];
  const list = sameTag.length > 1 ? sameTag : all;
  const at = list.findIndex((p) => p.slug === post.slug);
  return { tag: list === sameTag ? tag : undefined, older: list[at + 1], newer: list[at - 1] };
}

type Props = { params: Promise<{ slug: string }> };

// A static export needs at least one page per dynamic route; with no posts yet, emit a placeholder that 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  const posts = getPosts();
  return posts.length > 0
    ? posts.map((post) => ({ slug: post.slug }))
    : [{ slug: "_none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const share = post.cover ? post.cover.replace(/^\//, "") : `writing/${post.slug}/card.png`;
  return {
    title: `${post.title} — 강주영`,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      url: "./",
      // Relative to the site address (metadataBase), so the base path is kept; falls back to the site picture.
      // A post without pictures gets a card with its own title, drawn at build time (card.png/route.tsx).
      images: [share],
    },
    twitter: { card: "summary_large_image", images: [share] },
  };
}

/** One post: title, date and the text, with nothing else competing for attention. */
export default async function PostPage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { tag, older, newer } = neighbours(post);

  return (
    <>
      <SiteHeader brandHref="/" writings />
      <main id="main" tabIndex={-1} className="writing-page">
        <article className="writing-wrap" lang={post.lang}>
          <p className="writing-back writing-back-top">
            <Link href="/writing/">
              ← <T t={{ ko: "글 목록", en: "All posts" }} />
            </Link>
          </p>
          <h1 className="writing-title">{post.title}</h1>
          {post.summary && <p className="writing-summary">{post.summary}</p>}
          <p className="writing-date">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            {post.location && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="with-pin">
                  <PinIcon />
                  {post.location}
                </span>
              </>
            )}
          </p>
          <div
            id="post-body"
            className="writing-body"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />
          <PostEnhancer rootId="post-body" />
          {post.tags.length > 0 && (
            <p className="writing-tags">
              {post.tags.map((t) => (
                <Link key={t} href={`/writing/#tag=${encodeURIComponent(t)}`}>
                  #{t}
                </Link>
              ))}
            </p>
          )}
          {(older || newer) && (
            <nav className="writing-pager" aria-label={tag ? `#${tag}` : undefined}>
              {older ? (
                <Link className="writing-pager-older" href={`/writing/${older.slug}/`}>
                  <span className="writing-pager-text">
                    <span className="writing-pager-label">
                      ← <T t={{ ko: "이전 글", en: "Previous" }} />
                      {tag && <span className="writing-pager-tag">#{tag}</span>}
                    </span>
                    <span className="writing-pager-title" lang={older.lang}>
                      {older.title}
                    </span>
                  </span>
                  {older.cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded picture, already sized by the admin
                    <img className="writing-pager-thumb" src={assetUrl(older.cover)} alt="" loading="lazy" />
                  )}
                </Link>
              ) : (
                <span />
              )}
              {newer && (
                <Link className="writing-pager-newer" href={`/writing/${newer.slug}/`}>
                  <span className="writing-pager-text">
                    <span className="writing-pager-label">
                      {tag && <span className="writing-pager-tag">#{tag}</span>}
                      <T t={{ ko: "다음 글", en: "Next" }} /> →
                    </span>
                    <span className="writing-pager-title" lang={newer.lang}>
                      {newer.title}
                    </span>
                  </span>
                  {newer.cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- uploaded picture, already sized by the admin
                    <img className="writing-pager-thumb" src={assetUrl(newer.cover)} alt="" loading="lazy" />
                  )}
                </Link>
              )}
            </nav>
          )}
          <WritingSearch exclude={post.slug} />
          <p className="writing-back">
            <Link href="/writing/">
              ← <T t={{ ko: "글 목록", en: "All posts" }} />
            </Link>
          </p>
        </article>
      </main>
    </>
  );
}
