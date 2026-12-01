"use client";

import { marked } from "marked";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  GitHubError,
  IMAGES_DIR,
  POSTS_DIR,
  REPO,
  deleteFile,
  encodeText,
  listDir,
  loadToken,
  readFile,
  saveToken,
  verify,
  writeFile,
} from "@/lib/github";
import { type PostMeta, SLUG_PATTERN, parsePost, serializePost, withBasePath } from "@/lib/post-format";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const TEMPLATE = "_template.md";

type Row = { file: string; slug: string; draft: boolean; title: string; date: string };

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
          const { meta } = parsePost((await readFile(t, e.path)).text);
          const draft = e.name.startsWith("_");
          const slug = e.name.replace(/^_/, "").replace(/\.md$/, "");
          return { file: e.name, slug, draft, title: meta.title || slug, date: meta.date };
        }),
      );
      setRows(loaded.sort((a, b) => b.date.localeCompare(a.date)));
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

  const create = () =>
    setEditing({
      file: null,
      slug: "",
      draft: true,
      meta: { title: "", date: today(), summary: "", lang: "ko" },
      body: "",
    });

  return (
    <div className="admin">
      <header className="admin-bar">
        <a className="brand" href={`${BASE}/`}>
          JUYEONG KANG
        </a>
        <span className="admin-bar-title">Writings 관리</span>
        <button type="button" className="admin-text-btn" onClick={signOut}>
          로그아웃
        </button>
      </header>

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
          onStatus={setStatus}
          onDone={(message) => {
            setEditing(null);
            if (message) setStatus({ kind: "ok", text: message });
            void refresh(token);
          }}
        />
      ) : (
        <PostList rows={rows} onOpen={open} onCreate={create} />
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

function PostList({ rows, onOpen, onCreate }: { rows: Row[] | null; onOpen: (row: Row) => void; onCreate: () => void }) {
  return (
    <section className="admin-list">
      <div className="admin-list-head">
        <h1>글 목록</h1>
        <button type="button" className="admin-btn admin-btn-primary" onClick={onCreate}>
          + 새 글
        </button>
      </div>
      {rows === null ? (
        <p className="admin-muted">불러오는 중…</p>
      ) : rows.length === 0 ? (
        <p className="admin-muted">아직 글이 없습니다.</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.file}>
              <button type="button" onClick={() => onOpen(row)}>
                <span className="admin-list-date">{row.date.replaceAll("-", ".")}</span>
                <span className="admin-list-title">{row.title}</span>
                <span className={`admin-badge${row.draft ? "" : " admin-badge-live"}`}>{row.draft ? "임시저장" : "공개"}</span>
              </button>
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
  onStatus,
  onDone,
}: {
  token: string;
  initial: Draft;
  takenSlugs: string[];
  onStatus: (s: { kind: "info" | "error" | "ok"; text: string } | null) => void;
  onDone: (message?: string) => void;
}) {
  const [post, setPost] = useState(initial);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  // Pictures uploaded in this session aren't on the site yet; preview them from memory.
  const [localImages, setLocalImages] = useState<Record<string, string>>({});

  const update = (patch: Partial<Draft>) => {
    setPost((p) => ({ ...p, ...patch }));
    setDirty(true);
  };
  const updateMeta = (patch: Partial<PostMeta>) => update({ meta: { ...post.meta, ...patch } });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const preview = useMemo(() => {
    if (tab !== "preview") return "";
    let html = withBasePath(marked.parse(post.body, { async: false }), BASE);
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

  /** Wraps the selection (or inserts at the cursor) in the body text. */
  const insert = (before: string, after = "", placeholder = "") => {
    const el = body.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const picked = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + picked + after + value.slice(e);
    update({ body: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + picked.length);
    });
  };

  /** Starts each selected line with a prefix (lists, headings, quotes). */
  const prefixLines = (prefix: string) => {
    const el = body.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const block = value.slice(lineStart, e).split("\n").map((l) => prefix + l).join("\n");
    update({ body: value.slice(0, lineStart) + block + value.slice(e) });
    requestAnimationFrame(() => el.focus());
  };

  const uploadImage = async (file: File) => {
    setBusy(true);
    onStatus({ kind: "info", text: "사진을 올리는 중…" });
    try {
      const { base64, blob } = await shrink(file);
      const name = `${post.slug || "post"}-${Date.now().toString(36)}.jpg`;
      await writeFile(token, `${IMAGES_DIR}/${name}`, base64, `Writings: add picture ${name}`);
      const sitePath = `/writings/images/${name}`;
      setLocalImages((m) => ({ ...m, [sitePath]: URL.createObjectURL(blob) }));
      // Insert after the selection rather than replacing it.
      const el = body.current;
      if (el) el.setSelectionRange(el.selectionEnd, el.selectionEnd);
      insert(`\n![`, `](${sitePath})\n`, "사진 설명");
      onStatus({ kind: "ok", text: "사진을 올렸습니다. 글을 저장하면 함께 반영됩니다." });
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
    } finally {
      setBusy(false);
    }
  };

  const save = async (draft: boolean) => {
    setBusy(true);
    onStatus({ kind: "info", text: "저장하는 중…" });
    try {
      const target = fileName(post.slug, draft);
      const content = encodeText(serializePost(post.meta, post.body));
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
    if (!post.file || !post.sha) return;
    if (!window.confirm(`"${post.meta.title || post.slug}" 글을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try {
      await deleteFile(token, `${POSTS_DIR}/${post.file}`, post.sha, `Writings: delete ${post.slug}`);
      setDirty(false);
      onDone("삭제했습니다.");
    } catch (error) {
      onStatus({ kind: "error", text: describe(error) });
      setBusy(false);
    }
  };

  return (
    <section className="admin-editor">
      <div className="admin-editor-top">
        <button
          type="button"
          className="admin-text-btn"
          onClick={() => {
            if (!dirty || window.confirm("저장하지 않은 내용이 있습니다. 나갈까요?")) {
              onStatus(null);
              onDone();
            }
          }}
        >
          ← 글 목록
        </button>
        <span className={`admin-badge${post.draft ? "" : " admin-badge-live"}`}>
          {post.file ? (post.draft ? "임시저장" : "공개 중") : "새 글"}
        </span>
      </div>

      <input
        className="admin-title-input"
        placeholder="제목"
        value={post.meta.title}
        onChange={(e) => updateMeta({ title: e.target.value })}
      />

      <div className="admin-fields">
        <label>
          <span>날짜</span>
          <input type="date" className="admin-input" value={post.meta.date} onChange={(e) => updateMeta({ date: e.target.value })} />
        </label>
        <label>
          <span>언어</span>
          <select className="admin-input" value={post.meta.lang} onChange={(e) => updateMeta({ lang: e.target.value as "ko" | "en" })}>
            <option value="ko">한국어</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="admin-field-wide">
          <span>주소</span>
          <div className="admin-slug">
            <span>/writings/</span>
            <input
              className="admin-input"
              placeholder="go-global"
              value={post.slug}
              onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
            />
          </div>
          {post.slug !== "" && slugError && <em className="admin-field-error">{slugError}</em>}
        </label>
        <label className="admin-field-wide">
          <span>요약 (목록에 보이는 한 줄, 선택)</span>
          <input className="admin-input" value={post.meta.summary} onChange={(e) => updateMeta({ summary: e.target.value })} />
        </label>
      </div>

      <div className="admin-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>
          쓰기
        </button>
        <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>
          미리보기
        </button>
      </div>

      {tab === "write" ? (
        <>
          <div className="admin-toolbar">
            <button type="button" onClick={() => prefixLines("## ")} title="소제목">
              H
            </button>
            <button type="button" onClick={() => insert("**", "**", "굵게")} title="굵게">
              <b>B</b>
            </button>
            <button type="button" onClick={() => insert("*", "*", "기울임")} title="기울임">
              <i>I</i>
            </button>
            <button type="button" onClick={() => prefixLines("- ")} title="목록">
              • 목록
            </button>
            <button type="button" onClick={() => prefixLines("> ")} title="인용">
              ❝ 인용
            </button>
            <button type="button" onClick={() => insert("[", "](https://)", "링크 글자")} title="링크">
              링크
            </button>
            <button type="button" onClick={() => picker.current?.click()} disabled={busy} title="사진">
              사진
            </button>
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
          </div>
          <textarea
            ref={body}
            className="admin-body"
            placeholder="본문을 쓰세요. 빈 줄로 문단을 나눕니다."
            value={post.body}
            onChange={(e) => update({ body: e.target.value })}
          />
        </>
      ) : (
        <article className="admin-preview" lang={post.meta.lang}>
          <h1 className="writing-title">{post.meta.title || "제목 없음"}</h1>
          <time className="writing-date">{post.meta.date.replaceAll("-", ".")}</time>
          <div className="writing-body" dangerouslySetInnerHTML={{ __html: preview }} />
        </article>
      )}

      <div className="admin-actions">
        {post.file && (
          <button type="button" className="admin-btn admin-btn-danger" onClick={remove} disabled={busy}>
            삭제
          </button>
        )}
        <span className="admin-actions-gap" />
        <button type="button" className="admin-btn" onClick={() => save(true)} disabled={!canSave}>
          {post.draft || !post.file ? "임시저장" : "비공개로 전환"}
        </button>
        <button type="button" className="admin-btn admin-btn-primary" onClick={() => save(false)} disabled={!canSave}>
          {post.file && !post.draft ? "수정 내용 공개" : "공개하기"}
        </button>
      </div>
      {!canSave && !busy && (
        <p className="admin-muted admin-hint">저장하려면 제목, 날짜, 주소가 필요합니다.</p>
      )}
    </section>
  );
}

/** Scales a picture down to at most 1600px wide and re-encodes it as JPEG to keep the repository small. */
async function shrink(file: File): Promise<{ base64: string; blob: Blob }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("사진을 변환하지 못했습니다."))), "image/jpeg", 0.85),
  );
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { base64: btoa(binary), blob };
}
