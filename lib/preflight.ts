import {
  PDFRawStream,
  PDFDocument,
  PDFName,
  PDFDict,
  degrees,
  rgb,
} from "pdf-lib";
import { spec, rules } from "./catalogue";
import { spineWidth, type Book, type Issue } from "./document";
export const pt = 72 / 25.4;
export function sheets(b: Book) {
  const type = rules[b.binding].structure,
    w = b.widthMm,
    h = b.heightMm;
  const side = (label: string, ids: number[], width = w) => ({
    label,
    ids,
    width,
    height: h,
  });
  const interiors = b.pages.map((p, i) => side("Page " + (i + 1), [i + 1]));
  if (type === "single")
    return [
      side("Front", [0]),
      side("Inside front", [-2]),
      ...interiors,
      side("Inside back", [-3]),
      side("Back", [-1]),
    ];
  return [
    side("Wrap cover", [-1, 0], 2 * w + spineWidth(b)),
    ...(type === "wrap"
      ? interiors
      : interiors
          .filter((_, i) => i % 2 === 0)
          .map((_, i) =>
            side("Spread " + (i + 1), [i * 2 + 1, i * 2 + 2], 2 * w),
          )),
  ];
}
export function sequence(b: Book) {
  return {
    single: "Front, inside front, single interior pages, inside back, back.",
    wrap: "One outside wrap (back, spine, front), then individual interiors in order.",
    spread:
      "One outside wrap (back, spine, front), then left-to-right double-page spreads.",
  }[rules[b.binding].structure];
}
export async function loadPdf(bytes: Uint8Array) {
  if (bytes.length > spec.maxPdf) throw Error("PDF exceeds 100 MB.");
  const head = new TextDecoder().decode(bytes.slice(0, 1024)),
    tail = new TextDecoder().decode(bytes.slice(-1024));
  if (!head.includes("%PDF-") || !tail.includes("%%EOF"))
    throw Error("Invalid or incomplete PDF.");
  const doc = await PDFDocument.load(bytes, {
    throwOnInvalidObject: true,
    updateMetadata: false,
  });
  if (!doc.getPageCount() || doc.getPageCount() > spec.maxSheets)
    throw Error("Unsupported number of PDF pages.");
  return doc;
}
export async function inspectPdf(bytes: Uint8Array, b: Book) {
  const doc = await loadPdf(bytes),
    expected = sheets(b),
    report: Issue[] = [];
  const log = (page: number, message: string, level: Issue["level"]) =>
    report.push({ page, message, level });
  if (doc.getPageCount() !== expected.length)
    log(
      0,
      "Expected " + expected.length + " PDF pages, found " + doc.getPageCount(),
      "Critical",
    );
  if (
    doc.catalog.has(PDFName.of("AcroForm")) ||
    doc.catalog.has(PDFName.of("OpenAction"))
  )
    log(0, "Interactive PDF, export a static copy", "Critical");
  const dims = new Set<string>();
  for (const [i, p] of doc.getPages().entries()) {
    const target = expected[i],
      n = i + 1,
      m = p.getMediaBox(),
      t = p.getTrimBox(),
      bleed = p.getBleedBox(),
      w = m.width / pt,
      h = m.height / pt;
    if (!target) continue;
    const W = target.width,
      H = target.height,
      d = spec.bleed;
    dims.add((w / W).toFixed(2) + "/" + (h / H).toFixed(2));
    const mismatch =
      Math.abs(w - W - 2 * d) > 0.4 || Math.abs(h - H - 2 * d) > 0.4;
    if (mismatch)
      log(
        n,
        "Dimensions or orientation · " +
          w.toFixed(1) +
          " × " +
          h.toFixed(1) +
          " mm, expected " +
          (W + 2 * d).toFixed(1) +
          " × " +
          (H + 2 * d).toFixed(1),
        "Critical",
      );
    if (p.getRotation().angle)
      log(n, "Page rotation metadata needs review", "Manual review");
    if (
      !p.node.has(PDFName.of("TrimBox")) ||
      Math.abs(t.width / pt - W) > 0.4 ||
      Math.abs(t.height / pt - H) > 0.4
    )
      log(n, "TrimBox missing or inconsistent", "Warning");
    if (
      !p.node.has(PDFName.of("BleedBox")) ||
      bleed.width / pt < W + 2 * d - 0.4 ||
      bleed.height / pt < H + 2 * d - 0.4
    )
      log(n, "Bleed unverified or missing", "Warning");
    if (!p.node.Contents())
      log(n, "Blank page. Check that it is intentional.", "Warning");
    const r = p.node.Resources();
    if (r?.has(PDFName.of("ExtGState")) || p.node.Annots())
      log(n, "Transparency or annotations", "Manual review");
    const fonts = r?.lookupMaybe(PDFName.of("Font"), PDFDict);
    for (const [, v] of fonts?.entries() ?? []) {
      const f = doc.context.lookup(v, PDFDict),
        fd = f.lookupMaybe(PDFName.of("FontDescriptor"), PDFDict);
      if (
        !fd ||
        !["FontFile", "FontFile2", "FontFile3"].some((k) =>
          fd.has(PDFName.of(k)),
        )
      ) {
        log(n, "Font embedding needs verification", "Manual review");
        break;
      }
    }
    if (r?.has(PDFName.of("XObject")))
      log(n, "Verify raster resolution and nested content", "Manual review");
  }
  if (dims.size > 1)
    log(
      0,
      "Mixed physical page sizes. Verify cover and interior mapping.",
      "Manual review",
    );
  if (!report.length) log(0, "Basic structural checks passed", "Passed");
  return report;
}
export async function correct(
  bytes: Uint8Array,
  b: Book,
  margin: number,
  rotate: boolean,
) {
  const doc = await loadPdf(bytes),
    out = await PDFDocument.create(),
    expected = sheets(b);
  if (doc.getPageCount() !== expected.length)
    throw Error("Match page count before resizing.");
  for (const [i, p] of doc.getPages().entries()) {
    const { width, height } = expected[i],
      d = spec.bleed * pt,
      w = width * pt,
      h = height * pt;
    const page = out.addPage([w + 2 * d, h + 2 * d]);
    page.setTrimBox(d, d, w, h);
    if (!p.node.Contents()) continue;
    const art = await out.embedPage(p),
      angle = (p.getRotation().angle + (rotate ? 90 : 0) + 360) % 360,
      turn = angle % 180 !== 0;
    const scale = Math.min(
      (w - 2 * margin * pt) / (turn ? art.height : art.width),
      (h - 2 * margin * pt) / (turn ? art.width : art.height),
    );
    const a = art.width * scale,
      c = art.height * scale;
    const rad = (angle * Math.PI) / 180;
    page.drawPage(art, {
      width: a,
      height: c,
      rotate: degrees(-angle),
      x: d + w / 2 - (a * Math.cos(rad) + c * Math.sin(rad)) / 2,
      y: d + h / 2 + (a * Math.sin(rad) - c * Math.cos(rad)) / 2,
    });
  }
  return out.save();
}
export async function guide(b: Book) {
  const doc = await PDFDocument.create(),
    intro = doc.addPage([595, 842]),
    r = rules[b.binding],
    green = rgb(0.06, 0.24, 0.17),
    red = rgb(0.75, 0.24, 0.13);
  const lines = [
    "Yesterday Club",
    "Design guide / " + b.binding,
    "Provisional manufacturing specifications",
    sequence(b),
    sheets(b).length +
      " PDF pages for " +
      b.pages.length +
      " interiors. Change in steps of " +
      r.step +
      ".",
    "Keep intentional blank pages in sequence. Export one unencrypted PDF.",
    "Trim " +
      b.widthMm +
      " x " +
      b.heightMm +
      " mm. Bleed " +
      spec.bleed +
      " mm. Safe inset " +
      spec.safe +
      " mm.",
    "Spine " +
      spineWidth(b) +
      " mm. Gutter " +
      r.gutter +
      " mm. " +
      b.material +
      " / " +
      b.paper,
    "Aim for " +
      spec.target +
      " DPI at final size. Embed fonts. Use original photographs.",
    "Extend edge art through bleed. Keep text inside the green line.",
    "Next pages are actual-size diagrams. Red is trim. Remove guides before export.",
  ];
  lines.forEach((text, i) =>
    intro.drawText(text, {
      x: 32,
      y: 780 - i * 48,
      size: i ? 11 : 29,
      color: i === 1 ? red : green,
    }),
  );
  const seen = new Set<number>();
  for (const sheet of sheets(b)) {
    if (seen.has(sheet.width)) continue;
    seen.add(sheet.width);
    const w = sheet.width * pt,
      h = sheet.height * pt,
      d = spec.bleed * pt,
      m = spec.safe * pt,
      p = doc.addPage([w + 2 * d, h + 2 * d]);
    p.setTrimBox(d, d, w, h);
    p.setBleedBox(0, 0, w + 2 * d, h + 2 * d);
    p.drawRectangle({
      x: d,
      y: d,
      width: w,
      height: h,
      borderWidth: 1,
      borderColor: red,
    });
    const panels = sheet.ids.length,
      sw = sheet.label === "Wrap cover" ? spineWidth(b) * pt : 0;
    for (let i = 0; i < panels; i++) {
      const x = d + i * (b.widthMm * pt + sw);
      p.drawRectangle({
        x: x + m,
        y: d + m,
        width: b.widthMm * pt - 2 * m,
        height: h - 2 * m,
        borderColor: green,
        borderWidth: 1,
      });
      p.drawText(
        sheet.label + " / " + sheet.width + " x " + sheet.height + " mm",
        { x: x + m + 10, y: h / 2, size: 11, color: green },
      );
    }
    if (panels === 2)
      for (const x of [d + b.widthMm * pt, d + b.widthMm * pt + sw])
        p.drawLine({ start: { x, y: d }, end: { x, y: h + d }, color: red });
  }
  return doc.save();
}
export function download(data: Uint8Array | Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([new Uint8Array(data)]),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export interface DesignImport {
  provider: "Canva" | "Adobe InDesign";
  importPdf(): Promise<File>;
}

// Only consider directly referenced JPEG resources, never infer places from text.
export async function embeddedLocations(bytes: Uint8Array) {
  const pdf = await loadPdf(bytes),
    seen = new Set<PDFRawStream>(),
    places: string[] = [];
  for (const p of pdf.getPages()) {
    const refs = p.node
      .Resources()
      ?.lookupMaybe(PDFName.of("XObject"), PDFDict);
    for (const [, ref] of refs?.entries() ?? []) {
      const image = pdf.context.lookup(ref);
      if (
        !(image instanceof PDFRawStream) ||
        seen.has(image) ||
        image.dict.get(PDFName.of("Filter"))?.toString() !== "/DCTDecode"
      )
        continue;
      seen.add(image);
      const { metadata } = await import("./photos");
      const tag = await metadata(image.getContents()).catch(() => undefined);
      if (tag?.place) places.push(tag.place);
    }
  }
  return places;
}
