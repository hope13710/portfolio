import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PinIcon } from "@/components/PinIcon";
import { PostEnhancer } from "@/components/PostEnhancer";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { WritingSearch } from "@/components/WritingSearch";
import { formatDate, getPost, getPosts } from "@/lib/writings";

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
  return {
    title: `${post.title} — 강주영`,
    description: post.summary,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      url: "./",
      // Relative to the site address (metadataBase), so the base path is kept; falls back to the site picture.
      // A post's openGraph replaces the site's, so a post without pictures names the site picture itself.
      images: [post.cover ? post.cover.replace(/^\//, "") : "og.png"],
    },
    twitter: {
      card: "summary_large_image",
      images: [post.cover ? post.cover.replace(/^\//, "") : "og.png"],
    },
  };
}

/** One post: title, date and the text, with nothing else competing for attention. */
export default async function PostPage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  return (
    <>
      <SiteHeader brandHref="/" writings />
      <main className="writing-page">
        <article className="writing-wrap" lang={post.lang}>
          <p className="writing-back writing-back-top">
            <Link href="/writings/">
              ← <T t={{ ko: "글 목록", en: "All writings" }} />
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
                <Link key={t} href={`/writings/#tag=${encodeURIComponent(t)}`}>
                  #{t}
                </Link>
              ))}
            </p>
          )}
          <WritingSearch exclude={post.slug} />
          <p className="writing-back">
            <Link href="/writings/">
              ← <T t={{ ko: "글 목록", en: "All writings" }} />
            </Link>
          </p>
        </article>
      </main>
    </>
  );
}
