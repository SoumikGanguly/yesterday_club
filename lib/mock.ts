import { session, repo } from "./local";
import { goods, type Line } from "./world";
import { openDB, type DBSchema } from "idb";
import {
  book,
  createBook,
  templates,
  products,
  quote,
  type Book,
  type Asset,
} from "./document";
import type { Order, Services } from "./contracts";
interface LocalDB extends DBSchema {
  books: { key: string; value: Book };
  cart: { key: string; value: Book | Line };
  orders: { key: string; value: Order };
  contributions: { key: [string, string]; value: Asset };
  original: { key: string; value: Blob };
  display: { key: string; value: Blob };
}
function connect() {
  return openDB<LocalDB>("yesterday-club", 1, {
    upgrade(db, _old, _next, tx) {
      for (const name of [
        "books",
        "cart",
        "orders",
        "contributions",
        "original",
        "display",
      ] as const)
        db.createObjectStore(name);
      for (const t of templates) {
        const b = createBook(t, t.title, products[0], true);
        void tx.objectStore("books").put(b, b.id);
      }
    },
  });
}
let connection: ReturnType<typeof connect> | undefined;
const db = () => (connection ??= connect());
async function list(store: "books" | "cart") {
  const raw = await (await db()).getAll(store);
  const rows = [];
  for (const b of raw) {
    if (store === "cart" && !("work" in b) && b.revision) {
      const claim = await repo.read("claim", b.revision);
      if (claim && claim !== session()?.id) continue;
    }
    rows.push(b);
  }
  return rows
    .filter(
      (b): b is Book =>
        !("work" in b) &&
        (store !== "cart" || !b.owner || b.owner === session()?.id),
    )
    .map((b) => book.parse(b))
    .sort((a, b) => b.year - a.year);
}
async function save(store: "books" | "cart", b: Book) {
  await (await db()).put(store, book.parse(b), b.id);
}
const projects: Services["projects"] = {
  list: () => list("books"),
  save: (b) => save("books", b),
  async get(id) {
    return book.optional().parse(await (await db()).get("books", id));
  },
};
const assets: Services["assets"] = {
  async save(original, display) {
    const id = crypto.randomUUID(),
      tx = (await db()).transaction(["original", "display"], "readwrite");
    await Promise.all([
      tx.objectStore("original").put(original, id),
      tx.objectStore("display").put(display, id),
      tx.done,
    ]);
    return { source: "local", id };
  },
  async read(a, size) {
    if (a.source === "sample") {
      const r = await fetch("/" + a.name + ".jpg");
      if (!r.ok) throw Error("Missing sample");
      return r.blob();
    }
    const file = await (await db()).get(size, a.id);
    if (!file) throw Error("Missing local image");
    return file;
  },
};
import { track } from "./campaign";
export const mock: Services = {
  analytics: { track },
  assisted: {
    save: (brief) => sessionStorage.setItem("yc:brief", brief),
    read: () => {
      try {
        return sessionStorage.getItem("yc:brief") ?? "";
      } catch {
        return "";
      }
    },
  },
  products,
  templates,
  price: quote,
  projects,
  assets,
  auth: { current: () => ({ name: "Guest", mode: "guest" }) },
  location: { country: () => "IN" },
  admin: {
    async seed() {
      await Promise.all(
        templates.map((t) =>
          projects.save(createBook(t, t.title, products[0], true)),
        ),
      );
    },
    async reset() {
      const tx = (await db()).transaction(["books", "cart"], "readwrite");
      for (const name of ["books", "cart"] as const)
        await tx
          .objectStore(name)
          .delete(IDBKeyRange.bound("demo-", "demo-\uffff"));
      await tx.done;
    },
  },
  bookshelf: { list: projects.list },
  passport: {
    async stamps() {
      return [...new Set((await projects.list()).map((b) => b.year))];
    },
  },
  collaboration: {
    async submit(token, a) {
      await (await db()).put("contributions", a, [token, crypto.randomUUID()]);
    },
    async list(token) {
      return (await db()).getAll(
        "contributions",
        IDBKeyRange.bound([token, ""], [token, "\uffff"]),
      );
    },
  },
  cart: {
    list: () => list("cart"),
    async bag() {
      return [
        ...(await list("cart")),
        ...(await (await db()).getAll("cart")).filter(
          (v): v is Line =>
            "work" in v &&
            (v.kind !== "shop" || goods.some((g) => g.id === v.work)),
        ),
      ];
    },
    async addLine(line) {
      await (await db()).put("cart", line, line.id);
    },
    add: (b) => save("cart", b),
    async remove(id) {
      await (await db()).delete("cart", id);
    },
  },
  orders: {
    async draft() {
      const books = await list("cart");
      if (!books.length) throw Error("Empty bag");
      const order: Order = {
        books,
        id: crypto.randomUUID(),
        status: "local-draft",
        totalPaise: books.reduce((total, b) => total + quote(b), 0),
      };
      await (await db()).put("orders", order, order.id);
      return order;
    },
    async get(id) {
      return (await db()).get("orders", id);
    },
  },
  pdf: {
    async inspect(file, canvas) {
      return (await import("./pdf")).inspect(file, canvas);
    },
    async proof(b) {
      return (await import("./pdf")).proof(b);
    },
  },
};
