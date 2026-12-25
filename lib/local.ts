import {
  campaign,
  works,
  goods,
  allocate,
  earnings,
  type Line,
  type Work,
  type Ledger,
} from "./world";
import { book as schema } from "./document";
import { openDB } from "idb";
import {
  quote,
  uid,
  type Book,
  type Photo,
  type Issue,
  type Asset,
} from "./document";
import { linePrice, shipping, spec } from "./catalogue";
import { issues } from "./engine";
export type Member = { id: string; name: string; email: string; phone: string };
type Credentials = Member & { salt: string; digest: string };
export type PublicProfile = {
  displayName: string;
  bio: string;
  avatar?: string;
};
export type Enquiry = Member & {
  ref: string;
  notes: string;
  type: string;
  status: string;
  created: string;
};
export type Invite = {
  id: string;
  project: string;
  owner: string;
  title: string;
  created: number;
  expires: number;
  revoked: boolean;
  limit: number;
  permission: "upload";
  count: number;
};
export type Contribution = {
  id: string;
  project: string;
  token: string;
  photo: Photo;
  name: string;
  date: string;
  status: "pending" | "accepted" | "hidden" | "removed";
};
export type Job = {
  id: string;
  project: string;
  revision: string;
  format: "PDF" | "Interchange" | "CDR";
  created: string;
  status: "pending integration" | "running" | "failed" | "ready";
  reason?: string;
  validation: Issue[];
  file?: Blob;
};
export const stages = [
  "Payment received",
  "Awaiting production review",
  "Approved for production",
  "Printing",
  "Binding",
  "Quality control",
  "Packed",
  "Dispatched",
  "Delivered",
  "Cancelled",
  "Refunded",
] as const;
export type Status = (typeof stages)[number];
export type Customer = {
  region?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  billing: string;
  delivery: string;
  method: string;
};
export type Purchase = {
  id: string;
  member: string;
  books: Book[];
  lines?: import("./world").Line[];
  customer: Customer;
  totalPaise: number;
  status: Status;
  history: { status: Status; date: string }[];
};
export type ShelfItem = {
  id: string;
  order: string;
  member: string;
  book: Book;
  visibility: "private" | "public";
  eligibility: "pending" | "eligible" | "revoked";
  publication?: {
    creator: string;
    edition: string;
    distribution: Record<string, number>;
  };
};
export type StickerArt = {
  destination: string;
  artist: string;
  image?: string;
};
export type Volume = {
  number: number;
  pages: number;
  complete: boolean;
  stickers: {
    destination: string;
    revision: string;
    dates: string;
    page: number;
  }[];
};
type Data = import("./world").Records & {
  account: Credentials;
  invite: Invite;
  contribution: Contribution;
  brief: Enquiry;
  approval: Book;
  job: Job;
  purchase: Purchase;
  shelf: ShelfItem;
  passport: Volume[];
  art: StickerArt;
  version: Book;
  pending: File;
  manual: Book;
  legacy: Asset;
  thumb: Blob;
};
const connect = () =>
  openDB("yc-workshop", 1, {
    upgrade(db) {
      db.createObjectStore("data");
    },
  });
let handle: ReturnType<typeof connect> | undefined;
export const db = () => (handle ??= connect());
type Kind = keyof Data;
const range = (k: Kind) => IDBKeyRange.bound(k + ":", k + ":\uffff");
export const repo = {
  async read<K extends Kind>(k: K, id: string): Promise<Data[K] | undefined> {
    return (await db()).get("data", k + ":" + id);
  },
  async list<K extends Kind>(k: K): Promise<Data[K][]> {
    return (await db()).getAll("data", range(k));
  },
  async put<K extends Kind>(k: K, id: string, data: Data[K]) {
    await (await db()).put("data", data, k + ":" + id);
  },
  async remove(k: Kind, id: string) {
    await (await db()).delete("data", k + ":" + id);
  },
};
export function session(): Member | undefined {
  if (typeof sessionStorage === "undefined") return;
  const raw = sessionStorage.getItem("yc:member");
  return raw ? JSON.parse(raw) : undefined;
}
async function hash(password: string, salt: string) {
  const enc = new TextEncoder(),
    base = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: enc.encode(salt),
      iterations: 600000,
    },
    base,
    256,
  );
  return Array.from(new Uint8Array(bytes)).join("-");
}
export const auth = {
  current: session,
  logout() {
    sessionStorage.removeItem("yc:member");
    sessionStorage.removeItem("yc:office");
  },
  async enter(
    mode: "sign in" | "sign up" | "recover",
    data: Omit<Member, "id">,
    password: string,
  ) {
    const email = data.email.trim().toLowerCase(),
      old = await repo.read("account", email);
    if (password.length < 8 || !/^\S+@\S+\.\S+$/.test(email))
      throw Error(
        "Check your email and use at least eight password characters.",
      );
    if (old && mode === "sign up")
      throw Error("This account exists. Sign in to continue.");
    if (!old && mode !== "sign up")
      throw Error("No local member found. Sign up first.");
    if (
      old &&
      mode === "sign in" &&
      (await hash(password, old.salt)) !== old.digest
    )
      throw Error("Check your password.");
    const member: Member = old
      ? { name: old.name, id: old.id, email, phone: old.phone }
      : { ...data, email, id: uid() };
    if (mode !== "sign in") {
      const salt = uid(),
        digest = await hash(password, salt);
      const store = await db();
      if (old) await repo.put("account", email, { ...member, salt, digest });
      else {
        await store.add(
          "data",
          { ...member, salt, digest },
          "account:" + email,
        );
        await repo.put("passport", member.id, volumes([]));
      }
    }
    sessionStorage.setItem("yc:member", JSON.stringify(member));
    return member;
  },
};
export const collaboration = {
  async issue(b: Book, limit = 50, days = 7) {
    const owner = session()?.id;
    if (!owner || (b.owner && owner !== b.owner))
      throw Error("Sign in as the owner.");
    const invite: Invite = {
      id: uid(),
      project: b.id,
      owner,
      title: b.title,
      created: Date.now(),
      expires: Date.now() + days * 86400000,
      revoked: false,
      permission: "upload",
      limit,
      count: 0,
    };
    await repo.put("invite", invite.id, invite);
    return invite;
  },
  async revoke(id: string) {
    const i = await repo.read("invite", id);
    if (i && session()?.id === i.owner)
      await repo.put("invite", id, { ...i, revoked: true });
  },
  async info(id: string) {
    const i = await repo.read("invite", id);
    return i && !i.revoked && i.expires > Date.now() && i.count < i.limit
      ? { title: i.title, remaining: i.limit - i.count }
      : null;
  },
  async submit(token: string, photo: Photo, name: string) {
    const tx = (await db()).transaction("data", "readwrite"),
      i: Invite = await tx.store.get("invite:" + token);
    if (!i || i.revoked || i.expires <= Date.now() || i.count >= i.limit)
      throw Error("Invitation expired, revoked or full.");
    const c: Contribution = {
      id: uid(),
      token,
      project: i.project,
      photo,
      name: name.trim() || "Anonymous",
      date: new Date().toISOString(),
      status: "pending",
    };
    await tx.store.add(c, "contribution:" + c.id);
    await tx.store.put({ ...i, count: i.count + 1 }, "invite:" + token);
    await tx.done;
  },
};
export type Bag = (Book | Line)[];
export const subtotal = (books: Bag) =>
  books.reduce(
    (sum, b) =>
      sum + ("work" in b ? b.price * b.qty : linePrice(quote(b), b.qty ?? 1)),
    0,
  );
export const total = (books: Bag) =>
  subtotal(books) + shipping(subtotal(books));
export function volumes(items: ShelfItem[]): Volume[] {
  const entries = items
    .filter((x) => x.eligibility === "eligible")
    .flatMap((x) =>
      [...new Set(x.book.locations)].map((destination) => ({
        destination,
        revision: x.book.revision!,
        dates: x.book.dates,
      })),
    );
  const capacity = spec.passportPages * spec.stickersPerPage;
  return Array.from(
    { length: Math.max(1, Math.ceil(entries.length / capacity)) },
    (_, i) => {
      const stickers = entries
        .slice(i * capacity, i * capacity + capacity)
        .map((e, j) => ({
          ...e,
          page: 1 + Math.floor(j / spec.stickersPerPage),
        }));
      return {
        number: i + 1,
        pages: spec.passportPages,
        complete: stickers.length === capacity,
        stickers,
      };
    },
  );
}
export interface PaymentAdapter {
  confirm: (
    id: string,
    books: Bag,
    customer: Customer,
    result: "success" | "cancel" | "failure",
  ) => Promise<Purchase>;
}
export const payment: PaymentAdapter = {
  async confirm(id, bag, customer, result) {
    const books = bag.filter((x): x is Book => !("work" in x)),
      lines = bag.filter((x): x is Line => "work" in x).map((x) => ({ ...x }));
    const member = session()?.id;
    if (!member || !bag.length) throw Error("Sign in with a non-empty bag.");
    if (result !== "success")
      throw Error(
        result === "cancel"
          ? "Payment cancelled. Your bag is saved."
          : "Simulated payment failed. Try again.",
      );
    const tx = (await db()).transaction("data", "readwrite"),
      s = tx.store;
    const existing: Purchase | undefined = await s.get("purchase:" + id);
    if (existing) {
      if (existing.member !== member) throw Error("Wrong member");
      return existing;
    }
    for (const b of books) {
      const approved = await s.get("approval:" + b.revision);
      if (
        !approved ||
        ((await s.get("claim:" + b.revision)) ?? member) !== member ||
        (approved.owner && approved.owner !== member) ||
        JSON.stringify({ ...b, qty: undefined }) !==
          JSON.stringify({ ...approved, qty: undefined }) ||
        !Number.isInteger(b.qty ?? 1) ||
        (b.qty ?? 1) < 1
      )
        throw Error("Reapprove this edition before checkout.");
      const used = await s.get("paid:" + b.revision);
      if (used) throw Error("This revision was already paid for.");
    }
    const config = (await s.get("config:site")) ?? campaign;
    const ledger: Ledger[] = [],
      inventory = new Map<string, number>();
    for (const l of lines) {
      const w: Work =
        (await s.get("work:" + l.work)) ??
        [...works, ...goods].find((x) => x.id === l.work);
      const v = w?.variants.find((x) => x.name === l.variant);
      if (
        !w ||
        !v ||
        w.proof !== "Published" ||
        w.revision !== l.revision ||
        v.price !== l.price ||
        w.owner !== l.creator ||
        w.kind !== l.kind ||
        l.id !== w.id + "-" + w.variants.indexOf(v) ||
        (w.owner &&
          !w.owner.startsWith("yc-") &&
          !(await s.get("profile:" + w.owner)))
      )
        throw Error("This edition changed. Remove it and choose it again.");
      l.image = w.image;
      l.previews = w.previews;
      l.title = w.title;
      const used = inventory.get(w.id) ?? (await s.get("stock:" + w.id)) ?? 0;
      l.numbers = allocate(w, used, l.qty);
      inventory.set(w.id, used + l.qty);
      if (l.creator) {
        const x = earnings(l.price, v.cost, config.commission);
        if (x.net < 0) throw Error("Edition pricing needs review");
        ledger.push({
          id: id + "-" + l.id,
          order: id,
          creator: l.creator,
          collector: member,
          line: l,
          date: new Date().toISOString(),
          region: customer.region || "",
          fulfilment: stages[0],
          status: "Pending",
          gross: x.gross * l.qty,
          fees: x.fees * l.qty,
          commission: x.commission * l.qty,
          production: x.production * l.qty,
          net: x.net * l.qty,
          adjustment: 0,
        });
      }
    }
    for (const [key, value] of inventory) await s.put(value, "stock:" + key);
    for (const row of ledger) await s.add(row, "ledger:" + row.id);
    const status = stages[0],
      order: Purchase = {
        id,
        member,
        customer,
        status,
        books,
        lines,
        totalPaise: total(bag),
        history: [{ status, date: new Date().toISOString() }],
      };
    await s.add(order, "purchase:" + id);
    for (const b of books) {
      const entry: ShelfItem = {
        id: b.revision!,
        order: id,
        member,
        book: b,
        visibility: "private",
        eligibility: "pending",
      };
      await s.add(entry, "shelf:" + entry.id);
      await s.add(id, "paid:" + entry.id);
      await s.put(member, "claim:" + entry.id);
    }
    await tx.done;
    return order;
  },
};
export async function transition(id: string, status: Status) {
  if (sessionStorage.getItem("yc:office") !== "open")
    throw Error("Administrator session required.");
  const tx = (await db()).transaction("data", "readwrite"),
    s = tx.store,
    o: Purchase = await s.get("purchase:" + id);
  if (o.status === status) return;
  if (
    ["Cancelled", "Refunded"].includes(o.status) ||
    (!["Cancelled", "Refunded"].includes(status) &&
      stages.indexOf(status) !== stages.indexOf(o.status) + 1)
  )
    throw Error("Invalid transition");
  o.status = status;
  o.history.push({ status, date: new Date().toISOString() });
  await s.put(o, "purchase:" + id);
  const items: ShelfItem[] = (await s.getAll(range("shelf"))).filter(
    (x: ShelfItem) => x.member === o.member,
  );
  for (const x of items.filter((x) => x.order === id)) {
    x.eligibility = ["Cancelled", "Refunded"].includes(status)
      ? "revoked"
      : ["Dispatched", "Delivered"].includes(status)
        ? "eligible"
        : "pending";
    await s.put(x, "shelf:" + x.id);
    for (const destination of x.book.locations)
      if (!(await s.get("art:" + destination)))
        await s.put(
          { destination, artist: "Yesterday Club · provisional" },
          "art:" + destination,
        );
  }
  for (const l of o.lines ?? []) {
    const row: Ledger = await s.get("ledger:" + o.id + "-" + l.id);
    if (["Refunded", "Cancelled"].includes(status))
      await s.delete("publicShelf:" + o.id + "-" + l.id);
    if (!row) continue;
    row.fulfilment = status;
    if (["Cancelled", "Refunded"].includes(status)) {
      row.adjustment = -row.net;
      row.status = "Reversed";
    } else if (status === "Dispatched") row.status = "Eligible";
    await s.put(row, "ledger:" + row.id);
  }
  for (const item of items)
    if (item.eligibility === "revoked")
      await s.delete("publicShelf:" + item.id);
  await s.put(volumes(items), "passport:" + o.member);
  await tx.done;
}
export async function approve(book: Book) {
  if (
    issues(book).some((i) => i.level === "Critical") ||
    (book.manual && !book.manual.confirmed)
  )
    throw Error("Resolve critical issues first.");
  const b = schema.parse({ ...book, revision: uid() });
  delete b.qty;
  await (await db()).add("data", b, "approval:" + b.revision);
  return b;
}
