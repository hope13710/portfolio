"use client";

import "@blocknote/ariakit/style.css";

import { BlockNoteView } from "@blocknote/ariakit";
import { BlockNoteSchema, defaultBlockSpecs, filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from "@blocknote/core";
import { SuggestionMenu } from "@blocknote/core/extensions";
import { ko } from "@blocknote/core/locales";
import {
  FormattingToolbar,
  FormattingToolbarController,
  SuggestionMenuController,
  createReactBlockSpec,
  getDefaultReactSlashMenuItems,
  getFormattingToolbarItems,
  useBlockNoteEditor,
  useComponentsContext,
  useCreateBlockNote,
  useEditorState,
} from "@blocknote/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ImageCrop } from "./ImageCrop";

import { type Block, blocksToMarkdown, markdownToBlocks, parseCaptions } from "@/lib/blocks-markdown";
import { useHtmlAttr } from "@/lib/html-attr";
import { CAROUSEL_RATIOS, clampRatio, ratioValue } from "@/lib/post-format";

/**
 * Notion-style block editor: every line is a block with a drag handle and "+" on hover, "/" opens the
 * block menu, Tab / Shift+Tab nest any block under the one above (not just list items), and Markdown
 * shortcuts ("## ", "- ", "1. ", "> ", "[] ", "---", **bold**) apply as you type.
 * The post is still saved as Markdown (blocks-markdown.ts converts both ways).
 */

// Pictures in posts are written as /writings/images/…; the editor needs a loadable address for them.
let resolveSrc: (src: string) => string = (s) => s;
// Asks for more photos and uploads them (set by the editor; used by the carousel's "+").
let pickPhotos: () => Promise<string[]> = async () => [];
// Opens the crop window for an image block (set by the editor; used by the toolbar's crop button).
let startCrop: (id: string, url: string) => void = () => {};

/** "자르기" in the toolbar of a selected single picture (not a video, not a carousel). */
function CropButton() {
  const Components = useComponentsContext()!;
  const editor = useBlockNoteEditor();
  const block = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor.isEditable) return undefined;
      const blocks = editor.getSelection()?.blocks || [editor.getTextCursorPosition().block];
      const b = blocks.length === 1 ? blocks[0] : undefined;
      return b && b.type === "image" && (b.props as { url?: string }).url ? { id: b.id, url: (b.props as { url: string }).url } : undefined;
    },
  });
  if (!block) return null;
  return (
    <Components.FormattingToolbar.Button
      className="bn-button"
      label="자르기"
      mainTooltip="자르기"
      icon={
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 2v14a2 2 0 0 0 2 2h14" />
          <path d="M18 22V8a2 2 0 0 0-2-2H2" />
        </svg>
      }
      onClick={() => startCrop(block.id, block.url)}
    />
  );
}

/** BlockNote's toolbar, with "자르기" right after "replace picture". */
function Toolbar() {
  const items = getFormattingToolbarItems();
  const at = items.findIndex((item) => item.key === "replaceFileButton") + 1;
  return <FormattingToolbar>{[...items.slice(0, at), <CropButton key="cropButton" />, ...items.slice(at)]}</FormattingToolbar>;
}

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

const RATIO_LABEL: Record<string, string> = { "": "원본", "1:1": "1:1", "4:5": "4:5", "16:9": "16:9" };

/**
 * The carousel as Instagram shows it while you post: one frame for every photo (the first photo's
 * shape, or a ratio you pick), swipe or arrows to look through, and a strip to reorder, remove or add.
 */
function CarouselBlock({ block, editor }: { block: { props: { srcs: string; ratio: string; captions: string } }; editor: { updateBlock: (b: unknown, u: unknown) => void; removeBlocks: (b: unknown[]) => void } }) {
  const srcs = parseSrcs(block.props.srcs);
  const ratio = block.props.ratio || "";
  const captions = parseCaptions(block.props.captions);
  const [index, setIndex] = useState(0);
  const [natural, setNatural] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const frame = ratioValue(ratio) ?? natural ?? 0.8;
  const current = Math.min(index, srcs.length - 1);

  const save = (next: { srcs?: string[]; ratio?: string; captions?: Record<string, string> }) => {
    const list = next.srcs ?? srcs;
    const all = next.captions ?? captions;
    // Keep only captions of pictures still in the carousel, and none that are empty.
    const kept = Object.fromEntries(list.filter((src) => all[src]?.trim()).map((src) => [src, all[src]]));
    editor.updateBlock(block, { props: { srcs: JSON.stringify(list), ratio: next.ratio ?? ratio, captions: JSON.stringify(kept) } });
  };
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setIndex(i);
  };
  const remove = (at: number) => {
    const list = srcs.filter((_, i) => i !== at);
    if (!list.length) editor.removeBlocks([block]);
    else {
      save({ srcs: list });
      setIndex(Math.max(0, Math.min(current, list.length - 1)));
    }
  };

  /*
   * Reordering, as in Instagram: press and hold a thumbnail (or drag it with a mouse), slide it to
   * its new place, let go. A quick tap just shows that photo.
   */
  const strip = useRef<HTMLDivElement>(null);
  const press = useRef<{ i: number; x: number; y: number; touch: boolean; timer?: number } | null>(null);
  const [drag, setDrag] = useState<{ src: string; order: string[] } | null>(null);
  const dragging = useRef(false);
  const begin = (i: number) => {
    dragging.current = true;
    setDrag({ src: srcs[i], order: [...srcs] });
    navigator.vibrate?.(12);
  };
  // While dragging on a phone, stop the page from scrolling under the finger.
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const block = (e: TouchEvent) => dragging.current && e.preventDefault();
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  const onDown = (e: React.PointerEvent, i: number) => {
    const touch = e.pointerType !== "mouse";
    press.current = { i, x: e.clientX, y: e.clientY, touch };
    if (touch) press.current.timer = window.setTimeout(() => begin(i), 350);
    try {
      strip.current?.setPointerCapture(e.pointerId);
    } catch {
      // Not every pointer can be captured; moves still reach the strip.
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p) return;
    if (!dragging.current) {
      const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8;
      if (moved && p.touch) {
        window.clearTimeout(p.timer); // a swipe, not a long press
        press.current = null;
      } else if (moved) begin(p.i);
      return;
    }
    setDrag((d) => {
      if (!d) return d;
      const tiles = [...(strip.current?.querySelectorAll<HTMLElement>("[data-thumb]") ?? [])];
      const others = d.order.filter((s) => s !== d.src);
      let at = others.length;
      for (let k = 0, j = 0; k < tiles.length; k++) {
        if (tiles[k].dataset.thumb === d.src) continue;
        const r = tiles[k].getBoundingClientRect();
        if (e.clientX < r.left + r.width / 2) {
          at = j;
          break;
        }
        j++;
      }
      const order = [...others.slice(0, at), d.src, ...others.slice(at)];
      return order.join() === d.order.join() ? d : { ...d, order };
    });
  };
  const onUp = () => {
    const p = press.current;
    window.clearTimeout(p?.timer);
    press.current = null;
    if (dragging.current && drag) {
      dragging.current = false;
      const to = drag.order.indexOf(drag.src);
      if (drag.order.join() !== srcs.join()) save({ srcs: drag.order });
      setDrag(null);
      requestAnimationFrame(() => go(to));
    } else if (p) go(p.i);
  };
  const add = async () => {
    const more = await pickPhotos();
    if (more.length) save({ srcs: [...srcs, ...more] });
  };
  // Buttons inside the editor shouldn't move the text cursor.
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="carousel-editor" contentEditable={false}>
      <div className="post-carousel-wrap">
        <div
          ref={track}
          className="post-carousel"
          style={{ "--ratio": frame } as React.CSSProperties}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {srcs.map((src, i) => (
            <figure key={src}>
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded picture preview */}
              <img
                src={resolveSrc(src)}
                alt={captions[src] ?? ""}
                draggable={false}
                onLoad={i === 0 ? (e) => setNatural(clampRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)) : undefined}
              />
            </figure>
          ))}
        </div>
        {srcs.length > 1 && (
          <>
            <span className="post-carousel-count">
              {current + 1}/{srcs.length}
            </span>
            <button type="button" className="post-carousel-btn post-carousel-prev" aria-label="이전" onMouseDown={keep} onClick={() => go(current - 1)} disabled={current === 0}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button type="button" className="post-carousel-btn post-carousel-next" aria-label="다음" onMouseDown={keep} onClick={() => go(current + 1)} disabled={current === srcs.length - 1}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </button>
            <div className="post-carousel-dots" aria-hidden="true">
              {srcs.map((src, i) => (
                <span key={src} data-on={i === current ? "" : undefined} />
              ))}
            </div>
          </>
        )}
      </div>

      {srcs.length > 0 && (
        <input
          className="carousel-caption-input"
          value={captions[srcs[current]] ?? ""}
          placeholder={srcs.length > 1 ? `${current + 1}번째 사진 설명 (선택)` : "사진 설명 (선택)"}
          aria-label={`${current + 1}번째 사진 설명`}
          enterKeyHint="done"
          onChange={(e) => save({ captions: { ...captions, [srcs[current]]: e.target.value } })}
          // Keys typed here belong to the caption, not to the editor around it.
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onPaste={(e) => e.stopPropagation()}
        />
      )}

      <div className="carousel-tools">
        <div className="carousel-ratios" role="group" aria-label="비율">
          {CAROUSEL_RATIOS.map((r) => (
            <button key={r} type="button" aria-pressed={ratio === r} onMouseDown={keep} onClick={() => save({ ratio: r })}>
              {RATIO_LABEL[r]}
            </button>
          ))}
        </div>
        <span className="carousel-hint">{typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches ? "길게 눌러 순서 바꾸기" : "끌어서 순서 바꾸기"}</span>
      </div>

      <div
        ref={strip}
        className={`carousel-thumbs${drag ? " is-dragging" : ""}`}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {(drag ? drag.order : srcs).map((src, i) => (
          <div
            key={src}
            data-thumb={src}
            role="button"
            tabIndex={0}
            className={`carousel-thumb${drag?.src === src ? " is-lifted" : ""}`}
            aria-current={!drag && i === current}
            aria-label={`${i + 1}번째 사진`}
            onPointerDown={(e) => onDown(e, i)}
            onKeyDown={(e) => e.key === "Enter" && go(i)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail */}
            <img src={resolveSrc(src)} alt="" draggable={false} />
            {!drag && i === current && (
              <button
                type="button"
                className="carousel-thumb-remove"
                aria-label="이 사진 빼기"
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={keep}
                onClick={() => remove(i)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            )}
          </div>
        ))}
        <button type="button" className="carousel-add" onMouseDown={keep} onClick={add} title="사진 추가" aria-label="사진 추가">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
        </button>
      </div>
    </div>
  );
}

const Carousel = createReactBlockSpec(
  { type: "carousel", propSchema: { srcs: { default: "[]" }, ratio: { default: "" }, captions: { default: "{}" } }, content: "none" },
  { render: ({ block, editor }) => <CarouselBlock block={block as never} editor={editor as never} /> },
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
  pickPhotos = pickCarousel;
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

  // The picture being cropped; the cut part is uploaded as a new picture and replaces it in its block.
  const [crop, setCrop] = useState<{ id: string; url: string } | null>(null);
  startCrop = (id, url) => setCrop({ id, url });

  return (
    <BlockNoteView
      editor={editor}
      theme={theme}
      slashMenu={false}
      formattingToolbar={false}
      className="block-editor"
      onChange={() => onChange(blocksToMarkdown(editor.document as unknown as Block[]))}
    >
      <FormattingToolbarController formattingToolbar={Toolbar} />
      {crop && (
        <ImageCrop
          src={resolveSrc(crop.url)}
          onCancel={() => setCrop(null)}
          onDone={async (file) => {
            const url = await upload(file);
            if (editor.getBlock(crop.id)) editor.updateBlock(crop.id, { props: { url } } as never);
            setCrop(null);
          }}
        />
      )}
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
