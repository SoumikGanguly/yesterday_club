"use client";
import Link from "./journey-link";
import { usePathname } from "next/navigation";
import { ShoppingBag, UserRound, ChevronDown, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { services } from "@/lib/services";
import type { Book } from "@/lib/document";

export function Header() {
  const path = usePathname();
  const [open, toggle] = useState(false);
  if (
    path === "/photobooks" ||
    path.startsWith("/contribute/") ||
    /^\/studio\/[^/]+$/.test(path)
  )
    return null;
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <Wordmark />
        <nav>
          {[
            ["Photobooks", "/photobooks"],
            ["Bookshelf", "/account/bookshelf"],
            ["Projects", "/account/projects"],
            ["Passport", "/account/passport"],
          ].map(([title, url]) => (
            <Link
              aria-current={path.startsWith(url) ? "page" : undefined}
              key={url}
              href={url}
            >
              {title}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-6 relative">
          <Link aria-label="Bag" href="/cart">
            <ShoppingBag size={23} />
          </Link>
          <button
            className="flex items-center gap-2"
            aria-label="Guest menu"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <span className="avatar">
              <UserRound size={20} />
            </span>
            <ChevronDown size={16} />
          </button>
          {open && (
            <div className="menu">
              <small>
                {services.auth.current()?.name ?? "Guest"} · Local only
              </small>
              <Link onClick={() => toggle(false)} href="/account/access">
                Account access
              </Link>
              <Link onClick={() => toggle(false)} href="/admin">
                Mock admin
              </Link>
              <Link onClick={() => toggle(false)} href="/photobooks/upload">
                Bring a PDF
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
export function Stamp() {
  return (
    <svg className="stamp" viewBox="0 0 175 110" aria-hidden>
      <defs>
        <path id="arc" d="M15 55a40 40 0 1 1 80 0a40 40 0 1 1-80 0" />
      </defs>
      <g stroke="currentColor" fill="none" strokeWidth="2">
        <circle cx="55" cy="55" r="52" />
        <circle cx="55" cy="55" r="34" />
        <circle cx="65" cy="42" r="7" fill="currentColor" />
        <path d="M24 66 45 37 67 67M56 52 72 48 86 67M36 50l8-3 5 6 5-3M31 68h49M40 74h31M49 80h12" />
        {[38, 46, 54, 62, 70].map((y) => (
          <path key={y} d={"M91 " + y + "q12 -8 26 0t27 0t28 0"} />
        ))}
      </g>
      <text
        fill="currentColor"
        fontSize="11"
        fontWeight="900"
        letterSpacing="2.5"
      >
        <textPath href="#arc">YESTERDAY CLUB ✶ INDIA ✶ </textPath>
      </text>
    </svg>
  );
}
export function NewBook() {
  return (
    <Link className="btn" href="/photobooks">
      <Plus size={20} />
      New photobook
    </Link>
  );
}
export function usePhoto(b: Book) {
  const [url, set] = useState("");
  const id = b.cover?.source === "local" ? b.cover.id : null;
  useEffect(() => {
    if (!id) return;
    let active = true,
      src = "";
    services.assets
      .read({ source: "local", id }, "display")
      .then((blob) => {
        if (active) {
          src = URL.createObjectURL(blob);
          set(src);
        }
      })
      .catch(() => set(""));
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [id]);
  return b.cover?.source === "sample"
    ? "/" + b.cover.name + ".jpg"
    : id
      ? url
      : "";
}
import { PageArt } from "./render";
export function Cover({ b }: { b: Book }) {
  const src = usePhoto(b);
  return <div className={'actual '+b.template} style={{aspectRatio:b.widthMm+'/'+b.heightMm,backgroundImage:b.manual&&src?'url('+src+')':undefined}}>
 {!b.manual&&<PageArt b={b} p={b.front} small/>}</div>
}
export function useData<T>(load: () => Promise<T>) {
  const [data, set] = useState<T>(),
    [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    load()
      .then((x) => {
        if (active) set(x);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [load]);
  if (failed) throw Error("Cannot read local data");
  return data;
}

export function Wordmark() {
  return (
    <Link className="brand" href="/account/bookshelf">
      <svg viewBox="0 0 80 62" width="64" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="4">
          {Array.from({ length: 13 }, (_, i) => (
            <path
              key={i}
              d="M40 2v14"
              transform={"rotate(" + (i * 15 - 90) + " 40 40)"}
            />
          ))}
          <path d="M2 46h76M10 53h60M23 60h34" />
        </g>
        <path d="M20 40a20 20 0 0 1 40 0" fill="currentColor" />
      </svg>
      Yesterday
      <br />
      Club
    </Link>
  );
}
