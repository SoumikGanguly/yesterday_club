import {
  allPages,
  applyLayout,
  blank,
  format,
  key,
  preset,
  printable,
  spineWidth,
  type Book,
  type Item,
  type Issue,
  type Page,
  type Photo,
} from "./document";
import { rules, spec, roundCount, validCount, type Format } from "./catalogue";

export function topology(b: Book) {
  const r = rules[b.binding],
    n = b.pages.length,
    offset = r.first === "right" ? 1 : 0;
  return b.pages.map((p, i) => {
    const left = (i + offset) % 2 === 0,
      face = i + (left ? 1 : -1),
      reverse = i + (left ? -1 : 1);
    return {
      id: p.id,
      index: i,
      side: left ? "left" : "right",
      face: b.pages[face]?.id,
      reverse: b.pages[reverse]?.id,
      inside:
        !b.pages[face] && r.inside
          ? i === 0
            ? "inside front"
            : "inside back"
          : undefined,
      first: i === 0,
      last: i === n - 1,
    };
  });
}
export function adapt(b: Book, f: Format) {
  const sx = f.widthMm / b.widthMm,
    sy = f.heightMm / b.heightMm;
  for (const p of allPages(b))
    for (const e of p.items) {
      if (e.bleed) {
        e.w = (e.across ? 2 : 1) * f.widthMm + 2 * spec.bleed;
        e.h = f.heightMm + 2 * spec.bleed;
      } else {
        e.x *= sx;
        e.y *= sy;
        e.w *= sx;
        e.h *= sy;
      }
      e.size *= Math.min(sx, sy);
    }
  b.widthMm = f.widthMm;
  b.heightMm = f.heightMm;
  b.binding = f.binding;
  if (!Object.hasOwn(rules[b.binding].covers, b.material))
    b.material = "Printed";
  const target = roundCount(f, b.pages.length);
  while (b.pages.length < target) b.pages.push(blank());
}
export function reorder(b: Book, from: number, to: number) {
  if (from < 0 || to < 0 || from >= b.pages.length || to >= b.pages.length)
    return;
  const [page] = b.pages.splice(from, 1);
  b.pages.splice(to, 0, page);
}
export function changePages(
  b: Book,
  i: number,
  op: "add" | "duplicate" | "delete",
) {
  const step = rules[b.binding].step;
  if (!validCount(format(b), b.pages.length + (op === "delete" ? -step : step)))
    throw Error("Outside page limits");
  if (op === "delete") {
    b.pages.splice(Math.min(i, b.pages.length - step), step);
    return;
  }
  const batch = Array.from({ length: step }, (_, k) => {
    const p = blank();
    if (k === 0 && op === "duplicate") {
      p.bg = b.pages[i].bg;
      p.layout = b.pages[i].layout;
      p.items = b.pages[i].items.map((e) => ({
        ...e,
        id: crypto.randomUUID(),
      }));
    }
    return p;
  });
  b.pages.splice(i + 1, 0, ...batch);
}
export function validatePans(b: Book) {
  const t = topology(b);
  return b.pages.filter((p, i) =>
    p.items.some(
      (e) => e.across && (t[i].side !== "left" || t[i].face !== e.across),
    ),
  );
}
export function usageIndex(b: Book) {
  const index = new Map<string, Set<Page>>(),
    pages = allPages(b),
    ids = new Map(pages.map((p) => [p.id, p]));
  for (const p of pages)
    for (const e of p.items) {
      if (!e.asset) continue;
      const id = key(e.asset),
        refs = index.get(id) ?? new Set<Page>();
      refs.add(p);
      if (e.across && ids.has(e.across)) refs.add(ids.get(e.across)!);
      index.set(id, refs);
    }
  return index;
}
export function used(b: Book, a: Photo) {
  return [...(usageIndex(b).get(key(a.asset)) ?? [])];
}
export function geometry(e: Item, a: Pick<Photo, "width" | "height">) {
  const turn = e.angle % 180 !== 0,
    iw = turn ? a.height : a.width,
    ih = turn ? a.width : a.height;
  const scale = Math.max(e.w / iw, e.h / ih) * e.zoom;
  return {
    dpi: 25.4 / scale,
    w: a.width * scale,
    h: a.height * scale,
    cx: e.w / 2 + (e.dx * (iw * scale - e.w)) / 2,
    cy: e.h / 2 + (e.dy * (ih * scale - e.h)) / 2,
  };
}
export function issues(b: Book) {
  const out: Issue[] = [];
  const add = (
    page: number,
    message: string,
    level: Issue["level"] = "Warning",
  ) => out.push({ page, message, level });
  try {
    if (!validCount(format(b), b.pages.length))
      add(0, "Invalid page count", "Critical");
  } catch {
    add(0, "Choose a new physical format", "Critical");
  }
  if (!Object.hasOwn(rules[b.binding].covers, b.material))
    add(0, "Incompatible cover material", "Critical");
  if (b.manual) return [...out, ...b.manual.report];
  for (const p of validatePans(b))
    add(
      b.pages.indexOf(p) + 1,
      "Panorama no longer faces its partner. Reconnect or split it.",
      "Critical",
    );
  if (printable(b) && b.spine.items[0].size > spineWidth(b))
    add(0, "Spine type is too large", "Critical");
  for (const p of allPages(b)) {
    const i = b.pages.indexOf(p) + 1;
    for (const e of p.items) {
      if (e.kind === "text") {
        if (e.placeholder) add(i, "Unedited placeholder caption");
        if (
          Math.min(e.x, e.y, b.widthMm - e.x - e.w, b.heightMm - e.y - e.h) <
          spec.safe
        )
          add(i, "Text outside safe area");
        continue;
      }
      if (!e.asset) {
        add(i, "Empty image frame");
        continue;
      }
      const a = b.library.find((a) => key(a.asset) === key(e.asset!));
      if (a) {
        const dpi = geometry(e, a).dpi;
        if (dpi < spec.warn)
          add(
            i,
            Math.floor(dpi) + " DPI · reduce zoom or frame size",
            dpi < spec.severe ? "Critical" : "Warning",
          );
      }
      if (e.asset.source === "local" && !a)
        add(i, "Resolution unavailable", "Manual review");
      if (
        [
          e.x,
          e.y,
          (e.across ? 2 : 1) * b.widthMm - e.x - e.w,
          b.heightMm - e.y - e.h,
        ].some((d) => d <= 0.01 && d > -spec.bleed + 0.01)
      )
        add(i, "Edge image lacks bleed");
    }
  }
  return out;
}
export function story(b: Book, photos: Photo[], seed: number, count?: number) {
  if (!photos.length) throw Error("Select photographs first");
  const next = structuredClone(b),
    seen = new Set<string>();
  let state = seed >>> 0;
  function pick(n: number) {
    state = (1664525 * state + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const ordered = photos
    .filter((a) => {
      const k = a.signature || key(a.asset);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort(
      (a, b) =>
        (a.time ?? Infinity) - (b.time ?? Infinity) ||
        (a.place ?? "").localeCompare(b.place ?? ""),
    );
  const f = format(b),
    n =
      count ??
      Math.min(spec.max, roundCount(f, Math.ceil(ordered.length / 1.6)));
  if (!validCount(f, n) || ordered.length > n * 4)
    throw Error("Choose a compatible page count or fewer photographs");
  const score = (p: Photo) =>
    Math.min(p.width / b.widthMm, p.height / b.heightMm);
  const strong = (arr: Photo[]) => arr.sort((a, b) => score(b) - score(a))[0];
  const best = strong([...ordered]);
  if (ordered.length > 4) {
    const k = Math.min(4, Math.floor(ordered.length / 2));
    const first = strong(ordered.slice(0, k)),
      last = strong(ordered.slice(-k));
    ordered.splice(ordered.indexOf(first), 1);
    ordered.unshift(first);
    ordered.splice(ordered.indexOf(last), 1);
    ordered.push(last);
  }
  const cover =
    next.front.items.find((e) => e.kind === "image") ?? preset(b, "Centred")[0];
  if (!next.front.items.includes(cover)) next.front.items.unshift(cover);
  function fit(e: Item, a: Photo) {
    e.asset = a.asset;
    const dpi = geometry(e, a).dpi;
    if (dpi < spec.warn) {
      const k = (dpi / spec.warn) * 0.98;
      e.x += (e.w * (1 - k)) / 2;
      e.y += (e.h * (1 - k)) / 2;
      e.w *= k;
      e.h *= k;
      e.bleed = false;
    }
  }
  fit(cover, best);
  next.cover = best.asset;
  next.pages = Array.from({ length: n }, () => blank());
  let prev = "";
  for (let i = 0; i < n && ordered.length; i++) {
    const left = n - i,
      p = next.pages[i],
      a = ordered[0],
      ratio = a.width / a.height / (b.widthMm / b.heightMm);
    const min = Math.max(1, ordered.length - 4 * (left - 1));
    const amount = Math.max(
      min,
      Math.min(
        4,
        Math.max(1, ordered.length - left + 1),
        !i || left === 1 ? 1 : 1 + pick(4),
      ),
    );
    const quiet =
      ratio < 0.76 ? "Portrait" : ratio > 1.35 ? "Landscape" : "Centred";
    const choices =
      amount === 4
        ? ["Grid"]
        : amount === 3
          ? ["Three"]
          : amount === 2
            ? [ratio > 1 ? "Horizontal" : "Pair", "Editorial"]
            : score(a) * 25.4 >= spec.warn && ratio > 0.7 && ratio < 1.45
              ? ["Full bleed", quiet]
              : [quiet, "Centred"];
    let layout = choices[pick(choices.length)];
    if (layout === prev && choices.length > 1 && pick(3) !== 0)
      layout = choices.find((c) => c !== prev) ?? layout;
    if ((!i || ordered.length === 1) && choices.includes("Full bleed"))
      layout = "Full bleed";
    applyLayout(next, p, layout);
    for (const e of p.items) fit(e, ordered.shift()!);
    prev = layout;
  }
  return next;
}
export type Surface = { p: Page; offset: number; span: number };
export function surfaces(b: Book, index: number, pair: boolean): Surface[] {
  const w = b.widthMm,
    sp = spineWidth(b);
  if (index === 0)
    return [
      { p: b.back, offset: 0, span: w },
      ...(sp ? [{ p: b.spine, offset: w, span: sp }] : []),
      { p: b.front, offset: w + sp, span: w },
    ];
  const rel = topology(b)[index - 1];
  const pages =
    pair && rel?.face
      ? b.pages.filter((p) => p.id === rel.id || p.id === rel.face)
      : [b.pages[index - 1]];
  return pages.filter(Boolean).map((p, i) => ({ p, offset: i * w, span: w }));
}
export function visibleItems(b: Book, p: Page) {
  const copy = p.items.filter((e) => !e.across);
  const pans = b.pages.flatMap((a) =>
    a.items
      .filter((e) => e.across && (a === p || e.across === p.id))
      .map((e) => (a === p ? e : { ...e, x: e.x - b.widthMm })),
  );
  return [...copy, ...pans];
}
