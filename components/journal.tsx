"use client";
import { useRouter } from "next/navigation";
import { Atlas } from "./atlas";
import { useState } from "react";
import { key, createBook, templates, uid, type Photo } from "@/lib/document";
import { story } from "@/lib/engine";
import { services } from "@/lib/services";
import { type Entry, slug } from "@/lib/world";
import { capture, setEntry } from "@/lib/club";
import type { MemberProps } from "./club";
import Link from "./journey-link";
import { Pic } from "./paper";
import { useData } from "./ui";
import { repo } from "@/lib/local";
export function Essay({ entry: e }: { entry: Entry }) {
  return (
    <article>
      <small>
        {e.date} {e.end} · {e.places}
      </small>
      <h2>{e.title}</h2>
      <p>{e.subtitle}</p>
      {e.image && !e.blocks.some((b) => b.image === e.image) && (
        <Pic src={e.image} alt={e.title} />
      )}{" "}
      {e.blocks.map((b) => (
        <div key={b.id}>
          {b.kind === "Photo" ? (
            <figure>
              <Pic src={b.image || ""} alt={b.text || e.title} />
              <figcaption>{b.text}</figcaption>
            </figure>
          ) : b.kind === "Quote" ? (
            <blockquote>{b.text}</blockquote>
          ) : b.kind === "Heading" ? (
            <h3>{b.text}</h3>
          ) : b.kind === "Divider" ? (
            <hr />
          ) : (
            <p>{b.text}</p>
          )}
        </div>
      ))}
    </article>
  );
}
type Draft = Entry & { photos: Photo[] };
export default function Journal({ data, update, path }: MemberProps) {
  const router = useRouter();
  const { a, published } = data,
    kind = (path[1] === "studio" ? path[2] : path[1]) as Entry["kind"],
    trip = kind === "travels",
    gallery = kind === "gallery",
    base = gallery ? "/club/studio/gallery" : "/club/" + kind;
  const [entry, set] = useState(
      a.entries.find((x) => x.id === path.at(-1) && x.kind === kind),
    ),
    [preview, show] = useState(false),
    [query, search] = useState(""),
    [msg, note] = useState(""),
    [template, pick] = useState(0),
    [busy, wait] = useState(false);
  const books = useData(services.projects.list);
  if (gallery && !a.creator)
    return <Link href="/club/studio">Activate creator mode</Link>;
  async function persist(e: Draft) {
    set(e);
    await update({
      ...a,
      entries: [e, ...a.entries.filter((x) => x.id !== e.id)],
    });
  }
  const list = a.entries
    .filter(
      (x) =>
        x.kind === kind &&
        [x.title, x.places, x.date, x.published ? "public" : "private"]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!entry)
    return (
      <>
        <h1>{trip ? "My travels" : gallery ? "Gallery" : "My stories"}</h1>
        <div className="links">
          <button
            className="btn"
            onClick={async () => {
              const id = uid();
              await persist({
                id,
                owner: a.id,
                kind,
                title: "",
                image: "",
                subtitle: "",
                places: "",
                date: "",
                end: "",
                trip: "",
                book: "",
                photos: [],
                slug: id,
                blocks: [],
              });
              router.push(base + "/" + id);
            }}
          >
            {trip ? "New trip" : gallery ? "New gallery" : "New story"}
          </button>
          <input
            aria-label="Filter entries"
            placeholder="Year, place or visibility"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        {trip && <Atlas places={list.flatMap((x) => x.places.split(","))} />}
        {trip && (
          <p>
            {Array.from(new Set(list.flatMap((x) => x.places.split(",")))).join(
              " · ",
            )}
          </p>
        )}
        {!list.length && (
          <p>
            {trip
              ? "Somewhere you’ve been is waiting to be remembered."
              : "A blank page is a good place to begin."}
          </p>
        )}
        <div className="tiles">
          {list.map((x) => (
            <Link key={x.id} href={base + "/" + x.id}>
              <Pic src={x.image} alt={x.title} />
              <h3>{x.title || "Untitled"}</h3>
              {x.places} · {x.date} · {x.published ? "Published" : "Private"}
            </Link>
          ))}
        </div>
      </>
    );
  const e = entry,
    edit = (patch: Partial<Draft>) => persist({ ...e, ...patch }),
    blocks = e.blocks;
  async function make(auto: boolean) {
    try {
      let b = createBook(templates[template], e.title || "Field notes");
      b.owner = a.id;
      b.library = e.photos;
      b.locations = e.places
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      b.dates = [e.date, e.end].filter(Boolean).join(" – ");
      if (auto) b = story(b, e.photos, Number.parseInt(e.id.slice(0, 8), 16));
      await services.projects.save(b);
      await edit({ book: b.id });
      router.push("/studio/" + b.id);
    } catch (err) {
      note(String(err));
    }
  }
  return (
    <>
      <div className="links">
        <Link href={base}>All entries</Link>
        <button onClick={() => show(!preview)}>
          {preview ? "Edit draft" : "Preview"}
        </button>
        <small>
          {busy
            ? "Processing…"
            : "Local autosave · " +
              (e.published ? "Published copy" : "Private draft")}
        </small>
      </div>
      {preview ? (
        <Essay
          entry={{
            ...e,
            blocks: e.blocks.filter((x) => !x.hidden),
            image: e.blocks.some((b) => b.image === e.image && b.hidden)
              ? ""
              : e.image,
          }}
        />
      ) : (
        <fieldset disabled={busy} className="fields">
          {(
            [
              "title",
              "subtitle",
              "places",
              "date",
              ...(trip ? (["end", "details"] as const) : []),
            ] as const
          ).map((k) => (
            <label key={k}>
              {
                {
                  title: "Title",
                  subtitle: "Introduction",
                  places: "Confirmed destinations",
                  date: "Start date",
                  end: "End date",
                  details: "Private companions & route notes",
                }[k]
              }
              <input
                value={e[k] || ""}
                type={k === "date" || k === "end" ? "date" : "text"}
                onChange={(ev) => edit({ [k]: ev.target.value })}
              />
            </label>
          ))}
          {!trip && (
            <label>
              Associated trip
              <select
                value={e.trip}
                onChange={(x) => edit({ trip: x.target.value })}
              >
                <option value="">None</option>
                {a.entries
                  .filter((x) => x.kind === "travels")
                  .map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            Associated book
            <select
              value={e.book}
              onChange={(x) => edit({ book: x.target.value })}
            >
              <option value="">None</option>
              {books
                ?.filter((b) => b.scope === "personal")
                .map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Add photographs
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={async (ev) => {
                const files = Array.from(ev.target.files ?? []);
                wait(true);
                try {
                  const photos = [...e.photos],
                    next = [...blocks];
                  for (const file of files) {
                    const { photo, image } = await capture(file);
                    photos.push(photo);
                    next.push({
                      id: uid(),
                      kind: "Photo",
                      text: "",
                      image,
                      assetKey: key(photo.asset),
                    });
                  }
                  await edit({
                    photos,
                    blocks: next,
                    image: e.image || next.find((b) => b.image)?.image || "",
                  });
                } catch (err) {
                  note(String(err));
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {Array.from(new Set(e.photos.map((p) => p.place))).map(
            (x) =>
              x && (
                <button
                  key={x}
                  onClick={() =>
                    edit({ places: [e.places, x].filter(Boolean).join(", ") })
                  }
                >
                  Confirm {x} · {e.photos.filter((p) => p.place === x).length}{" "}
                  photos
                </button>
              ),
          )}
          {blocks.map((b, i) => (
            <div key={b.id} className="strip">
              {b.image && <Pic src={b.image} alt={b.text} />}{" "}
              {b.kind !== "Divider" && (
                <label>
                  {b.image ? "Caption" : b.kind}
                  <textarea
                    value={b.text}
                    onChange={(x) =>
                      edit({
                        blocks: blocks.map((y) =>
                          y.id === b.id ? { ...y, text: x.target.value } : y,
                        ),
                      })
                    }
                  />
                </label>
              )}
              <div className="links">
                {b.image && (
                  <button onClick={() => edit({ image: b.image! })}>
                    Use as cover
                  </button>
                )}
                {b.image && (
                  <button
                    onClick={() =>
                      edit({
                        blocks: blocks.map((x) =>
                          x === b ? { ...b, hidden: !b.hidden } : x,
                        ),
                        image: b.image === e.image ? "" : e.image,
                      })
                    }
                  >
                    {b.hidden
                      ? "Include in publication"
                      : "Hide from publication"}
                  </button>
                )}
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={!blocks[i + d]}
                    onClick={() => {
                      const next = [...blocks];
                      next.splice(i, 1);
                      next.splice(i + d, 0, b);
                      void edit({ blocks: next });
                    }}
                  >
                    {d < 0 ? "Move up" : "Move down"}
                  </button>
                ))}
                <button
                  onClick={() =>
                    edit({
                      blocks: blocks.filter((x) => x !== b),
                      photos: e.photos.filter(
                        (p) => key(p.asset) !== b.assetKey,
                      ),
                      image: b.image === e.image ? "" : e.image,
                    })
                  }
                >
                  Remove block
                </button>
              </div>
            </div>
          ))}
          <div className="links">
            {["Paragraph", "Heading", "Quote", "Divider"].map((k) => (
              <button
                key={k}
                onClick={() =>
                  edit({
                    blocks: [...blocks, { id: uid(), kind: k, text: "" }],
                  })
                }
              >
                + {k}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="links">
        <button
          className="btn"
          disabled={busy}
          onClick={async () => {
            try {
              const next = {
                ...e,
                published: new Date().toISOString(),
                slug: e.published
                  ? e.slug
                  : (slug(e.title) || "field") + "-" + e.id.slice(0, 6),
              };
              await setEntry(next, true);
              await persist(next);
              note("Published locally");
            } catch (err) {
              note(String(err));
            }
          }}
        >
          Publish {trip ? "trip" : gallery ? "gallery" : "story"}
        </button>
        {e.published && (
          <>
            <Link href={"/" + published?.username + "/" + kind + "/" + e.slug}>
              View public page
            </Link>
            <button
              onClick={async () => {
                await setEntry(e, false);
                await edit({ published: undefined });
                note("Private again");
              }}
            >
              Unpublish
            </button>
          </>
        )}
        <button
          onClick={async () => {
            if (confirm("Delete entry?")) {
              await repo.remove("entry", e.id);
              await update({
                ...a,
                entries: a.entries.filter((x) => x.id !== e.id),
              });
              router.push(base);
            }
          }}
        >
          Delete entry
        </button>
      </div>
      <p role="status">{msg}</p>
      <small>
        Publishing shares the title, text blocks, dates, confirmed places and
        display images with anyone using this local link. Private associations
        stay hidden.
      </small>
      {!gallery && (
        <div className="links">
          <select
            aria-label="Template"
            onChange={(x) => pick(Number(x.target.value))}
          >
            {templates.map((t, i) => (
              <option value={i} key={i}>
                {t.family}
              </option>
            ))}
          </select>
          <button onClick={() => make(false)}>Turn into a book</button>
          <button disabled={!e.photos.length} onClick={() => make(true)}>
            Surprise Me
          </button>
        </div>
      )}
      {trip && e.places && <Atlas places={e.places.split(",")} />}
      {e.book && <Link href={"/studio/" + e.book}>Open associated book</Link>}
      {a.entries
        .filter((x) => x.trip === e.id)
        .map((x) => (
          <p key={x.id}>
            <Link href={"/club/" + x.kind + "/" + x.id}>{x.title}</Link>
          </p>
        ))}
    </>
  );
}
