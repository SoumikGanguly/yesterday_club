"use client";
import Link from "./journey-link";
import { useState } from "react";
import { LayoutGrid, List, ChevronDown } from "lucide-react";
import { services } from "@/lib/services";
import { Cover, NewBook, Stamp, useData } from "./ui";
export function Library({ projects = false }: { projects?: boolean }) {
  const data = useData(
    projects ? services.projects.list : services.bookshelf.list,
  );
  const [filter, choose] = useState("All books"),
    [sort, order] = useState("Newest first"),
    [grid, layout] = useState(true);
  const books = (data ?? []).filter(
    (b) =>
      filter === "All books" ||
      (filter === "Samples" ? b.scope === "demo" : b.scope === "personal"),
  );
  books.sort((a, b) =>
    sort === "Title A–Z"
      ? a.title.localeCompare(b.title)
      : (a.year - b.year) * (sort === "Newest first" ? -1 : 1),
  );
  return (
    <>
      <div className="heading flex items-center justify-between">
        <div className="flex items-center">
          <h1>{projects ? "My Projects" : "My Bookshelf"}</h1>
          <Stamp />
        </div>
        <NewBook />
      </div>
      <div className="toolbar flex justify-between items-center">
        <div className="tabs">
          {["All books", "Personal", "Samples"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => choose(f)}
            >
              {f}
              {f === filter && data && <sup>{books.length}</sup>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <label className="relative flex items-center">
            <select
              value={sort}
              aria-label="Sort books"
              onChange={(e) => order(e.target.value)}
            >
              {["Newest first", "Oldest first", "Title A–Z"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-0 pointer-events-none"
              size={15}
            />
          </label>
          <div className="views">
            <button
              aria-label="Shelf view"
              aria-pressed={grid}
              onClick={() => layout(true)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              aria-label="List view"
              aria-pressed={!grid}
              onClick={() => layout(false)}
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>
      {!data ? (
        <p>Opening collection…</p>
      ) : !books.length ? (
        <p>
          No books here yet.{" "}
          <Link className="underline" href="/photobooks">
            Start a photobook
          </Link>
        </p>
      ) : (
        <div className={grid ? "shelf" : "rows"}>
          {books.map((b) => (
            <Link
              className="volume"
              key={b.revision ?? b.id}
              href={
                b.revision
                  ? "/account/bookshelf/" + b.revision
                  : "/studio/" + b.id
              }
            >
              <div className="slot">
                <Cover b={b} />
              </div>
              <div className="caption">
                <h2>{b.title}</h2>
                <small>
                  {b.year} &nbsp;·&nbsp; {b.pages.length} pages &nbsp;·&nbsp;{" "}
                  {b.scope === "demo" ? "Sample" : "Personal"}
                </small>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
