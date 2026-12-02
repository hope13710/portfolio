import fs from "node:fs";
import path from "node:path";

import { coverOf, parsePost, renderBody } from "@/lib/post-format";

/**
 * Posts live as Markdown files in /writings at the repository root, one file per post:
 *
 *   ---
 *   title: Go Global
 *   date: 2026-01-10
 *   summary: One line shown under the title in the list (optional)
 *   location: San Francisco (optional)
 *   tags: 창업, 글로벌 (optional)
 *   lang: ko
 *   ---
 *   The post, in Markdown (see post-format.ts for carousels, videos and embeds).
 *
 * The file name (without .md) becomes the address: writings/go-global.md → /writings/go-global/.
 * A file whose name starts with "_" is a draft and is not published.
 */
const DIR = path.join(process.cwd(), "writings");

export type Post = {
  slug: string;
  title: string;
  date: string;
  summary?: string;
  location?: string;
  tags: string[];
  /** Picture address as written in the post (/writings/images/… or a full URL), or "" when there is none. */
  cover: string;
  lang: "ko" | "en";
  html: string;
};

function parse(file: string): Post {
  const { meta, body } = parsePost(fs.readFileSync(path.join(DIR, file), "utf8"));
  const slug = file.replace(/\.md$/, "");
  return {
    slug,
    title: meta.title || slug,
    date: meta.date,
    summary: meta.summary || undefined,
    location: meta.location || undefined,
    tags: meta.tags,
    cover: coverOf(meta, body),
    lang: meta.lang,
    html: renderBody(body, process.env.NEXT_PUBLIC_BASE_PATH || ""),
  };
}

/** Published posts, newest first. */
export function getPosts(): Post[] {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
    .map(parse)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((post) => post.slug === slug);
}

/** A picture address for the page: site paths get the base path in front. */
export function assetUrl(src: string) {
  return src.startsWith("/") ? `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${src}` : src;
}

/** 2026-01-10 → 2026.01.10 */
export function formatDate(date: string) {
  return date.replaceAll("-", ".");
}
