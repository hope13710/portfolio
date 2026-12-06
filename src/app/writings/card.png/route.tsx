import { shareCard } from "@/lib/share-card";

// The picture shown when the list of writings is shared (/writings/card.png), made at build time.
export const dynamic = "force-static";

export function GET() {
  return shareCard({ eyebrow: "WRITINGS", title: "만들고, 배우고, 생각한 것들", summary: "강주영의 글 모음" });
}
