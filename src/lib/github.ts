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
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    // The request never got an answer (Safari reports this as "Load failed").
    throw new GitHubError("네트워크 연결이 끊겨 GitHub에 닿지 못했습니다. 잠시 뒤 다시 시도해 주세요.", 0);
  }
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

/** When a file was last changed on the branch (ISO time), or "" if GitHub has no history for it. */
export async function lastChanged(token: string, path: string) {
  const commits = await call<{ commit: { committer: { date: string } } }[]>(
    token,
    `/commits?sha=${REPO.branch}&per_page=1&path=${encodeURIComponent(path)}`,
  );
  return commits[0]?.commit.committer.date ?? "";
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

/**
 * Writes several files in ONE commit: uploads their contents one after another,
 * then makes a single commit on the branch. Much faster than one commit per file for a batch
 * of photos, and the site deploys once. Retries if the branch moved meanwhile (e.g. another save).
 */
export async function writeFiles(
  token: string,
  files: { path: string; base64: string }[],
  message: string,
  onProgress?: (done: number, total: number) => void,
) {
  await commitChanges(token, files, [], message, onProgress);
}

/**
 * Writes and deletes files in ONE commit, the same way as writeFiles. Used to publish, unpublish
 * or delete a post together with the photos only it used, so the site deploys once.
 */
export async function commitChanges(
  token: string,
  files: { path: string; base64: string }[],
  deletes: string[],
  message: string,
  onProgress?: (done: number, total: number) => void,
) {
  // One file at a time: several large uploads at once get cut off on iPhone Safari ("Load failed").
  // A dropped upload is retried a few times before giving up.
  const blobs: string[] = [];
  for (const [i, file] of files.entries()) {
    for (let attempt = 1; ; attempt++) {
      try {
        const blob = await call<{ sha: string }>(token, "/git/blobs", {
          method: "POST",
          body: JSON.stringify({ content: file.base64, encoding: "base64" }),
        });
        blobs.push(blob.sha);
        break;
      } catch (error) {
        const retriable =
          error instanceof GitHubError &&
          (error.status === 0 || error.status >= 500 || (error.status === 403 && /rate limit/i.test(error.message)));
        if (!retriable || attempt >= 4) throw error;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
    onProgress?.(i + 1, files.length);
  }

  for (let attempt = 0; ; attempt++) {
    const ref = await call<{ object: { sha: string } }>(token, `/git/ref/heads/${REPO.branch}`);
    const parent = await call<{ tree: { sha: string } }>(token, `/git/commits/${ref.object.sha}`);
    const tree = await call<{ sha: string }>(token, "/git/trees", {
      method: "POST",
      body: JSON.stringify({
        base_tree: parent.tree.sha,
        tree: [
          ...files.map((f, i) => ({ path: f.path, mode: "100644", type: "blob", sha: blobs[i] })),
          // A null sha removes the file from the tree.
          ...deletes.map((path) => ({ path, mode: "100644", type: "blob", sha: null })),
        ],
      }),
    });
    const commit = await call<{ sha: string }>(token, "/git/commits", {
      method: "POST",
      body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }),
    });
    try {
      await call(token, `/git/refs/heads/${REPO.branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
      return;
    } catch (error) {
      // 422: the branch moved since we read it; build the commit again on top of the new one.
      if (!(error instanceof GitHubError && error.status === 422) || attempt >= 2) throw error;
    }
  }
}
