import fs from "node:fs";
import path from "node:path";

import { marked } from "marked";

/**
 * Posts live as Markdown files in /writings at the repository root, one file per post:
 *
 *   ---
 *   title: Go Global
 *   date: 2026-01-10
 *   summary: One line shown under the title in the list (optional)
 *   lang: ko
 *   ---
 *   The post, in Markdown.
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
  lang: "ko" | "en";
  html: string;
};

function parse(file: string): Post {
  const raw = fs.readFileSync(path.join(DIR, file), "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  if (match) {
    for (const line of match[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  const body = match ? match[2] : raw;
  const slug = file.replace(/\.md$/, "");
  return {
    slug,
    title: meta.title || slug,
    date: meta.date || "",
    summary: meta.summary || undefined,
    lang: meta.lang === "en" ? "en" : "ko",
    html: marked.parse(body, { async: false }),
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

/** 2026-01-10 → 2026.01.10 */
export function formatDate(date: string) {
  return date.replaceAll("-", ".");
}
