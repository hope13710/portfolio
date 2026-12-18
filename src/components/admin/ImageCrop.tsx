"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Crops one picture: a box over the photo to move and resize (corner handles), ratio presets, and
 * "자르기" saves the cut part as a new picture. Works with a mouse or a finger.
 */

type Box = { x: number; y: number; w: number; h: number }; // fractions of the picture, 0..1
type Drag = { mode: "move" | "nw" | "ne" | "sw" | "se"; px: number; py: number; start: Box };

const RATIOS: { label: string; value: number | null }[] = [
  { label: "자유", value: null },
  { label: "1:1", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "16:9", value: 16 / 9 },
];
const MIN = 0.06;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The largest centred box of a ratio (width / height in pixels) inside a picture of `aspect`. */
function fitBox(ratio: number, aspect: number): Box {
  // In fractions, the box's height is its width × aspect / ratio.
  let w = 1;
  let h = aspect / ratio;
  if (h > 1) {
    w = ratio / aspect;
    h = 1;
  }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

export function ImageCrop({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (file: File) => Promise<void> }) {
  const [aspect, setAspect] = useState<number | null>(null); // picture width / height
  const [ratio, setRatio] = useState<number | null>(null);
  const [box, setBox] = useState<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<Drag | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  const pick = (value: number | null) => {
    setRatio(value);
    if (value && aspect) setBox(fitBox(value, aspect));
  };

  const down = (e: React.PointerEvent, mode: Drag["mode"]) => {
    e.preventDefault();
    e.stopPropagation();
    drag.current = { mode, px: e.clientX, py: e.clientY, start: box };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = img.current;
    if (!d || !el || !aspect) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - d.px) / rect.width;
    const dy = (e.clientY - d.py) / rect.height;
    const s = d.start;
    if (d.mode === "move") {
      setBox({ ...s, x: clamp(s.x + dx, 0, 1 - s.w), y: clamp(s.y + dy, 0, 1 - s.h) });
      return;
    }
    // The opposite corner stays put; the dragged corner follows the pointer.
    const west = d.mode.includes("w");
    const north = d.mode.includes("n");
    const ax = west ? s.x + s.w : s.x;
    const ay = north ? s.y + s.h : s.y;
    const maxW = west ? ax : 1 - ax;
    const maxH = north ? ay : 1 - ay;
    let w = clamp((west ? -dx : dx) + s.w, MIN, maxW);
    let h = clamp((north ? -dy : dy) + s.h, MIN, maxH);
    if (ratio) {
      // Keep the ratio: follow whichever side moved more, then fit both inside the picture.
      const k = aspect / ratio; // height fraction per width fraction
      if (h / k > w) w = h / k;
      h = w * k;
      if (h > maxH) {
        h = maxH;
        w = h / k;
      }
      if (w > maxW) {
        w = maxW;
        h = w * k;
      }
    }
    setBox({ x: west ? ax - w : ax, y: north ? ay - h : ay, w, h });
  };

  const up = () => {
    drag.current = null;
  };

  const apply = async () => {
    const el = img.current;
    if (!el) return;
    setSaving(true);
    setError("");
    try {
      const W = el.naturalWidth;
      const H = el.naturalHeight;
      const sx = Math.round(box.x * W);
      const sy = Math.round(box.y * H);
      const sw = Math.max(1, Math.round(box.w * W));
      const sh = Math.max(1, Math.round(box.h * H));
      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, sw, sh);
      ctx.drawImage(el, sx, sy, sw, sh, 0, 0, sw, sh);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("사진을 자르지 못했습니다."))), "image/jpeg", 0.92),
      );
      await onDone(new File([blob], "crop.jpg", { type: "image/jpeg" }));
    } catch {
      setError("자르지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
      setSaving(false);
    }
  };

  const whole = box.x <= 0.001 && box.y <= 0.001 && box.w >= 0.999 && box.h >= 0.999;

  return createPortal(
    <div className="crop-backdrop" role="dialog" aria-modal="true" aria-label="사진 자르기" onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="crop-panel">
        <div className="crop-stage">
          <div className="crop-frame">
            {/* eslint-disable-next-line @next/next/no-img-element -- the picture being cropped */}
            <img
              ref={img}
              src={src}
              alt=""
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
            />
            {aspect && (
              <div
                className="crop-box"
                style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
                onPointerDown={(e) => down(e, "move")}
              >
                <i className="crop-grid" aria-hidden="true" />
                {(["nw", "ne", "sw", "se"] as const).map((c) => (
                  <span key={c} className={`crop-handle crop-${c}`} onPointerDown={(e) => down(e, c)} />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="crop-tools">
          <div className="carousel-ratios crop-ratios" role="group" aria-label="비율">
            {RATIOS.map((r) => (
              <button key={r.label} type="button" aria-pressed={ratio === r.value} onClick={() => pick(r.value)} disabled={saving}>
                {r.label}
              </button>
            ))}
          </div>
          <div className="crop-actions">
            <button type="button" className="admin-btn" onClick={onCancel} disabled={saving}>
              취소
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={apply} disabled={saving || !aspect || whole}>
              {saving ? "자르는 중…" : "자르기"}
            </button>
          </div>
        </div>
        {error && <p className="crop-error">{error}</p>}
      </div>
    </div>,
    document.body,
  );
}
