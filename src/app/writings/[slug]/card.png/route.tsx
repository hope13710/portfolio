import { getPost, getPosts } from "@/lib/writings";
import { shareCard } from "@/lib/share-card";

// One picture per post, written as a file at build time (/writings/<slug>/card.png).
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  const posts = getPosts();
  return posts.length > 0 ? posts.map((post) => ({ slug: post.slug })) : [{ slug: "_none" }];
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) return new Response("Not found", { status: 404 });
  return shareCard({ eyebrow: "WRITINGS", title: post.title, summary: post.summary, date: post.date });
}
