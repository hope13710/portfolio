import { movedPage } from "@/lib/moved-page";

// Old address of the list (/writings/), kept so earlier links still land on /writing/.
export const dynamic = "force-static";

export function GET() {
  return movedPage("/writing/");
}
