"use client";
import { useState, useEffect, useRef } from "react";
import Link from "./journey-link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, ShoppingBag } from "lucide-react";
import { categories, slug, discoverLinks } from "@/lib/world";
import { services } from "@/lib/services";
import { session } from "@/lib/local";
import { sections } from "@/lib/club-sections";
export function Navigation({ mark }: { mark: React.ReactNode }) {
  const [open, set] = useState(""),
    [mobile, toggle] = useState(false),
    [member, login] = useState(false);
  const [count, update] = useState(0);
  useEffect(() => {
    let live = true;
    function refresh() {
      services.cart
        .bag()
        .then((items) => {
          if (live) update(items.reduce((n, x) => n + (x.qty ?? 1), 0));
        })
        .catch(() => {
          if (live) update(0);
        });
    }
    refresh();
    window.addEventListener("yc:bag", refresh);
    return () => {
      live = false;
      window.removeEventListener("yc:bag", refresh);
    };
  }, []);
  const current = usePathname(),
    bar = useRef<HTMLElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLElement>(null);
  useEffect(() => {
    if (mobile) menu.current?.querySelector("a")?.focus();
  }, [mobile]);
  useEffect(() => {
    const close = (event: Event) => {
      if (
        event.target instanceof Node &&
        !bar.current?.contains(event.target)
      ) {
        set("");
        toggle(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);

  useEffect(() => {
    queueMicrotask(() => login(!!session()));
  }, []);
  const tabs: Record<string, string[][]> = {
    Shop: [
      ["All things", "/shop"],
      ...categories.map((c) => [
        c,
        c === "Photobooks" ? "/photobooks" : "/shop/" + slug(c),
      ]),
    ],
    Discover: discoverLinks,
    "The Club": member
      ? [["My Club", "/club"], ...sections.map((s) => [s, "/club/" + slug(s)])]
      : [],
  };
  return (
    <header
      className="mast"
      ref={bar}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (mobile) trigger.current?.focus();
          else
            bar.current
              ?.querySelector<HTMLButtonElement>(
                'nav button[aria-expanded="true"]',
              )
              ?.focus();
          set("");
          toggle(false);
        }
      }}
    >
      <div
        className="wrap flex justify-between items-center"
        onClick={(event) => {
          if ((event.target as Element).closest("a")) {
            toggle(false);
            set("");
          }
        }}
      >
        {mark}
        <nav
          id="main-menu"
          ref={menu}
          aria-label="Main"
          className={mobile ? "shown" : ""}
        >
          {Object.entries({
            "Make a book": "/photobooks",
            Shop: "/shop",
            Discover: "/discover",
            Publish: "/publish",
            "The Club": "/club",
          }).map(([label, url]) => (
            <div key={label}>
              {!tabs[label]?.length ? (
                <Link
                  href={
                    url === "/photobooks" && current === url
                      ? "/photobooks#create"
                      : url
                  }
                >
                  {label}
                </Link>
              ) : (
                <button
                  aria-label={label + " menu"}
                  aria-expanded={open === label}
                  onClick={() => set(open === label ? "" : label)}
                >
                  {label}
                  <span aria-hidden>{open === label ? "−" : "+"}</span>
                </button>
              )}
              {open === label && (
                <div className="yc-menu">
                  {tabs[label].map(([l, u]) => (
                    <Link href={u} key={u}>
                      {l}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="flex gap-4 items-center">
          <Link aria-label="Search" href="/search">
            <Search />
          </Link>
          <Link
            aria-label="Bag"
            className="bag-icon"
            href="/cart"
            scroll={false}
          >
            <ShoppingBag />
            {count > 0 && <b>{count}</b>}
          </Link>
          <button
            className="drawer"
            ref={trigger}
            aria-controls="main-menu"
            aria-label="Navigation"
            aria-expanded={mobile}
            onClick={() => {
              set("");
              toggle(!mobile);
            }}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
