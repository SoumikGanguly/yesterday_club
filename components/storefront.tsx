"use client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "./journey-link";
import { Cards, Pic, Share } from "./paper";
import { type Catalog } from "@/lib/club";
import { change, type Profile, type Work, makeLine } from "@/lib/world";
import { useEffect, useState } from "react";
import { repo } from "@/lib/local";
import { services } from "@/lib/services";
import { spec, money } from "@/lib/catalogue";
import { useData } from "./ui";
import { campaignPath } from "@/lib/campaign";
import { Quantity } from "./bag";
import { goods, slug, isZine } from "@/lib/world";
import { ShopArt } from "./shop-art";
import { Essay } from "./journal";
const shelf = () => repo.list("publicShelf");
export function Product({ w, c }: { w: Work; c: Catalog }) {
  const router = useRouter();
  const [variant, pick] = useState(0),
    [qty, set] = useState(1),
    [msg, note] = useState("");
  const workId = w.id;
  const [sold, allocate] = useState(0);
  useEffect(() => {
    let current = true;
    repo
      .read("stock", workId)
      .then((n) => {
        if (current) allocate(n ?? 0);
      })
      .catch(() => note("Unable to check edition stock."));
    return () => {
      current = false;
    };
  }, [workId]);
  const v = w.variants[variant],
    a = c.people.find((p) => p.id === w.owner);
  const [extras, select] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [slide, show] = useState(0);
  const offers = goods
      .filter((g) => g.id !== w.id)
      .sort((x, y) => x.variants[0].price - y.variants[0].price)
      .slice(0, 2),
    selected = offers.filter((g) => extras.includes(g.id)),
    sum = v.price * qty + selected.reduce((n, x) => n + x.variants[0].price, 0);
  const limit = w.limit ? w.limit - sold : 999;
  const type =
    w.kind === "shop"
      ? w.category
      : isZine(w)
        ? "Zine"
        : w.kind === "books"
          ? "Photobook"
          : "Art print";
  const related = c.live.filter((x) => x.owner === w.owner && x.id !== w.id);
  const images = [w.image, ...w.previews];
  async function add() {
    if (busy) return;
    wait(true);
    note("");
    try {
      const prior = await services.cart.bag();
      const lines = [
        makeLine(w, v, qty, c.people),
        ...selected.map((x) => makeLine(x, x.variants[0], 1, c.people)),
      ];
      for (const line of lines)
        line.qty += prior.find((x) => x.id === line.id)?.qty ?? 0;
      if (
        w.limit &&
        lines[0].qty + ((await repo.read("stock", w.id)) ?? 0) > w.limit
      )
        throw Error("Edition quantity unavailable");
      for (const line of lines) await services.cart.addLine(line);
      window.dispatchEvent(new Event("yc:bag"));
      select([]);
      set(1);
      router.push(campaignPath("/cart"), { scroll: false });
    } catch (err) {
      note(String(err));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="product-page">
      <div className="product-crumbs">
        <Link href="/">Home</Link> /{" "}
        <Link href={a ? "/discover/works" : "/shop"}>
          {a ? "By works" : "Shop"}
        </Link>{" "}
        /{" "}
        <Link
          href={
            a ? "/" + a.username + "/" + w.kind : "/shop/" + slug(w.category)
          }
        >
          {type}
        </Link>
      </div>
      <div className="product-main">
        <div className="product-gallery">
          {!slide && (w.kind === "shop" || w.id.startsWith("work-")) ? (
            <ShopArt w={w} />
          ) : (
            <div className="product-plate">
              <Pic
                hero
                src={images[slide]}
                alt={w.title + " · view " + (slide + 1)}
              />
            </div>
          )}
          {images.length > 1 && (
            <div className="product-thumbs">
              {images.map((src, i) => (
                <button
                  key={i}
                  aria-label={i ? "Preview page " + i : "Cover"}
                  aria-pressed={i === slide}
                  onClick={() => show(i)}
                >
                  <Pic src={src} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-info">
          <small>
            {a ? (
              <Link href={"/" + a.username}>{a.name}</Link>
            ) : (
              "Yesterday Club"
            )}{" "}
            / {type}
          </small>
          <h2>
            {w.title}
            <span>.</span>
          </h2>
          <div className="product-rate">
            <strong>{money(v.price)}</strong>
            <small>
              {w.limit
                ? w.limit - sold + " of " + w.limit + " remaining"
                : "Open edition"}{" "}
              · Local preview
            </small>
          </div>
          <p>{w.description}</p>
          <fieldset className="product-options">
            <legend>Format</legend>
            {w.variants.map((o, i) => (
              <button
                key={i}
                aria-pressed={i === variant}
                onClick={() => pick(i)}
              >
                {o.name}
              </button>
            ))}
          </fieldset>
          <fieldset className="product-extras">
            <legend>Optional additions</legend>
            {offers.map((x) => (
              <label key={x.id}>
                <input
                  type="checkbox"
                  checked={extras.includes(x.id)}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? [...extras, x.id]
                        : extras.filter((id) => id !== x.id),
                    )
                  }
                />
                <ShopArt w={x} />
                <span>{x.title}</span>
                <b>+ {money(x.variants[0].price)}</b>
              </label>
            ))}
          </fieldset>
          <div className="product-buy">
            <Quantity q={qty} change={set} max={limit} />
            <button
              className="buy-button"
              aria-label="Add to cart"
              disabled={busy || qty > limit}
              onClick={add}
            >
              <span>
                {limit < 1 ? "Sold out" : busy ? "Adding…" : "Add to cart"}
              </span>
              <span>{money(sum)}</span>
            </button>
          </div>
          <output role="status">{msg}</output>
          <div className="product-shipping">
            Free standard shipping from {money(spec.freeAt)}
          </div>
          <Share label="work" />
        </div>
      </div>
      <div className="product-specs">
        <h3>Details &amp; delivery</h3>
        <div>
          <details open>
            <summary>Product details</summary>
            <p>
              {w.title} · {v.name}
              {w.edition ? " · " + w.edition : ""}
              {w.date ? " · " + w.date : ""}
            </p>
            {a && <Link href={"/" + a.username}>More from {a.name}</Link>}
          </details>
          <details>
            <summary>Shipping &amp; returns</summary>
            <p>
              Standard shipping is {money(spec.shipping)} below{" "}
              {money(spec.freeAt)} and free from {money(spec.freeAt)}. This
              local shop simulates checkout and delivery.
            </p>
            <Link href="/shipping">Read shipping and returns</Link>
          </details>
          <details>
            <summary>Have a question?</summary>
            <p>Include the product title and format in your message.</p>
            <Link href="/contact">Contact the Club</Link>
          </details>
        </div>
      </div>
      {related.length > 0 && (
        <>
          <h3>From the same studio</h3>
          <Cards list={related} people={c.people} />
        </>
      )}
    </div>
  );
}
import { ArtistViewer } from "./artist-viewer";

import { url } from "@/lib/world";
const introductions: Record<string, string> = {
  stawb:
    "In Change, Stawb Bose Sarkar and Francesco Mariani pair scenes from an Indian metropolis and a village in the Italian Apennines. The two photographers look for signs of home in unfamiliar surroundings.",
  "neel-verma":
    "Neel follows the roads above Gangtok, photographing the stretches of quiet between one mountain pass and the next. Passes brings those journeys together in a pocket-sized book.",
  "tara-sen":
    "Tara photographs the city at the end of the working day. The night market follows shopkeepers and customers through the hour when daylight gives way to lanterns.",
  "ari-roy":
    "Ari returns to the water’s edge to study the shifting line between sky and sea. Tidal hours gathers those studies into a sequence of photographs.",
  "jo-paper":
    "Jo draws maps from memory. A bend in the road, a long walk and a missed turn find their way into the illustrated pages of By hand.",
  "mira-ray":
    "Mira makes portraits of friends and family. After school follows the small changes in the way people carry themselves as they grow up.",
};
export function Storefront({
  p,
  c,
  path = [],
  preview = false,
}: {
  p: Profile;
  c: Catalog;
  path?: string[];
  preview?: boolean;
}) {
  const frame = Number(useSearchParams().get("frame")) - 1;
  const publicBooks = useData(shelf),
    [tab, id] = path.slice(1),
    root = "/" + p.username;
  const personal = publicBooks?.filter((x) => x.owner === p.id) ?? [];
  const works = c.live
    .filter((w) => w.owner === p.id)
    .sort((a, b) => Number(b.id === p.featured) - Number(a.id === p.featured));
  const entries = c.entries.filter((e) => e.owner === p.id);
  const sections = p.sections.filter((s) => {
    const k = s.toLowerCase();
    return (
      k === "about" ||
      works.some((w) => w.kind === k) ||
      entries.some((e) => e.kind === k) ||
      (k === "bookshelf" && personal.length)
    );
  });
  const work = works.find((w) => w.kind === tab && w.slug === id);
  const entry = entries.find((e) => e.kind === tab && e.slug === id);
  const series = p.username === "stawb";
  const feature =
    entry ??
    entries.find((e) => e.kind === "gallery" && sections.includes("Gallery"));
  const photos = (feature?.blocks ?? []).flatMap((b) =>
    b.image ? [{ image: b.image, text: b.text || feature!.title }] : [],
  );
  const intro =
    p.bio || (p.sample ? introductions[p.username] : "") || p.tagline;
  const lead = works.find((w) =>
    sections.includes(w.kind === "books" ? "Books" : "Prints"),
  );
  const defaultImage = lead?.id === p.featured ? lead?.image : p.hero;
  const featurePath = feature ? root + "/gallery/" + feature.slug : "";
  const viewer = series || entry?.kind === "gallery";
  const heroFrames =
    viewer && photos.length
      ? photos
      : [
          {
            image: defaultImage || feature?.image || "/road.jpg",
            text: lead?.id === p.featured ? lead.title : p.name,
          },
        ];
  const next = c.people.filter((x) => x.creator && x.id !== p.id);
  const nextArtist =
    next.find((x) => c.people.indexOf(x) > c.people.indexOf(p)) ?? next[0];
  const cover = !tab || tab === "about" || entry?.kind === "gallery";
  const source = series && (
    <a className="folio-link" href={change}>
      Original series · F-Stop Magazine
    </a>
  );
  return (
    <div
      className={
        "artist-site " +
        p.theme.toLowerCase() +
        (preview ? " artist-preview" : "") +
        (p.type === "Serif" ? " classic" : "")
      }
      style={{ "--artist-accent": p.accent } as React.CSSProperties}
    >
      <div className="artist-inner">
        <div className="artist-index">
          <Link href="/discover/artists">Artist directory</Link>
          <small>
            {p.sample
              ? series
                ? "Local gallery preview · No sales"
                : "Fictional artist · Local preview"
              : "Yesterday Club · Local portfolio"}
          </small>
        </div>
        <div
          className="artist-heading"
          style={{
            flexDirection: p.position === "Right" ? "row-reverse" : "row",
          }}
        >
          {p.logo && <Pic src={p.logo} alt={p.name} />}
          <h1>
            {preview ? (
              p.name || "Your name"
            ) : (
              <Link href={root}>{p.name}</Link>
            )}
          </h1>
          <small>
            {[p.discipline || "Member", p.city].filter(Boolean).join(" / ")}
          </small>
        </div>
        {!preview && (
          <div className="artist-nav">
            <div>
              <Link href={root} aria-current={!tab ? "page" : undefined}>
                Overview
              </Link>
              {sections.map((s) => (
                <Link
                  key={s}
                  href={root + "/" + s.toLowerCase()}
                  aria-current={tab === s.toLowerCase() ? "page" : undefined}
                >
                  {s}
                </Link>
              ))}
            </div>
            <Share label="artist" />
          </div>
        )}
        {p.stats && (
          <small>
            {c.counts[p.id] ?? 0} dispatched copies · Local simulation
          </small>
        )}
        {work ? (
          <Product w={work} c={c} />
        ) : id && !entry ? (
          <p>This work is private or unavailable.</p>
        ) : entry && entry.kind !== "gallery" ? (
          <div className="artist-story">
            <Essay entry={entry} />
            <Share label="entry" />
          </div>
        ) : (
          <>
            {cover && (
              <div className="artist-feature">
                <ArtistViewer
                  key={frame}
                  frames={heroFrames}
                  start={
                    series && !tab
                      ? 2
                      : frame >= 0 &&
                          Number.isInteger(frame) &&
                          frame < heroFrames.length
                        ? frame
                        : 0
                  }
                  series={series}
                />
                <div className="artist-copy">
                  <small>
                    {tab === "about"
                      ? "About the artist"
                      : viewer
                        ? "Photographic series"
                        : lead
                          ? "Featured edition"
                          : "Artist profile"}
                  </small>
                  <h2>
                    {tab === "about"
                      ? p.name
                      : viewer
                        ? feature?.title
                        : lead?.title || p.tagline || p.name}
                  </h2>
                  {series && tab !== "about" && (
                    <em>Francesco Mariani &amp; Stawb Bose Sarkar</em>
                  )}
                  {p.avatar && <Pic src={p.avatar} alt={p.name} />}
                  {series ? (
                    <p>{intro}</p>
                  ) : entry ? (
                    <p>{entry.subtitle}</p>
                  ) : (
                    <p>
                      {intro === p.tagline && !lead && tab !== "about"
                        ? p.discipline
                        : intro}
                    </p>
                  )}
                  {!preview && (
                    <div className="artist-actions">
                      {tab === "about" ? (
                        source
                      ) : entry ? (
                        source
                      ) : series && feature ? (
                        <Link className="artist-cta" href={featurePath}>
                          Explore the series{" "}
                        </Link>
                      ) : lead ? (
                        <Link className="artist-cta" href={url(lead, c.people)}>
                          View {lead.kind === "books" ? "book" : "print"}{" "}
                        </Link>
                      ) : feature ? (
                        <Link className="artist-cta" href={featurePath}>
                          Open gallery{" "}
                        </Link>
                      ) : null}
                      {p.contact && (
                        <Link href="/contact">Contact via Club</Link>
                      )}
                      {p.social?.startsWith("https://") && (
                        <a href={p.social}>Elsewhere</a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            {entry && (
              <>
                {entry.blocks.some((b) => !b.image) && (
                  <Essay
                    entry={{
                      ...entry,
                      title: "",
                      subtitle: "",
                      image: "",
                      blocks: entry.blocks.filter((b) => !b.image),
                    }}
                  />
                )}
                <Share label="entry" />
                <Cards
                  list={works.filter((x) => x.gallery === entry.id)}
                  people={c.people}
                />
              </>
            )}
            {!entry &&
              sections
                .filter(
                  (s) =>
                    s !== "About" &&
                    (!tab || s.toLowerCase() === tab) &&
                    !(series && !tab && s === "Gallery"),
                )
                .map((s) => {
                  const k = s.toLowerCase(),
                    items = works.filter((w) => w.kind === k),
                    essays = entries.filter((e) => e.kind === k);
                  return (
                    <section className="artist-section" key={s}>
                      <h2>
                        {k === "books"
                          ? "Author’s Shelf"
                          : k === "bookshelf"
                            ? "Personal collection"
                            : s}
                      </h2>
                      {items.length ? (
                        <Cards list={items} people={c.people} />
                      ) : essays.length ? (
                        <div
                          className={
                            "artist-entries" +
                            (p.columns === 1 ? " single" : "")
                          }
                        >
                          {essays.map((e) => (
                            <Link
                              href={root + "/" + k + "/" + e.slug}
                              key={e.id}
                            >
                              {e.image && <Pic src={e.image} alt={e.title} />}
                              <div>
                                <small>
                                  {[
                                    e.date,
                                    e.places,
                                    e.kind === "gallery"
                                      ? e.blocks.filter((b) => b.image).length +
                                        " photographs"
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" / ")}
                                </small>
                                <h3>{e.title}</h3>
                                <p>{e.subtitle}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="tiles">
                          {personal.map((x) => (
                            <div key={x.id}>
                              <Pic src={x.image} alt={x.title} />
                              {x.url ? (
                                <Link href={x.url}>{x.title}</Link>
                              ) : (
                                x.title
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
            {series && !tab && (
              <section className="artist-section">
                <h2>From the series</h2>
                <div className="artist-contact">
                  {photos.map((f, i) => (
                    <Link href={featurePath + "?frame=" + (i + 1)} key={i}>
                      <Pic src={f.image} alt={f.text} />
                      <small>Plate {String(i + 1).padStart(2, "0")}</small>
                    </Link>
                  ))}
                </div>
                {source}
              </section>
            )}
            {tab &&
              !sections.some((s) => s.toLowerCase() === tab) &&
              !entry && (
                <p>
                  This section is currently private.{" "}
                  <Link href={root}>Return to the portfolio</Link>
                </p>
              )}
          </>
        )}
        {!preview && nextArtist && (
          <Link href={"/" + nextArtist.username} className="artist-next">
            <small>Next artist</small>
            <span>{nextArtist.name}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
