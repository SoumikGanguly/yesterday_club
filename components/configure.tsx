"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import {
  products,
  createBook,
  createZine,
  family,
  format,
  quote,
  spineWidth,
  templates,
  type Book,
  type Template,
} from "@/lib/document";
import {
  bindings,
  colours,
  money,
  papers,
  rules,
  spec,
  validCount,
} from "@/lib/catalogue";
import { adapt } from "@/lib/engine";
import { services as s } from "@/lib/services";
import { campaignPath } from "@/lib/campaign";
import Link from "./journey-link";
import { PageArt } from "./render";
export function Gallery() {
  return (
    <div className="template-set">
      {templates.map((t) => (
        <Link key={t.slug} href={"/photobooks/templates/" + t.slug}>
          <Showcase t={t} />
          <h3>{t.family}</h3>
          <small>{t.intro}</small>
        </Link>
      ))}
    </div>
  );
}
function Showcase({ t, example }: { t: Template; example?: Book }) {
  const b = example ?? createBook(t, t.title, products[0], true);
  return (
    <div className="showcase">
      <div className="samplebook">
        <PageArt b={b} p={b.front} />
      </div>
      <div className="samplepair">
        <PageArt b={b} p={b.pages[0]} />
        <PageArt b={b} p={b.pages[1]} />
      </div>
    </div>
  );
}
export function Settings({
  b,
  set,
  editing = false,
}: {
  b: Book;
  set: (next: Book) => void;
  editing?: boolean;
}) {
  const r = rules[b.binding],
    list = products.filter((f) => f.binding === b.binding),
    f = list.find((f) => f.widthMm === b.widthMm && f.heightMm === b.heightMm),
    n = b.pages.length;
  function change(fn: (book: Book) => void) {
    const next = structuredClone(b);
    fn(next);
    set(next);
  }
  function select(target: (typeof products)[number]) {
    if (
      editing &&
      !confirm(
        "Change binding or dimensions? Frames will adapt to the new trim. Review crops, text, page count and panoramas. Incompatible materials reset to Printed. Undo is available.",
      )
    )
      return;
    if (editing) change((x) => adapt(x, target));
    else
      change((x) => {
        const draft = createBook(family(x.template), x.title, target);
        adapt(x, target);
        x.pages = draft.pages;
        x.front.items = draft.front.items;
        x.front.items[1].color = b.front.items[1].color;
      });
  }
  return (
    <div className="configfields">
      <fieldset>
        <legend>Binding</legend>
        <div className="segments">
          {bindings
            .filter((x) => !b.publicationType || x === "Softcover")
            .map((binding) => (
              <button
                type="button"
                key={binding}
                aria-pressed={b.binding === binding}
                onClick={() =>
                  select(
                    products.find(
                      (p) => p.binding === binding && p.name === f?.name,
                    ) ?? products.find((p) => p.binding === binding)!,
                  )
                }
              >
                {binding}
              </button>
            ))}
        </div>
        <small>{r.description}</small>
      </fieldset>
      <label>
        Size & orientation
        <select
          value={f?.id ?? ""}
          onChange={(e) =>
            select(products.find((p) => p.id === e.target.value)!)
          }
        >
          {!f && <option value="">Choose new size</option>}
          {list.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {money(p.pricePaise)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Cover colour</legend>
        <div className="swatches">
          {colours.map((c) => (
            <button
              type="button"
              aria-label={"Cover " + c}
              aria-pressed={c === b.back.bg}
              key={c}
              style={{ background: c }}
              onClick={() =>
                change((next) => {
                  next.front.bg = c;
                  next.back.bg = c;
                  next.spine.bg = c;
                  for (const e of next.front.items)
                    if (e.kind === "text")
                      e.color = ["#f7efdf", "#e9b83d", "#f1b7a9"].includes(c)
                        ? "#103e2b"
                        : "#fffaf1";
                })
              }
            />
          ))}
        </div>
      </fieldset>
      <label>
        Cover material
        <select
          value={b.material}
          onChange={(e) => change((x) => (x.material = e.target.value))}
        >
          {Object.entries(r.covers).map(([name, c]) => (
            <option key={name} value={name}>
              {name} {c ? " +" + money(c * 100) : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        Paper
        <select
          value={b.paper}
          onChange={(e) =>
            change((x) => (x.paper = e.target.value as Book["paper"]))
          }
        >
          {Object.entries(papers).map(([name, [price]]) => (
            <option value={name} key={name}>
              {name}{" "}
              {price && f
                ? " +" +
                  money(
                    100 *
                      Math.round(
                        ((price * n) / spec.basePaperPages) * f.factor,
                      ),
                  )
                : ""}
            </option>
          ))}
        </select>
      </label>
      {f && (
        <>
          <fieldset>
            <legend>Interior pages</legend>
            <div className="count">
              <button
                type="button"
                aria-label="Fewer pages"
                disabled={!validCount(f, n - r.step)}
                onClick={() => {
                  if (
                    !editing ||
                    confirm(
                      "Remove the final " +
                        r.step +
                        " pages? You can undo this change.",
                    )
                  )
                    change((x) => x.pages.splice(-r.step));
                }}
              >
                <Minus />
              </button>
              <b>{n}</b>
              <button
                type="button"
                aria-label="More pages"
                disabled={!validCount(f, n + r.step)}
                onClick={() =>
                  change((x) =>
                    x.pages.push(
                      ...createBook(
                        family(x.template),
                        x.title,
                        f,
                        false,
                        r.step,
                      ).pages,
                    ),
                  )
                }
              >
                <Plus />
              </button>
            </div>
            <small>
              +{money(r.extra * 100)} per {r.step} pages · {f.min}–{spec.max}{" "}
              pages
            </small>
          </fieldset>
          <small>
            {f.widthMm} × {f.heightMm} mm · {papers[b.paper][1]} mm stock ·{" "}
            {spineWidth(b)} mm spine · {spec.bleed} mm bleed · provisional
          </small>
          <strong className="price">{money(quote(b))}</strong>
        </>
      )}
    </div>
  );
}
export function Configure({ zine = false }: { zine?: boolean } = {}) {
  const { slug } = useParams<{ slug: string }>(),
    router = useRouter(),
    t = family(slug);
  const [b, set] = useState(() =>
      zine ? createZine(t) : createBook(t, t.title),
    ),
    [slide, show] = useState(0),
    [error, fail] = useState("");
  if (slug !== t.slug && slug !== t.legacy) return <p>Unknown template.</p>;
  const sample = createBook(t, b.title, format(b), true);
  sample.front.bg = b.front.bg;
  sample.front.items[1].color = b.front.items[1].color;
  return (
    <section className="config">
      <div>
        <div
          className="productshot"
          style={{ backgroundColor: b.back.bg + "33" }}
        >
          {slide === 0 ? (
            <Showcase example={sample} t={t} />
          ) : slide === 3 ? (
            <Image
              src="/journey.webp"
              alt="Travel book materials"
              width={800}
              height={800}
            />
          ) : (
            <div className="samplepair">
              {sample.pages.slice((slide - 1) * 2, slide * 2).map((p) => (
                <PageArt b={sample} p={p} key={p.id} />
              ))}
            </div>
          )}
        </div>
        <div className="segments">
          {["Cover", "Opening", "Inside", "In print"].map((label, i) => (
            <button
              key={label}
              aria-pressed={slide === i}
              onClick={() => show(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <p>
          {t.intro}. Sample photographs show how the layouts work. Start with
          your own images.
        </p>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const next = structuredClone(b);
            next.title = next.title.trim();
            next.front.items[1].text = next.title;
            next.front.items[1].size = sample.front.items[1].size;
            next.spine.items[0].text = next.title;
            await s.projects.save(next);
            router.push(campaignPath("/studio/" + b.id));
          } catch (e) {
            fail(String(e));
          }
        }}
      >
        <small>
          {zine ? "ZINES" : "PHOTOBOOKS"} / {t.family.toUpperCase()}
        </small>
        <h1>{zine ? "Make a zine" : t.family}</h1>
        <label>
          {zine ? "Zine title" : "Book title"}
          <input
            value={b.title}
            maxLength={60}
            required
            onChange={(e) => set({ ...b, title: e.target.value })}
          />
        </label>
        <Settings b={b} set={set} />
        {error}
        <button className="btn">Start designing</button>
      </form>
    </section>
  );
}
