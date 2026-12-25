import "fake-indexeddb/auto";
import { test, expect, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { readFileSync } from "node:fs";
import {
  createBook,
  products,
  templates,
  preset,
  spineWidth,
  quote,
  uid,
  type Photo,
} from "./document";
import { spec, linePrice, shipping, validCount } from "./catalogue";
import {
  adapt,
  topology,
  geometry,
  reorder,
  validatePans,
  story,
  changePages,
} from "./engine";
import { build } from "./export";
import { loadPdf, guide, pt, sheets, correct, inspectPdf } from "./preflight";
import { match, metadata } from "./photos";
import { services as s } from "./services";
import { stages } from "./local";
const make = () => createBook(templates[0], "Test");
test.each(products)(
  "physical structure, guide and production dimensions $id",
  async (f) => {
    const b = createBook(templates[0], "Trail", f),
      t = topology(b);
    expect(t[0].face === undefined).toBe(f.binding !== "Layflat");
    for (const page of t) {
      if (page.face)
        expect(t.find((a) => a.id === page.face)?.face).toBe(page.id);
      if (page.reverse)
        expect(t.find((a) => a.id === page.reverse)?.reverse).toBe(page.id);
    }
    expect(spineWidth(b) > 0).toBe(f.binding !== "Softcover");
    expect(validCount(f, f.min + 1)).toBe(false);
    const guideDoc = await PDFDocument.load(await guide(b)),
      expected = sheets(b);
    expect(guideDoc.getPage(1).getTrimBox().width / pt).toBeCloseTo(
      expected[0].width,
    );
    const pdf = await PDFDocument.load(await build(b));
    expect(pdf.getPageCount()).toBe(expected.length);
    for (const [i, p] of pdf.getPages().entries()) {
      expect(p.getWidth() / pt).toBeCloseTo(expected[i].width + 2 * spec.bleed);
      expect(p.getTrimBox().height / pt).toBeCloseTo(b.heightMm);
    }
  },
);
test("physical crop, order and disconnected panoramas", () => {
  const b = make(),
    left = b.pages[1],
    right = b.pages[2];
  left.items = preset(b, "Panorama", right.id);
  expect(validatePans(b)).toHaveLength(0);
  const frame = left.items[0],
    px = { width: 6000, height: 4000 };
  expect(geometry({ ...frame, zoom: 2 }, px).dpi).toBeCloseTo(
    geometry(frame, px).dpi / 2,
  );
  reorder(b, 2, 4);
  expect(validatePans(b)).toHaveLength(1);
  reorder(b, 4, 2);
  expect(b.pages[2].id).toBe(right.id);
  changePages(b, 1, "add");
  expect(validatePans(b)).toHaveLength(1);
  adapt(
    b,
    products.find((x) => x.heightMm === 210)!,
  );
  expect(frame.w).toBe(600);
});
test("price increments and discount boundaries", () => {
  const b = make();
  changePages(b, 0, "add");
  expect(quote(b)).toBe(161800);
  expect([1, 2, 5, 10].map((q) => linePrice(100, q))).toEqual([
    100, 190, 450, 850,
  ]);
  expect([99899, 99900].map(shipping)).toEqual([9900, 0]);
});
test("seeded arrangements, duplicate exclusion and chronology", () => {
  const b = make(),
    photos: Photo[] = Array.from({ length: 24 }, (_, i) => ({
      asset: { source: "local", id: uid() },
      width: 2100,
      height: 2000,
      name: "image",
      time: i,
    }));
  const generate = (seed: number) =>
    story(b, [...photos, photos[0]], seed).pages.map((p) =>
      p.items.map((e) => [e.x, e.asset]),
    );
  expect(generate(1)).toEqual(generate(1));
  expect(generate(2)).not.toEqual(generate(1));
  expect(generate(1).flat()).toHaveLength(24);
});
test("geographic suggestions use state polygons and absent GPS stays absent", async () => {
  const states = JSON.parse(readFileSync("public/states.json", "utf8"));
  expect(match(states, 19.076, 72.8777)).toBe("Maharashtra");
  expect(match(states, 12.9716, 77.5946)).toBe("Karnataka");
  expect(match(states)).toBeUndefined();
  expect(
    (
      await metadata(
        new Blob([new Uint8Array(readFileSync("public/peak.jpg"))]),
      )
    ).place,
  ).toBeUndefined();
});
test("invalid PDF, encryption marker and safe mixed page correction", async () => {
  await expect(loadPdf(new Uint8Array())).rejects.toThrow();
  const b = make(),
    pdf = await PDFDocument.create();
  pdf.addPage([70, 40]).drawText("A");
  expect(
    (await inspectPdf(await pdf.save(), b)).some((e) =>
      e.message.includes("Expected"),
    ),
  ).toBe(true);
  for (let n = 1; n < sheets(b).length; n++)
    pdf.addPage([150, 150]).drawText("B");
  const data = await pdf.save();
  expect(
    (await inspectPdf(data, b)).some((i) => i.message.includes("Mixed")),
  ).toBe(true);
  const fixed = await correct(data, b, 3, true);
  expect((await inspectPdf(fixed, b)).some((i) => i.level === "Critical")).toBe(
    false,
  );
  pdf.context.trailerInfo.Encrypt = pdf.context.register(
    pdf.context.obj({ Filter: "Standard" }),
  );
  await expect(loadPdf(await pdf.save())).rejects.toThrow();
});
test("payment retries, approval invalidation, cancellation, refund and token limits", async () => {
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) =>
      key === "yc:office" ? "open" : JSON.stringify({ id: "owner" }),
  });
  const b = make();
  b.locations = ["Goa", "Punjab"];
  const approved = await s.approve(b);
  await s.cart.add(approved);
  b.title = "Revised";
  await s.projects.save(b);
  expect(await s.cart.list()).toHaveLength(0);
  expect((await s.repo.read("approval", approved.revision!))?.title).toBe(
    "Test",
  );
  const customer = {
    name: "Fake",
    email: "",
    phone: "",
    address: "",
    billing: "",
    delivery: "",
    method: "mock",
  };
  for (const result of ["failure", "cancel"] as const)
    await expect(
      s.payment.confirm("order", [approved], customer, result),
    ).rejects.toThrow();
  expect(await s.repo.list("purchase")).toHaveLength(0);
  for (let i = 0; i < 2; i++)
    await s.payment.confirm("order", [approved], customer, "success");
  expect(await s.repo.list("shelf")).toHaveLength(1);
  for (const step of stages.slice(1, 8)) await s.transition("order", step);
  await s.transition("order", "Dispatched");
  expect((await s.repo.read("passport", "owner"))![0].stickers).toHaveLength(2);
  await s.transition("order", "Refunded");
  expect((await s.repo.read("passport", "owner"))![0].stickers).toHaveLength(0);
  await s.payment.confirm("cancel", [await s.approve(b)], customer, "success");
  await s.transition("cancel", "Cancelled");
  const token = await s.collaboration.issue(b, 1);
  await s.collaboration.submit(
    token.id,
    {
      name: "Demo",
      width: 500,
      height: 100,
      asset: { source: "sample", name: "peak" },
    },
    "Friend",
  );
  expect(await s.collaboration.info(token.id)).toBeNull();
  expect(
    await s.collaboration.info((await s.collaboration.issue(b, 1, -1)).id),
  ).toBeNull();
  vi.unstubAllGlobals();
});
test("GPS fixture is matched before derivatives and survives a PDF JPEG resource", async () => {
  const body = Buffer.alloc(128);
  body.write("II");
  body.writeUInt16LE(42, 2);
  body.writeUInt32LE(8, 4);
  function entry(
    at: number,
    tag: number,
    type: number,
    count: number,
    value: number,
  ) {
    body.writeUInt16LE(tag, at);
    body.writeUInt16LE(type, at + 2);
    body.writeUInt32LE(count, at + 4);
    body.writeUInt32LE(value, at + 8);
  }
  body.writeUInt16LE(1, 8);
  entry(10, 0x8825, 4, 1, 26);
  body.writeUInt16LE(4, 26);
  entry(28, 1, 2, 2, 78);
  entry(40, 2, 5, 3, 80);
  entry(52, 3, 2, 2, 69);
  entry(64, 4, 5, 3, 104);
  [19, 4, 30, 72, 52, 40].forEach((value, i) => {
    body.writeUInt32LE(value, 80 + 8 * i);
    body.writeUInt32LE(1, 84 + 8 * i);
  });
  const original = readFileSync("public/peak.jpg");
  const jpeg = new Uint8Array(
    Buffer.concat([
      Buffer.from([255, 216, 255, 225, 0, 136]),
      Buffer.from("Exif\0\0"),
      body,
      original.subarray(2),
    ]),
  );
  vi.stubGlobal("fetch", async () => ({
    json: async () => JSON.parse(readFileSync("public/states.json", "utf8")),
  }));
  try {
    expect((await metadata(jpeg)).place).toBe("Maharashtra");
    const doc = await PDFDocument.create();
    doc.addPage().drawImage(await doc.embedJpg(jpeg));
    expect(
      await (await import("./preflight")).embeddedLocations(await doc.save()),
    ).toEqual(["Maharashtra"]);
  } finally {
    vi.unstubAllGlobals();
  }
});
test("continuous full-bleed panorama splits at trim and preserves a single crop", async () => {
  const b = make(),
    left = b.pages[1],
    right = b.pages[2];
  left.items = preset(b, "Panorama", right.id);
  right.items = [];
  const photo = await s.assets.save(
    new Blob([new Uint8Array(readFileSync("public/peak.jpg"))]),
    new Blob(),
  );
  const e = left.items[0];
  e.asset = photo;
  e.zoom = 1.5;
  e.dx = 0.25;
  e.angle = 90;
  e.flipX = true;
  const { visibleItems } = await import("./engine");
  expect(visibleItems(b, right)[0].x).toBeCloseTo(e.x - b.widthMm);
  const { unzipSync, strFromU8 } = await import("fflate");
  const archive = unzipSync(await build(b, true));
  const positions = ["003.svg", "004.svg"].map((name) => {
    const svg = strFromU8(archive[name]);
    expect(svg).toContain("rotate(90) scale(-1 1)");
    return Number(svg.match(/translate\(([-.0-9]+)/)?.[1]);
  });
  expect(positions[0] - positions[1]).toBeCloseTo(b.widthMm);
  expect(archive["manifest.json"]).toBeDefined();
  expect(archive["project.json"]).toBeDefined();
});
test("oversized files are rejected before decoding", async () => {
  const { processPhoto } = await import("./photos");
  await expect(
    processPhoto({ size: spec.maxPhoto + 1 } as File),
  ).rejects.toThrow(/40 MB/);
  await expect(
    loadPdf({ length: spec.maxPdf + 1 } as Uint8Array),
  ).rejects.toThrow(/100 MB/);
});
