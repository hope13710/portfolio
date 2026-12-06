import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

/** Link-preview size for KakaoTalk, Slack, X, LinkedIn and the rest. */
export const CARD_SIZE = { width: 1200, height: 630 };

const FONT_DIR = join(process.cwd(), "node_modules/pretendard/dist/public/static");
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 700 }[]> | null = null;
const loadFonts = () =>
  (fonts ??= Promise.all([
    readFile(join(FONT_DIR, "Pretendard-Regular.otf")).then((data) => ({ name: "Pretendard", data, weight: 400 as const })),
    readFile(join(FONT_DIR, "Pretendard-Bold.otf")).then((data) => ({ name: "Pretendard", data, weight: 700 as const })),
  ]));

/** The title's words, each kept whole on a line; "(2018)" stays with the word before it. */
const words = (title: string) =>
  title.split(/\s+/).reduce<string[]>((out, w) => (/^[(\[]/.test(w) && out.length ? [...out.slice(0, -1), `${out.at(-1)} ${w}`] : [...out, w]), []);

/**
 * The picture shown when a page without its own photo is shared: the site's colours, the page's
 * title large, its one-line summary and date underneath. Drawn once at build time.
 */
export async function shareCard({ eyebrow, title, summary, date }: { eyebrow: string; title: string; summary?: string; date?: string }) {
  const long = title.length > 26;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "#f6f6f3", color: "#111113", fontFamily: "Pretendard" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 26, letterSpacing: 4, fontWeight: 700 }}>
          <span>JUYEONG KANG</span>
          <span style={{ width: 48, height: 2, background: "#c9c9cf" }} />
          <span style={{ color: "#6a4cf5" }}>{eyebrow}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.26em", fontSize: long ? 64 : 80, fontWeight: 700, lineHeight: 1.2, letterSpacing: -1.5 }}>
            {words(title).map((w, i) => (
              <span key={i} style={{ whiteSpace: "nowrap" }}>{w}</span>
            ))}
          </div>
          {summary && <div style={{ fontSize: 32, lineHeight: 1.45, color: "#62626b", wordBreak: "keep-all" }}>{summary}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, color: "#62626b" }}>
          <span>{date ? date.replaceAll("-", ".") : ""}</span>
          <span style={{ width: 120, height: 8, borderRadius: 4, background: "#6a4cf5" }} />
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts: await loadFonts() },
  );
}
