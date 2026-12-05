import { marked } from "marked";

/**
 * The post file format, shared by the site build and the admin page:
 *
 *   ---
 *   title: …
 *   date: 2026-01-10
 *   summary: …              (optional)
 *   location: San Francisco (optional)
 *   tags: 창업, 글로벌       (optional, comma-separated)
 *   cover: /writings/images/a.jpg  (optional; the list thumbnail and link preview, else the first picture)
 *   lang: ko | en
 *   ---
 *   Markdown body, plus three additions:
 *
 *   :::carousel             several pictures the reader swipes through; the text in [] is that
 *   ![첫 사진 설명](/writings/images/a.jpg)   picture's caption (optional)
 *   ![](/writings/images/b.jpg)
 *   :::
 *
 *   https://youtu.be/…      a YouTube or Vimeo link on its own line becomes an embedded player
 *
 *   ![](/writings/media/clip.mp4)   a picture link to a video file becomes a video player
 *
 *   :::indent               blocks nested under the block above, as in Notion (written by the admin)
 *   …
 *   :::
 */
export type PostMeta = {
  title: string;
  date: string;
  summary: string;
  location: string;
  tags: string[];
  cover: string;
  lang: "ko" | "en";
};

export function parsePost(raw: string): { meta: PostMeta; body: string } {
  const text = raw.replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const fields: Record<string, string> = {};
  if (match) {
    for (const line of match[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) fields[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  return {
    meta: {
      title: fields.title ?? "",
      date: fields.date ?? "",
      summary: fields.summary ?? "",
      location: fields.location ?? "",
      tags: parseTags(fields.tags ?? ""),
      cover: fields.cover ?? "",
      lang: fields.lang === "en" ? "en" : "ko",
    },
    body: (match ? match[2] : text).replace(/^\n+/, ""),
  };
}

export function parseTags(value: string) {
  const seen = new Set<string>();
  return value
    .split(",")
    .map((t) => t.trim().replace(/^#/, ""))
    .filter((t) => t && !seen.has(t) && seen.add(t));
}

export function serializePost(meta: PostMeta, body: string) {
  const line = (value: string) => value.replace(/\s*\n\s*/g, " ").trim();
  const head = [`title: ${line(meta.title)}`, `date: ${line(meta.date)}`];
  if (line(meta.summary)) head.push(`summary: ${line(meta.summary)}`);
  if (line(meta.location)) head.push(`location: ${line(meta.location)}`);
  if (meta.tags.length) head.push(`tags: ${meta.tags.map((t) => line(t).replace(/,/g, " ")).join(", ")}`);
  if (line(meta.cover)) head.push(`cover: ${line(meta.cover)}`);
  head.push(`lang: ${meta.lang}`);
  return `---\n${head.join("\n")}\n---\n\n${body.trim()}\n`;
}

/** Uploaded files are written as /writings/images/… or /writings/media/…; on the site they need the base path. */
export function withBasePath(html: string, basePath: string) {
  return html.replace(/(src|href)="\/writings\/(images|media)\//g, `$1="${basePath}/writings/$2/`);
}

const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const LOGO_FILE = /\/logo-[^/]*$/;

/** The post's picture for the list and link previews: the chosen cover, else the first picture in the text. */
export function coverOf(meta: PostMeta, body: string) {
  if (meta.cover) return meta.cover;
  // Logos (files named logo-…) mark a section; they are never the post's picture.
  for (const [, src] of body.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) if (!VIDEO_FILE.test(src) && !LOGO_FILE.test(src)) return src;
  return "";
}

function embedUrl(url: string) {
  const yt = url.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

/**
 * Carousel frame, as on Instagram: every slide shares one shape. ":::carousel 4:5" fixes it;
 * with no ratio the first photo decides, kept between 4:5 (portrait) and 1.91:1 (landscape).
 */
export const CAROUSEL_RATIOS = ["", "1:1", "4:5", "16:9"] as const;
export const clampRatio = (r: number) => Math.min(1.91, Math.max(0.8, r));
export function ratioValue(ratio: string): number | null {
  const m = ratio.trim().match(/^(\d+(?:\.\d+)?)(?:[:/](\d+(?:\.\d+)?))?$/);
  if (!m) return null;
  const value = m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** A carousel picture's caption, written into its Markdown description: one line, with [ ] \\ escaped. */
export const escapeCaption = (text: string) =>
  text
    .replace(/\s*\n\s*/g, " ")
    .trim()
    .replace(/([\\[\]])/g, "\\$1");

/** The pictures inside a ":::carousel" block, each with its caption ("" when none). */
export function carouselSlides(inner: string) {
  // A caption may hold escaped \[ \] or, typed by hand, a balanced [pair].
  return [...inner.matchAll(/!\[((?:\\.|\[[^\]]*\]|[^\]\\])*)\]\(([^)\s]+)\)/g)].map(([, alt, src]) => {
    const caption = alt.replace(/\\(.)/g, "$1").trim();
    // "사진 설명" was once the editor's placeholder text and is not a real caption.
    return { src, caption: caption === "사진 설명" ? "" : caption };
  });
}

/** Markdown (with the additions above) to HTML for the site and the admin preview. */
export function renderBody(body: string, basePath: string) {
  const text = body
    .replace(/\r\n/g, "\n")
    // Carousel blocks become raw HTML, which Markdown passes through untouched.
    .replace(/^:::carousel[ \t]*([^\n]*)\n([\s\S]*?)\n:::[ \t]*$/gm, (_, ratio: string, inner: string) => {
      const slides = carouselSlides(inner)
        .map(
          ({ src, caption }, i) =>
            `<figure><img src="${escapeAttr(src)}" alt="${escapeAttr(caption)}"${i ? ' loading="lazy"' : ""} draggable="false">${
              caption ? `<figcaption>${escapeAttr(caption)}</figcaption>` : ""
            }</figure>`,
        )
        .join("");
      const value = ratioValue(ratio);
      // No ratio given: the first photo sets it once loaded (PostEnhancer); until then a 4:5 frame.
      const frame = value ? ` style="--ratio: ${value.toFixed(4)}" data-ratio="fixed"` : "";
      return slides ? `\n<div class="post-carousel"${frame}>${slides}</div>\n` : "";
    })
    // Notion-style indented blocks: ":::indent … :::" becomes an indented area (nesting allowed).
    .replace(/^([ \t]*):::indent[ \t]*$/gm, '$1<div class="post-indent">\n')
    .replace(/^([ \t]*):::[ \t]*$/gm, "\n$1</div>")
    // A YouTube or Vimeo link alone on a line becomes an embedded player.
    .replace(/^(https?:\/\/\S+)[ \t]*$/gm, (line, url: string) => {
      const src = embedUrl(url);
      return src
        ? `\n<div class="post-embed"><iframe src="${escapeAttr(src)}" title="Video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>\n`
        : line;
    });

  const html = marked
    .parse(text, { async: false })
    // A picture on its own line with a description shows it underneath, as the editor (and Notion) does.
    .replace(/<p>(<img src="[^"]+" alt="([^"]+)"[^>]*>)<\/p>/g, (_, img: string, alt: string) =>
      VIDEO_FILE.test(img) ? `<p>${img}</p>` : `<figure class="post-figure">${img}<figcaption>${alt}</figcaption></figure>`,
    )
    // A "picture" that points at a video file becomes a video player.
    .replace(/<img src="([^"]+)" alt="([^"]*)"[^>]*>/g, (tag, src: string, alt: string) =>
      VIDEO_FILE.test(src)
        ? `<video src="${src}" controls playsinline preload="metadata" aria-label="${alt}"></video>`
        : tag,
    );
  // Every picture after the first loads only as the reader nears it, so a long post opens quickly.
  let pictures = 0;
  const lazy = html.replace(/<img (?![^>]*\bloading=)/g, (tag) => (pictures++ ? '<img loading="lazy" decoding="async" ' : tag));
  return withBasePath(lazy, basePath);
}

/** A file name that is safe as a web address: lowercase letters, digits and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
