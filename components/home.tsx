"use client";
import Link from "./journey-link";
import { Sticker } from "./sticker";
import { useState } from "react";
import { Cards, Faces, Footer, Letter, Pic } from "./paper";
import { useData, Cover } from "./ui";
import { catalog } from "@/lib/club";
import { artists, works, campaign } from "@/lib/world";
import { session } from "@/lib/local";
import { services } from "@/lib/services";
import { bindings, products, money } from "@/lib/catalogue";
import { PageArt } from "./render";
async function load() {
  const member = session();
  return {
    ...(await catalog()),
    member,
    books: (await services.bookshelf.list()).filter((b) => b.scope === "demo"),
    projects: member
      ? (await services.projects.list()).filter((b) => b.scope === "personal")
      : [],
  };
}
export function Home() {
  const data = useData(load),
    c = data?.config ?? campaign,
    books = data?.books ?? [],
    [idx, pick] = useState(0),
    [pg, turn] = useState(0),
    b = books[idx],
    [stamp, set] = useState(0);
  const live = data?.live ?? works,
    people = data?.people ?? artists;
  const parts: Record<string, React.ReactNode> = {
    Things: (
      <>
        <h2>What are we printing today?</h2>
        <div className="occasions">
          {[
            ["That road trip", "road", "templates/traveller"],
            ["Another year around the sun", "year", "templates/yearbook"],
            ["The people you love", "us", "templates/us"],
            ["Your first photo essay", "city", "templates/photographer"],
            ["Absolutely nothing special", "sea", "#create"],
          ].map(([title, photo, route]) => (
            <Link
              key={title}
              href={
                route === "#create"
                  ? "/photobooks#create"
                  : "/photobooks/" + route
              }
            >
              <Pic src={"/" + photo + ".jpg"} />
              <span>{title}</span>
            </Link>
          ))}
        </div>
        <h2>Things worth keeping.</h2>
        <div className="tiles">
          {[
            [
              "Photobooks",
              "Your camera roll, in print.",
              "/journey.webp",
              "/photobooks",
            ],
            ["Zines", "Stories worth holding.", "/city.jpg", "/shop/zines"],
            [
              "Prints & postcards",
              "Little pieces of yesterday.",
              "/sea.jpg",
              "/discover/prints",
            ],
            [
              "Travel accessories",
              "Made for the journey.",
              "/route.svg",
              "/shop",
            ],
          ].map(([title, text, img, url]) => (
            <Link key={url} href={url}>
              <Pic src={img} alt={title} />
              <h3>{title}</h3>
              {text}
            </Link>
          ))}
        </div>
      </>
    ),
    Make: (
      <div className="duet">
        <Pic
          src="/bindings.webp"
          alt="Softcover, hardcover and layflat binding samples"
        />
        <div>
          <h2>
            Off your phone.
            <br />
            On your shelf.
          </h2>
          <p>
            Choose a template, bring a PDF or ask us to design it. Invite
            friends to add photos and try Surprise Me for a first edit.
          </p>
          {bindings.map((x) => (
            <h3 key={x}>
              {x} · from{" "}
              {money(
                Math.min(
                  ...products
                    .filter((f) => f.binding === x)
                    .map((f) => f.pricePaise),
                ),
              )}
            </h3>
          ))}
          <Link className="btn" href="/photobooks">
            Make a book
          </Link>
        </div>
      </div>
    ),
    Discover: (
      <>
        <h2>Independent editions.</h2>
        <p className="preview-note">{c.collection} · Sample editions</p>
        <Cards
          list={live
            .toSorted(
              (a, b) =>
                Number(c.featured.includes(b.id)) -
                  Number(c.featured.includes(a.id)) ||
                b.date.localeCompare(a.date) ||
                a.kind.localeCompare(b.kind),
            )
            .slice(0, 4)}
          people={people}
        />
        <Link className="secondary" href="/discover">
          Discover new work
        </Link>
      </>
    ),
    Artists: (
      <>
        <h2>Meet the artists.</h2>
        <p className="preview-note">Local preview · Sample artist profiles</p>
        <Faces
          people={people
            .filter((p) => p.creator)
            .sort(
              (a, b) =>
                Number(c.artists.includes(b.username)) -
                Number(c.artists.includes(a.username)),
            )
            .slice(0, 3)}
        />
      </>
    ),
    Club: (
      <div className="duet">
        <div>
          <h2>A little more of you, with every book.</h2>
          <p>
            The books you make, the ones you collect, and all the places you’ve
            been. Watch your shelf grow, one story at a time.
          </p>
          <Link href="/club" className="btn">
            {data?.member ? "Open my Club" : "Join the Club"}
          </Link>
        </div>
        {b && (
          <div>
            <div className="rack">
              {books.map((x, i) => (
                <button
                  key={x.id}
                  onClick={() => {
                    pick(i);
                    turn(0);
                  }}
                  aria-label={x.title}
                >
                  <Cover b={x} />
                </button>
              ))}
            </div>
            <div className="folio">
              <PageArt b={b} p={pg ? b.pages[pg - 1] : b.front} small />
            </div>
            <div className="links">
              <button disabled={!pg} onClick={() => turn(pg - 1)}>
                Previous
              </button>
              Sample / {b.title} · {pg || "Cover"}
              <button
                disabled={pg === b.pages.length}
                onClick={() => turn(pg + 1)}
              >
                Turn page
              </button>
            </div>
          </div>
        )}
      </div>
    ),
    Passport: (
      <div className="duet">
        <article className="paperbook">
          <small>Yesterday Passport · Vol. 01 / Sample</small>
          <Sticker place={["Goa", "Ladakh", "Kerala"][stamp]} />
          <h3>{["Goa", "Ladakh", "Kerala"][stamp]} · Oct 2025</h3>
          <small>Art by Yesterday Club</small>
          <div className="links">
            <button disabled={!stamp} onClick={() => set(stamp - 1)}>
              Previous
            </button>
            {stamp + 1} / 36
            <button disabled={stamp === 2} onClick={() => set(stamp + 1)}>
              Next
            </button>
            <Link href="/club/bookshelf">View books</Link>
          </div>
        </article>
        <div>
          <h2>Some souvenirs don’t come from souvenir shops.</h2>
          <p>
            Collect artist-designed destination stickers with your travel books
            and fill a passport of your own.
          </p>
          <p className="preview-note">
            Digital preview · Physical passports are planned.
          </p>
          <Link href="/club/passport" className="secondary">
            Open passport
          </Link>
        </div>
      </div>
    ),
    Publish: (
      <div className="duet">
        <div>
          <h2>See how far your photographs can travel.</h2>
          <p>
            Publish your photo essays, sell your prints and discover where your
            work finds a home.
          </p>
          <p className="preview-note">
            Local preview · Sales and payouts are simulated.
          </p>
          <div className="links">
            <Link className="btn" href="/publish">
              Explore publishing
            </Link>
            <Link href="/discover/artists">Explore artists</Link>
          </div>
        </div>
        <Link href="/stawb">
          <Pic src="/change-3.jpg" alt="Change, a photographic diptych" />
          <small>
            yesterdayclub.in/stawb · Change / Francesco Mariani & Stawb Bose
            Sarkar
          </small>
        </Link>
      </div>
    ),
    Care: (
      <div className="duet">
        <Pic src="/journey.webp" alt="Printed travel spreads and book covers" />
        <div>
          <h2>Made slowly. Kept for years.</h2>
          <p>Compare paper finishes, bindings and page sizes.</p>
          <p className="preview-note">
            Product preview · We’ll share photographs from Assam when the first
            samples are ready.
          </p>
          <Link href="/photobooks" className="secondary">
            Explore our books
          </Link>
        </div>
      </div>
    ),
    Letter: (
      <div className="duet">
        <div>
          <h2>{c.newsletter}</h2>
          <p>
            Occasional photo essays, new editions and things worth printing.
          </p>
        </div>
        <Letter news />
      </div>
    ),
  };
  return (
    <div className="press home">
      {c.announcement && <p>{c.announcement}</p>}
      <div
        className={
          (c.desktop === campaign.desktop && !c.video
            ? "drive "
            : "campaign ") +
          c.theme +
          " " +
          c.position
        }
      >
        {c.video ? (
          <video
            muted
            playsInline
            loop
            autoPlay
            src={c.video}
            poster={c.desktop}
          />
        ) : (
          <picture>
            <source media="(max-width:650px)" srcSet={c.mobile} />
            <Pic
              hero
              src={c.desktop}
              alt={
                c.desktop === campaign.desktop
                  ? "A family looking out through the windscreen of a blue car at dusk"
                  : "Yesterday Club campaign"
              }
            />
          </picture>
        )}
        <div>
          <h1>{c.title}</h1>
          <p>{c.copy}</p>
          <div className="links">
            <Link className="btn" href={c.first}>
              {c.primary}
            </Link>
            <Link className="secondary" href={c.second}>
              {c.secondary}
            </Link>
          </div>
        </div>
      </div>
      {data?.member && (
        <p>
          Welcome back, {data.member.name.split(" ")[0]}.{" "}
          <Link href="/club/projects">
            Open your projects ({data.projects.length})
          </Link>
        </p>
      )}
      {c.sections
        .split(",")
        .map(
          (x) =>
            parts[x.trim()] && <section key={x}>{parts[x.trim()]}</section>,
        )}
      <Footer extra={c.footer} />
    </div>
  );
}
