import "fake-indexeddb/auto";
import { test, expect, vi, beforeEach } from "vitest";
import {
  archive,
  publishProfile,
  finance,
  save,
  available,
  storeWork,
  officeUpdate,
} from "./club";
import { session, repo, payment, stages, transition, total } from "./local";
import {
  handle,
  allocate,
  compatible,
  makeLine,
  works,
  artists,
  goods,
  earnings,
  campaign,
} from "./world";
import {
  book,
  createBook,
  createZine,
  quote,
  templates,
  uid,
  zineFormats,
} from "./document";
import { services } from "./services";
let id = "";
beforeEach(() => {
  id = uid();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => (k === "yc:member" ? JSON.stringify({ id }) : null),
  });
});
test("normalization, route precedence, aliases and profile revisions", async () => {
  for (const s of [
    "a",
    "admin",
    "DISCOVER",
    "bad_name",
    "a--b",
    "photobooks",
    "yesterdayclub",
    "order",
    "club",
  ])
    expect(handle.safeParse(s).success).toBe(false);
  const a = await archive();
  expect(await available("Stawb", id)).toBe(false);
  await publishProfile(a, { ...a.draft, name: "Example", username: "My-Own" });
  expect(await available("my-own", "other")).toBe(false);
  const first = await repo.read("profile", id);
  await publishProfile(a, { ...a.draft, username: "Another" });
  expect(await repo.read("alias", "my-own")).toBe(id);
  expect((await repo.read("profile", id))?.revision).not.toBe(first?.revision);
  a.draft.name = "Private edit";
  await save(a);
  expect((await repo.read("profile", id))?.name).toBe("Example");
});
test("archive, projects, creator and admin operations check owner", async () => {
  const a = await archive(),
    b = createBook(templates[0], "Private");
  await services.projects.save(b);
  await expect(storeWork({ ...works[0], owner: id })).rejects.toThrow();
  id = uid();
  expect(await services.projects.get(b.id)).toBeUndefined();
  await expect(services.projects.save(b)).rejects.toThrow();
  await expect(save(a)).rejects.toThrow();
  await expect(officeUpdate("config", "site", campaign)).rejects.toThrow();
});
test("DPI, editions and prices", () => {
  expect(compatible({ width: 1210, height: 800 }, 6)).toBe(true);
  expect(compatible({ width: 1210, height: 800 }, 10)).toBe(false);
  expect(allocate({ ...works[0], limit: 4 }, 2, 2)).toEqual([3, 4]);
  expect(() => allocate({ ...works[0], limit: 4 }, 2, 3)).toThrow();
  expect(earnings(100000, 60000, 12).net).toBe(22500);
});
test("mixed receipt, duplicate callback, ledger dispatch and reversal", async () => {
  const b = await services.approve(createBook(templates[0], "Mixed"));
  const lines = [works[0], works[1], goods[0]].map((w) =>
    makeLine(w, w.variants[0], 1, artists),
  );
  const cart = [b, ...lines],
    customer = {
      name: "Test",
      address: "",
      billing: "",
      method: "",
      phone: "",
      delivery: "",
      email: "",
      region: "Goa",
    };
  const order = uid(),
    pay = () => payment.confirm(order, cart, customer, "success");
  expect((await pay()).totalPaise).toBe(total(cart));
  expect((await pay()).lines).toHaveLength(3);
  expect(await finance()).toHaveLength(0);
  await expect(transition(order, stages[1])).rejects.toThrow("Administrator");
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) =>
      k === "yc:office" ? "open" : JSON.stringify({ id }),
  });
  for (const step of stages.slice(1, 8)) await transition(order, step);
  id = works[0].owner;
  expect(session()?.id).toBe(id);
  const rows = await finance();
  expect(rows).toHaveLength(2);
  expect(rows[0].status).toBe("Eligible");
  await transition(order, "Refunded");
  const r = (await finance())[0];
  expect(r.net + r.adjustment).toBe(0);
});
test("zines follow catalogue constraints and retain the publication type", async () => {
  const z = createZine(templates[2]);
  expect(z.binding).toBe("Softcover");
  expect(quote(z)).toBe(69900);
  expect(z.pages).toHaveLength(zineFormats[0].min);
  await services.projects.save(z);
  expect((await services.projects.get(z.id))?.publicationType).toBe("zine");
  expect(book.parse(await services.approve(z)).publicationType).toBe("zine");
  expect(goods.map((x) => x.id)).toEqual([
    "stock-0",
    "stock-1",
    "stock-2",
    "stock-3",
  ]);
});
