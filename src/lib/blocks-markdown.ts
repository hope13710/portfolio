import { marked, type Token, type Tokens } from "marked";

import { carouselSlides, escapeCaption } from "./post-format";

/**
 * Converts between the admin's Notion-style blocks (BlockNote's document shape) and the Markdown
 * posts are stored in. Every block can have children, as in Notion:
 *   - children of list items are nested the Markdown way (indented under the item);
 *   - children of any other block are wrapped in an ":::indent … :::" container right after it,
 *     which the site renders as an indented area (see post-format.ts).
 * Pictures, videos, carousels and YouTube/Vimeo links use the same Markdown as before.
 */

export type Styles = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  textColor?: string;
  backgroundColor?: string;
};
export type StyledText = { type: "text"; text: string; styles: Styles };
export type LinkContent = { type: "link"; href: string; content: StyledText[] };
export type Inline = StyledText | LinkContent;
export type Block = {
  id?: string;
  type: string;
  props?: Record<string, unknown>;
  content?: Inline[] | unknown;
  children?: Block[];
};

const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const EMBED = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?|shorts\/|embed\/)|youtu\.be\/|vimeo\.com\/\d)\S*$/;

/* ───────────── Blocks → Markdown ───────────── */

const MARKS: [keyof Styles, string, string][] = [
  ["bold", "**", "**"],
  ["italic", "*", "*"],
  ["strike", "~~", "~~"],
  ["underline", "<u>", "</u>"],
  ["code", "`", "`"],
];

function escapeText(text: string) {
  return text.replace(/([\\`*_[\]<>~|])/g, "\\$1");
}

/** Styled runs → Markdown, opening and closing marks only where they change and keeping spaces outside them. */
function runsToMarkdown(runs: StyledText[]): string {
  let out = "";
  let open: (keyof Styles)[] = [];
  let pending = "";
  const close = (keep: (keyof Styles)[]) => {
    while (open.length && !open.every((m) => keep.includes(m))) {
      const m = open.pop()!;
      out += MARKS.find((x) => x[0] === m)![2];
    }
  };
  for (const run of runs) {
    const m = run.text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
    const [, lead, core, trail] = m;
    if (!core) {
      pending += run.text;
      continue;
    }
    const want = MARKS.map((x) => x[0]).filter((k) => run.styles?.[k]);
    close(want);
    out += pending + lead;
    pending = "";
    for (const k of MARKS.map((x) => x[0])) {
      if (want.includes(k) && !open.includes(k)) {
        // Code can't hold other marks; open everything else first.
        out += MARKS.find((x) => x[0] === k)![1];
        open.push(k);
      }
    }
    out += run.styles?.code ? core : escapeText(core);
    pending = trail;
  }
  close([]);
  return out + pending;
}

/** Notion's colours, as BlockNote names them. Coloured text is saved as <span class="tc-red bg-yellow">…</span>. */
export const COLORS = ["gray", "brown", "red", "orange", "yellow", "green", "blue", "purple", "pink"];

function colorClass(styles: Styles | undefined) {
  const tc = styles?.textColor;
  const bg = styles?.backgroundColor;
  return [tc && COLORS.includes(tc) ? `tc-${tc}` : "", bg && COLORS.includes(bg) ? `bg-${bg}` : ""].filter(Boolean).join(" ");
}

/** Runs → Markdown, wrapping each stretch of one colour in a span (outside the bold/italic marks). */
function coloredToMarkdown(runs: StyledText[]): string {
  let out = "";
  let group: StyledText[] = [];
  let cls = "";
  const flush = () => {
    if (!group.length) return;
    const md = runsToMarkdown(group);
    const m = md.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
    out += cls && m[2] ? `${m[1]}<span class="${cls}">${m[2]}</span>${m[3]}` : md;
    group = [];
  };
  for (const run of runs) {
    const c = colorClass(run.styles);
    if (c !== cls) {
      flush();
      cls = c;
    }
    group.push(run);
  }
  flush();
  return out;
}

export function inlineToMarkdown(content: Inline[] | undefined): string {
  if (!Array.isArray(content)) return "";
  let out = "";
  let runs: StyledText[] = [];
  const flush = () => {
    out += coloredToMarkdown(runs);
    runs = [];
  };
  for (const item of content) {
    if (item.type === "link") {
      flush();
      out += `[${coloredToMarkdown(item.content)}](${item.href.replace(/\)/g, "%29").replace(/ /g, "%20")})`;
    } else if (item.type === "text") runs.push(item);
  }
  flush();
  // Line breaks inside a block (Shift+Enter) become Markdown hard breaks.
  return out.replace(/\n/g, "\\\n");
}

/** A line that Markdown would read as a list, heading or quote is escaped so it stays plain text. */
function guardLineStart(text: string) {
  return text.replace(/^(\s*)([#>+-]|\d+[.)])(?=\s|$)/, "$1\\$2").replace(/^(\s*)(=+|-{3,})\s*$/, "$1\\$2");
}

const LIST_TYPES = new Set(["bulletListItem", "numberedListItem", "checkListItem", "toggleListItem"]);

function indent(text: string, width: number) {
  const pad = " ".repeat(width);
  return text
    .split("\n")
    .map((l) => (l ? pad + l : l))
    .join("\n");
}

function blockBody(block: Block): string {
  const props = (block.props ?? {}) as Record<string, string | number | boolean>;
  const text = inlineToMarkdown(block.content as Inline[]);
  switch (block.type) {
    case "heading":
      return `${"#".repeat(Math.min(Number(props.level) || 1, 3) + 1)} ${text}`;
    case "quote":
      return text
        .split("\n")
        .map((l) => `> ${l}`.trimEnd())
        .join("\n");
    case "codeBlock": {
      const code = (block.content as Inline[] | undefined)?.map((c) => (c.type === "text" ? c.text : "")).join("") ?? "";
      return `\`\`\`${props.language && props.language !== "text" ? props.language : ""}\n${code}\n\`\`\``;
    }
    case "divider":
      return "---";
    case "image":
    case "video":
      return props.url ? `![${escapeText(String(props.caption || ""))}](${props.url})` : "";
    case "carousel": {
      const srcs = parseList(props.srcs);
      const ratio = String(props.ratio || "").trim();
      const captions = parseCaptions(props.captions);
      return srcs.length
        ? `:::carousel${ratio ? ` ${ratio}` : ""}\n${srcs.map((s) => `![${escapeCaption(captions[s] ?? "")}](${s})`).join("\n")}\n:::`
        : "";
    }
    case "embed":
      return String(props.url || "");
    default:
      return guardLineStart(text);
  }
}

/** Carousel captions, keyed by picture address so they follow a picture when it is moved. */
export function parseCaptions(value: unknown): Record<string, string> {
  try {
    const parsed = JSON.parse(String(value || "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function parseList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function blocksToMarkdown(blocks: Block[]): string {
  const parts: string[] = [];
  let number = 0;
  let prevList: string | null = null;
  // A list whose items hold nested blocks is written with blank lines between items (as people usually
  // write such lists); a simple list stays compact.
  const looseAt = new Set<number>();
  for (let i = 0; i < blocks.length; ) {
    const kind = (t: string) => (t === "toggleListItem" ? "bulletListItem" : t);
    if (!LIST_TYPES.has(blocks[i].type)) {
      i++;
      continue;
    }
    let j = i;
    while (j < blocks.length && LIST_TYPES.has(blocks[j].type) && kind(blocks[j].type) === kind(blocks[i].type)) j++;
    if (blocks.slice(i, j).some((b) => b.children?.length)) for (let k = i; k < j; k++) looseAt.add(k);
    i = j;
  }

  for (const [index, block] of blocks.entries()) {
    const isList = LIST_TYPES.has(block.type);
    const kind = block.type === "toggleListItem" ? "bulletListItem" : block.type;
    if (block.type === "numberedListItem") {
      const start = Number((block.props as Record<string, unknown>)?.start);
      number = prevList === "numberedListItem" ? number + 1 : Number.isFinite(start) && start > 0 ? start : 1;
    }
    const children = block.children?.length ? blocksToMarkdown(block.children) : "";
    let piece: string;

    if (isList) {
      const checked = (block.props as Record<string, unknown>)?.checked;
      const marker =
        block.type === "numberedListItem" ? `${number}. ` : block.type === "checkListItem" ? `- [${checked ? "x" : " "}] ` : "- ";
      const width = block.type === "numberedListItem" ? marker.length : 2;
      const body = inlineToMarkdown(block.content as Inline[]);
      piece = marker + indent(body, width).trimStart();
      // A nested list sits right under the item; other children need a blank line to stay inside it.
      if (children) piece += (/^\s*([-*+]|\d+\.)\s/.test(children) ? "\n" : "\n\n") + indent(children, width);
    } else {
      const body = blockBody(block);
      if (!body && !children) {
        prevList = null;
        continue;
      }
      piece = body;
      if (children) piece += `${body ? "\n\n" : ""}:::indent\n${children}\n:::`;
    }

    // Items of the same list stay together; anything else is separated by a blank line.
    const joinTight = isList && prevList === kind && !looseAt.has(index);
    if (parts.length) parts.push(joinTight ? "\n" : "\n\n");
    parts.push(piece);
    prevList = isList ? kind : null;
  }
  return parts.join("");
}

/* ───────────── Markdown → Blocks ───────────── */

/** Turns our additions into single-line HTML markers that the Markdown tokenizer keeps intact. */
function protect(markdown: string) {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/^([ \t]*):::carousel[ \t]*([^\n]*)\n([\s\S]*?)\n[ \t]*:::[ \t]*$/gm, (_, pad: string, ratio: string, inner: string) => {
      const slides = carouselSlides(inner);
      const srcs = slides.map((x) => x.src);
      const captions = Object.fromEntries(slides.filter((x) => x.caption).map((x) => [x.src, x.caption]));
      const value = encodeURIComponent(JSON.stringify({ srcs, ratio: ratio.trim(), captions }));
      return `\n${pad}<div data-bn="carousel" data-v="${value}"></div>\n`;
    })
    // Blank lines around each marker: an HTML line would otherwise swallow the text right after it.
    .replace(/^([ \t]*):::indent[ \t]*$/gm, '\n$1<div data-bn="indent-open"></div>\n')
    .replace(/^([ \t]*):::[ \t]*$/gm, '\n$1<div data-bn="indent-close"></div>\n')
    .replace(/^([ \t]*)(https?:\/\/\S+)[ \t]*$/gm, (line, pad: string, url: string) =>
      EMBED.test(url) ? `\n${pad}<div data-bn="embed" data-v="${encodeURIComponent(url)}"></div>\n` : line,
    );
}

function marker(token: Token): { kind: string; value: string } | null {
  if (token.type !== "html") return null;
  const m = (token as Tokens.HTML).text.match(/<div data-bn="([a-z-]+)"(?: data-v="([^"]*)")?><\/div>/);
  return m ? { kind: m[1], value: m[2] ? decodeURIComponent(m[2]) : "" } : null;
}

const decode = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

function inlineTokens(tokens: Token[] | undefined, styles: Styles = {}): Inline[] {
  const out: Inline[] = [];
  const push = (text: string, s: Styles) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.type === "text" && JSON.stringify(last.styles) === JSON.stringify(s)) last.text += text;
    else out.push({ type: "text", text, styles: { ...s } });
  };
  let underline = false;
  let color: Styles = {};
  for (const t of tokens ?? []) {
    const s = { ...styles, ...(underline ? { underline: true } : {}), ...color };
    switch (t.type) {
      case "strong":
        out.push(...inlineTokens((t as Tokens.Strong).tokens, { ...s, bold: true }));
        break;
      case "em":
        out.push(...inlineTokens((t as Tokens.Em).tokens, { ...s, italic: true }));
        break;
      case "del":
        out.push(...inlineTokens((t as Tokens.Del).tokens, { ...s, strike: true }));
        break;
      case "codespan":
        push(decode((t as Tokens.Codespan).text), { ...s, code: true });
        break;
      case "br":
        push("\n", s);
        break;
      case "link": {
        const link = t as Tokens.Link;
        const content = inlineTokens(link.tokens, s).filter((c): c is StyledText => c.type === "text");
        out.push({ type: "link", href: link.href, content });
        break;
      }
      case "html": {
        const tag = (t as Tokens.HTML).text.trim().toLowerCase();
        const span = tag.match(/^<span class="([\w -]*)">$/);
        if (tag === "<u>") underline = true;
        else if (tag === "</u>") underline = false;
        else if (span) {
          color = {};
          for (const c of span[1].split(/\s+/)) {
            const m = c.match(/^(tc|bg)-(\w+)$/);
            if (m && COLORS.includes(m[2])) color[m[1] === "tc" ? "textColor" : "backgroundColor"] = m[2];
          }
        } else if (tag === "</span>") color = {};
        else push((t as Tokens.HTML).text, s);
        break;
      }
      case "text":
      case "escape": {
        const tt = t as Tokens.Text;
        if (tt.tokens?.length) out.push(...inlineTokens(tt.tokens, s));
        else push(decode(tt.text), s);
        break;
      }
      default:
        push(decode((t as Tokens.Generic).raw ?? ""), s);
    }
  }
  // Merge neighbours that ended up with identical styles.
  return out.reduce<Inline[]>((acc, item) => {
    const last = acc[acc.length - 1];
    if (last && last.type === "text" && item.type === "text" && JSON.stringify(last.styles) === JSON.stringify(item.styles))
      last.text += item.text;
    else acc.push(item);
    return acc;
  }, []);
}

/** A paragraph that is just one picture (or video file) becomes a picture/video block. */
function mediaBlock(token: Tokens.Paragraph): Block | null {
  const only = (token.tokens ?? []).filter((t) => !(t.type === "text" && !(t as Tokens.Text).text.trim()));
  if (only.length !== 1 || only[0].type !== "image") return null;
  const img = only[0] as Tokens.Image;
  // "사진 설명" was the old editor's placeholder, never a real caption.
  const caption = decode(img.text || "").trim();
  return {
    type: VIDEO_FILE.test(img.href) ? "video" : "image",
    props: { url: img.href, caption: caption === "사진 설명" ? "" : caption },
  };
}

function tokensToBlocks(tokens: Token[]): Block[] {
  const blocks: Block[] = [];
  // Where blocks go: a stack so ":::indent" puts what follows inside the block before it.
  const stack: Block[][] = [blocks];
  const here = () => stack[stack.length - 1];

  for (const token of tokens) {
    const m = marker(token);
    if (m) {
      if (m.kind === "indent-open") {
        const target = here();
        let parent = target[target.length - 1];
        if (!parent) {
          parent = { type: "paragraph", content: [], children: [] };
          target.push(parent);
        }
        parent.children ??= [];
        stack.push(parent.children);
      } else if (m.kind === "indent-close") {
        if (stack.length > 1) stack.pop();
      } else if (m.kind === "carousel") {
        const { srcs, ratio, captions } = JSON.parse(m.value) as { srcs: string[]; ratio: string; captions?: Record<string, string> };
        here().push({ type: "carousel", props: { srcs: JSON.stringify(srcs), ratio, captions: JSON.stringify(captions ?? {}) } });
      }
      else if (m.kind === "embed") here().push({ type: "embed", props: { url: m.value } });
      continue;
    }

    switch (token.type) {
      case "space":
      case "def":
        break;
      case "heading": {
        const h = token as Tokens.Heading;
        here().push({ type: "heading", props: { level: Math.max(1, Math.min(3, h.depth - 1)) }, content: inlineTokens(h.tokens) });
        break;
      }
      case "paragraph": {
        const p = token as Tokens.Paragraph;
        here().push(mediaBlock(p) ?? { type: "paragraph", content: inlineTokens(p.tokens) });
        break;
      }
      case "blockquote": {
        const q = token as Tokens.Blockquote;
        const inner = tokensToBlocks(q.tokens);
        const first = inner.shift();
        const content: Inline[] = first && first.type === "paragraph" ? (first.content as Inline[]) : [];
        if (first && first.type !== "paragraph") inner.unshift(first);
        // Further paragraphs of the quote continue on new lines inside the same block.
        while (inner[0]?.type === "paragraph" && !inner[0].children?.length) {
          content.push({ type: "text", text: "\n", styles: {} }, ...((inner.shift()!.content as Inline[]) ?? []));
        }
        here().push({ type: "quote", content, children: inner });
        break;
      }
      case "list": {
        const list = token as Tokens.List;
        list.items.forEach((item, i) => {
          const inner = tokensToBlocks(item.tokens);
          const first = inner[0] && inner[0].type === "paragraph" ? inner.shift()! : null;
          const type = item.task ? "checkListItem" : list.ordered ? "numberedListItem" : "bulletListItem";
          const props: Record<string, unknown> = {};
          if (item.task) props.checked = !!item.checked;
          if (list.ordered && i === 0 && list.start !== "" && Number(list.start) !== 1) props.start = Number(list.start);
          here().push({ type, props, content: (first?.content as Inline[]) ?? [], children: inner });
        });
        break;
      }
      case "code": {
        const c = token as Tokens.Code;
        here().push({ type: "codeBlock", props: { language: c.lang || "text" }, content: [{ type: "text", text: c.text, styles: {} }] });
        break;
      }
      case "hr":
        here().push({ type: "divider" });
        break;
      case "text": {
        // Text inside a tight list item.
        const t = token as Tokens.Text;
        here().push({ type: "paragraph", content: t.tokens ? inlineTokens(t.tokens) : [{ type: "text", text: decode(t.text), styles: {} }] });
        break;
      }
      case "checkbox":
        break;
      default: {
        const raw = (token as Tokens.Generic).raw?.trim();
        if (raw) here().push({ type: "paragraph", content: [{ type: "text", text: raw, styles: {} }] });
      }
    }
  }
  return blocks;
}

export function markdownToBlocks(markdown: string): Block[] {
  const tokens = marked.lexer(protect(markdown), { gfm: true });
  return tokensToBlocks(tokens);
}
