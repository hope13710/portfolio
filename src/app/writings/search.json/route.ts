import { getPosts } from "@/lib/writings";

// Built once into a static file (/writings/search.json); the search box fetches it on first use,
// so pages don't carry every post's text.
export const dynamic = "force-static";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  nbsp: " ",
};

/** The words a reader sees, without the markup. Captions come in through each picture's <figcaption>. */
function plainText(html: string) {
  return html
    .replace(/<(script|style|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

export function GET() {
  const posts = getPosts().map(
    ({ slug, title, date, summary, location, tags, lang, html }) => ({
      slug,
      title,
      date,
      summary: summary ?? "",
      location: location ?? "",
      tags,
      lang,
      text: plainText(html),
    }),
  );
  return Response.json(posts);
}
