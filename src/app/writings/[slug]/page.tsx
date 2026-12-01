import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteHeader } from "@/components/SiteHeader";
import { T } from "@/components/T";
import { formatDate, getPost, getPosts } from "@/lib/writings";

type Props = { params: Promise<{ slug: string }> };

// A static export needs at least one page per dynamic route; with no posts yet, emit a placeholder that 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  const posts = getPosts();
  return posts.length > 0 ? posts.map((post) => ({ slug: post.slug })) : [{ slug: "_none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: `${post.title} — 강주영`,
    description: post.summary,
    openGraph: { type: "article", title: post.title, description: post.summary, url: `./` },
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
          <time className="writing-date" dateTime={post.date}>
            {formatDate(post.date)}
          </time>
          <div className="writing-body" dangerouslySetInnerHTML={{ __html: post.html }} />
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
