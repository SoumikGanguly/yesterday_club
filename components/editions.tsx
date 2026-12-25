"use client";
import { useState } from "react";
import { useData } from "./ui";
import Link from "./journey-link";
import { repo, session } from "@/lib/local";
import { quote, uid, type Photo } from "@/lib/document";
import { issues } from "@/lib/engine";
import { capture, myWorks, storeWork, derivative } from "@/lib/club";
import { compatible, earnings, prints, type Work } from "@/lib/world";
import type { MemberData } from "./club";
import { money } from "@/lib/catalogue";
import { Pic } from "./paper";
import { PageArt } from "./render";
import { snapshot } from "@/lib/snapshot";
async function load() {
  const books = [];
  for (const b of await repo.list("approval"))
    if (
      b.owner === session()?.id ||
      (await repo.read("claim", b.revision!)) === session()?.id
    )
      books.push(b);
  return { books, list: await myWorks() };
}
export default function Editions({
  kind,
  data,
}: {
  kind: "books" | "prints";
  data: MemberData;
}) {
  const d = useData(load),
    [index, pick] = useState(0),
    [price, set] = useState(1999),
    [art, image] = useState<{ photo: Photo; image: string }>(),
    [note, msg] = useState(""),
    [modes, toggle] = useState<number[]>([0]),
    [count, show] = useState(0);
  if (!d) return <p>Loading editions…</p>;
  const b = d.books[index],
    book = kind === "books",
    variants = book
      ? b
        ? [
            {
              name: [
                b.binding,
                b.widthMm + " × " + b.heightMm + " mm",
                b.paper,
                b.material,
                b.pages.length + " pages",
              ].join(" · "),
              cost: quote(b),
              price: price * 100,
            },
          ]
        : []
      : prints.flatMap(([name, cost, inches], i) =>
          art && compatible(art.photo, inches) && modes.includes(i)
            ? [{ name, cost, price: price * 100 + cost - prints[0][1] }]
            : [],
        );
  const next: Record<string, string> = {
    "Proof requested": "Awaiting creator approval",
    "Awaiting creator approval": "Approved",
    Approved: "Published",
    Published: "Paused",
    Paused: "Published",
  };
  return (
    <>
      <h2>{book ? "Publish a book" : "Offer a print"}</h2>
      {book && (
        <div className="links">
          <Link href="/club/projects">Review a project</Link>
          <Link href="/photobooks">Start a book</Link>
          <Link href="/photobooks/upload">Import PDF</Link>
        </div>
      )}
      {book && !b ? (
        <p>
          Complete final review on a signed-in project to select an approved
          revision. You can remove it from your bag without buying a copy.
        </p>
      ) : (
        <form
          className="fields"
          onSubmit={async (ev) => {
            ev.preventDefault();
            try {
              const f = new FormData(ev.currentTarget),
                v = (k: string) => String(f.get(k) || "");
              const previews: string[] = [];
              if (book && issues(b).some((i) => i.level === "Critical"))
                throw Error("Fix production errors first.");
              if (book && !b.manual)
                for (let i = 1; i <= count; i++)
                  previews.push(await snapshot("preview-" + i));
              const cover = book
                ? b.manual?.thumb
                  ? await derivative(b.manual.thumb)
                  : await snapshot("preview-0")
                : art!.image;
              const work: Work = {
                id: uid(),
                owner: data.a.id,
                slug: "",
                kind,
                title: v("Title"),
                image: cover,
                description: [
                  v("Subtitle"),
                  v("Description"),
                  v("Artist statement"),
                  v("Language"),
                  v("Keywords"),
                  v("Location"),
                ]
                  .filter(Boolean)
                  .join("\n"),
                category: [
                  book && b.publicationType === "zine" ? "Zine" : "",
                  v("Genre"),
                ]
                  .filter(Boolean)
                  .join(" · "),
                variants,
                previews,
                revision: book ? b.revision! : uid(),
                date: v("Date"),
                limit: Number(v("Edition limit")),
                edition: v("Edition name"),
                proof: book ? "Proof requested" : "Published",
                gallery: v("gallery"),
              };
              await storeWork(
                work,
                book ? { revision: b.revision } : { photo: art!.photo },
              );
              location.reload();
            } catch (err) {
              msg(String(err));
            }
          }}
        >
          {book ? (
            <>
              <label>
                Approved revision
                <select
                  onChange={(e) => {
                    pick(+e.target.value);
                    show(0);
                  }}
                >
                  {d.books.map((b, i) => (
                    <option key={b.revision} value={i}>
                      {b.title} · {b.revision?.slice(0, 6)}
                    </option>
                  ))}
                </select>
              </label>
              {!b.manual && (
                <>
                  <label>
                    Public preview pages after cover
                    <input
                      type="number"
                      min={0}
                      max={b.pages.length}
                      value={count}
                      onChange={(e) =>
                        show(
                          Math.max(
                            0,
                            Math.min(b.pages.length, +e.target.value),
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="tiles">
                    {[b.front, ...b.pages.slice(0, count)].map((p, i) => (
                      <div key={p.id} id={"preview-" + i}>
                        <PageArt b={b} p={p} small />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <label>
                Artwork
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={async (e) => {
                    try {
                      const file = e.target.files?.[0];
                      if (file) image(await capture(file));
                    } catch (err) {
                      msg(String(err));
                    }
                  }}
                />
              </label>
              {art && <Pic src={art.image} alt="Artwork" />}
              {art && !variants.length && (
                <strong role="alert">
                  Select a compatible format. A postcard needs a long edge of at
                  least 1,200 pixels.
                </strong>
              )}
              <label>
                Gallery
                <select name="gallery">
                  <option value="">Standalone</option>
                  {data.a.entries
                    .filter((x) => x.kind === "gallery")
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title}
                      </option>
                    ))}
                </select>
              </label>
              {prints.map(([name, , inches], i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={modes.includes(i)}
                    disabled={!art || !compatible(art.photo, inches)}
                    onChange={(e) =>
                      toggle(
                        e.target.checked
                          ? [...modes, i]
                          : modes.filter((x) => x !== i),
                      )
                    }
                  />{" "}
                  {name} · fit with margins, 200 dpi minimum
                </label>
              ))}
            </>
          )}
          {[
            "Title",
            "Subtitle",
            "Description",
            "Artist statement",
            "Genre",
            "Language",
            "Keywords",
            "Location",
            "Date",
            "Edition name",
            "Edition limit",
          ].map((k) => (
            <label key={k}>
              {k}
              <input
                name={k}
                required={k === "Title"}
                defaultValue={
                  k === "Title" && book
                    ? b.title
                    : k === "Edition limit"
                      ? "0"
                      : k === "Date"
                        ? new Date().toISOString().slice(0, 10)
                        : ""
                }
                type={
                  k === "Date"
                    ? "date"
                    : k === "Edition limit"
                      ? "number"
                      : "text"
                }
                min="0"
              />
            </label>
          ))}
          <label>
            Retail price in ₹{" "}
            {book ? "" : "· postcard base plus format cost difference"}
            <input
              value={price}
              min="1"
              type="number"
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          {variants.map((v) => {
            const x = earnings(v.price, v.cost, data.config.commission);
            return (
              <p key={v.name}>
                {v.name} · {money(v.price)}
                <br />
                Mock production {money(v.cost)} + ₹35 packing · commission{" "}
                {money(x.commission)} · fees {money(x.fees)} · tax unset · net{" "}
                {money(x.net)}
              </p>
            );
          })}
          <label>
            <input type="checkbox" required /> I have rights to publish this
            work and approve these previews. Zero limit means open edition.
          </label>
          <button disabled={!variants.length} className="btn">
            {book ? "Request mock proof" : "Publish print"}
          </button>
        </form>
      )}
      <p role="status">{note}</p>
      {d.list
        .filter((w) => w.kind === kind)
        .map((w) => (
          <div key={w.id} className="links">
            {w.title} · {w.proof}
            <button
              onClick={async () => {
                try {
                  await storeWork({ ...w, proof: next[w.proof] });
                  location.reload();
                } catch (err) {
                  msg(String(err));
                }
              }}
            >
              {
                (
                  {
                    "Proof requested": "Simulate proof",
                    "Awaiting creator approval": "Approve proof",
                    Approved: "Publish book",
                    Published: "Pause",
                    Paused: "Resume",
                  } as Record<string, string>
                )[w.proof]
              }
            </button>
          </div>
        ))}
    </>
  );
}
