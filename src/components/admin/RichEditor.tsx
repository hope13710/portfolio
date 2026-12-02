"use client";

import { Extension, Node, mergeAttributes, wrappingInputRule } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { OrderedList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { forwardRef, useImperativeHandle, useRef } from "react";
import { Markdown } from "tiptap-markdown";

/**
 * Notion-style editing over Markdown: formatting appears as you type ("## " heading, "- " list,
 * "1. " numbered list, "> " or '" ' quote, **bold**, *italic*), Tab / Shift+Tab indent list items,
 * and the post is still saved as plain Markdown (see post-format.ts), including carousels,
 * video files and YouTube/Vimeo links.
 */

const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const EMBED_LINE = /^(https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?|shorts\/|embed\/)|youtu\.be\/|vimeo\.com\/\d)\S*)[ \t]*$/gm;

const escapeAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function embedSrc(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : "";
}

/** Our Markdown additions become HTML blocks the editor's nodes pick up. */
function toEditorMarkdown(markdown: string) {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/^:::carousel[ \t]*\n([\s\S]*?)\n:::[ \t]*$/gm, (_, inner: string) => {
      const srcs = [...inner.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]);
      return `<div data-carousel="${escapeAttr(JSON.stringify(srcs))}"></div>`;
    })
    .replace(EMBED_LINE, (_, url: string) => `<div data-embed="${escapeAttr(url)}"></div>`);
}

type Resolve = (src: string) => string;

type MdState = {
  write: (s: string) => void;
  closeBlock: (n: unknown) => void;
  esc: (s: string) => string;
  renderList: (node: unknown, delim: string, firstDelim: (i: number) => string) => void;
};

/** A row of pictures saved as a :::carousel block. */
const Carousel = Node.create<{ resolve: Resolve }>({
  name: "carousel",
  group: "block",
  atom: true,
  draggable: true,
  addOptions: () => ({ resolve: (s: string) => s }),
  addAttributes: () => ({
    srcs: {
      default: [] as string[],
      parseHTML: (el) => {
        try {
          return JSON.parse(el.getAttribute("data-carousel") || "[]");
        } catch {
          return [];
        }
      },
      renderHTML: (attrs) => ({ "data-carousel": JSON.stringify(attrs.srcs) }),
    },
  }),
  parseHTML: () => [{ tag: "div[data-carousel]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes)],
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      dom.className = "rich-carousel";
      dom.contentEditable = "false";
      for (const src of node.attrs.srcs as string[]) {
        const img = document.createElement("img");
        img.src = this.options.resolve(src);
        img.alt = "";
        dom.appendChild(img);
      }
      const badge = document.createElement("span");
      badge.textContent = `캐러셀 · ${(node.attrs.srcs as string[]).length}장`;
      dom.appendChild(badge);
      return { dom };
    };
  },
  addStorage: () => ({
    markdown: {
      serialize(state: { write: (s: string) => void; closeBlock: (n: unknown) => void }, node: { attrs: { srcs: string[] } }) {
        state.write(`:::carousel\n${node.attrs.srcs.map((s) => `![](${s})`).join("\n")}\n:::`);
        state.closeBlock(node);
      },
    },
  }),
});

/** A YouTube or Vimeo player, saved as the bare link on its own line. */
const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    url: { default: "", parseHTML: (el) => el.getAttribute("data-embed") || "", renderHTML: (a) => ({ "data-embed": a.url }) },
  }),
  parseHTML: () => [{ tag: "div[data-embed]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes)],
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      dom.className = "post-embed";
      dom.contentEditable = "false";
      const frame = document.createElement("iframe");
      frame.src = embedSrc(node.attrs.url);
      frame.title = "Video";
      frame.setAttribute("allowfullscreen", "");
      dom.appendChild(frame);
      return { dom };
    };
  },
  addStorage: () => ({
    markdown: {
      serialize(state: { write: (s: string) => void; closeBlock: (n: unknown) => void }, node: { attrs: { url: string } }) {
        state.write(node.attrs.url);
        state.closeBlock(node);
      },
    },
  }),
});

/** Pictures, plus video files (saved the same way, as ![](clip.mp4)), shown as players. */
const Media = Image.extend<{ resolve: Resolve }>({
  addOptions() {
    return { ...this.parent?.(), resolve: (s: string) => s };
  },
  // Pictures stand on their own line, so the next block (e.g. a list) starts on a new one.
  addStorage: () => ({
    markdown: {
      serialize(state: MdState, node: { attrs: { src: string; alt?: string } }) {
        state.write(`![${state.esc(node.attrs.alt || "")}](${node.attrs.src})`);
        state.closeBlock(node);
      },
    },
  }),
  addNodeView() {
    return ({ node }) => {
      const src = node.attrs.src as string;
      const shown = this.options.resolve(src);
      if (VIDEO_FILE.test(src)) {
        const video = document.createElement("video");
        video.src = shown;
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        return { dom: video };
      }
      const img = document.createElement("img");
      img.src = shown;
      img.alt = node.attrs.alt || "";
      return { dom: img };
    };
  },
});

/** Numbered lists written as "1." rather than padded " 1." so the file stays as you'd type it. */
const PlainOrderedList = OrderedList.extend({
  addStorage: () => ({
    markdown: {
      serialize(state: MdState, node: { attrs: { start?: number }; childCount: number }) {
        const start = node.attrs.start ?? 1;
        const indent = String(start + node.childCount - 1).length + 2;
        state.renderList(node, " ".repeat(indent), (i) => `${start + i}. `);
      },
    },
  }),
});

/** '" ' at the start of a line turns it into a quote, as in Notion (the "> " rule also works). */
const QuoteShortcut = Extension.create({
  name: "quoteShortcut",
  addInputRules() {
    const type = this.editor.schema.nodes.blockquote;
    return type ? [wrappingInputRule({ find: /^\s*["“”]\s$/, type })] : [];
  },
});

export type RichEditorHandle = {
  editor: Editor | null;
  insertImage(src: string, alt?: string): void;
  insertCarousel(srcs: string[]): void;
  insertEmbed(url: string): void;
  setLink(): void;
};

export const RichEditor = forwardRef<
  RichEditorHandle,
  { value: string; onChange: (markdown: string) => void; resolve: Resolve; placeholder: string }
>(function RichEditor({ value, onChange, resolve, placeholder }, ref) {
  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;
  const live: Resolve = (s) => resolveRef.current(s);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true },
        heading: { levels: [2, 3] },
        orderedList: false,
      }),
      PlainOrderedList,
      Media.configure({ resolve: live }),
      Carousel.configure({ resolve: live }),
      Embed,
      QuoteShortcut,
      Placeholder.configure({ placeholder }),
      Markdown.configure({ html: true, tightLists: true, linkify: false, breaks: false, transformPastedText: true }),
    ],
    content: toEditorMarkdown(value),
    editorProps: {
      attributes: { class: "rich-editor writing-body" },
      handleKeyDown(view, event) {
        // Outside a list Tab has nothing to indent; keep focus in the editor instead of jumping away.
        if (event.key === "Tab") {
          const { $from } = view.state.selection;
          for (let d = $from.depth; d > 0; d--) if ($from.node(d).type.name === "listItem") return false;
          event.preventDefault();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      const storage = editor.storage as unknown as { markdown: { getMarkdown(): string } };
      // Keep < and > as Markdown escapes rather than HTML entities, as they were written.
      onChange(storage.markdown.getMarkdown().replace(/&lt;/g, "\\<").replace(/&gt;/g, "\\>"));
    },
  });

  useImperativeHandle(
    ref,
    () => ({
      editor,
      insertImage: (src, alt = "") => editor?.chain().focus().setImage({ src, alt }).createParagraphNear().run(),
      insertCarousel: (srcs) =>
        editor?.chain().focus().insertContent({ type: "carousel", attrs: { srcs } }).createParagraphNear().run(),
      insertEmbed: (url) =>
        editor?.chain().focus().insertContent({ type: "embed", attrs: { url } }).createParagraphNear().run(),
      setLink: () => {
        if (!editor) return;
        const current = editor.getAttributes("link").href as string | undefined;
        const url = window.prompt("링크 주소", current ?? "https://");
        if (url === null) return;
        if (!url.trim()) editor.chain().focus().unsetLink().run();
        else if (editor.state.selection.empty && !current)
          editor.chain().focus().insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href: url.trim() } }] }).run();
        else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
      },
    }),
    [editor],
  );

  return <EditorContent editor={editor} />;
});
