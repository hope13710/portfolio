"use client";

import "@blocknote/ariakit/style.css";

import { BlockNoteView } from "@blocknote/ariakit";
import { BlockNoteSchema, defaultBlockSpecs, filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from "@blocknote/core";
import { SuggestionMenu } from "@blocknote/core/extensions";
import { ko } from "@blocknote/core/locales";
import { SuggestionMenuController, createReactBlockSpec, getDefaultReactSlashMenuItems, useCreateBlockNote } from "@blocknote/react";
import { useEffect, useMemo } from "react";

import { type Block, blocksToMarkdown, markdownToBlocks } from "@/lib/blocks-markdown";
import { useHtmlAttr } from "@/lib/html-attr";

/**
 * Notion-style block editor: every line is a block with a drag handle and "+" on hover, "/" opens the
 * block menu, Tab / Shift+Tab nest any block under the one above (not just list items), and Markdown
 * shortcuts ("## ", "- ", "1. ", "> ", "[] ", "---", **bold**) apply as you type.
 * The post is still saved as Markdown (blocks-markdown.ts converts both ways).
 */

// Pictures in posts are written as /writings/images/…; the editor needs a loadable address for them.
let resolveSrc: (src: string) => string = (s) => s;

function embedSrc(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : "";
}

const parseSrcs = (v: string) => {
  try {
    const list = JSON.parse(v);
    return Array.isArray(list) ? (list as string[]) : [];
  } catch {
    return [];
  }
};

const Carousel = createReactBlockSpec(
  { type: "carousel", propSchema: { srcs: { default: "[]" } }, content: "none" },
  {
    render: ({ block }) => {
      const srcs = parseSrcs(block.props.srcs);
      return (
        <div className="rich-carousel" contentEditable={false}>
          {srcs.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded picture preview
            <img key={src} src={resolveSrc(src)} alt="" />
          ))}
          <span>캐러셀 · {srcs.length}장</span>
        </div>
      );
    },
  },
);

const Embed = createReactBlockSpec(
  { type: "embed", propSchema: { url: { default: "" } }, content: "none" },
  {
    render: ({ block }) => (
      <div className="post-embed" contentEditable={false}>
        <iframe src={embedSrc(block.props.url)} title="Video" allowFullScreen />
      </div>
    ),
  },
);

// Blocks that have no Markdown form (tables, audio, files, toggles) are left out.
const { table: _t, audio: _a, file: _f, toggleListItem: _g, ...kept } = defaultBlockSpecs;
void _t, void _a, void _f, void _g;

export const schema = BlockNoteSchema.create({
  blockSpecs: { ...kept, carousel: Carousel(), embed: Embed() },
});

export type Editor = typeof schema.BlockNoteEditor;

/** Menu entries hidden for the same reason. */
const HIDDEN = new Set(
  (["heading_4", "heading_5", "heading_6", "toggle_heading", "toggle_heading_2", "toggle_heading_3", "toggle_list", "page_break", "table", "audio", "file"] as const).map(
    (k) => ko.slash_menu[k].title,
  ),
);

export type BlockEditorProps = {
  value: string;
  onChange: (markdown: string) => void;
  resolve: (src: string) => string;
  /** Uploads a picture or video file and returns its site address. */
  upload: (file: File) => Promise<string>;
  /** Asks for photos, uploads them and returns their addresses (for the carousel entry). */
  pickCarousel: () => Promise<string[]>;
  onReady: (editor: Editor) => void;
};

export default function BlockEditor({ value, onChange, resolve, upload, pickCarousel, onReady }: BlockEditorProps) {
  resolveSrc = resolve;
  const theme = useHtmlAttr("theme", "light") as "light" | "dark";
  const initial = useMemo(() => markdownToBlocks(value), []); // eslint-disable-line react-hooks/exhaustive-deps

  const editor = useCreateBlockNote(
    {
      schema,
      dictionary: {
        ...ko,
        placeholders: { ...ko.placeholders, default: "글을 쓰거나 / 를 눌러 블록을 고르세요" },
      },
      initialContent: initial.length ? (initial as never) : undefined,
      uploadFile: (file: File) => upload(file),
      resolveFileUrl: async (url: string) => resolveSrc(url),
    },
    [],
  );

  useEffect(() => onReady(editor), [editor, onReady]);

  return (
    <BlockNoteView
      editor={editor}
      theme={theme}
      slashMenu={false}
      className="block-editor"
      onChange={() => onChange(blocksToMarkdown(editor.document as unknown as Block[]))}
    >
      <SuggestionMenuController
        triggerCharacter="/"
        getItems={async (query) =>
          filterSuggestionItems(
            [
              ...getDefaultReactSlashMenuItems(editor).filter((item) => !HIDDEN.has(item.title)),
              {
                title: "캐러셀",
                subtext: "사진 여러 장을 옆으로 넘겨보기",
                aliases: ["carousel", "gallery", "사진들", "슬라이드"],
                group: ko.slash_menu.image.group,
                onItemClick: async () => {
                  const srcs = await pickCarousel();
                  if (srcs.length) insertOrUpdateBlockForSlashMenu(editor, { type: "carousel", props: { srcs: JSON.stringify(srcs) } });
                },
              },
              {
                title: "YouTube 영상",
                subtext: "YouTube·Vimeo 링크로 영상 넣기",
                aliases: ["youtube", "vimeo", "유튜브", "영상 링크"],
                group: ko.slash_menu.image.group,
                onItemClick: () => {
                  const url = window.prompt("YouTube 또는 Vimeo 주소를 붙여 넣으세요.")?.trim();
                  if (url && embedSrc(url)) insertOrUpdateBlockForSlashMenu(editor, { type: "embed", props: { url } });
                },
              },
            ],
            query,
          )
        }
      />
    </BlockNoteView>
  );
}

/** Opens the "/" block menu at the cursor (the phone toolbar's "+" button). */
export function openBlockMenu(editor: Editor) {
  editor.focus();
  editor.getExtension(SuggestionMenu)?.openSuggestionMenu("/");
}
