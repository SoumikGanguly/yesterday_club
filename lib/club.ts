import { session, repo, db } from "./local";
import {
  artists,
  campaign,
  goods,
  works,
  profile,
  handle,
  samples,
  earnings,
  slug,
  type Profile,
  type Work,
  type Entry,
  type Archive,
  type Ticket,
} from "./world";
import { key, uid, type Photo } from "./document";
export function requireMember(id?: string) {
  const m = session();
  if (!m || (id && m.id !== id)) throw Error("Sign in as the owner.");
  return m;
}
export function admin() {
  if (sessionStorage.getItem("yc:office") !== "open")
    throw Error("Open the mock office first.");
}
export async function archive(): Promise<Archive> {
  const { id } = requireMember();
  return (
    (await repo.read("archive", id)) ?? {
      version: 1,
      id,
      creator: false,
      draft: profile(id),
      aliases: [],
      saved: [],
      entries: [],
      shelf: [],
      labels: {},
      featured: "",
      placements: {},
    }
  );
}
export async function save(a: Archive) {
  requireMember(a.id);
  await repo.put("archive", a.id, a);
}
export async function catalog() {
  const people = [...artists, ...(await repo.list("profile"))];
  const config = { ...campaign, ...(await repo.read("config", "site")) };
  const all = [...works, ...goods, ...(await repo.list("work"))];
  const live = all.filter(
    (w) =>
      w.proof === "Published" &&
      (!w.owner || people.some((p) => p.id === w.owner && p.creator)),
  );
  const entries = [...samples, ...(await repo.list("entry"))].filter((e) =>
    people.some((p) => p.id === e.owner),
  );
  const counts: Record<string, number> = {};
  const allowed = new Set(people.filter((p) => p.stats).map((p) => p.id));
  if (allowed.size)
    for (const x of await repo.list("ledger"))
      if (allowed.has(x.creator) && !["Reversed", "Pending"].includes(x.status))
        counts[x.creator] = (counts[x.creator] || 0) + x.line.qty;
  return { people, live, entries, config, counts };
}
export type Catalog = Awaited<ReturnType<typeof catalog>>;
export async function available(name: string, id: string) {
  const username = handle.parse(name);
  const claimed = await repo.read("alias", username);
  return (
    (!claimed || claimed === id) &&
    !artists.some((a) => a.username === username)
  );
}
export async function publishProfile(a: Archive, p: Profile) {
  requireMember(a.id);
  if (
    p.id !== a.id ||
    !p.name.trim() ||
    (p.creator && !(await archive()).creator)
  )
    throw Error("Check your display name and creator access.");
  const username = handle.parse(p.username);
  if (!(await available(username, a.id)))
    throw Error("Username already taken.");
  const tx = (await db()).transaction("data", "readwrite"),
    s = tx.store,
    claimed = await s.get("alias:" + username);
  if (claimed && claimed !== a.id) throw Error("Username already taken.");
  a.draft = { ...p, username, revision: uid() };
  a.aliases = Array.from(new Set([...a.aliases, username]));
  await s.put(a.id, "alias:" + username);
  await s.put(a.draft, "profile:" + a.id);
  await s.put(a, "archive:" + a.id);
  await tx.done;
}
export async function setEntry(e: Entry, visible: boolean) {
  requireMember(e.owner);
  const a = await archive();
  if (
    !a.entries.some((v) => v.id === e.id) ||
    (e.kind === "gallery" && !a.creator)
  )
    throw Error("Private entry");
  if (!visible) return repo.remove("entry", e.id);
  if (!e.title.trim() || !(await repo.read("profile", a.id)))
    throw Error("Add a title and publish a profile in Settings first.");
  const { id, kind, owner, title, subtitle, image, blocks, date, end, places } =
    e;
  await repo.put("entry", id, {
    id,
    kind,
    owner,
    title,
    subtitle,
    image: blocks.some((b) => b.hidden && b.image === image) ? "" : image,
    blocks: blocks
      .filter((b) => !b.hidden)
      .map(({ id, kind, text, image }) => ({ id, kind, text, image })),
    date,
    end,
    places,
    trip: "",
    book: "",
    slug: e.slug,
    published: new Date().toISOString(),
  });
}
export async function derivative(p: Photo | import("./document").Asset) {
  const b = await repo.read("thumb", key("asset" in p ? p.asset : p));
  if (!b)
    return dataURL(
      await (await import("./photos")).source("asset" in p ? p.asset : p),
    );
  return await dataURL(b);
}
export function dataURL(b: Blob) {
  return new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = no;
    r.readAsDataURL(b);
  });
}
export async function capture(file: File) {
  const { processPhoto, source } = await import("./photos");
  const photo = await processPhoto(file);
  return { photo, image: await dataURL(await source(photo.asset)) };
}
export async function ticket(type: string, subject: string, message: string) {
  const item: Ticket = {
    id: uid(),
    type,
    subject,
    message,
    status: "New",
    notes: "",
  };
  await repo.put(
    "ticket",
    type === "Newsletter" ? type + subject.toLowerCase() : item.id,
    item,
  );
}
export async function myWorks() {
  const a = await archive();
  if (!a.creator) throw Error("Activate creator mode");
  return (await repo.list("work")).filter((w) => w.owner === a.id);
}
export async function storeWork(
  w: Work,
  source?: { photo?: Photo; revision?: string },
) {
  const a = await archive();
  const prior = await repo.read("work", w.id);
  if (
    !a.creator ||
    a.id !== w.owner ||
    (prior && prior.owner !== a.id) ||
    !w.title.trim() ||
    !w.variants.length
  )
    throw Error("Check creator, title and formats.");
  const { config } = await catalog();
  if (
    w.variants.some(
      (v) =>
        !Number.isSafeInteger(v.price) ||
        earnings(v.price, v.cost, config.commission).net < 0,
    )
  )
    throw Error("Raise the price to cover costs.");
  if (prior) {
    const transitions: Record<string, string[]> = {
      "Proof requested": ["Awaiting creator approval"],
      "Awaiting creator approval": ["Approved"],
      Approved: ["Published"],
      Published: ["Paused"],
      Paused: ["Published"],
    };
    if (
      !transitions[prior.proof]?.includes(w.proof) ||
      JSON.stringify({ ...w, proof: prior.proof }) !== JSON.stringify(prior)
    )
      throw Error("Create a new revision for changes.");
  } else if (w.kind === "books" && w.proof !== "Proof requested")
    throw Error("Request a proof first.");
  if (w.kind === "books") {
    const b = await repo.read("approval", w.revision);
    if (
      !b ||
      (b.owner !== a.id && (await repo.read("claim", w.revision)) !== a.id)
    )
      throw Error("Approve your own book first.");
    if (
      w.proof === "Published" &&
      !["Approved", "Paused"].includes(prior?.proof ?? "")
    )
      throw Error("Approve your proof first.");
  }
  if (!w.slug) w.slug = (slug(w.title) || "edition") + "-" + w.id.slice(0, 6);
  if (!prior && w.kind === "prints") {
    const { prints, compatible } = await import("./world");
    const photo = source?.photo;
    if (
      !photo ||
      w.variants.some(
        (v) =>
          !prints.some(
            ([name, cost, inches]) =>
              name === v.name && v.cost === cost && compatible(photo, inches),
          ),
      )
    )
      throw Error("Invalid artwork format.");
  }
  if (source) await repo.put("source", w.revision, { owner: a.id, ...source });
  if (w.proof === "Published" && prior?.proof !== "Paused")
    await repo.put("workVersion", w.id + "-" + w.revision, w);
  await repo.put("work", w.id, w);
}
export async function finance(office = false) {
  if (office) admin();
  const id = office ? "" : requireMember().id;
  return (await repo.list("ledger")).filter((x) => office || x.creator === id);
}
export async function officeUpdate<
  T extends "ticket" | "ledger" | "work" | "config",
>(kind: T, id: string, value: import("./world").Records[T]) {
  admin();
  await (await db()).put("data", value, kind + ":" + id);
}
