"use client";

import { useEffect, useRef, useState } from "react";

import { T } from "@/components/T";

/**
 * Copies the address to the clipboard. A mailto link does nothing on a computer with no mail app set up,
 * so this gives everyone a way to take the address with them.
 */
export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Older browsers or a page without clipboard permission: fall back to a hidden selection.
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button type="button" className="contact-copy" data-copied={copied || undefined} onClick={copy}>
      {copied ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
          <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
        </svg>
      )}
      <span aria-live="polite">
        {copied ? <T t={{ ko: "복사됨", en: "Copied" }} /> : <T t={{ ko: "복사", en: "Copy" }} />}
      </span>
    </button>
  );
}
