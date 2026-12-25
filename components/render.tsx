"use client";
import { useEffect, useState, useId, useRef } from "react";
import { geometry, visibleItems } from "@/lib/engine";
import {
  lines,
  key,
  type Asset,
  type Book,
  type Page,
  type Item,
} from "@/lib/document";
import { source } from "@/lib/photos";
export function usePhotoUrl(a?: Asset, small = false) {
  const id = a?.source === "local" ? a.id : undefined;
  const [state, set] = useState<{ url: string; id: string }>();
  useEffect(() => {
    if (!id) return;
    let live = true,
      url = "";
    source({ source: "local", id }, small)
      .then((blob) => {
        if (live) {
          url = URL.createObjectURL(blob);
          set({ id, url });
        }
      })
      .catch(() => {});
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, small]);
  return a?.source === "sample"
    ? "/" + a.name + ".jpg"
    : id && id === state?.id
      ? state.url
      : undefined;
}
export function Lazy({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null),
    [seen, set] = useState(false);
  useEffect(() => {
    const ob = new IntersectionObserver(
      ([entry]) => set(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    ob.observe(ref.current!);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className="lazy">
      {seen && children}
    </div>
  );
}
export function Thumb({ a }: { a: Asset }) {
  const url = usePhotoUrl(a, true);
  return (
    <span
      className="thumb"
      style={{ backgroundImage: url ? "url(" + url + ")" : undefined }}
    />
  );
}
function Mark({ e, b, small }: { e: Item; b: Book; small: boolean }) {
  const url = usePhotoUrl(e.asset, small),
    id = useId().replaceAll(":", "");
  const a = b.library.find((a) => e.asset && key(e.asset) === key(a.asset)),
    g = a && geometry(e, a);
  if (e.kind === "text")
    return (
      <g
        fontSize={e.size}
        fill={e.color}
        fontWeight={e.bold ? 700 : 400}
        fontFamily={e.font}
        textAnchor={
          e.align === "left" ? "start" : e.align === "center" ? "middle" : "end"
        }
      >
        {lines(e).map((line, i) => (
          <text
            key={i}
            x={
              e.x +
              (e.align === "left" ? 0 : e.align === "center" ? e.w / 2 : e.w)
            }
            y={e.y + e.size * (0.9 + i * e.line)}
          >
            {line}
          </text>
        ))}
      </g>
    );
  if (!url) return null;
  return (
    <g transform={"translate(" + e.x + " " + e.y + ")"}>
      <clipPath id={id}>
        <rect width={e.w} height={e.h} />
      </clipPath>
      <g clipPath={"url(#" + id + ")"}>
        {g ? (
          <image
            href={url}
            transform={
              "translate(" +
              g.cx +
              " " +
              g.cy +
              ") rotate(" +
              e.angle +
              ") scale(" +
              (e.flipX ? -1 : 1) +
              " " +
              (e.flipY ? -1 : 1) +
              ")"
            }
            x={-g.w / 2}
            y={-g.h / 2}
            width={g.w}
            height={g.h}
            preserveAspectRatio="none"
          />
        ) : (
          <image
            href={url}
            width={e.w}
            height={e.h}
            preserveAspectRatio="xMidYMid slice"
          />
        )}
      </g>
    </g>
  );
}
export function PageArt({
  b,
  p,
  placeholders = false,
  small = false,
}: {
  b: Book;
  p: Page;
  placeholders?: boolean;
  small?: boolean;
}) {
  return (
    <svg
      role="img"
      aria-label={p === b.front ? b.title : "Page artwork"}
      width="100%"
      viewBox={"0 0 " + b.widthMm + " " + b.heightMm}
      style={{ background: p.bg, display: "block", overflow: "hidden" }}
    >
      {visibleItems(b, p).map((e) =>
        placeholders && e.kind === "image" && !e.asset ? (
          <rect
            key={e.id}
            x={e.x}
            y={e.y}
            width={e.w}
            height={e.h}
            fill="#b6c7bb"
          />
        ) : (
          <Mark key={e.id} e={e} b={b} small={small} />
        ),
      )}
    </svg>
  );
}
