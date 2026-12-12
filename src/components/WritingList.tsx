"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PinIcon } from "@/components/PinIcon";
import { T } from "@/components/T";
import { useHtmlAttr } from "@/lib/html-attr";

export type ListItem = {
  slug: string;
  title: string;
  date: string;
  summary?: string;
  location?: string;
  tags: string[];
  cover?: string;
  lang: "ko" | "en";
};

/** The list of posts with tag chips to filter by. The chosen tag is kept in the address (#tag=…) so it can be shared. */
export function WritingList({ posts }: { posts: ListItem[] }) {
  const [tag, setTag] = useState<string | null>(null);
  const ko = useHtmlAttr("lang", "ko") === "ko";
  const tags = [...new Set(posts.flatMap((p) => p.tags))];

  useEffect(() => {
    const read = () => {
      const m = window.location.hash.match(/^#tag=(.+)$/);
      setTag(m ? decodeURIComponent(m[1]) : null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const choose = (next: string | null) => {
    setTag(next);
    history.replaceState(null, "", next ? `#tag=${encodeURIComponent(next)}` : window.location.pathname);
  };

  const shown = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;

  return (
    <>
      {/* Filtering only means something once posts carry two or more different tags. */}
      {tags.length > 1 && (
        <div className="writing-tags writing-filter" role="group" aria-label={ko ? "태그" : "Tags"}>
          <button type="button" aria-pressed={tag === null} onClick={() => choose(null)}>
            <T t={{ ko: "전체", en: "All" }} />
          </button>
          {tags.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => choose(tag === t ? null : t)}>
              #{t}
            </button>
          ))}
        </div>
      )}
      <ol className="writing-list">
        {shown.map((post) => (
          <li key={post.slug}>
            <Link href={`/writings/${post.slug}/`} className={post.cover ? "has-thumb" : undefined}>
              {post.cover && (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded picture, already sized by the admin
                <img className="writing-thumb" src={post.cover} alt="" loading="lazy" />
              )}
              <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
              <span className="writing-list-title" lang={post.lang}>
                {post.title}
              </span>
              {post.summary && (
                <span className="writing-list-summary" lang={post.lang}>
                  {post.summary}
                </span>
              )}
              {(post.location || post.tags.length > 0) && (
                <span className="writing-list-meta">
                  {post.location && (
                    <span className="with-pin">
                      <PinIcon />
                      {post.location}
                    </span>
                  )}
                  {post.tags.map((t) => (
                    <span key={t}>#{t}</span>
                  ))}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
