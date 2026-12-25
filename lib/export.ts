import {
  PDFDocument,
  StandardFonts,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  clip,
  endPath,
  rectangle,
  concatTransformationMatrix,
  degrees,
  type PDFImage,
  type PDFFont,
} from "pdf-lib";
import {
  key,
  lines,
  printable,
  spineWidth,
  type Book,
  type Asset,
} from "./document";
import { geometry, issues, visibleItems } from "./engine";
import { pt, sheets } from "./preflight";
import { spec } from "./catalogue";
import { services as s } from "./services";
import type { Job } from "./local";
export interface CorelAdapter {
  convert(manifest: Blob, interchange: Blob): Promise<Blob>;
}
const ink = (c: string) =>
  rgb(
    parseInt(c.slice(1, 3), 16) / 255,
    parseInt(c.slice(3, 5), 16) / 255,
    parseInt(c.slice(5), 16) / 255,
  );
const xml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export async function build(b: Book, zip = false) {
  const manifest = {
    version: 1,
    id: b.id,
    revision: b.revision,
    structure: sheets(b),
    units: "mm",
    bleed: spec.bleed,
    prototype: true,
    checks: issues(b),
    cdr: "Pending licensed conversion",
    assets: b.library.map((a) => a.asset),
  };
  const files: Record<string, Uint8Array> = {};
  const bytes = (v: unknown) =>
    new TextEncoder().encode(JSON.stringify(v, null, 2));
  files["project.json"] = bytes(b);
  files["manifest.json"] = bytes(manifest);
  const bundle = async () =>
    new Uint8Array((await import("fflate")).zipSync(files, { level: 1 }));
  if (b.manual) {
    const pdf = new Uint8Array(
      await (
        await s.assets.read(b.manual.corrected ?? b.manual.original, "original")
      ).arrayBuffer(),
    );
    if (!zip) return pdf;
    files["artwork.pdf"] = pdf;
    files["original.pdf"] = new Uint8Array(
      await (await s.assets.read(b.manual.original, "original")).arrayBuffer(),
    );
    return bundle();
  }
  const extensions = new Map<string, string>();
  const pdf = await PDFDocument.create(),
    images = new Map<string, PDFImage>(),
    fonts = new Map<string, PDFFont>();
  pdf.setTitle(b.title + " · Prototype");
  if (typeof window !== "undefined")
    pdf.registerFontkit((await import("@pdf-lib/fontkit")).default);
  async function fontFor(name: string, bold: boolean) {
    const id =
      (name === "Serif" ? "Serif" : name === "Mono" ? "Mono" : "Sans") +
      (bold ? "Bold" : "Regular");
    if (!fonts.has(id)) {
      if (typeof window === "undefined")
        fonts.set(
          id,
          await pdf.embedFont(
            bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica,
          ),
        );
      else {
        const r = await fetch(
          "/" + id + (id.startsWith("Mono") ? ".ttf" : ".woff"),
        );
        if (!r.ok) throw Error("Missing production font " + id);
        fonts.set(
          id,
          await pdf.embedFont(await r.arrayBuffer(), { subset: true }),
        );
      }
    }
    return fonts.get(id)!;
  }
  async function picture(asset: Asset) {
    const id = key(asset);
    if (!images.has(id)) {
      const file = await s.assets.read(asset, "original");
      const original = new Uint8Array(await file.arrayBuffer());
      let data: Uint8Array = original;
      if (
        typeof window !== "undefined" &&
        (file.type === "image/webp" ||
          (file.type === "image/jpeg" &&
            ((await (
              await import("exifr")
            ).default
              .orientation(file)
              .catch(() => 1)) ?? 1) > 1))
      ) {
        const bitmap = await createImageBitmap(file);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
          const png = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((b) =>
              b ? resolve(b) : reject(Error("Image exceeds browser limits")),
            ),
          );
          data = new Uint8Array(await png.arrayBuffer());
        } finally {
          bitmap.close();
        }
      }
      const jpg = data[0] === 255;
      images.set(id, jpg ? await pdf.embedJpg(data) : await pdf.embedPng(data));
      if (zip) {
        files[id + ".original"] = original;
        const ext = jpg ? ".jpg" : ".png";
        extensions.set(id, ext);
        files[id + ext] = data;
      }
    }
    return images.get(id)!;
  }
  const d = spec.bleed,
    w = b.widthMm,
    h = b.heightMm,
    sp = spineWidth(b);
  for (const [num, sheet] of sheets(b).entries()) {
    const W = sheet.width + d * 2,
      H = h + d * 2,
      p = pdf.addPage([W * pt, H * pt]);
    p.setTrimBox(d * pt, d * pt, sheet.width * pt, h * pt);
    p.setBleedBox(0, 0, W * pt, H * pt);
    let svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      W +
      'mm" height="' +
      H +
      'mm" viewBox="0 0 ' +
      W +
      " " +
      H +
      '">';
    const rect = (
      x: number,
      y: number,
      a: number,
      c: number,
      color: string,
    ) => {
      p.drawRectangle({
        x: x * pt,
        y: (H - y - c) * pt,
        width: a * pt,
        height: c * pt,
        color: ink(color),
      });
      svg +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        a +
        '" height="' +
        c +
        '" fill="' +
        color +
        '"/>';
    };
    const mask = (id: string, x: number, y: number, a: number, c: number) => {
      p.pushOperators(
        pushGraphicsState(),
        rectangle(x * pt, (H - y - c) * pt, a * pt, c * pt),
        clip(),
        endPath(),
      );
      svg +=
        '<clipPath id="c' +
        id +
        '"><rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        a +
        '" height="' +
        c +
        '"/></clipPath><g clip-path="url(#c' +
        id +
        ')">';
    };
    const end = () => {
      p.pushOperators(popGraphicsState());
      svg += "</g>";
    };
    for (const [j, index] of sheet.ids.entries()) {
      if (index < -1) continue;
      const page =
        index < 0 ? b.back : index === 0 ? b.front : b.pages[index - 1];
      const offset = j * (w + (index === 0 ? sp : 0)),
        left = j === 0 ? 0 : d + offset,
        right = j === sheet.ids.length - 1 ? W : d + w;
      mask("page" + j, left, 0, right - left, H);
      rect(left, 0, right - left, H, page.bg);
      for (const e of visibleItems(b, page)) {
        const x = offset + d + e.x,
          y = d + e.y;
        if (e.kind === "text") {
          const font = await fontFor(e.font, e.bold);
          for (const [k, line] of lines(e).entries()) {
            const size = e.size * pt,
              xx =
                x +
                { left: 0, center: 0.5, right: 1 }[e.align] *
                  (e.w - font.widthOfTextAtSize(line, size) / pt),
              yy = y + e.size * (0.9 + k * e.line);
            p.drawText(line, {
              x: xx * pt,
              y: (H - yy) * pt,
              font,
              size,
              color: ink(e.color),
            });
            svg +=
              '<text x="' +
              xx +
              '" y="' +
              yy +
              '" font-family="' +
              xml(e.font) +
              '" font-weight="' +
              (e.bold ? 700 : 400) +
              '" font-size="' +
              e.size +
              '" fill="' +
              e.color +
              '">' +
              xml(line) +
              "</text>";
          }
        } else if (e.asset) {
          const image = await picture(e.asset),
            g = geometry(e, image),
            angle = (-e.angle * Math.PI) / 180,
            c = Math.cos(angle),
            a = Math.sin(angle),
            fx = e.flipX ? -1 : 1,
            fy = e.flipY ? -1 : 1;
          mask(e.id + j, x, y, e.w, e.h);
          p.pushOperators(
            concatTransformationMatrix(
              c * fx,
              a * fx,
              -a * fy,
              c * fy,
              (x + g.cx) * pt,
              (H - y - g.cy) * pt,
            ),
          );
          p.drawImage(image, {
            x: (-g.w * pt) / 2,
            y: (-g.h * pt) / 2,
            width: g.w * pt,
            height: g.h * pt,
          });
          svg +=
            '<image href="' +
            key(e.asset) +
            (extensions.get(key(e.asset)) ?? "") +
            '" transform="translate(' +
            (x + g.cx) +
            " " +
            (y + g.cy) +
            ") rotate(" +
            e.angle +
            ") scale(" +
            fx +
            " " +
            fy +
            ')" x="' +
            -g.w / 2 +
            '" y="' +
            -g.h / 2 +
            '" width="' +
            g.w +
            '" height="' +
            g.h +
            '"/>';
          end();
        }
      }
      end();
    }
    if (sheet.label === "Wrap cover") {
      rect(d + w, 0, sp, H, b.spine.bg);
      if (printable(b)) {
        const e = b.spine.items[0],
          font = await fontFor(e.font, e.bold),
          x = w + d + sp / 2 - e.size * 0.3,
          y = H / 2 - font.widthOfTextAtSize(e.text, e.size) / 2;
        p.drawText(e.text, {
          x: x * pt,
          y: (H - y) * pt,
          size: e.size * pt,
          rotate: degrees(-90),
          font,
          color: ink(e.color),
        });
        svg +=
          '<text transform="translate(' +
          x +
          " " +
          y +
          ') rotate(90)" font-size="' +
          e.size +
          '" fill="' +
          e.color +
          '">' +
          xml(e.text) +
          "</text>";
      }
    }
    files[String(num + 1).padStart(3, "0") + ".svg"] = new TextEncoder().encode(
      svg + "</svg>",
    );
  }
  return zip ? bundle() : new Uint8Array(await pdf.save());
}
export async function runExport(
  b: Book,
  format: Job["format"],
  id: string = crypto.randomUUID(),
) {
  const job: Job = {
    id,
    project: b.id,
    revision: b.revision ?? "draft",
    created: new Date().toISOString(),
    validation: issues(b),
    format,
    status: format === "CDR" ? "pending integration" : "running",
  };
  await s.repo.put("job", id, job);
  if (format === "CDR") return job;
  try {
    if (job.validation.some((i) => i.level === "Critical"))
      throw Error("Resolve validation errors");
    job.file = new Blob([await build(b, format === "Interchange")], {
      type: format === "PDF" ? "application/pdf" : "application/zip",
    });
    job.status = "ready";
    await s.repo.put("job", id, job);
  } catch (e) {
    job.status = "failed";
    delete job.file;
    job.reason = String(e);
    await s.repo.put("job", id, job);
  }
  return job;
}
