"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, X } from "lucide-react";
import { spineWidth, printable, type Book } from "@/lib/document";
import { topology } from "@/lib/engine";
import { PageArt } from "./render";
import dynamic from "next/dynamic";
const PdfPage = dynamic(() => import("./manual").then((m) => m.ManualPreview), {
  ssr: false,
});
export function Reader({
  b,
  close,
  start = 0,
}: {
  b: Book;
  close?: () => void;
  start?: number;
}) {
  const holder = useRef<HTMLDivElement>(null),
    [pair, toggle] = useState(true),
    [page, set] = useState(start),
    finger = useRef(0);
  const rel = topology(b);
  const spreads = rel
    .filter((p) => !pair || p.side === "left" || !p.face)
    .map((x) => x.index + 1);
  const list = [0, ...spreads, b.pages.length + 1];
  const i = Math.max(
      0,
      list.findLastIndex((n) => n <= page),
    ),
    n = list[i],
    p = b.pages[n - 1];
  const double = pair && rel[n - 1]?.side === "left" && rel[n - 1]?.face;
  const next = (step: number) =>
    set(list[Math.max(0, Math.min(list.length - 1, i + step))]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") next(-1);
      if (e.key === "Escape") close?.();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  return (
    <div className="reader" ref={holder}>
      {b.manual ? (
        <PdfPage b={b} />
      ) : (
        <>
          <div
            className="readerbook"
            key={n}
            style={{
              maxWidth:
                (((double ? 2 : 1) * b.widthMm) / b.heightMm) * 52 + "vh",
            }}
            onTouchStart={(e) => (finger.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const delta = finger.current - e.changedTouches[0].clientX;
              if (Math.abs(delta) > 45) next(Math.sign(delta));
            }}
          >
            {!p && printable(b) && (
              <span
                className="bookspine"
                style={{
                  background: b.spine.bg,
                  color: b.spine.items[0].color,
                  width: (100 * spineWidth(b)) / b.widthMm + "%",
                  fontFamily: b.spine.items[0].font,
                }}
              >
                {b.spine.items[0].text}
              </span>
            )}
            <PageArt b={b} p={p ?? (n ? b.back : b.front)} />
            {double && (
              <>
                <PageArt b={b} p={b.pages[n]} />
                <i />
              </>
            )}
          </div>
          <div className="tools">
            <button
              aria-label="Previous"
              disabled={!i}
              onClick={() => next(-1)}
            >
              <ChevronLeft />
            </button>
            <span>
              {p
                ? n + (double ? " – " + (n + 1) : "") + " / " + b.pages.length
                : n
                  ? "Back cover"
                  : "Front cover"}
            </span>
            <button
              aria-label="Next"
              disabled={i === list.length - 1}
              onClick={() => next(1)}
            >
              <ChevronRight />
            </button>
            <button onClick={() => toggle(!pair)}>
              {pair ? "Single" : "Spread"}
            </button>
          </div>
        </>
      )}
      <div className="tools">
        <button
          aria-label="Fullscreen"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : holder.current?.requestFullscreen?.()
          }
        >
          <Maximize />
        </button>
        {close && (
          <button onClick={close}>
            <X />
            Close preview
          </button>
        )}
      </div>
    </div>
  );
}
