"use client";
import { useState } from "react";
import Link from "./journey-link";
import { Pic } from "./paper";
import {
  categories,
  discoverLinks,
  isZine,
  slug,
  url,
  type Work,
  type Profile,
  type Entry,
} from "@/lib/world";
import { money, rules, products } from "@/lib/catalogue";
import { templates, zineFormats } from "@/lib/document";
import type { Catalog } from "@/lib/club";
import { ShopArt } from "./shop-art";

function ArchiveNav({ shop, tab }: { shop: boolean; tab?: string }) {
  const links = shop
    ? [
        ["All things", "/shop"],
        ...categories.map((x) => [
          x,
          x === "Photobooks" ? "/photobooks" : "/shop/" + slug(x),
        ]),
      ]
    : discoverLinks;
  const active = shop
    ? tab
      ? "/shop/" + tab
      : "/shop"
    : tab === "artists" || tab === "collections"
      ? "/discover/" + tab
      : "/discover/works";
  return (
    <div className="archive-nav">
      {links.map(([name, href]) => (
        <Link
          key={name}
          href={href}
          aria-current={href === active ? "page" : undefined}
        >
          {name}
        </Link>
      ))}
    </div>
  );
}
function Results({ items, people }: { items: Work[]; people: Profile[] }) {
  return (
    <div className="archive-grid">
      {items.map((w) => (
        <Link key={w.id} href={url(w, people)}>
          <ShopArt w={w} />
          <div className="archive-label">
            <small>
              {w.kind === "shop"
                ? w.category
                : isZine(w)
                  ? "Zine"
                  : w.kind === "books"
                    ? "Book"
                    : "Art print"}
              {w.limit > 0 && " / Edition of " + w.limit}
            </small>
            <b>
              {w.variants.length > 1 ? "From " : ""}
              {money(Math.min(...w.variants.map((v) => v.price)))}
            </b>
          </div>
          <h3>{w.title}</h3>
          <span>
            {people.find((p) => p.id === w.owner)?.name ?? w.variants[0].name}
          </span>
        </Link>
      ))}
    </div>
  );
}
function Zines({ c }: { c: Catalog }) {
  const f = zineFormats[0],
    zines = c.live.filter(isZine);
  return (
    <>
      <div className="shop-cover zine-cover">
        <div>
          <small>Self-publishing / Softcover</small>
          <h1>Make a zine.</h1>
          <p>
            A photo essay, a stack of drawings, a very small magazine. Print one
            copy for yourself, or make a run for friends.
          </p>
          <strong>
            From {money(f.pricePaise)} · {f.min} pages · {f.name}
          </strong>
          <div className="links">
            <a className="btn" href="#layouts">
              Choose a layout
            </a>
            <Link className="secondary" href="/shop/zines/upload">
              Upload a PDF
            </Link>
          </div>
        </div>
        <ZineMock />
      </div>
      <div className="zine-facts">
        <div>
          <small>01 / Format</small>
          <h3>Softcover</h3>Choose {zineFormats.map((f) => f.name).join(", ")}.
        </div>
        <div>
          <small>02 / Pages</small>
          <h3>Room to grow</h3>Add {rules.Softcover.step} pages at a time for{" "}
          {money(rules.Softcover.extra * 100)}. Check paper and cover options
          before printing.
        </div>
        <div>
          <small>03 / Ownership</small>
          <h3>Private by default</h3>Start without an account. Sign in at
          checkout. Publishing in Creator Studio is optional.
        </div>
      </div>
      <section id="layouts">
        <h2>Choose a starting point.</h2>
        <div className="archive-grid zine-layouts">
          {templates.map((t) => (
            <Link key={t.slug} href={"/shop/zines/design/" + t.slug}>
              <Pic src={"/" + t.name + ".jpg"} alt={t.family} />
              <h3>{t.family}</h3>
              <span>{t.intro}</span>
            </Link>
          ))}
        </div>
      </section>
      {!!zines.length && (
        <>
          <h2>Independent zines</h2>
          <Results items={zines} people={c.people} />
        </>
      )}
    </>
  );
}
function ZineMock() {
  return (
    <div className="zine-mock" aria-label="Illustrative softcover zines">
      <div>
        <Pic src="/peak.jpg" alt="Mountain photo essay" />
      </div>
      <div>
        <small>Vol. 01 / Kyoto</small>
        <strong>
          After
          <br />
          hours
        </strong>
        <Pic src="/city.jpg" alt="Lanterns at dusk" />
      </div>
    </div>
  );
}
function Shop({ tab, c }: { tab?: string; c: Catalog }) {
  const goods = c.live.filter((w) => w.kind === "shop"),
    w = goods.find((x) => slug(x.category) === tab);
  return (
    <div className="archive">
      <ArchiveNav shop tab={tab} />
      {tab === "zines" ? (
        <Zines c={c} />
      ) : tab && !w ? (
        <>
          <h1>Collection unavailable</h1>
          <Link href="/shop">View the shop</Link>
        </>
      ) : (
        <>
          {w ? (
            <div className="shop-cover">
              <div>
                <small>Yesterday Club / {w.category}</small>
                <h1>{w.title}</h1>
                <p>{w.description}</p>
                <strong>
                  {w.variants[0].name} · {money(w.variants[0].price)}
                </strong>
                <div className="links">
                  <Link className="btn" href={url(w, c.people)}>
                    View product
                  </Link>
                </div>
              </div>
              <ShopArt w={w} />
            </div>
          ) : (
            <>
              <div className="archive-title">
                <div>
                  <small>Yesterday Club / Studio samples</small>
                  <h1>The general store.</h1>
                </div>
                <p>
                  Books to make, postcards to send and small things for the
                  road.
                </p>
              </div>
              <div className="shop-pair">
                <Link href="/photobooks">
                  <Pic src="/journey.webp" alt="Photobook spreads and covers" />
                  <div>
                    <h2>Photobooks</h2>
                    <span>
                      From{" "}
                      {money(Math.min(...products.map((f) => f.pricePaise)))}
                    </span>
                  </div>
                </Link>
                <Link href="/shop/zines">
                  <ZineMock />
                  <div>
                    <h2>Print a zine</h2>
                    <span>From {money(zineFormats[0].pricePaise)}</span>
                  </div>
                </Link>
              </div>
            </>
          )}
          <div className="archive-title">
            <h2>{w ? "Also in the shop" : "For the journey"}</h2>
            <small>Illustrative products · Local shop</small>
          </div>
          <Results
            people={c.people}
            items={goods.filter((x) => x.id !== w?.id)}
          />
          {tab === "prints-and-postcards" && (
            <>
              <h2>Artist prints</h2>
              <Results
                items={c.live.filter((x) => x.kind === "prints")}
                people={c.people}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
function Collections({ list, people }: { list: Entry[]; people: Profile[] }) {
  return (
    <div className="collection-list">
      {list.map((e, i) => {
        const p = people.find((x) => x.id === e.owner);
        const photos = e.blocks.filter((b) => b.image);
        return (
          <Link
            key={e.id}
            href={"/" + p?.username + "/" + e.kind + "/" + e.slug}
          >
            <div className="collection-caption">
              <small>
                {String(i + 1).padStart(2, "0")} /{" "}
                {e.kind === "gallery"
                  ? photos.length +
                    (photos.length === 1 ? " photograph" : " photographs")
                  : e.kind}
              </small>
              <h2>{e.title}</h2>
              <p>{e.subtitle}</p>
              <strong>{p?.name}</strong>
            </div>
            <div className="collection-media">
              {e.image && <Pic src={e.image} alt={e.title} />}{" "}
              {photos
                .filter((x) => x.image !== e.image)
                .slice(0, 2)
                .map((x) => (
                  <Pic key={x.id} src={x.image!} alt={x.text} />
                ))}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
export function Browse({ path, c }: { path: string[]; c: Catalog }) {
  const [query, set] = useState(""),
    [sort, order] = useState("Curated"),
    [price, limit] = useState(""),
    [root, tab] = path,
    [kind, choose] = useState(
      ["prints", "books", "zines"].includes(tab) ? tab : "all",
    );
  if (root === "shop") return <Shop tab={tab} c={c} />;
  const directory = tab === "artists",
    collections = tab === "collections",
    search = root === "search",
    works = !directory && !collections;
  const matches = (...values: string[]) =>
    values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const people = c.people.filter(
    (p) => p.creator && matches(p.name, p.discipline, p.city, p.username),
  );
  const entries = c.entries.filter(
    (e) =>
      (search || e.kind === "gallery") &&
      matches(
        e.title,
        e.subtitle,
        c.people.find((x) => x.id === e.owner)?.name || "",
      ),
  );
  const list = c.live
    .filter(
      (w) =>
        (search || w.kind !== "shop") &&
        (kind === "all" ||
          (kind === "zines"
            ? isZine(w)
            : kind === "limited"
              ? w.limit > 0
              : w.kind === kind && !isZine(w))) &&
        matches(
          w.title,
          w.description,
          w.category,
          ...w.variants.map((v) => v.name),
          c.people.find((x) => x.id === w.owner)?.name || "",
        ) &&
        (!price || w.variants.some((v) => v.price <= +price * 100)),
    )
    .sort((a, b) =>
      sort === "Price"
        ? a.variants[0].price - b.variants[0].price
        : sort === "Newest"
          ? b.date.localeCompare(a.date)
          : a.kind.localeCompare(b.kind),
    );
  const amount = directory
    ? people.length
    : collections
      ? entries.length
      : list.length;
  return (
    <div className="archive">
      {!search && <ArchiveNav shop={false} tab={tab} />}
      <div className="archive-title">
        <div>
          <small>
            Yesterday Club / {search ? "Search" : "Discover"} · Local preview
          </small>
          <h1>
            {directory
              ? "Meet the artists."
              : collections
                ? "Collections."
                : search
                  ? "Find a yesterday."
                  : "Independent works."}
          </h1>
        </div>
        <p>
          {directory
            ? "Photographers, illustrators and storytellers, each with a space of their own."
            : collections
              ? "Stay with a series. See how one photograph changes the next."
              : "Books, zines and prints from independent studios."}
        </p>
      </div>
      <div className="directory-tools">
        <input
          type="search"
          aria-label="Search collection"
          placeholder={
            directory
              ? "Search by artist, place or discipline"
              : "Search by title, artist or genre"
          }
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {works && (
          <>
            <select
              aria-label="Format"
              value={kind}
              onChange={(e) => choose(e.target.value)}
            >
              {Object.entries({
                all: "All formats",
                books: "Books",
                zines: "Zines",
                prints: "Art prints",
                limited: "Limited editions",
              }).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              placeholder="Up to ₹"
              value={price}
              onChange={(e) => limit(e.target.value)}
            />
            <select aria-label="Sort" onChange={(e) => order(e.target.value)}>
              <option>Curated</option>
              <option>Price</option>
              <option>Newest</option>
            </select>
          </>
        )}
        <small aria-live="polite">
          {amount}{" "}
          {directory ? "artists" : collections ? "collections" : "works"}
        </small>
      </div>
      {!amount && (
        <p>
          No matches here.{" "}
          <button
            onClick={() => {
              set("");
              limit("");
              choose("all");
            }}
          >
            Reset filters
          </button>
        </p>
      )}
      {works && <Results items={list} people={c.people} />}
      {(directory || search) && (
        <div className="directory-list">
          {people.map((p, i) => (
            <Link key={p.id} href={"/" + p.username}>
              <Pic src={p.hero} alt={p.name} hero={i === 0} />
              <div>
                <small>
                  {[p.discipline, p.city].filter(Boolean).join(" / ")}
                </small>
                <h2>{p.name}</h2>
                <p>{p.tagline}</p>
                <small>
                  {p.username === "stawb"
                    ? "Change · F-Stop Magazine"
                    : p.sample
                      ? "Fictional studio"
                      : "View portfolio"}
                </small>
              </div>
            </Link>
          ))}
        </div>
      )}
      {(collections || search) && (
        <Collections list={entries} people={c.people} />
      )}
    </div>
  );
}
