"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Shuffle,
  Check,
} from "lucide-react";
import { services as s } from "@/lib/services";
import { campaignPath } from "@/lib/campaign";
import {
  uid,
  format,
  allPages,
  applyLayout,
  element,
  key,
  layouts,
  preset,
  printable,
  quote,
  spineWidth,
  type Book,
  type Item,
  type Page,
  type Photo,
} from "@/lib/document";
import { useEditor } from "@/lib/editor";
import {
  changePages,
  geometry,
  reorder,
  story,
  topology,
  usageIndex,
  validatePans,
  visibleItems,
} from "@/lib/engine";
import { money, rules, spec } from "@/lib/catalogue";
import { batch } from "@/lib/photos";
import { Settings } from "./configure";
import { Reader } from "./reader";
import { Gate } from "./access";
import { Sharing } from "./contribute";
import { PageArt, Thumb, Lazy } from "./render";
import Link from "./journey-link";
const Canvas = dynamic(() => import("./canvas"), { ssr: false });
const pages = (b: Book) => [...allPages(b), b.spine];
const item = (b: Book, id: string) =>
  pages(b)
    .flatMap((p) => p.items)
    .find((e) => e.id === id);
function Panel({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog className="panelbox" ref={ref} onCancel={close}>
      <button aria-label="Close panel" className="close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function Range({
  name,
  value,
  min,
  max,
  step = 1,
  set,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  set: (v: number) => void;
}) {
  return (
    <label>
      {name} · {+value.toFixed(2)}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Workspace({ initial }: { initial: Book }) {
  const { document: b, load, change, undo, redo, past, future } = useEditor();
  const [index, go] = useState(() =>
      typeof window === "undefined"
        ? 0
        : Number(location.hash.split("-")[1]) || 0,
    ),
    [side, choose] = useState(initial.front.id),
    [selected, select] = useState(""),
    [pair, toggle] = useState(
      () => typeof window === "undefined" || window.innerWidth > 760,
    ),
    [zoom, scale] = useState(1);
  const [guides, guide] = useState({
    safe: true,
    bleed: true,
    trim: true,
    gutter: true,
    spine: true,
  });
  const [tab, show] = useState("Photos"),
    [drawer, open] = useState(false),
    [panel, modal] = useState(""),
    [status, save] = useState("Saved"),
    [message, note] = useState(""),
    [hide, dismiss] = useState(""),
    [checked, check] = useState<string[]>([]),
    [count, setCount] = useState(0),
    [progress, tell] = useState(""),
    [seed, roll] = useState(1);
  const router = useRouter(),
    last = useRef<Book | undefined>(undefined);
  useEffect(() => {
    load(initial);
    last.current = useEditor.getState().document;
  }, [initial, load]);
  useEffect(() => {
    if (!b || initial.id !== b.id) return;
    if (last.current === b) {
      queueMicrotask(() => save("Saved"));
      return;
    }
    let done = false;
    queueMicrotask(() => {
      if (!done) save("Saving…");
    });
    const timer = setTimeout(() => {
      s.projects
        .save(b)
        .then(() => {
          last.current = b;
          if (!done) save("Saved");
        })
        .catch(() => save("Storage full · retry save"));
    }, 380);
    const flush = () => {
      if (last.current !== b) void s.projects.save(b);
    };
    window.addEventListener("pagehide", flush);
    return () => {
      done = true;
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [b, initial.id]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !(e.target as HTMLElement).matches("input,textarea")
      ) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [redo, undo]);
  if (!b || b.id !== initial.id) return <p>Opening your book…</p>;
  const doc = b,
    n = Math.min(index, b.pages.length),
    p = n ? b.pages[n - 1] : (pages(b).find((p) => p.id === side) ?? b.front),
    e = item(b, selected),
    t = topology(b),
    rel = t[n - 1],
    face = b.pages.find((p) => p.id === rel?.face),
    opposite = b.pages.find((p) => p.id === rel?.reverse);
  const patch = (id: string, v: Partial<Item>) =>
    change((x) => {
      const a = item(x, id);
      if (a) Object.assign(a, v);
    });
  const update = (v: Partial<Item>) => patch(selected, v);
  const editPage = (fn: (page: Page, x: Book) => void) =>
    change((x) =>
      fn(
        pages(x).find((a) => a.id === p.id)!,
        x,
      ),
    );
  const jump = (i: number) => {
    go(Math.min(doc.pages.length, Math.max(0, i)));
    select("");
    choose(doc.front.id);
    open(false);
  };
  const pick = (id: string, it: string) => {
    if (id === doc.spine.id) {
      if (printable(doc)) {
        choose(id);
        select(doc.spine.items[0].id);
      }
      return;
    }
    const idx = doc.pages.findIndex((a) => a.id === id);
    go(idx + 1);
    choose(id);
    select(it);
    if (it && matchMedia("(max-width:1040px)").matches) {
      show("Edit");
      open(true);
    }
  };
  const push = (a: Item) => {
    if (p === doc.spine) return;
    editPage((p) => p.items.push(a));
    select(a.id);
    if (matchMedia("(max-width:1040px)").matches) show("Edit");
  };
  const add = (kind: "text" | "image") =>
    push(
      element(
        0.1 * b.widthMm,
        0.15 * b.heightMm,
        b.widthMm * 0.8,
        b.heightMm * (kind === "text" ? 0.2 : 0.6),
        {
          kind,
          text: kind === "text" ? "Your words" : "",
          placeholder: kind === "text",
        },
      ),
    );
  const place = (photo: Photo, id = selected) => {
    const target =
      item(doc, id) ?? p.items.find((e) => e.kind === "image" && !e.asset);
    if (target?.kind === "image") {
      patch(target.id, { asset: photo.asset, dx: 0, dy: 0, zoom: 1 });
      select(target.id);
    } else
      push(
        element(10, 10, b.widthMm - 20, b.heightMm - 20, {
          asset: photo.asset,
        }),
      );
    open(false);
  };
  const upload = (files: File[]) =>
    batch(
      files,
      async (photo) => {
        change((x) => {
          const first = !x.library.length;
          x.library.push(photo);
          const cover = x.front.items.find(
            (e) => e.kind === "image" && !e.asset,
          );
          if (first && cover) cover.asset = photo.asset;
        });
      },
      note,
    );
  const photo =
      e && b.library.find((a) => e.asset && key(a.asset) === key(e.asset)),
    dpi = photo && e ? geometry(e, photo).dpi : 0;
  function layout(name: string) {
    if (p === doc.spine) return;
    if (
      name === "Blank" &&
      p.items.length &&
      !confirm("Clear this page? Your photos stay in the library.")
    )
      return;
    if (name === "Panorama") {
      if (!face) return;
      if (
        !confirm(
          "Create one shared panorama? Existing page layouts will be replaced. You can undo this.",
        )
      )
        return;
      const [l, r] = rel.side === "left" ? [p, face] : [face, p];
      change((x) => {
        const a = x.pages.find((q) => q.id === l.id)!,
          c = x.pages.find((q) => q.id === r.id)!;
        const asset = [...a.items, ...c.items].find((e) => e.asset)?.asset;
        applyLayout(x, a, name, r.id);
        a.items[0].asset = asset;
        c.items = [];
        c.layout = "Panorama";
      });
      go(b!.pages.indexOf(l) + 1);
      toggle(true);
    } else editPage((page, x) => applyLayout(x, page, name));
    select("");
    open(false);
  }
  const pageControls = (op: "add" | "duplicate" | "delete") => {
    if (
      op === "delete" &&
      !confirm(
        "Delete a group of " +
          rules[b.binding].step +
          " pages? You can undo this.",
      )
    )
      return;
    try {
      change((x) => changePages(x, Math.max(0, n - 1), op));
      if (op !== "delete") go(Math.max(1, n) + 1);
      select("");
    } catch {
      note("Check the minimum and maximum pages for this binding.");
    }
  };
  const persist = async (next = doc) => {
    try {
      await s.projects.save(next);
      last.current = next;
      save("Saved");
      return true;
    } catch {
      save("Storage full · retry save");
      return false;
    }
  };
  async function generate() {
    if (
      !confirm(
        "Replace the interior layouts? A copy of this version will be saved.",
      )
    )
      return;
    try {
      tell("Finding the photographs that belong together…");
      await s.repo.put("version", uid(), doc);
      const photos = checked.length
        ? doc.library.filter((a) => checked.includes(key(a.asset)))
        : doc.library;
      await new Promise((r) => setTimeout(r, 380));
      tell("Arranging the days in order…");
      const next = story(doc, photos, seed, count || undefined);
      await new Promise((r) => setTimeout(r, 380));
      tell("Binding " + next.pages.length + " pages…");
      await s.projects.save(next);
      change((x) => Object.assign(x, next));
      roll(seed + 1);
      jump(0);
      modal("Reveal");
    } catch (e) {
      note(String(e));
      modal("");
    } finally {
      tell("");
    }
  }
  const usage = usageIndex(b);
  const library = (
    <>
      <label className="uploadbox">
        + Upload photographs
        <input
          aria-label="Upload photographs"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void upload(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </label>
      <small>Drop files here or select a frame, then tap a photo.</small>
      {b.library.length > 0 && (
        <button className="magic" onClick={() => modal("Surprise")}>
          <Shuffle size={18} /> Surprise Me
        </button>
      )}
      <div className="photolist">
        {b.library.map((a) => {
          const k = key(a.asset),
            refs = [...(usage.get(key(a.asset)) ?? [])];
          return (
            <div key={k}>
              <Lazy>
                <button
                  title={a.name}
                  aria-label={"Place " + a.name}
                  draggable
                  onDragStart={(ev) => ev.dataTransfer.setData("photo", k)}
                  onClick={() => place(a)}
                >
                  <Thumb a={a.asset} />
                </button>
              </Lazy>
              <input
                type="checkbox"
                aria-label={"Select " + a.name}
                checked={checked.includes(k)}
                onChange={() =>
                  check(
                    checked.includes(k)
                      ? checked.filter((id) => id !== k)
                      : [...checked, k],
                  )
                }
              />
              <small>{refs.length ? "Used on " : "Unused"}</small>
              {refs.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    jump(b.pages.indexOf(r) + 1);
                    choose(r.id);
                  }}
                >
                  {r === b.front
                    ? "Front"
                    : r === b.back
                      ? "Back"
                      : b.pages.indexOf(r) + 1}
                </button>
              ))}
              <button
                aria-label={"Remove " + a.name}
                onClick={() => {
                  if (refs.length) {
                    note("Remove placed copies first.");
                    return;
                  }
                  change(
                    (x) =>
                      (x.library = x.library.filter((v) => key(v.asset) !== k)),
                  );
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
  const inspect = (
    <div className="inspector">
      <div className="tools">
        <button onClick={() => add("image")}>+ Frame</button>
        <button onClick={() => add("text")}>+ Text</button>
        <label>
          Page{" "}
          <input
            type="color"
            aria-label="Page background"
            value={p.bg}
            onChange={(ev) => editPage((page) => (page.bg = ev.target.value))}
          />
        </label>
      </div>
      {!n && (
        <div className="tools">
          <button onClick={() => pick(b.back.id, "")}>Back</button>
          {printable(b) && (
            <button onClick={() => pick(b.spine.id, b.spine.items[0].id)}>
              Spine
            </button>
          )}
          <button onClick={() => pick(b.front.id, "")}>Front</button>
          <button
            onClick={() =>
              push(
                element(12, 12, 40, 25, { kind: "text", text: "✦", size: 14 }),
              )
            }
          >
            + Symbol
          </button>
        </div>
      )}
      <div className="tools">
        {visibleItems(b, p).map((a, i) => (
          <button
            key={a.id}
            aria-pressed={a.id === selected}
            onClick={() => select(a.id)}
          >
            {i + 1} {a.kind}
          </button>
        ))}
      </div>
      {e && (
        <>
          {e.kind === "text" ? (
            <>
              <label>
                Text
                <textarea
                  aria-label="Text content"
                  rows={3}
                  value={e.text}
                  onChange={(ev) =>
                    update({ text: ev.target.value, placeholder: false })
                  }
                />
              </label>
              <select
                aria-label="Typeface"
                value={e.font}
                onChange={(ev) => update({ font: ev.target.value })}
              >
                {["Sans", "Serif", "Mono"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <div className="tools">
                <input
                  aria-label="Text colour"
                  type="color"
                  value={e.color}
                  onChange={(ev) => update({ color: ev.target.value })}
                />
                <button
                  aria-pressed={e.bold}
                  onClick={() => update({ bold: !e.bold })}
                >
                  Bold
                </button>
                {(["left", "center", "right"] as const).map((x) => (
                  <button
                    key={x}
                    aria-pressed={e.align === x}
                    onClick={() => update({ align: x })}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <Range
                name="Type mm"
                min={2}
                max={40}
                step={0.5}
                value={e.size}
                set={(size) => update({ size })}
              />
              <Range
                name="Line spacing"
                min={1}
                max={2}
                step={0.1}
                value={e.line}
                set={(line) => update({ line })}
              />
            </>
          ) : (
            <>
              {photo && (
                <strong className={dpi < spec.warn ? "danger" : ""}>
                  {Math.round(dpi)} DPI{" "}
                  {dpi < spec.severe
                    ? "· Severe"
                    : dpi < spec.warn
                      ? "· Warning"
                      : ""}
                  {dpi < spec.target
                    ? " · Aim for 300. Reduce zoom or frame size."
                    : ""}
                </strong>
              )}
              <button
                onClick={() => {
                  show("Photos");
                  open(true);
                }}
              >
                Choose or replace photo
              </button>
              <Range
                name="Crop zoom"
                min={1}
                max={5}
                step={0.05}
                value={e.zoom}
                set={(zoom) => update({ zoom })}
              />
              {(["dx", "dy"] as const).map((k) => (
                <Range
                  key={k}
                  name={k === "dx" ? "Pan horizontal" : "Pan vertical"}
                  min={-1}
                  max={1}
                  step={0.02}
                  value={e[k]}
                  set={(v) => update({ [k]: v })}
                />
              ))}
              <div className="tools">
                <button onClick={() => update({ angle: (e.angle + 90) % 360 })}>
                  Rotate
                </button>
                <button onClick={() => update({ flipX: !e.flipX })}>
                  Flip X
                </button>
                <button onClick={() => update({ flipY: !e.flipY })}>
                  Flip Y
                </button>
                <button onClick={() => update({ asset: undefined })}>
                  Clear photo
                </button>
              </div>
            </>
          )}
          {p !== b.spine && (
            <>
              {!e.bleed && (
                <details>
                  <summary>Position & size in mm</summary>
                  {(["x", "y", "w", "h"] as const).map((k) => (
                    <Range
                      key={k}
                      name={k}
                      min={k === "w" || k === "h" ? 5 : 0}
                      max={k === "x" || k === "w" ? b.widthMm : b.heightMm}
                      value={e[k]}
                      set={(v) => update({ [k]: v })}
                    />
                  ))}
                </details>
              )}
              <div className="tools">
                <button
                  onClick={() =>
                    editPage(
                      (a) =>
                        (a.items = [
                          ...a.items.filter((i) => i.id !== selected),
                          e,
                        ]),
                    )
                  }
                >
                  Forward
                </button>
                <button
                  onClick={() =>
                    editPage(
                      (a) =>
                        (a.items = [
                          e,
                          ...a.items.filter((i) => i.id !== selected),
                        ]),
                    )
                  }
                >
                  Backwards
                </button>
                <button
                  onClick={() =>
                    push({ ...e, id: uid(), x: e.x + 3, y: e.y + 3 })
                  }
                >
                  Duplicate
                </button>
                <button
                  onClick={() => {
                    change((x) =>
                      pages(x).forEach(
                        (q) =>
                          (q.items = q.items.filter((i) => i.id !== selected)),
                      ),
                    );
                    select("");
                  }}
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </>
      )}
      <details>
        <summary>Print guides</summary>
        {Object.keys(guides).map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={guides[k as keyof typeof guides]}
              onChange={(ev) => guide({ ...guides, [k]: ev.target.checked })}
            />
            {k}
          </label>
        ))}
      </details>
    </div>
  );
  const warning =
    opposite &&
    p.items.some((e) => e.bleed && !e.across && e.asset) &&
    opposite.items.some((e) => e.bleed && !e.across && e.asset);
  const independent =
    face &&
    [p, face].every((a) =>
      a.items.some((e) => e.bleed && !e.across && e.asset),
    );
  const panels: Record<string, React.ReactNode> = {
    Photos: library,
    Edit: inspect,
    Layouts: (
      <div className="layouts">
        {Object.keys(layouts)
          .filter((l) => l !== "Panorama" || face)
          .map((l) => (
            <button key={l} onClick={() => layout(l)}>
              <svg
                viewBox={
                  "0 0 " +
                  b.widthMm * (l === "Panorama" ? 2 : 1) +
                  " " +
                  b.heightMm
                }
              >
                {preset(b, l).map((a, i) => (
                  <rect
                    key={i}
                    x={a.x}
                    y={a.y}
                    width={a.w}
                    height={a.h}
                    fill={a.kind === "image" ? "#80a897" : "#c94329"}
                  />
                ))}
              </svg>
              {l}
            </button>
          ))}
      </div>
    ),
    Book: (
      <Settings
        b={b}
        editing
        set={(next) => change((x) => Object.assign(x, next))}
      />
    ),
    Friends: <Sharing b={b} change={change} />,
  };
  const strip = (
    <>
      {[b.front, ...b.pages].map((pg, i) => (
        <button
          className="mini"
          key={pg.id}
          aria-pressed={n === i}
          draggable={i > 0}
          onClick={() => jump(i)}
          onDragStart={(ev) => ev.dataTransfer.setData("page", String(i))}
          onDragOver={(ev) => ev.preventDefault()}
          onDrop={(ev) => {
            const from = +ev.dataTransfer.getData("page");
            if (from && i) {
              change((x) => reorder(x, from - 1, i - 1));
              jump(i);
            }
          }}
        >
          <Lazy>
            <PageArt b={b} p={pg} small placeholders />
          </Lazy>
          {i || "Cover"}
        </button>
      ))}
    </>
  );
  let price = "Choose size";
  try {
    price = money(quote(b));
  } catch {}
  return (
    <div
      className="workspace"
      onDragOver={(ev) => ev.preventDefault()}
      onDrop={(ev) => {
        ev.preventDefault();
        if (ev.dataTransfer.files.length)
          void upload(Array.from(ev.dataTransfer.files));
      }}
    >
      <div className="workbar tools">
        <Link href="/account/projects" onClick={() => void persist()}>
          YC
        </Link>
        <input
          aria-label="Project title"
          maxLength={80}
          value={b.title}
          onChange={(ev) => change((x) => (x.title = ev.target.value))}
        />
        <button disabled={!past.length} aria-label="Undo" onClick={undo}>
          <Undo2 />
        </button>
        <button aria-label="Redo" disabled={!future.length} onClick={redo}>
          <Redo2 />
        </button>
        <button onClick={() => void persist()}>{status}</button>
        <button onClick={() => modal("Account")}>Account</button>
        <button onClick={() => modal("Preview")}>
          <Eye size={17} />
          Preview
        </button>
        <button
          className="btn"
          onClick={async () => {
            if (await persist())
              router.push(campaignPath("/studio/" + b.id + "/review"));
          }}
        >
          Review & bag · {price}
        </button>
      </div>
      <div className="desk">
        <aside className={drawer ? "drawn" : ""}>
          <div className="tools">
            {Object.keys(panels).map((k) => (
              <button key={k} aria-pressed={tab === k} onClick={() => show(k)}>
                {k}
              </button>
            ))}
            <button className="touch" onClick={() => open(false)}>
              Close
            </button>
          </div>
          {tab === "Edit" ? (
            <>
              <div className="widephoto">{library}</div>
              {inspect}
            </>
          ) : (
            panels[tab]
          )}
        </aside>
        <section className="drawing">
          <div className="tools">
            <button aria-label="Previous page" onClick={() => jump(n - 1)}>
              <ChevronLeft />
            </button>
            <strong>
              {n
                ? "Page " + n + " / " + b.pages.length
                : spineWidth(b)
                  ? "Cover · " + spineWidth(b) + " mm spine"
                  : "Softcover"}
            </strong>
            <button aria-label="Next page" onClick={() => jump(n + 1)}>
              <ChevronRight />
            </button>
            <button onClick={() => toggle(!pair)}>
              {pair ? "Single" : "Spread"}
            </button>
            <button
              aria-label="Zoom out"
              onClick={() => scale(Math.max(0.5, zoom - 0.25))}
            >
              <ZoomOut />
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => scale(Math.min(4, zoom + 0.25))}
            >
              <ZoomIn />
            </button>
          </div>
          {message && (
            <button role="status" onClick={() => note("")}>
              {message} ×
            </button>
          )}
          {validatePans(b).map((q) => (
            <button
              key={q.id}
              onClick={() =>
                change((x) => {
                  const a = x.pages.find((a) => a.id === q.id)!;
                  for (const e of a.items)
                    if (e.across) {
                      delete e.across;
                      e.w = x.widthMm + spec.bleed * 2;
                    }
                })
              }
            >
              Page {b.pages.indexOf(q) + 1} panorama disconnected · fit to page
            </button>
          ))}
          {(warning || independent) && hide !== p.id && (
            <div className="notice">
              {warning
                ? "↺ These pages are printed on opposite sides of the same leaf. They will not appear together as a continuous spread."
                : "◧ ◨ Facing photographs remain independent unless combined."}
              {warning && face && opposite && (
                <button
                  onClick={() =>
                    change((x) => {
                      const a = b.pages.indexOf(opposite),
                        c = b.pages.indexOf(face);
                      [x.pages[a], x.pages[c]] = [x.pages[c], x.pages[a]];
                    })
                  }
                >
                  Move to facing spread
                </button>
              )}
              {face && (
                <button onClick={() => layout("Panorama")}>
                  Create panorama
                </button>
              )}
              <button onClick={() => dismiss(p.id)}>Keep separate</button>
            </div>
          )}
          <Canvas
            side={side}
            b={b}
            index={n}
            pair={pair}
            zoom={zoom}
            guides={guides}
            select={pick}
            selected={selected}
            update={patch}
            drop={(id, k) => {
              const photo = b.library.find((a) => key(a.asset) === k);
              if (photo) place(photo, id);
            }}
          />
          <div className="tools">
            <button onClick={() => modal("Pages")}>Organise</button>
            {(["add", "delete", "duplicate"] as const).map((k) => (
              <button key={k} onClick={() => pageControls(k)}>
                {k} pages
              </button>
            ))}
          </div>
        </section>
        <aside>{inspect}</aside>
      </div>
      <div className="strip">{strip}</div>
      <div className="touch tools">
        {Object.keys(panels).map((k) => (
          <button
            key={k}
            onClick={() => {
              show(k);
              open(true);
            }}
          >
            {k}
          </button>
        ))}
      </div>
      {panel && (
        <Panel close={() => modal("")}>
          {panel === "Pages" && (
            <>
              <h2>Organise pages</h2>
              <div className="tools">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={n < 1 || n + d < 1 || n + d > b.pages.length}
                    onClick={() => {
                      change((x) => reorder(x, n - 1, n - 1 + d));
                      jump(n + d);
                    }}
                  >
                    Move {d < 0 ? "earlier" : "later"}
                  </button>
                ))}
              </div>
              <div className="strip organised">{strip}</div>
            </>
          )}
          {panel === "Account" && (
            <Gate>
              <button
                className="btn"
                onClick={async () => {
                  const owner = s.auth.current()?.id;
                  if (await persist({ ...b, owner })) {
                    change((x) => (x.owner = owner));
                    modal("");
                  }
                }}
              >
                Save to my account
              </button>
            </Gate>
          )}
          {panel === "Surprise" && (
            <>
              <h2>Give us your photographs. We’ll find the story.</h2>
              <p>
                {checked.length
                  ? checked.length + " selected"
                  : b.library.length + " photos"}{" "}
                · Duplicate candidates are grouped.
              </p>
              <button onClick={() => check([])}>Use all photographs</button>
              <label>
                Page count
                <select
                  value={count}
                  onChange={(ev) => setCount(+ev.target.value)}
                >
                  <option value={0}>Automatic</option>
                  {Array.from({ length: spec.max }, (_, i) => i + 1)
                    .filter(
                      (i) =>
                        i >= format(b).min && i % rules[b.binding].step === 0,
                    )
                    .map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                </select>
              </label>
              {progress ? (
                <p className="building" role="status">
                  {progress}
                </p>
              ) : (
                <button className="btn" onClick={generate}>
                  Build my book
                </button>
              )}
            </>
          )}
          {(panel === "Preview" || panel === "Reveal") && (
            <Reader
              b={b}
              start={panel === "Reveal" ? 0 : n}
              close={() => modal("")}
            />
          )}
          {panel === "Reveal" && (
            <div className="tools">
              <button onClick={() => modal("")}>
                <Check />I love it
              </button>
              <button disabled={!!progress} onClick={generate}>
                {progress || "Surprise me again"}
              </button>
              <button onClick={() => modal("")}>Edit this book</button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
