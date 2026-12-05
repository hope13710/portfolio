"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { T } from "@/components/T";
import { useHtmlAttr } from "@/lib/html-attr";

type Entry = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  location: string;
  tags: string[];
  lang: "ko" | "en";
  text: string;
};

const INDEX_URL = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/writings/search.json`;
let indexPromise: Promise<Entry[]> | null = null;
const loadIndex = () =>
  (indexPromise ??= fetch(INDEX_URL)
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      indexPromise = null; // try again next time
      return [];
    }));

/** A short piece of the text around the first match, so the reader sees why the post came up. */
function snippet(text: string, term: string) {
  const at = text.toLowerCase().indexOf(term);
  if (at < 0) return null;
  const start = Math.max(0, at - 36);
  const end = Math.min(text.length, at + term.length + 60);
  return {
    before: (start > 0 ? "…" : "") + text.slice(start, at),
    match: text.slice(at, at + term.length),
    after: text.slice(at + term.length, end) + (end < text.length ? "…" : ""),
  };
}

/**
 * Full-text search over every post (title, summary, place, tags, text and picture captions),
 * at the foot of the list and of each post. `exclude` leaves out the post being read.
 */
export function WritingSearch({ exclude }: { exclude?: string }) {
  const lang = useHtmlAttr("lang", "ko");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Entry[] | null>(null);
  const loading = useRef(false);

  const load = () => {
    if (index || loading.current) return;
    loading.current = true;
    loadIndex().then((entries) => {
      loading.current = false;
      setIndex(entries);
    });
  };
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results =
    !index || !terms.length
      ? []
      : index
          .filter((p) => p.slug !== exclude)
          .map((p) => {
            const head = [p.title, p.summary, p.location, ...p.tags]
              .join(" ")
              .toLowerCase();
            const all = `${head} ${p.text.toLowerCase()}`;
            if (!terms.every((t) => all.includes(t))) return null;
            const score =
              terms.filter((t) => p.title.toLowerCase().includes(t)).length *
                2 +
              terms.filter((t) => head.includes(t)).length;
            const bodyTerm = terms.find((t) =>
              p.text.toLowerCase().includes(t),
            );
            return {
              p,
              score,
              cut: bodyTerm ? snippet(p.text, bodyTerm) : null,
            };
          })
          .filter((r) => r !== null)
          .sort(
            (a, b) => b.score - a.score || b.p.date.localeCompare(a.p.date),
          );

  return (
    <section
      className="writing-search"
      aria-label={lang === "ko" ? "글 검색" : "Search writings"}
    >
      <label className="writing-search-field">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            load();
          }}
          onFocus={load}
          placeholder={
            exclude
              ? lang === "ko"
                ? "다른 글 검색"
                : "Search other writings"
              : lang === "ko"
                ? "글 검색"
                : "Search writings"
          }
          aria-label={lang === "ko" ? "글 검색" : "Search writings"}
          enterKeyHint="search"
        />
      </label>

      {terms.length > 0 && index && (
        <div aria-live="polite">
          {results.length > 0 ? (
            <ol className="writing-search-results">
              {results.slice(0, 8).map(({ p, cut }) => (
                <li key={p.slug}>
                  <Link href={`/writings/${p.slug}/`}>
                    <span className="writing-search-title" lang={p.lang}>
                      {p.title}
                    </span>
                    <time dateTime={p.date}>{p.date.replaceAll("-", ".")}</time>
                    {cut ? (
                      <span className="writing-search-snippet" lang={p.lang}>
                        {cut.before}
                        <mark>{cut.match}</mark>
                        {cut.after}
                      </span>
                    ) : (
                      p.summary && (
                        <span className="writing-search-snippet" lang={p.lang}>
                          {p.summary}
                        </span>
                      )
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="writing-search-empty">
              <T
                t={{ ko: "검색 결과가 없습니다.", en: "No matching writings." }}
              />
            </p>
          )}
        </div>
      )}
    </section>
  );
}
