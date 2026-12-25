"use client";
import { Sticker } from "./sticker";
import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { campaignPath } from "@/lib/campaign";
import { services as s } from "@/lib/services";
import { archive, save, capture, catalog } from "@/lib/club";
import { type Archive, slug } from "@/lib/world";
import { session, repo, type Volume } from "@/lib/local";
import { money } from "@/lib/catalogue";
import { sections } from "@/lib/club-sections";
import Link from "./journey-link";
import { Access } from "./access";
import { Library } from "./library";
import { useData, Cover } from "./ui";
import { Pic, Flip } from "./paper";
const Journal = dynamic(() => import("./journal"));
const Studio = dynamic(() => import("./creator"));
async function load() {
  const m = session();
  if (!m) return null;
  const purchases = (await repo.list("purchase")).filter(
    (o) => o.member === m.id,
  );
  const collected = purchases
    .filter((o) => !["Cancelled", "Refunded"].includes(o.status))
    .flatMap((o) =>
      (o.lines ?? [])
        .filter((l) => l.kind === "books")
        .map((l) => ({ ...l, id: o.id + "-" + l.id })),
    );
  const books = (await s.bookshelf.list()).filter(
    (b) => b.scope === "personal",
  );
  return {
    projects: (await s.projects.list()).filter(
      (b) => b.scope === "personal" && !b.revision,
    ),
    shared: await asyncShelf(),
    m,
    purchases,
    collected,
    books,
    a: await archive(),
    passport: (await repo.read("passport", m.id)) ?? [],
    briefs: (await repo.list("brief")).filter((x) => x.id === m.id),
    published: await repo.read("profile", m.id),
    config: (await catalog()).config,
  };
}
export type MemberData = NonNullable<Awaited<ReturnType<typeof load>>>;
export type MemberProps = {
  data: MemberData;
  update: (a: Archive) => Promise<void>;
  path: string[];
};
export default function Club({ path }: { path: string[] }) {
  const router = useRouter(),
    original = useData(load),
    [state, set] = useState<Archive>(),
    area = path[1];
  if (original === undefined) return <p>Opening the Club…</p>;
  if (!original)
    return (
      <>
        <div className="press club-guest">
          {!area && <ClubTour />}
          <div id="club-access" className="club-access">
            <div>
              {area ? (
                <h1>
                  Open your {area === "studio" ? "creator studio" : area}.
                </h1>
              ) : (
                <h2>Join the Club.</h2>
              )}
              <p>
                Save your projects, keep a private travel journal and collect
                books by other photographers.
              </p>
              <p className="preview-note">
                Local preview · Use fictional details. Your account stays in
                this browser.
              </p>
            </div>
            <Access onDone={() => location.reload()} />
          </div>
        </div>
        {area === "bookshelf" && <Library />}
        {area === "projects" && <Library projects />}
      </>
    );
  const a = state ?? original.a,
    data = { ...original, a },
    props = {
      data,
      path,
      update: async (next: Archive) => {
        await save(next);
        set(next);
      },
    };
  return (
    <>
      <div className="press">
        <div className="club-tabs">
          <Link href="/club" aria-current={!area ? "page" : undefined}>
            My Club
          </Link>
          <select
            className="club-select"
            aria-label="Club section"
            value={area ?? ""}
            onChange={(e) =>
              router.push(campaignPath("/club/" + e.target.value))
            }
          >
            <option disabled value="">
              All sections
            </option>
            {sections.map((x) => (
              <option key={x} value={slug(x)}>
                {x}
              </option>
            ))}
          </select>
          {sections.map((x) => (
            <Link
              aria-current={area === slug(x) ? "page" : undefined}
              href={"/club/" + slug(x)}
              key={x}
            >
              {x}
            </Link>
          ))}
        </div>
        {!area && (
          <>
            <div className="member-intro">
              <div>
                <h1>Hello, {data.m.name.split(" ")[0]}.</h1>
                <p>
                  {data.books.length + data.collected.length} books ·{" "}
                  {a.entries.filter((x) => x.kind === "travels").length} trips ·{" "}
                  {a.entries.filter((x) => x.kind === "stories").length} stories
                </p>
                <div className="links">
                  <Link className="btn" href="/photobooks">
                    Make a book
                  </Link>
                  <Link href="/club/travels">Log a trip</Link>
                  <Link href="/club/stories">Write a story</Link>
                </div>
                <p className="preview-note">Private · Local preview</p>
              </div>
              <Pic
                src="/club.webp"
                alt="Illustration of the Yesterday Passport and travel stickers"
              />
            </div>
            <div className="club-shortcuts">
              <Link href="/club/projects">
                <h3>Projects</h3>
                {data.projects.length
                  ? data.projects.length + " in progress"
                  : "Start your first book"}
              </Link>
              <Link href="/club/bookshelf">
                <h3>Bookshelf</h3>
                {data.books.length + data.collected.length} books
              </Link>
              <Link href="/club/passport">
                <h3>Passport</h3>
                {data.passport.reduce((n, v) => n + v.stickers.length, 0)}{" "}
                destination stickers
              </Link>
            </div>
            {data.projects.length > 0 && (
              <div className="resume-books">
                <h2>Pick up where you left off.</h2>
                {data.projects.slice(0, 3).map((b) => (
                  <Link key={b.id} href={"/studio/" + b.id}>
                    <Cover b={b} />
                    <strong>{b.title}</strong>Continue editing
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
        {(!area || area === "bookshelf") && <Collection {...props} />}
        {area === "passport" && <Passport {...props} />}
        {area === "orders" && (
          <>
            <h2>My orders</h2>
            {!data.purchases.length && "Your first order will appear here."}
            {data.purchases.map((o) => (
              <p key={o.id}>
                <Link href={"/order/" + o.id}>
                  {o.history[0].date.slice(0, 10)} · {o.status} ·{" "}
                  {money(o.totalPaise)}
                </Link>
              </p>
            ))}
          </>
        )}
        {area === "saved" && (
          <>
            <h2>Saved for later</h2>
            {!a.saved.length && (
              <Link href="/discover">Find your first edition</Link>
            )}
            {a.saved.map((x) => (
              <p key={x}>
                <Link href={x}>{x}</Link>
              </p>
            ))}
          </>
        )}
        {area === "projects" &&
          data.briefs.map((x) => (
            <p key={x.ref}>
              Design enquiry {x.ref} · {x.status}
            </p>
          ))}
        {(area === "travels" ||
          area === "stories" ||
          path[2] === "stories" ||
          path[2] === "gallery") && <Journal {...props} />}
        {(area === "settings" ||
          (area === "studio" &&
            path[2] !== "gallery" &&
            path[2] !== "stories")) && <Studio {...props} />}
        {area === "settings" && <Access />}
      </div>
      {area === "bookshelf" && (
        <details>
          <summary>Browse sample books</summary>
          <Library samplesOnly />
        </details>
      )}
      {area === "projects" && <Library projects />}
    </>
  );
}
function Collection({ data, update }: MemberProps) {
  const { a, books, collected, published } = data;
  const [filter, choose] = useState("All books"),
    [active, pick] = useState(""),
    [shared, set] = useState<string[]>(data.shared);
  const [msg, note] = useState("");
  const list = [
    ...books.map((b) => ({
      id: b.revision!,
      title: b.title,
      b,
      line: undefined,
    })),
    ...collected.map((line) => ({
      id: line.id,
      title: line.title,
      b: undefined,
      line,
    })),
  ].sort((x, y) =>
    [a.featured, ...a.shelf].indexOf(x.id) === -1
      ? 1
      : [a.featured, ...a.shelf].indexOf(y.id) === -1
        ? -1
        : [a.featured, ...a.shelf].indexOf(x.id) -
          [a.featured, ...a.shelf].indexOf(y.id),
  );
  const ids = list.map((x) => x.id);
  function move(from: string, to: string) {
    const order = ids.slice();
    order.splice(ids.indexOf(from), 1);
    order.splice(ids.indexOf(to), 0, from);
    void update({ ...a, shelf: order, featured: "" });
  }
  return (
    <>
      <h2>My Bookshelf</h2>
      {!list.length ? (
        <>
          <p>
            Your books will appear here after checkout, alongside editions you
            collect from other artists.
          </p>
          <Link href="/discover/books" className="secondary">
            Discover independent books
          </Link>
        </>
      ) : (
        <>
          <div className="links">
            <select
              aria-label="Collection"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              {Array.from(
                new Set([
                  "All books",
                  "My memories",
                  "Collected works",
                  "Travel",
                  "Family",
                  ...Object.values(a.labels),
                ]),
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {published && (
              <Link href={"/" + published.username + "/bookshelf"}>
                View public shelf
              </Link>
            )}
          </div>
          <output>{msg}</output>
          <div className="tiles">
            {list.map(({ id, title, b, line }, i) =>
              filter === "All books" ||
              filter === (b ? "My memories" : "Collected works") ||
              filter === a.labels[id] ? (
                <div
                  className="volume"
                  key={id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const from = e.dataTransfer.getData("text/plain");
                    if (ids.includes(from)) move(from, id);
                  }}
                >
                  <div className="rack">
                    <span
                      className="yc-spine"
                      style={{ background: b?.spine.bg ?? "#103e2b" }}
                      aria-hidden
                    >
                      <span>{title}</span>
                    </span>
                    {b ? (
                      <Link
                        href={"/account/bookshelf/" + id}
                        style={{ width: "80%" }}
                      >
                        <Cover b={b} />
                      </Link>
                    ) : (
                      <button
                        style={{ width: "80%" }}
                        onClick={() => pick(active === id ? "" : id)}
                      >
                        <Pic src={line.image} alt={title} />
                      </button>
                    )}
                  </div>
                  <h3>{title}</h3>
                  {line && (
                    <>
                      <Link href={line.url}>Artist & edition</Link>
                      {active === id && (
                        <Flip
                          images={[line.image, ...line.previews]}
                          title={title}
                        />
                      )}
                    </>
                  )}
                  <div className="links">
                    <button disabled={!i} onClick={() => move(id, ids[i - 1])}>
                      Earlier
                    </button>
                    <button
                      disabled={i === ids.length - 1}
                      onClick={() => move(id, ids[i + 1])}
                    >
                      Later
                    </button>
                    <button onClick={() => update({ ...a, featured: id })}>
                      {a.featured === id ? "Featured" : "Feature"}
                    </button>
                  </div>
                  <input
                    aria-label={"Shelf for " + title}
                    placeholder="Custom shelf"
                    defaultValue={a.labels[id]}
                    onBlur={(e) =>
                      update({
                        ...a,
                        labels: { ...a.labels, [id]: e.target.value },
                      })
                    }
                  />
                  <div className="links">
                    <button
                      onClick={async () => {
                        if (!published) {
                          note("Publish your profile in Settings first.");
                          return;
                        }
                        if (shared.includes(id)) {
                          await repo.remove("publicShelf", id);
                          set(shared.filter((x) => x !== id));
                          note("Private again");
                          return;
                        }
                        if (
                          !confirm(
                            "Publish title and cover preview on your public shelf?",
                          )
                        )
                          return;
                        let image = line?.image || "/icon.svg";
                        if (b) {
                          image = b.manual?.thumb
                            ? await (
                                await import("@/lib/club")
                              ).derivative(b.manual.thumb)
                            : await (
                                await import("@/lib/snapshot")
                              ).snapshot("shelf-" + id);
                        }
                        await repo.put("publicShelf", id, {
                          id,
                          owner: a.id,
                          title,
                          image,
                          url: line?.url || "",
                        });
                        set([...shared, id]);
                        note("Public shelf updated");
                      }}
                    >
                      {shared.includes(id) ? "Make private" : "Share cover"}
                    </button>
                  </div>
                  {b && (
                    <div hidden id={"shelf-" + id}>
                      <Cover b={b} />
                    </div>
                  )}
                </div>
              ) : null,
            )}
          </div>
        </>
      )}
    </>
  );
}
async function asyncShelf() {
  return (await repo.list("publicShelf"))
    .filter((x) => x.owner === session()?.id)
    .map((x) => x.id);
}
function Passport({ data, update }: MemberProps) {
  const [vol, open] = useState(0),
    [page, turn] = useState(1),
    { a, passport, config } = data,
    v: Volume = passport[vol];
  if (!v) return <p>Your first volume is waiting.</p>;
  return (
    <>
      <h2>Yesterday Passport</h2>
      <div className="links">
        {passport.map((x, i) => (
          <button
            key={i}
            onClick={() => {
              open(i);
              turn(1);
            }}
          >
            Vol. {x.number} {x.complete ? "· Complete" : ""}
          </button>
        ))}
      </div>
      <div className="paperbook">
        <small>
          Vol. {v.number} · {page} / {v.pages}
        </small>
        {!v.stickers.length && (
          <p>
            Stickers unlock when a book with confirmed destinations is
            dispatched.
          </p>
        )}
        {v.stickers.map((x) => {
          const id = x.revision + x.destination,
            p = a.placements[id] ?? {
              page: x.page,
              rotation: 0,
              x: 0,
              y: 0,
              note: "",
            };
          if (p.page !== page) return null;
          const edit = (patch: Partial<typeof p>) =>
            update({
              ...a,
              placements: { ...a.placements, [id]: { ...p, ...patch } },
            });
          return (
            <div key={id}>
              <div
                style={{
                  transform:
                    "translate(" +
                    p.x +
                    "%," +
                    p.y +
                    "px) rotate(" +
                    p.rotation +
                    "deg)",
                  margin: "40px auto",
                  maxWidth: 220,
                  background: "#e9b83d",
                  padding: 20,
                  border: "3px dashed #103e2b",
                  borderRadius: "50%",
                }}
              >
                {!p.image && config.mark === "/icon.svg" ? (
                  <Sticker place={x.destination} />
                ) : (
                  <Pic src={p.image || config.mark} alt={x.destination} />
                )}
                <h3>{x.destination}</h3>
                {x.dates}
              </div>
              <small>
                {config.sticker} ·{" "}
                <Link href={"/account/bookshelf/" + x.revision}>Open book</Link>
              </small>
              <p>{p.note}</p>
              <details>
                <summary>Arrange sticker</summary>
                {(["x", "y", "rotation"] as const).map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      value={p[k]}
                      onChange={(e) => edit({ [k]: Number(e.target.value) })}
                    />
                  </label>
                ))}
                <input
                  aria-label="Sticker note"
                  defaultValue={p.note}
                  onBlur={(e) => edit({ note: e.target.value })}
                />
                <input
                  aria-label="Sticker picture"
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) await edit({ image: (await capture(f)).image });
                  }}
                />
                <select
                  aria-label="Move to page"
                  value={page}
                  onChange={(e) => edit({ page: Number(e.target.value) })}
                >
                  {Array.from({ length: v.pages }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </details>
            </div>
          );
        })}
        <div className="links">
          <button disabled={page === 1} onClick={() => turn(page - 1)}>
            Previous
          </button>
          <button disabled={page === v.pages} onClick={() => turn(page + 1)}>
            Next page
          </button>
        </div>
      </div>
    </>
  );
}

const tour = [
  [
    "The Club",
    "A home for all your yesterdays.",
    "Keep the books you make, the places you visit and the stories in between together.",
    "club.webp",
    "An illustrated passport and travel stickers on a map",
  ],
  [
    "Bookshelf",
    "A little more of you, with every book.",
    "The books you make, the ones you collect, and all the places you’ve been. Watch your shelf grow, one story at a time.",
    "journey.webp",
    "Goa and Ladakh travel books",
  ],
  [
    "Passport",
    "Some souvenirs don’t come from souvenir shops.",
    "Collect artist-designed destination stickers with your travel books and fill a passport of your own.",
    "club.webp",
    "A sample passport with illustrated destination stickers",
  ],
  [
    "Stories",
    "Start with a photograph.",
    "Write about a place, a person or an ordinary afternoon. Stories stay private until you publish them.",
    "us.jpg",
    "A photograph from the Us Book",
  ],
];
function ClubTour() {
  const [selected, show] = useState(0);
  const [, title, copy, image, alt] = tour[selected];
  return (
    <div className="club-tour">
      <div className="tour-links" role="group" aria-label="Explore the Club">
        {tour.map(([name], index) => (
          <button
            key={name}
            aria-pressed={selected === index}
            onClick={() => show(index)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="member-intro">
        <div>
          <div aria-live="polite">
            <h1>{title}</h1>
            <p>{copy}</p>
          </div>
          <div className="links">
            <a href="#club-access" className="btn">
              Sign in or join
            </a>
            <Link href="/photobooks">Make a book</Link>
          </div>
          <p className="preview-note">Club preview · Sample artwork</p>
        </div>
        {selected === 2 ? (
          <div className="tour-passport">
            <Sticker place="Goa" />
            <strong>Goa · Sample sticker</strong>
          </div>
        ) : (
          <Pic src={"/" + image} alt={alt} hero />
        )}
      </div>
    </div>
  );
}
