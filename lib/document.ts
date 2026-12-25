import { z } from "zod";
import { cost, products, rules, papers, spec, type Format } from "./catalogue";
export { products } from "./catalogue";
export const uid = () => crypto.randomUUID();
const positive = z.number().positive(),
  str = z.string(),
  hex = z.string().regex(/^#[a-f0-9]{6}$/i);
export const asset = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("sample"),
    name: z.enum(["peak", "sea", "city", "road", "us", "year", "route"]),
  }),
  z.object({ source: z.literal("local"), id: z.uuid() }),
]);
export type Asset = z.infer<typeof asset>;
export const key = (a: Asset) => (a.source === "local" ? a.id : a.name);
const photo = z.object({
  asset,
  width: positive,
  height: positive,
  time: z.number().optional(),
  place: str.optional(),
  signature: str.optional(),
  name: str,
});
export type Photo = z.infer<typeof photo>;
const item = z.object({
  id: str,
  kind: z.enum(["text", "image"]),
  x: z.number(),
  y: z.number(),
  w: positive,
  h: positive,
  asset: asset.optional(),
  angle: z.number(),
  flipX: z.boolean(),
  flipY: z.boolean(),
  zoom: positive,
  dx: z.number(),
  dy: z.number(),
  text: str,
  font: str,
  size: positive,
  bold: z.boolean(),
  align: z.enum(["left", "center", "right"]),
  line: positive,
  color: hex,
  bleed: z.boolean(),
  across: str.optional(),
  placeholder: z.boolean(),
});
export type Item = z.infer<typeof item>;
const page = z.object({ id: str, bg: hex, layout: str, items: z.array(item) });
export type Page = z.infer<typeof page>;
const issue = z.object({
  level: z.enum(["Passed", "Warning", "Critical", "Manual review"]),
  message: str,
  page: z.number(),
});
export type Issue = z.infer<typeof issue>;
const schema = z
  .object({
    version: z.literal(2),
    id: str.regex(/^[a-z0-9-]+$/),
    scope: z.enum(["demo", "personal"]),
    owner: str.optional(),
    publicationType: z.literal("zine").optional(),
    title: str.trim().min(1).max(80),
    year: z.number().int(),
    template: str,
    widthMm: positive,
    heightMm: positive,
    binding: z.enum(["Softcover", "Hardcover", "Layflat"]),
    material: str,
    paper: z.enum([
      "Standard",
      "Premium matte",
      "Premium glossy",
      "Silk or lustre",
    ]),
    cover: asset.optional(),
    front: page,
    back: page,
    spine: page,
    pages: z.array(page).min(1),
    library: z.array(photo),
    locationDecision: z
      .enum(["Destinations", "Skip", "Not about a specific place"])
      .optional(),
    locations: z.array(str),
    dates: str,
    revision: str.optional(),
    qty: positive.int().optional(),
    manual: z
      .object({
        original: asset,
        corrected: asset.optional(),
        report: z.array(issue),
        confirmed: z.boolean(),
        thumb: asset.optional(),
        places: z.array(str).optional(),
      })
      .optional(),
  })
  .refine((b) => b.id.startsWith("demo-") === (b.scope === "demo"));
export type Book = z.infer<typeof schema>;
export const templates = [
  {
    slug: "traveller",
    legacy: "summit",
    family: "The Traveller",
    name: "peak",
    title: "Ladakh",
    year: 2025,
    bg: "#103e2b",
    intro: "Destination type, route notes and journal spreads",
    caption: "Leh  —  Nubra  —  Pangong",
    layouts: ["Editorial", "Journal", "Landscape", "Caption"],
  },
  {
    slug: "yearbook",
    legacy: "postcard",
    family: "The Yearbook",
    name: "year",
    title: "2024",
    year: 2024,
    bg: "#c94329",
    intro: "A year in chapters, from January to December",
    caption: "January  /  Winter light",
    layouts: ["Grid", "Caption", "Pair", "Three"],
  },
  {
    slug: "photographer",
    legacy: "coast",
    family: "The Photographer",
    name: "city",
    title: "After Dark",
    year: 2023,
    bg: "#1c2021",
    intro: "Quiet margins, full bleeds and photo essays",
    caption: "Plate 01",
    layouts: ["Full bleed", "Portrait", "Centred", "Landscape"],
  },
  {
    slug: "us",
    legacy: "forest",
    family: "The Us Book",
    name: "us",
    title: "You & me",
    year: 2022,
    bg: "#f1b7a9",
    intro: "Intimate portraits, shared days and handwritten notes",
    caption: "The day we met",
    layouts: ["Caption", "Pair", "Journal", "Centred"],
  },
] as const;
export type Template = (typeof templates)[number];
export const family = (slug: string) =>
  templates.find((t) => t.slug === slug || t.legacy === slug) ?? templates[0];
export function element(
  x: number,
  y: number,
  w: number,
  h: number,
  props: Partial<Item> = {},
): Item {
  return {
    id: uid(),
    kind: "image",
    x,
    y,
    w,
    h,
    angle: 0,
    flipX: false,
    flipY: false,
    zoom: 1,
    dx: 0,
    dy: 0,
    text: "",
    font: "Sans",
    size: 5,
    bold: false,
    align: "center",
    line: 1.2,
    color: "#103e2b",
    bleed: false,
    placeholder: false,
    ...props,
  };
}
export function blank(bg = "#fffaf1"): Page {
  return { id: uid(), bg, layout: "Blank", items: [] };
}
export const layouts: Record<string, number[][]> = {
  Blank: [],
  Centred: [[12, 12, 76, 76]],
  Portrait: [[23, 7, 54, 86]],
  Landscape: [[6, 24, 88, 52]],
  "Full page": [[0, 0, 100, 100]],
  Pair: [
    [6, 8, 43, 84],
    [51, 8, 43, 84],
  ],
  Horizontal: [
    [8, 6, 84, 43],
    [8, 51, 84, 43],
  ],
  Three: [
    [5, 5, 55, 90],
    [62, 5, 33, 44],
    [62, 51, 33, 44],
  ],
  Grid: [
    [6, 6, 43, 43],
    [51, 6, 43, 43],
    [6, 51, 43, 43],
    [51, 51, 43, 43],
  ],
  Editorial: [
    [6, 6, 63, 70],
    [54, 57, 40, 37],
  ],
  Caption: [
    [8, 8, 84, 70],
    [8, 82, 84, 12, 1],
  ],
  Journal: [
    [6, 6, 88, 50],
    [8, 60, 84, 34, 1],
  ],
  "Full bleed": [[0, 0, 100, 100]],
  Panorama: [[0, 0, 200, 100]],
};
export function preset(b: Book, name: string, partner?: string) {
  const { widthMm: w, heightMm: h } = b;
  return layouts[name].map(([x, y, a, c, txt]) => {
    const bleed = name === "Full bleed" || name === "Panorama",
      m = bleed ? spec.bleed : 0;
    return element(
      (w * x) / 100 - m,
      (h * y) / 100 - m,
      (w * a) / 100 + 2 * m,
      (h * c) / 100 + 2 * m,
      {
        bleed,
        across: name === "Panorama" ? partner : undefined,
        ...(txt
          ? {
              kind: "text",
              placeholder: true,
              text: "Your caption",
              font: "Serif",
            }
          : {}),
      },
    );
  });
}
export function applyLayout(b: Book, p: Page, name: string, partner?: string) {
  const old = [...p.items];
  const next = preset(b, name, partner).map((e) => {
    const i = old.findIndex((o) => o.kind === e.kind);
    if (i === -1) return e;
    const a = old.splice(i, 1)[0];
    return {
      ...a,
      x: e.x,
      y: e.y,
      w: e.w,
      h: e.h,
      bleed: e.bleed,
      across: e.across,
    };
  });
  p.items =
    name === "Blank"
      ? []
      : [
          ...next,
          ...old.filter(
            (e) => e.asset || (e.kind === "text" && !e.placeholder),
          ),
        ];
  p.layout = name;
}
export function createBook(
  t: Template,
  title: string,
  f = products[0],
  demo = false,
  n: number = f.min,
): Book {
  const w = f.widthMm,
    h = f.heightMm,
    front = blank(t.bg),
    back = blank(t.bg),
    spine = blank(t.bg),
    cover: Asset | undefined = demo
      ? { source: "sample", name: t.name }
      : undefined;
  const ink = t.slug === "us" ? "#103e2b" : "#fffaf1";
  const b: Book = {
    version: 2,
    title: title.trim(),
    scope: demo ? "demo" : "personal",
    id: demo ? "demo-" + t.slug : uid(),
    year: demo ? t.year : new Date().getFullYear(),
    widthMm: w,
    heightMm: h,
    binding: f.binding,
    material: "Printed",
    paper: "Standard",
    template: t.slug,
    front,
    back,
    spine,
    cover,
    library: [],
    locations: [],
    dates: "",
    pages: Array.from({ length: n }, () => blank()),
  };
  const full = ["traveller", "photographer"].includes(t.slug),
    m = spec.bleed;
  front.items = [
    full
      ? element(-m, -m, w + 2 * m, h + 2 * m, { bleed: true, asset: cover })
      : element(w * 0.11, h * 0.29, w * 0.78, h * 0.58, { asset: cover }),
    element(
      0.06 * w,
      t.slug === "photographer" ? 0.82 * h : 0.07 * h,
      0.88 * w,
      0.18 * h,
      {
        kind: "text",
        text: title,
        color: ink,
        font: t.slug === "us" ? "Serif" : "Sans",
        size: Math.min(h * 0.12, (w * 1.35) / Math.max(title.length, 6)),
        bold: t.slug !== "photographer",
      },
    ),
  ];
  spine.items = [
    element(0, 0, 1, 1, { kind: "text", text: title, size: 3, color: ink }),
  ];
  for (const [i, p] of b.pages.entries()) {
    applyLayout(b, p, t.layouts[i % t.layouts.length]);
    if (t.slug === "yearbook" && i % 2 === 1) {
      const month = Math.min(11, Math.floor((i * 12) / n));
      const caption = p.items.find((e) => e.kind === "text");
      if (caption) {
        caption.text = new Intl.DateTimeFormat("en", { month: "long" }).format(
          new Date(2020, month, 1),
        );
        caption.bold = true;
        caption.size = 6;
        caption.placeholder = false;
      }
    }
    if (t.slug === "traveller" && i === 1) {
      p.layout = "Route journal";
      p.items[1].text = "Add your route and notes";
    }
    if (demo)
      for (const [k, e] of p.items.entries()) {
        if (e.kind === "image")
          e.asset =
            t.slug === "traveller" && i === 1
              ? { source: "sample", name: "route" }
              : !k && !i
                ? cover
                : {
                    source: "sample",
                    name: (
                      ["road", "city", "sea", "peak", "year", "us"] as const
                    )[(i + k) % 6],
                  };
        else {
          if (t.slug !== "yearbook") e.text = t.caption;
          e.placeholder = false;
        }
      }
  }
  return b;
}
export const zineFormats = products
  .filter((f) => f.binding === "Softcover")
  .sort((a, b) => a.pricePaise - b.pricePaise);
export function createZine(t: Template, title = "Issue 01"): Book {
  return { ...createBook(t, title, zineFormats[0]), publicationType: "zine" };
}
export function format(b: Book): Format {
  const f = products.find(
    (f) =>
      f.binding === b.binding &&
      f.widthMm === b.widthMm &&
      f.heightMm === b.heightMm,
  );
  if (!f)
    throw Error("Choose a supported size to continue with this legacy book.");
  return f;
}
export function quote(b: Book) {
  return cost(format(b), b.pages.length, b.paper, b.material);
}
export function spineWidth(b: Book) {
  const r = rules[b.binding];
  return b.binding === "Softcover"
    ? 0
    : Math.round(
        10 *
          (r.allowance +
            (b.pages.length / 2) *
              (papers[b.paper][1] +
                (r.structure === "spread" ? spec.mount : 0))),
      ) / 10;
}
export const printable = (b: Book) => spineWidth(b) >= spec.spineMinimum;
export const allPages = (b: Book) => [b.front, b.back, ...b.pages];
export const book = z.preprocess((raw) => {
  if (
    !raw ||
    typeof raw !== "object" ||
    !("version" in raw) ||
    raw.version !== 1
  )
    return raw;
  const v = z
    .object({
      id: str,
      title: str,
      template: str,
      scope: str,
      year: z.number(),
      cover: asset.optional(),
      widthMm: positive,
      heightMm: positive,
      binding: str.optional(),
      pages: z.array(
        z.object({
          photos: z.array(
            z.object({
              asset,
              xMm: z.number(),
              yMm: z.number(),
              widthMm: positive,
              heightMm: positive,
            }),
          ),
        }),
      ),
    })
    .parse(raw);
  const f =
    products.find(
      (f) =>
        f.binding === (v.binding ?? "Hardcover") &&
        f.widthMm === v.widthMm &&
        f.heightMm === v.heightMm,
    ) ?? products[0];
  const b = createBook(family(v.template), v.title, f, v.scope === "demo");
  Object.assign(b, {
    id: v.id,
    year: v.year,
    widthMm: v.widthMm,
    heightMm: v.heightMm,
    cover: v.cover,
  });
  b.front.items[0].asset = v.cover;
  b.front.items[0].w *= v.widthMm / f.widthMm;
  b.front.items[0].h *= v.heightMm / f.heightMm;
  b.pages = v.pages.map((p) => ({
    ...blank(),
    items: p.photos.map((a) =>
      element(a.xMm, a.yMm, a.widthMm, a.heightMm, { asset: a.asset }),
    ),
  }));
  return b;
}, schema);

export function lines(e: Item) {
  const n = Math.max(1, Math.floor(e.w / (e.size * 0.57)));
  return e.text
    .split("\n")
    .flatMap(
      (line) =>
        line.match(
          new RegExp(".{1," + n + "}(?:\\s+|$)|.{1," + n + "}", "g"),
        ) ?? [""],
    )
    .slice(0, Math.max(1, Math.floor(e.h / (e.line * e.size))));
}
