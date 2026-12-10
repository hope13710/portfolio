import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PinIcon } from "@/components/PinIcon";
import { PostEnhancer } from "@/components/PostEnhancer";
import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { WritingSearch } from "@/components/WritingSearch";
import { assetUrl, formatDate, getPost, getPosts, type Post } from "@/lib/writings";

/** Three other posts for the foot of a post: ones sharing a tag first, then the newest. */
function otherPosts(post: Post) {
  const others = getPosts().filter((p) => p.slug !== post.slug);
  const related = others.filter((p) => p.tags.some((t) => post.tags.includes(t)));
  return [...related, ...others.filter((p) => !related.includes(p))].slice(0, 3);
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
  const share = post.cover ? post.cover.replace(/^\//, "") : `writings/${post.slug}/card.png`;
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
  const others = otherPosts(post);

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
          {others.length > 0 && (
            <section className="writing-more" aria-labelledby="writing-more-title">
              <h2 id="writing-more-title" className="writing-more-title">
                <T t={{ ko: "다른 글", en: "More writings" }} />
              </h2>
              <ol className="writing-list">
                {others.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/writings/${p.slug}/`} className={p.cover ? "has-thumb" : undefined}>
                      {p.cover && (
                        // eslint-disable-next-line @next/next/no-img-element -- uploaded picture, already sized by the admin
                        <img className="writing-thumb" src={assetUrl(p.cover)} alt="" loading="lazy" />
                      )}
                      <time dateTime={p.date}>{p.date.replaceAll("-", ".")}</time>
                      <span className="writing-list-title" lang={p.lang}>
                        {p.title}
                      </span>
                      {p.summary && (
                        <span className="writing-list-summary" lang={p.lang}>
                          {p.summary}
                        </span>
                      )}
                      {p.tags.length > 0 && (
                        <span className="writing-list-meta">
                          {p.tags.map((t) => (
                            <span key={t}>#{t}</span>
                          ))}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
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
