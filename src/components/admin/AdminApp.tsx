"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { Editor as BlockEditorInstance } from "@/components/admin/BlockEditor";
import { Icon, type IconName } from "@/components/admin/Icon";
import { PostEnhancer } from "@/components/PostEnhancer";
import { PinIcon } from "@/components/PinIcon";
import {
  GitHubError,
  IMAGES_DIR,
  MEDIA_DIR,
  POSTS_DIR,
  REPO,
  commitChanges,
  deleteFile,
  encodeText,
  lastChanged,
  listDir,
  loadToken,
  readFile,
  saveToken,
  verify,
  writeFile,
  writeFiles,
} from "@/lib/github";
import { type PostMeta, SLUG_PATTERN, coverOf, parsePost, parseTags, renderBody, serializePost } from "@/lib/post-format";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// The block editor only runs in the browser.
const BlockEditor = dynamic(() => import("@/components/admin/BlockEditor"), {
  ssr: false,
  loading: () => <p className="admin-muted block-editor-loading">편집기를 불러오는 중…</p>,
});
const TEMPLATE = "_template.md";

type Row = {
  file: string;
  sha: string;
  slug: string;
  draft: boolean;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  /** The post's picture (cover or first photo), as written in the post. */
  cover: string;
  /** When the file last changed (ISO), filled in after the list shows. */
  changed?: string;
  /** Repository paths of the photos and videos the post uses (public/writings/...). */
  media: string[];
};

/** "방금", "3시간 전", "5일 전"; older than a month shows the date. */
function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days}일 전`;
  return iso.slice(0, 10).replaceAll("-", ".");
}

/** Site paths need the base path; full URLs (other sites) are used as they are. */
const imageUrl = (src: string) => (src.startsWith("/") ? `${BASE}${src}` : src);

type Filter = "all" | "live" | "draft";
const FILTER_KEY = "admin-list-filter";

/** Repository paths of the photos and videos a post's text points to. */
function mediaOf(text: string): string[] {
  const found = text.match(/\/writings\/(?:images|media)\/[^\s)"'<>\]]+/g) ?? [];
  return [...new Set(found.map((url) => `public${decodeURI(url)}`))];
}

/**
 * Deletes a post in one commit. If some of its photos or videos are used by no other post,
 * asks whether to delete them too, so they do not stay reachable on the site.
 * Returns the message to show, or null if the person cancelled.
 */
async function deletePost(
  token: string,
  post: { file: string; slug: string; title: string },
  media: string[],
  usedElsewhere: Set<string>,
): Promise<string | null> {
  if (!window.confirm(`"${post.title || post.slug}" 글을 삭제할까요? 되돌릴 수 없습니다.`)) return null;
  let orphans = media.filter((path) => !usedElsewhere.has(path));
  if (orphans.length) {
    // Only files that are really there; a post can point to one that was already removed.
    const existing = new Set(
      (await Promise.all([listDir(token, IMAGES_DIR), listDir(token, MEDIA_DIR)])).flat().map((e) => e.path),
    );
    orphans = orphans.filter((path) => existing.has(path));
  }
  const withMedia =
    orphans.length > 0 &&
    window.confirm(
      `이 글에서만 쓰는 사진·영상이 ${orphans.length}개 있습니다. 함께 삭제할까요?\n\n` +
        "확인: 함께 삭제 (사이트에서도 사라집니다)\n취소: 파일은 남겨 두기",
    );
  await commitChanges(token, [], [`${POSTS_DIR}/${post.file}`, ...(withMedia ? orphans : [])], `Writings: delete ${post.slug}`);
  return withMedia ? `삭제했습니다. 사진·영상 ${orphans.length}개도 함께 지웠습니다.` : "삭제했습니다.";
}

/** Videos go into the repository as they are, so keep them small; longer ones belong on YouTube. */
const MAX_VIDEO_MB = 25;

/** What the editor holds. `file` is the file as it is in the repository (null for a new post). */
type Draft = {
  file: string | null;
  sha?: string;
  slug: string;
  draft: boolean;
  meta: PostMeta;
  body: string;
};

const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const fileName = (slug: string, draft: boolean) => `${draft ? "_" : ""}${slug}.md`;

function describe(error: unknown) {
  if (error instanceof GitHubError) {
    if (error.status === 0) return error.message;
    if (error.status === 401) return "로그인 키가 맞지 않거나 만료되었습니다. 다시 로그인해 주세요.";
    if (error.status === 403) return `권한이 없습니다: ${error.message}`;
    if (error.status === 409) return "다른 곳에서 먼저 수정되었습니다. 목록으로 돌아가 다시 열어 주세요.";
    if (error.status === 422) return `저장할 수 없습니다: ${error.message}`;
    return `GitHub 오류 (${error.status}): ${error.message}`;
  }
  return error instanceof Error ? error.message : String(error);
}

/**
 * The writing admin. Signs in with a GitHub token, lists the posts in /writings (drafts included),
 * and creates, edits, publishes or deletes them by committing straight to the repository.
 * Every save triggers the usual deploy, so the site updates a minute or two later.
 */
export function AdminApp() {
  const [token, setToken] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [status, setStatus] = useState<{ kind: "info" | "error" | "ok"; text: string } | null>(null);
  // Success messages fade away on their own, like Notion's; errors and progress stay.
  useEffect(() => {
    if (status?.kind !== "ok") return;
    const t = window.setTimeout(() => setStatus((s) => (s === status ? null : s)), 3200);
    return () => window.clearTimeout(t);
  }, [status]);

  // Read the saved token after mount (localStorage is not available while rendering on the server).
  useEffect(() => setToken(loadToken()), []);

  const refresh = useCallback(async (t: string) => {
    setRows(null);
    try {
      const entries = (await listDir(t, POSTS_DIR)).filter(
        (e) => e.type === "file" && e.name.endsWith(".md") && e.name !== TEMPLATE,
      );
      const loaded = await Promise.all(
        entries.map(async (e) => {
          const { text } = await readFile(t, e.path);
          const { meta, body } = parsePost(text);
          const draft = e.name.startsWith("_");
          const slug = e.name.replace(/^_/, "").replace(/\.md$/, "");
          return {
            file: e.name,
            sha: e.sha,
            slug,
            draft,
            title: meta.title || slug,
            date: meta.date,
            tags: meta.tags,
            summary: meta.summary,
            cover: coverOf(meta, body),
            media: mediaOf(text),
          };
        }),
      );
      setRows(loaded.sort((a, b) => b.date.localeCompare(a.date)));
      // Last-changed times come after the list is on screen; a failure just leaves them out.
      void Promise.all(
        loaded.map(async (row) => {
          try {
            return [row.file, await lastChanged(t, `${POSTS_DIR}/${row.file}`)] as const;
          } catch {
            return [row.file, ""] as const;
          }
        }),
      ).then((times) => {
        const byFile = new Map(times);
        setRows((current) => current?.map((r) => ({ ...r, changed: byFile.get(r.file) || r.changed })) ?? current);
      });
    } catch (error) {
      setRows([]);
      setStatus({ kind: "error", text: describe(error) });
    }
  }, []);

  useEffect(() => {
    if (token) void refresh(token);
  }, [token, refresh]);

  if (token === null) return null;

  if (!token) {
    return (
      <Login
        onSignIn={(t) => {
          saveToken(t);
          setToken(t);
          setStatus(null);
        }}
      />
    );
  }

  const signOut = () => {
    saveToken("");
    setToken("");
    setRows(null);
    setEditing(null);
  };

  const open = async (row: Row) => {
    setStatus({ kind: "info", text: "불러오는 중…" });
    try {
      const { text, sha } = await readFile(token, `${POSTS_DIR}/${row.file}`);
      const { meta, body } = parsePost(text);
      setEditing({ file: row.file, sha, slug: row.slug, draft: row.draft, meta, body });
      setStatus(null);
    } catch (error) {
      setStatus({ kind: "error", text: describe(error) });
    }
  };

  /** Photos and videos used by every post except `file`. */
  const mediaElsewhere = (file: string | null) =>
    new Set((rows ?? []).filter((r) => r.file !== file).flatMap((r) => r.media));

  /** Publishes a draft or turns a live post back into a draft, straight from the list. */
  const toggle = async (row: Row) => {
    const target = fileName(row.slug, !row.draft);
    if ((rows ?? []).some((r) => r.file === target)) {
      setStatus({ kind: "error", text: `${target} 파일이 이미 있습니다. 글을 열어 주소를 바꿔 주세요.` });
      return;
    }
    setStatus({ kind: "info", text: row.draft ? "공개하는 중…" : "임시저장으로 바꾸는 중…" });
    try {
      const { text } = await readFile(token, `${POSTS_DIR}/${row.file}`);
      await commitChanges(
        token,
        [{ path: `${POSTS_DIR}/${target}`, base64: encodeText(text) }],
        [`${POSTS_DIR}/${row.file}`],
        `Writings: ${row.draft ? "publish" : "save draft"} ${row.slug}`,
      );
      setStatus({
        kind: "ok",
        text: row.draft ? "공개했습니다. 1~2분 뒤 사이트에 반영됩니다." : "임시저장으로 바꿨습니다. 사이트에서 내려갑니다.",
      });
      void refresh(token);
    } catch (error) {
      setStatus({ kind: "error", text: describe(error) });
    }
  };

  const removeRow = async (row: Row) => {
    try {
      const message = await deletePost(token, row, row.media, mediaElsewhere(row.file));
      if (!message) return;
      setStatus({ kind: "ok", text: message });
      void refresh(token);
    } catch (error) {
      setStatus({ kind: "error", text: describe(error) });
    }
  };

  const create = () =>
    setEditing({
      file: null,
      slug: "",
      draft: true,
      meta: { title: "", date: today(), summary: "", location: "", tags: [], cover: "", lang: "ko" },
      body: "",
    });

  return (
    <div className="admin">
      {!editing && (
        <header className="admin-bar">
          <a className="brand" href={`${BASE}/`}>
            JUYEONG KANG
          </a>
          <span className="admin-bar-title">Writings 관리</span>
          <button type="button" className="admin-text-btn" onClick={signOut}>
            로그아웃
          </button>
        </header>
      )}

      {status && (
        <p className={`admin-status admin-status-${status.kind}`} role={status.kind === "error" ? "alert" : "status"}>
          {status.text}
        </p>
      )}

      {editing ? (
        <Editor
          token={token}
          initial={editing}
          takenSlugs={(rows ?? []).filter((r) => r.file !== editing.file).map((r) => r.slug)}
          knownTags={[...new Set((rows ?? []).flatMap((r) => r.tags))]}
          savedMedia={(rows ?? []).find((r) => r.file === editing.file)?.media ?? []}
          mediaElsewhere={mediaElsewhere(editing.file)}
          onStatus={setStatus}
          onDone={(message) => {
            setEditing(null);
            if (message) setStatus({ kind: "ok", text: message });
            void refresh(token);
          }}
        />
      ) : (
        <PostList rows={rows} onOpen={open} onCreate={create} onToggle={toggle} onDelete={removeRow} />
      )}
    </div>
  );
}

function Login({ onSignIn }: { onSignIn: (token: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="admin admin-login">
      <h1>Writings 관리</h1>
      <p className="admin-muted">GitHub 접근 키로 로그인합니다. 키는 이 브라우저에만 저장됩니다.</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const t = value.trim();
          if (!t) return;
          setBusy(true);
          setError("");
          try {
            await verify(t);
            onSignIn(t);
          } catch (err) {
            setError(describe(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <input
          type="password"
          className="admin-input"
          placeholder="github_pat_…"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" className="admin-btn admin-btn-primary" disabled={busy || !value.trim()}>
          {busy ? "확인 중…" : "로그인"}
        </button>
      </form>
      {error && (
        <p className="admin-status admin-status-error" role="alert">
          {error}
        </p>
      )}
      <details className="admin-help">
        <summary>접근 키 만드는 법</summary>
        <ol>
          <li>
            <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">
              GitHub → Fine-grained token 만들기
            </a>
            를 엽니다.
          </li>
          <li>
            Repository access에서 <b>Only select repositories</b> → <b>{REPO.name}</b>만 고릅니다.
          </li>
          <li>
            Permissions에서 <b>Contents</b>를 <b>Read and write</b>로 바꿉니다. 다른 권한은 필요 없습니다.
          </li>
          <li>만든 키(github_pat_…)를 위에 붙여 넣습니다.</li>
        </ol>
        <p className="admin-muted">이 저장소의 파일만 고칠 수 있는 키라, 잃어버려도 GitHub에서 바로 지울 수 있습니다.</p>
      </details>
    </div>
  );
}

function PostList({
  rows,
  onOpen,
  onCreate,
  onToggle,
  onDelete,
}: {
  rows: Row[] | null;
  onOpen: (row: Row) => void;
  onCreate: () => void;
  onToggle: (row: Row) => void;
  onDelete: (row: Row) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  // The last tab picked is remembered in this browser.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(FILTER_KEY);
      if (saved === "live" || saved === "draft") setFilter(saved);
    } catch {
      // Storage blocked: start on "all".
    }
  }, []);
  const pick = (next: Filter) => {
    setFilter(next);
    try {
      localStorage.setItem(FILTER_KEY, next);
    } catch {
      // Storage blocked: the tab still works for this visit.
    }
  };

  const [menu, setMenu] = useState<string | null>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(".ad-menu") && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const counts = {
    all: rows?.length ?? 0,
    live: rows?.filter((r) => !r.draft).length ?? 0,
    draft: rows?.filter((r) => r.draft).length ?? 0,
  };
  const shown = (rows ?? []).filter((r) => filter === "all" || (filter === "draft") === r.draft);
  const empty = { all: "아직 글이 없습니다.", live: "공개한 글이 없습니다.", draft: "임시저장한 글이 없습니다." };

  return (
    <section className="admin-list">
      <div className="admin-list-head">
        <h1>글 목록</h1>
        <button type="button" className="admin-btn admin-btn-primary" onClick={onCreate}>
          + 새 글
        </button>
      </div>
      <div className="admin-filter" role="tablist" aria-label="글 상태">
        {(
          [
            ["all", "전체"],
            ["live", "공개"],
            ["draft", "임시저장"],
          ] as const
        ).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => pick(key)}>
            {label}
            {rows && <span className="admin-filter-count">{counts[key]}</span>}
          </button>
        ))}
      </div>
      {rows === null ? (
        <p className="admin-muted">불러오는 중…</p>
      ) : shown.length === 0 ? (
        <p className="admin-muted">{empty[filter]}</p>
      ) : (
        <ul>
          {shown.map((row) => (
            <li key={row.file}>
              <button type="button" className={`admin-row-main${row.cover ? "" : " no-thumb"}`} onClick={() => onOpen(row)}>
                {row.cover && (
                  <span className="admin-thumb" aria-hidden="true">
                    {/* A picture that fails to load (not deployed yet, or gone) leaves the plain tile. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl(row.cover)} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
                  </span>
                )}
                <span className="admin-row-text">
                  <span className="admin-list-title">{row.title}</span>
                  {row.summary && <span className="admin-list-summary">{row.summary}</span>}
                  <span className="admin-list-date">
                    {row.date.replaceAll("-", ".")}
                    {row.changed && ` · ${ago(row.changed)} 수정`}
                  </span>
                </span>
                <span className={`admin-badge${row.draft ? "" : " admin-badge-live"}`}>{row.draft ? "임시저장" : "공개"}</span>
              </button>
              <div className="ad-menu">
                <button
                  type="button"
                  className="ad-icon-btn"
                  aria-label={`${row.title} 더 보기`}
                  aria-expanded={menu === row.file}
                  onClick={() => setMenu((m) => (m === row.file ? null : row.file))}
                >
                  <Icon name="more" />
                </button>
                {menu === row.file && (
                  <div className="ad-menu-list" role="menu" onClick={() => setMenu(null)}>
                    {!row.draft && (
                      <button type="button" role="menuitem" onClick={() => window.open(`${BASE}/writing/${row.slug}/`, "_blank", "noopener")}>
                        <Icon name="eye" />
                        사이트에서 보기
                      </button>
                    )}
                    <button type="button" role="menuitem" onClick={() => onToggle(row)}>
                      <Icon name={row.draft ? "globe" : "lock"} />
                      {row.draft ? "공개하기" : "임시저장으로 전환"}
                    </button>
                    <button type="button" role="menuitem" className="ad-danger" onClick={() => onDelete(row)}>
                      <Icon name="trash" />
                      삭제
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Editor({
  token,
  initial,
  takenSlugs,
  knownTags,
  savedMedia,
  mediaElsewhere,
  onStatus,
  onDone,
}: {
  token: string;
  initial: Draft;
  takenSlugs: string[];
  knownTags: string[];
  savedMedia: string[];
  mediaElsewhere: Set<string>;
  onStatus: (s: { kind: "info" | "error" | "ok"; text: string } | null) => void;
  onDone: (message?: string) => void;
}) {
  const [post, setPost] = useState(initial);
  // "write" is the Notion-style editor; "markdown" shows the same text as raw Markdown.
  const [tab, setTab] = useState<"write" | "markdown" | "preview">("write");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(".ad-menu") && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);
  const blocks = useRef<BlockEditorInstance | null>(null);
  const onEditorReady = useCallback((editor: BlockEditorInstance) => {
    blocks.current = editor;
  }, []);
  // The "/" menu's carousel entry waits here for the photos picked in the file dialog.
  const carouselWaiter = useRef<((paths: string[]) => void) | null>(null);
  // Phones: while typing in the body, the tools ride on top of the keyboard, as in Notion.
  const [typing, setTyping] = useState(false);
  const [keyboardTop, setKeyboardTop] = useState(0);
  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const vv = window.visualViewport;
    const check = () => {
      const el = document.activeElement as HTMLElement | null;
      const inBody = !!el && (!!el.closest(".bn-editor") || el.classList.contains("admin-body"));
      const on = coarse.matches && inBody;
      setTyping(on);
      // The visible area's bottom edge is the top of the keyboard.
      if (on) setKeyboardTop(vv ? vv.offsetTop + vv.height : window.innerHeight);
    };
    const later = () => setTimeout(check, 0);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", later);
    vv?.addEventListener("resize", check);
    vv?.addEventListener("scroll", check);
    return () => {
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", later);
      vv?.removeEventListener("resize", check);
      vv?.removeEventListener("scroll", check);
    };
  }, []);
  const isRich = tab === "write";
  const resolveSrc = (src: string) => localNow.current[src] ?? (src.startsWith("/") ? `${BASE}${src}` : src);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);
  const titleField = useRef<HTMLTextAreaElement>(null);
  // Grow the title field to fit its lines (browsers without field-sizing).
  useLayoutEffect(() => {
    const el = titleField.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [post.meta.title]);
  // Where the cursor goes once the new text is on screen (set before the update, applied right after it).
  const pendingCaret = useRef<[number, number] | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const carouselPicker = useRef<HTMLInputElement>(null);
  const videoPicker = useRef<HTMLInputElement>(null);
  const coverPicker = useRef<HTMLInputElement>(null);
  // Tags are typed as one comma-separated line and parsed on the way out.
  const [tagText, setTagText] = useState(initial.meta.tags.join(", "));
  // Pictures uploaded in this session aren't on the site yet; preview them from memory.
  const [localImages, setLocalImages] = useState<Record<string, string>>({});
  // The same map, readable right away (the editor draws a new picture before the state above updates).
  const localNow = useRef<Record<string, string>>({});
  const rememberLocal = (path: string, url: string) => {
    localNow.current[path] = url;
    setLocalImages((m) => ({ ...m, [path]: url }));
  };

  const update = (patch: Partial<Draft>) => {
    setPost((p) => ({ ...p, ...patch }));
    setDirty(true);
  };
  const updateMeta = (patch: Partial<PostMeta>) => update({ meta: { ...post.meta, ...patch } });

  useLayoutEffect(() => {
    const el = body.current;
    const caret = pendingCaret.current;
    if (!el || !caret) return;
    pendingCaret.current = null;
    el.focus();
    el.setSelectionRange(caret[0], caret[1]);
  }, [post.body]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const preview = useMemo(() => {
    if (tab !== "preview") return "";
    let html = renderBody(post.body, BASE);
    for (const [path, url] of Object.entries(localImages)) html = html.replaceAll(`${BASE}${path}`, url);
    return html;
  }, [tab, post.body, localImages]);

  const slugError = !post.slug
    ? "주소를 정해 주세요."
    : !SLUG_PATTERN.test(post.slug)
      ? "영문 소문자, 숫자, 하이픈(-)만 쓸 수 있습니다."
      : takenSlugs.includes(post.slug)
        ? "같은 주소의 글이 이미 있습니다."
        : "";
  const canSave = !busy && !slugError && post.meta.title.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(post.meta.date);

  /**
   * Wraps the selection (or inserts at the cursor) in the body text.
   * Text formatting leaves the wrapped words selected; a block (`block`) puts the cursor after itself,
   * so the next picture or video lands after it rather than inside it.
   */
  const insert = (before: string, after = "", placeholder = "", block = false) => {
    const el = body.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const picked = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + picked + after + value.slice(e);
    const end = s + before.length + picked.length + after.length;
    pendingCaret.current = block ? [end, end] : [s + before.length, s + before.length + picked.length];
    update({ body: next });
  };

  /** Starts each selected line with a prefix (lists, headings, quotes). */
  const prefixLines = (prefix: string) => {
    const el = body.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const block = value.slice(lineStart, e).split("\n").map((l) => prefix + l).join("\n");
    pendingCaret.current = [lineStart + block.length, lineStart + block.length];
    update({ body: value.slice(0, lineStart) + block + value.slice(e) });
  };

  /** Puts the cursor after the selection so an inserted block never replaces selected text. */
  const collapse = () => {
    const el = body.current;
    if (el) el.setSelectionRange(el.selectionEnd, el.selectionEnd);
  };

  const stamp = () => `${post.slug || "post"}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

  /** Uploads a picture (scaled down) and returns its address on the site. */
  /**
   * Scales pictures down, uploads them together in one commit, and returns their site addresses.
   * Progress goes to the status line, which stays on screen while scrolling.
   */
  const putImages = async (files: File[]) => {
    const many = files.length > 1;
    const prepared: { path: string; base64: string; blob: Blob }[] = [];
    for (const [i, file] of files.entries()) {
      onStatus({ kind: "info", text: many ? `사진 준비 중… (${i + 1}/${files.length})` : "사진 준비 중…" });
      const { base64, blob } = await shrink(file);
      const name = `${stamp()}.jpg`;
      prepared.push({ path: `${IMAGES_DIR}/${name}`, base64, blob });
    }
    await writeFiles(
      token,
      prepared,
      `Writings: add ${many ? `${files.length} pictures` : "picture"} for ${post.slug || "a post"}`,
      (done, total) => onStatus({ kind: "info", text: many ? `사진 올리는 중… (${done}/${total})` : "사진 올리는 중…" }),
    );
    return prepared.map(({ path, blob }) => {
      const sitePath = path.replace(/^public/, "");
      rememberLocal(sitePath, URL.createObjectURL(blob));
      return sitePath;
    });
  };

  const putImage = async (file: File) => (await putImages([file]))[0];

  const run = async (working: string, task: () => Promise<string>) => {
    setBusy(true);
    onStatus({ kind: "info", text: working });
    try {
      onStatus({ kind: "ok", text: await task() });
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
    } finally {
      setBusy(false);
    }
  };

  const uploadCover = (file: File) =>
    run("대표 사진을 올리는 중…", async () => {
      updateMeta({ cover: await putImage(file) });
      return "대표 사진을 정했습니다. 글을 저장하면 반영됩니다.";
    });

  /** The picture the list will show: the chosen one, else the first picture in the text. */
  const cover = coverOf(post.meta, post.body);
  const coverSrc = cover ? (localImages[cover] ?? (cover.startsWith("/") ? `${BASE}${cover}` : cover)) : "";

  /** Puts a block after the one with the cursor (or in place of it when that line is empty), as Notion does. */
  const insertBlock = (block: Record<string, unknown>) => {
    const ed = blocks.current;
    if (!ed) return;
    const current = ed.getTextCursorPosition().block;
    const empty = current.type === "paragraph" && Array.isArray(current.content) && current.content.length === 0;
    const [added] = empty ? ed.replaceBlocks([current], [block as never]).insertedBlocks : ed.insertBlocks([block as never], current, "after");
    if (added) ed.setTextCursorPosition(added, "end");
    ed.focus();
  };

  /** Uploads a picture or video for the block editor's own image/video blocks and returns its address. */
  const uploadForEditor = async (file: File) => {
    setBusy(true);
    try {
      const path = file.type.startsWith("video/") ? await putVideo(file) : await putImage(file);
      onStatus({ kind: "ok", text: "올렸습니다. 글을 저장하면 함께 반영됩니다." });
      return path;
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
      throw error;
    } finally {
      setBusy(false);
    }
  };

  const pickCarousel = () =>
    new Promise<string[]>((resolve) => {
      carouselWaiter.current = resolve;
      carouselPicker.current?.click();
    });

  const putVideo = async (file: File) => {
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      throw new Error(`영상이 ${MAX_VIDEO_MB}MB보다 큽니다. 긴 영상은 YouTube에 올리고 '영상 링크'로 넣어 주세요.`);
    }
    onStatus({ kind: "info", text: "영상을 올리는 중…" });
    const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
    const name = `${stamp()}.${ext}`;
    await writeFile(token, `${MEDIA_DIR}/${name}`, await toBase64(file), `Writings: add video ${name}`);
    const sitePath = `/writings/media/${name}`;
    rememberLocal(sitePath, URL.createObjectURL(file));
    return sitePath;
  };

  const uploadImage = (file: File) =>
    run("사진을 올리는 중…", async () => {
      const path = await putImage(file);
      if (isRich) insertBlock({ type: "image", props: { url: path } });
      else {
        collapse();
        insert(`\n![`, `](${path})\n`, "", true);
      }
      return "사진을 올렸습니다. 글을 저장하면 함께 반영됩니다.";
    });

  const uploadCarousel = (files: File[]) =>
    run(`사진 ${files.length}장을 올리는 중…`, async () => {
      const paths = await putImages(files);
      const waiter = carouselWaiter.current;
      carouselWaiter.current = null;
      if (waiter) waiter(paths);
      else if (isRich) insertBlock({ type: "carousel", props: { srcs: JSON.stringify(paths) } });
      else {
        collapse();
        insert(`\n:::carousel\n${paths.map((p) => `![](${p})`).join("\n")}\n:::\n`, "", "", true);
      }
      return `사진 ${files.length}장을 넘겨보기(캐러셀)로 넣었습니다.`;
    });

  const uploadVideo = (file: File) =>
    run("영상을 올리는 중…", async () => {
      const sitePath = await putVideo(file);
      if (isRich) insertBlock({ type: "video", props: { url: sitePath } });
      else {
        collapse();
        insert(`\n![`, `](${sitePath})\n`, "영상", true);
      }
      return "영상을 올렸습니다. 글을 저장하면 함께 반영됩니다.";
    });

  const addVideoLink = () => {
    const url = window.prompt("YouTube 또는 Vimeo 주소를 붙여 넣으세요.");
    if (!url) return;
    if (!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(url.trim())) {
      onStatus({ kind: "error", text: "YouTube 또는 Vimeo 주소만 영상으로 넣을 수 있습니다. 다른 주소는 '링크'를 써 주세요." });
      return;
    }
    if (isRich) insertBlock({ type: "embed", props: { url: url.trim() } });
    else {
      collapse();
      insert(`\n${url.trim()}\n`, "", "", true);
    }
  };

  /** Runs a command in whichever editor is open. */
  const format = (blockCmd: (ed: BlockEditorInstance) => void, markdown: () => void) => {
    const ed = blocks.current;
    if (isRich && ed) {
      ed.focus();
      blockCmd(ed);
    } else markdown();
  };

  /** Turns the current block into a type, or back into text if it already is one (Notion's "Turn into"). */
  const turnInto = (ed: BlockEditorInstance, type: string, props: Record<string, unknown> = {}) => {
    const block = ed.getTextCursorPosition().block;
    const same = block.type === type && Object.entries(props).every(([k, v]) => (block.props as Record<string, unknown>)[k] === v);
    ed.updateBlock(block, (same ? { type: "paragraph" } : { type, props }) as never);
  };

  const addLink = (ed: BlockEditorInstance) => {
    const url = window.prompt("링크 주소", "https://")?.trim();
    if (!url) return;
    if (ed.getSelectedText()) ed.createLink(url);
    else ed.insertInlineContent([{ type: "link", href: url, content: url }] as never);
  };

  /** Notion-style shortcut: typing " and a space at the start of a line turns it into a quote. */
  const onBodyChange = (value: string, el: HTMLTextAreaElement) => {
    const caret = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", caret - 1) + 1;
    if (/^["“”] $/.test(value.slice(lineStart, caret))) {
      pendingCaret.current = [lineStart + 2, lineStart + 2];
      update({ body: value.slice(0, lineStart) + "> " + value.slice(caret) });
      return;
    }
    update({ body: value });
  };

  const save = async (draft: boolean) => {
    setBusy(true);
    onStatus({ kind: "info", text: "저장하는 중…" });
    try {
      const target = fileName(post.slug, draft);
      const content = encodeText(serializePost({ ...post.meta, tags: parseTags(tagText) }, post.body));
      const verb = draft ? "save draft" : "publish";
      if (post.file && post.file !== target) {
        // Renamed or published/unpublished: write the new file, then remove the old one.
        await writeFile(token, `${POSTS_DIR}/${target}`, content, `Writings: ${verb} ${post.slug}`);
        await deleteFile(token, `${POSTS_DIR}/${post.file}`, post.sha!, `Writings: move ${post.file} to ${target}`);
      } else {
        await writeFile(token, `${POSTS_DIR}/${target}`, content, `Writings: ${verb} ${post.slug}`, post.sha);
      }
      setDirty(false);
      onDone(
        draft
          ? "임시저장했습니다. 사이트에는 보이지 않습니다."
          : "공개했습니다. 1~2분 뒤 사이트에 반영됩니다.",
      );
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!post.file) return;
    setBusy(true);
    try {
      // What the saved file uses plus anything added in this session (uploads are committed right away).
      const media = [...new Set([...savedMedia, ...mediaOf(serializePost(post.meta, post.body))])];
      const message = await deletePost(token, { file: post.file, slug: post.slug, title: post.meta.title }, media, mediaElsewhere);
      if (!message) {
        setBusy(false);
        return;
      }
      setDirty(false);
      onDone(message);
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
      setBusy(false);
    }
  };

  // Rendered once, outside any toolbar, so a picker never disappears while it is open.
  const filePickers = (
    <>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void uploadImage(file);
        }}
      />
      <input
        ref={carouselPicker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void uploadCarousel(files);
        }}
      />
      <input
        ref={videoPicker}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void uploadVideo(file);
        }}
      />
    </>
  );

  const leave = () => {
    if (!dirty || window.confirm("저장하지 않은 내용이 있습니다. 나갈까요?")) {
      onStatus(null);
      onDone();
    }
  };

  // Tools shown on the phone keyboard (and above the Markdown text), as icons like Notion's.
  const tool = (icon: IconName, title: string, onClick: () => void, opts: { disabled?: boolean; className?: string } = {}) => (
    <button type="button" title={title} aria-label={title} onClick={onClick} disabled={opts.disabled} className={opts.className}>
      <Icon name={icon} />
    </button>
  );
  // Undo / redo: the block editor's own history, or the text box's (the browser keeps that one).
  const history = (redo: boolean) => () =>
    format(
      (ed) => (redo ? ed.redo() : ed.undo()),
      () => {
        body.current?.focus();
        document.execCommand(redo ? "redo" : "undo");
      },
    );
  const historyButtons = (
    <>
      {tool("undo", "되돌리기 (⌘Z)", history(false))}
      {tool("redo", "다시 실행 (⇧⌘Z)", history(true))}
    </>
  );
  const toolButtons = (
    <>
      {historyButtons}
      <span className="ad-tool-sep" aria-hidden="true" />
      {isRich &&
        tool("plus", "블록 추가", () => {
          const ed = blocks.current;
          if (ed) void import("@/components/admin/BlockEditor").then((m) => m.openBlockMenu(ed));
        }, { className: "ad-tool-strong" })}
      {tool("heading", "제목", () => format((ed) => turnInto(ed, "heading", { level: 1 }), () => prefixLines("## ")))}
      {tool("bold", "굵게", () => format((ed) => ed.toggleStyles({ bold: true }), () => insert("**", "**", "굵게")))}
      {tool("italic", "기울임", () => format((ed) => ed.toggleStyles({ italic: true }), () => insert("*", "*", "기울임")))}
      {tool("list", "글머리 목록", () => format((ed) => turnInto(ed, "bulletListItem"), () => prefixLines("- ")))}
      {tool("numbered", "번호 목록", () => format((ed) => turnInto(ed, "numberedListItem"), () => prefixLines("1. ")))}
      {tool("indent", "들여쓰기 (Tab)", () => format((ed) => ed.canNestBlock() && ed.nestBlock(), () => prefixLines("   ")))}
      {tool("outdent", "내어쓰기 (Shift+Tab)", () => format((ed) => ed.canUnnestBlock() && ed.unnestBlock(), () => undefined), { disabled: !isRich })}
      {tool("quote", "인용", () => format((ed) => turnInto(ed, "quote"), () => prefixLines("> ")))}
      {tool("link", "링크", () => format(addLink, () => insert("[", "](https://)", "링크 글자")))}
      <span className="ad-tool-sep" aria-hidden="true" />
      {tool("image", "사진", () => picker.current?.click(), { disabled: busy })}
      {tool("gallery", "캐러셀 (사진 여러 장)", () => carouselPicker.current?.click(), { disabled: busy })}
      {tool("video", `영상 파일 (${MAX_VIDEO_MB}MB까지)`, () => videoPicker.current?.click(), { disabled: busy })}
      {tool("play", "YouTube·Vimeo 영상", addVideoLink)}
    </>
  );
  const keepFocus = (e: React.MouseEvent) => (e.target as HTMLElement).closest("button") && e.preventDefault();

  const status = post.file ? (post.draft ? "임시저장" : "공개 중") : "새 글";
  const publishLabel = post.file && !post.draft ? "업데이트" : "공개";
  const secondaryLabel = post.draft || !post.file ? "임시저장" : "비공개로 전환";

  const prop = (icon: IconName, label: string, value: React.ReactNode, wide = false) => (
    <div className={`ad-prop${wide ? " ad-prop-wide" : ""}`}>
      <span className="ad-prop-label">
        <Icon name={icon} />
        {label}
      </span>
      <div className="ad-prop-value">{value}</div>
    </div>
  );
  const suggestions = knownTags.filter((t) => !parseTags(tagText).includes(t));

  return (
    <section className={`admin-editor${typing ? " is-typing" : ""}`}>
      {filePickers}
      <input
        ref={coverPicker}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void uploadCover(file);
        }}
      />

      {/* Top bar, as in Notion: back and where you are on the left; view, publish and ⋯ on the right. */}
      <header className="ad-topbar">
        <button type="button" className="ad-icon-btn" onClick={leave} aria-label="글 목록" title="글 목록">
          <Icon name="back" />
        </button>
        <div className="ad-crumb">
          <span className="ad-crumb-root">Writings</span>
          <span aria-hidden="true">/</span>
          <span className="ad-crumb-title">{post.meta.title || "제목 없음"}</span>
          {dirty && <span className="ad-dot" title="저장 안 됨" aria-label="저장 안 됨" />}
          <span className={`ad-state${post.file && !post.draft ? " ad-state-live" : ""}`}>
            {dirty ? `${status} · 저장 안 됨` : status}
          </span>
        </div>
        <div className="ad-views" role="tablist" aria-label="보기">
          {(
            [
              ["write", "pencil", "편집"],
              // The Markdown view lives in the ⋯ menu; it shows here only while it is open.
              ["markdown", "code", "마크다운"],
              ["preview", "eye", "미리보기"],
            ] as const
          ).filter(([key]) => key !== "markdown" || tab === "markdown").map(([key, icon, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} title={label} onClick={() => setTab(key)}>
              <Icon name={icon} />
              <span className="ad-views-label">{label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="ad-secondary" onClick={() => save(true)} disabled={!canSave}>
          {secondaryLabel}
        </button>
        <button type="button" className="ad-primary" onClick={() => save(false)} disabled={!canSave}>
          {publishLabel}
        </button>
        <div className="ad-menu">
          <button type="button" className="ad-icon-btn" aria-label="더 보기" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <Icon name="more" />
          </button>
          {menuOpen && (
            <div className="ad-menu-list" role="menu" onClick={() => setMenuOpen(false)}>
              <button type="button" role="menuitem" onClick={() => setTab(tab === "markdown" ? "write" : "markdown")}>
                <Icon name={tab === "markdown" ? "pencil" : "code"} />
                {tab === "markdown" ? "편집기로 돌아가기" : "마크다운으로 보기"}
              </button>
              <button type="button" role="menuitem" onClick={() => save(true)} disabled={!canSave}>
                <Icon name={post.draft || !post.file ? "save" : "lock"} />
                {secondaryLabel}
              </button>
              {post.file && (
                <button type="button" role="menuitem" className="ad-danger" onClick={remove} disabled={busy}>
                  <Icon name="trash" />
                  삭제
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* A one-line field that wraps like the published title; Enter moves on instead of breaking the line. */}
      <textarea
        ref={titleField}
        rows={1}
        className="admin-title-input"
        placeholder="제목 없음"
        value={post.meta.title}
        onChange={(e) => updateMeta({ title: e.target.value.replace(/\s*\n\s*/g, " ") })}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault();
        }}
      />

      {/* Properties, as on a Notion page: icon and name on the left, the value on the right. */}
      <div className="ad-props">
        {prop("calendar", "날짜", <input type="date" className="ad-prop-input" value={post.meta.date} onChange={(e) => updateMeta({ date: e.target.value })} />)}
        {prop(
          "globe",
          "언어",
          <select className="ad-prop-input" value={post.meta.lang} onChange={(e) => updateMeta({ lang: e.target.value as "ko" | "en" })}>
            <option value="ko">한국어</option>
            <option value="en">English</option>
          </select>,
        )}
        {prop(
          "link",
          "주소",
          <>
            <div className="ad-slug">
              <span>/writing/</span>
              <input
                className="ad-prop-input"
                placeholder="비어 있음"
                value={post.slug}
                onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
              />
            </div>
            {post.slug !== "" && slugError && <em className="admin-field-error">{slugError}</em>}
          </>,
        )}
        {prop("text", "요약", <input className="ad-prop-input" placeholder="비어 있음 — 목록에 보일 한 줄" value={post.meta.summary} onChange={(e) => updateMeta({ summary: e.target.value })} />)}
        {prop("pin", "장소", <input className="ad-prop-input" placeholder="비어 있음" value={post.meta.location} onChange={(e) => updateMeta({ location: e.target.value })} />)}
        {prop(
          "hash",
          "태그",
          <>
            <input
              className="ad-prop-input"
              placeholder="비어 있음 — 쉼표로 구분"
              value={tagText}
              onChange={(e) => {
                setTagText(e.target.value);
                setDirty(true);
              }}
            />
            {suggestions.length > 0 && (
              <div className="admin-tag-suggest">
                {suggestions.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTagText([...parseTags(tagText), t].join(", "));
                      setDirty(true);
                    }}
                  >
                    + #{t}
                  </button>
                ))}
              </div>
            )}
          </>,
        )}
        {prop(
          "image",
          "대표 사진",
          <div className="admin-cover">
            {coverSrc && (
              // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded picture
              <img key={coverSrc} src={coverSrc} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
            <p className="admin-muted">{post.meta.cover ? "직접 고른 사진" : cover ? "본문 첫 사진 (자동)" : "비어 있음"}</p>
            <button type="button" className="ad-ghost" onClick={() => coverPicker.current?.click()} disabled={busy}>
              {post.meta.cover ? "바꾸기" : "고르기"}
            </button>
            {post.meta.cover && (
              <button type="button" className="ad-ghost" onClick={() => updateMeta({ cover: "" })}>
                자동으로
              </button>
            )}
          </div>,
        )}
      </div>
      {!canSave && !busy && <p className="admin-muted admin-hint">공개하려면 제목, 날짜, 주소가 필요합니다.</p>}

      {tab !== "preview" ? (
        <>
          {/* Notion has no toolbar above the page; it appears only for the raw Markdown view. */}
          {!isRich ? (
            <div className="admin-toolbar" onMouseDown={keepFocus}>
              {toolButtons}
            </div>
          ) : (
            <div className="admin-history" onMouseDown={keepFocus}>
              {historyButtons}
            </div>
          )}
          {typing && (
            <div className="admin-keybar" style={{ top: keyboardTop }} onMouseDown={keepFocus}>
              <div className="admin-keybar-tools">{toolButtons}</div>
              <button
                type="button"
                className="admin-keybar-done"
                aria-label="키보드 닫기"
                onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
              >
                <Icon name="chevronDown" />
              </button>
            </div>
          )}
          {isRich ? (
            <BlockEditor
              value={post.body}
              resolve={resolveSrc}
              upload={uploadForEditor}
              pickCarousel={pickCarousel}
              onReady={onEditorReady}
              onChange={(markdown) => update({ body: markdown })}
            />
          ) : (
            <textarea
              ref={body}
              className="admin-body"
              placeholder={'본문을 쓰세요. 빈 줄로 문단을 나눕니다.\n" 다음에 스페이스를 치면 인용문이 됩니다.'}
              value={post.body}
              onChange={(e) => onBodyChange(e.target.value, e.target)}
            />
          )}
        </>
      ) : (
        <article className="admin-preview" lang={post.meta.lang}>
          <h1 className="writing-title">{post.meta.title || "제목 없음"}</h1>
          {post.meta.summary.trim() && <p className="writing-summary">{post.meta.summary}</p>}
          <p className="writing-date">
            {post.meta.date.replaceAll("-", ".")}
            {post.meta.location && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="with-pin">
                  <PinIcon />
                  {post.meta.location}
                </span>
              </>
            )}
          </p>
          <div id="admin-preview-body" className="writing-body" dangerouslySetInnerHTML={{ __html: preview }} />
          <PostEnhancer rootId="admin-preview-body" key={preview} />
          {parseTags(tagText).length > 0 && (
            <p className="writing-tags">
              {parseTags(tagText).map((t) => (
                <span key={t}>#{t}</span>
              ))}
            </p>
          )}
        </article>
      )}
    </section>
  );
}

/**
 * Scales a picture down to at most 1600px on its longer side and re-encodes it as JPEG, so a tall
 * phone photo doesn't weigh 1MB+ and long posts stay quick to open on mobile data.
 */
async function shrink(file: File): Promise<{ base64: string; blob: Blob }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("사진을 변환하지 못했습니다."))), "image/jpeg", 0.8),
  );
  return { base64: await toBase64(blob), blob };
}

async function toBase64(file: Blob) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
