/**
 * Browser-side access to the repository through the GitHub REST API, used by the admin page.
 * The token is a fine-grained personal access token limited to this repository with
 * "Contents: Read and write". It is kept only in this browser's localStorage.
 */
export const REPO = { owner: "hope13710", name: "portfolio", branch: "main" };
export const POSTS_DIR = "writings";
/** Uploaded pictures are served from /writings/images/ on the site. */
export const IMAGES_DIR = "public/writings/images";
/** Uploaded video files are served from /writings/media/. */
export const MEDIA_DIR = "public/writings/media";

const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;
const TOKEN_KEY = "admin-github-token";

export function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Private mode: the token then lasts for this visit only.
  }
}

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    let detail = "";
    try {
      detail = ((await res.json()) as { message?: string }).message ?? "";
    } catch {
      // No JSON body.
    }
    throw new GitHubError(detail || res.statusText, res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

type Entry = { name: string; path: string; sha: string; type: "file" | "dir" };
type FileBody = Entry & { content: string };

/** Checks the token can write to the repository. */
export async function verify(token: string) {
  const repo = await call<{ permissions?: { push?: boolean } }>(token, "");
  if (!repo.permissions?.push) throw new GitHubError("이 키로는 저장소에 쓸 수 없습니다.", 403);
}

export async function listDir(token: string, dir: string): Promise<Entry[]> {
  try {
    return await call<Entry[]>(token, `/contents/${dir}?ref=${REPO.branch}`);
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return [];
    throw error;
  }
}

export async function readFile(token: string, path: string) {
  const file = await call<FileBody>(token, `/contents/${encodePath(path)}?ref=${REPO.branch}`);
  return { text: decodeBase64(file.content), sha: file.sha };
}

/** Creates or updates a file; pass the current sha to update. Returns the new sha. */
export async function writeFile(token: string, path: string, base64: string, message: string, sha?: string) {
  const res = await call<{ content: { sha: string } }>(token, `/contents/${encodePath(path)}`, {
    method: "PUT",
    body: JSON.stringify({ message, content: base64, branch: REPO.branch, ...(sha ? { sha } : {}) }),
  });
  return res.content.sha;
}

export async function deleteFile(token: string, path: string, sha: string, message: string) {
  await call(token, `/contents/${encodePath(path)}`, {
    method: "DELETE",
    body: JSON.stringify({ message, sha, branch: REPO.branch }),
  });
}

function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function encodeText(text: string) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function decodeBase64(base64: string) {
  const binary = atob(base64.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
