/**
 * The post file format, shared by the site build and the admin page:
 *
 *   ---
 *   title: …
 *   date: 2026-01-10
 *   summary: …        (optional)
 *   lang: ko | en
 *   ---
 *   Markdown body
 */
export type PostMeta = { title: string; date: string; summary: string; lang: "ko" | "en" };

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
      lang: fields.lang === "en" ? "en" : "ko",
    },
    body: (match ? match[2] : text).replace(/^\n+/, ""),
  };
}

export function serializePost(meta: PostMeta, body: string) {
  const line = (value: string) => value.replace(/\s*\n\s*/g, " ").trim();
  const head = [`title: ${line(meta.title)}`, `date: ${line(meta.date)}`];
  if (line(meta.summary)) head.push(`summary: ${line(meta.summary)}`);
  head.push(`lang: ${meta.lang}`);
  return `---\n${head.join("\n")}\n---\n\n${body.trim()}\n`;
}

/** Pictures are written as /writings/images/…; on the site they need the base path in front. */
export function withBasePath(html: string, basePath: string) {
  return html.replace(/(src|href)="\/writings\/images\//g, `$1="${basePath}/writings/images/`);
}

/** A file name that is safe as a web address: lowercase letters, digits and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
