import { getPosts } from "@/lib/writings";
import { movedPage } from "@/lib/moved-page";

// Old address of each post (/writings/<slug>/), kept so links shared before the move still work.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  const posts = getPosts();
  return posts.length > 0 ? posts.map((post) => ({ slug: post.slug })) : [{ slug: "_none" }];
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  return movedPage(`/writing/${(await params).slug}/`);
}
