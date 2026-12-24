import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { book, createBook, templates, quote } from "./document";
import { services as s } from "./services";
const b = createBook(templates[0], "Goa");
test("version, trim and demo boundaries", () => {
  for (const change of [
    { version: 3 },
    { heightMm: -1 },
    { scope: "demo" },
    { title: " " },
  ])
    expect(book.safeParse({ ...b, ...change }).success).toBe(false);
  expect(book.parse(JSON.parse(JSON.stringify(b)))).toEqual(b);
  expect(quote(b)).toBe(149900);
});
test("demo reset preserves personal books and snapshots", async () => {
  await s.projects.save(b);
  await s.admin.seed();
  expect(await s.projects.list()).toHaveLength(5);
  await s.cart.add(b);
  await s.cart.add((await s.projects.get("demo-photographer"))!);
  await s.admin.reset();
  expect(await s.projects.list()).toEqual([b]);
  expect(await s.cart.list()).toEqual([b]);
  const draft = await s.orders.draft();
  await s.cart.remove(b.id);
  expect(await s.orders.get(draft.id)).toEqual(draft);
});
test("separate derivatives", async () => {
  const a = await s.assets.save(new Blob(["original"]), new Blob(["small"]));
  expect(await (await s.assets.read(a, "original")).text()).toEqual("original");
  expect(await (await s.assets.read(a, "display")).text()).toEqual("small");
});
test("all bindings and legacy hardcover prices", () => {
  for (const product of s.products) {
    const draft = createBook(templates[1], "Print", product);
    expect(quote(draft)).toBe(product.pricePaise);
  }
  expect(
    quote(
      book.parse({
        ...b,
        version: 1,
        binding: undefined,
        pages: b.pages.map(() => ({ photos: [] })),
      }),
    ),
  ).toBe(149900);
});

