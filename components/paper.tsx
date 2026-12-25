"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "./journey-link";
import { useState } from "react";
import { money } from "@/lib/catalogue";
import { type Work, type Profile, url, isZine } from "@/lib/world";
import { archive, save, ticket } from "@/lib/club";
import { session } from "@/lib/local";
export function Pic({
  src,
  alt = "",
  hero = false,
}: {
  src: string;
  alt?: string;
  hero?: boolean;
}) {
  return src ? (
    <Image
      src={src}
      alt={alt}
      width={1400}
      height={960}
      sizes={hero ? "100vw" : "(max-width:700px) 95vw, 38vw"}
      loading={hero ? "eager" : "lazy"}
      className="yc-photo"
    />
  ) : null;
}
export function Cards({ list, people }: { list: Work[]; people: Profile[] }) {
  return (
    <div className="tiles">
      {list.map((w) => (
        <Link key={w.id} href={url(w, people)}>
          <div className={"print " + w.kind}>
            <Pic src={w.image} alt={w.title} />
          </div>
          <small>
            {isZine(w)
              ? "Zine"
              : w.kind === "shop"
                ? w.category
                : w.kind === "books"
                  ? "Book"
                  : "Art print"}{" "}
            {w.limit ? "· Limited edition" : ""}
          </small>
          <h3>{w.title}</h3>
          {people.find((p) => p.id === w.owner)?.name ??
            "Yesterday Club"} ·{" "}
          {money(Math.min(...w.variants.map((v) => v.price)))}
        </Link>
      ))}
    </div>
  );
}
export function Faces({ people }: { people: Profile[] }) {
  return (
    <div className="tiles">
      {people.map((a) => (
        <Link href={"/" + a.username} key={a.id}>
          <Pic src={a.hero} alt={a.name} />
          <small>
            {a.discipline} · {a.city || "Portfolio"}
          </small>
          <h3>{a.name}</h3>
          {a.tagline}
        </Link>
      ))}
    </div>
  );
}
export function Flip({ images, title }: { images: string[]; title: string }) {
  const [page, set] = useState(0);
  if (!images.length) return null;
  return (
    <div className="flip">
      <Pic
        src={images[page] || images[0]}
        alt={title + " · " + (page + 1)}
        hero
      />
      {images.length > 1 && (
        <div className="links">
          <button disabled={!page} onClick={() => set(page - 1)}>
            Previous
          </button>
          {page + 1} / {images.length}
          <button
            disabled={page + 1 >= images.length}
            onClick={() => set(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
export function Share({ label }: { label: string }) {
  const router = useRouter();
  const [msg, set] = useState("");
  return (
    <div className="links">
      <button
        onClick={async () => {
          if (!session()) {
            router.push("/club");
            return;
          }
          const a = await archive(),
            path = location.pathname;
          const on = a.saved.includes(path);
          a.saved = on ? a.saved.filter((x) => x !== path) : [...a.saved, path];
          await save(a);
          set(on ? "Removed" : "Saved to Club");
        }}
      >
        Save {label}
      </button>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              location.origin + location.pathname,
            );
            set("Local link copied");
          } catch {
            set(location.href);
          }
        }}
      >
        Share
      </button>
      <Link href="/contact">Report</Link>
      <span role="status">{msg}</span>
    </div>
  );
}
export function Letter({ news = false }: { news?: boolean }) {
  const [msg, set] = useState("");
  return (
    <form
      className="fields"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        await ticket(
          String(f.get("type") || "Newsletter"),
          String(f.get("email")),
          String(f.get("body") || "Consent · " + new Date().toISOString()),
        );
        set("Recorded in this browser. No email sent.");
      }}
    >
      {!news && (
        <>
          <select aria-label="Topic" name="type">
            {[
              "General",
              "Trade",
              "Copyright",
              "Impersonation",
              "Inappropriate content",
              "Incorrect attribution",
              "Storefront",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <textarea
            name="body"
            required
            placeholder="Message and relevant page link"
            aria-label="Message"
          />
        </>
      )}
      <input
        name="email"
        required
        type="email"
        placeholder="Your email"
        aria-label="Email"
      />
      <label>
        <input type="checkbox" required />{" "}
        {news ? "I agree to receive occasional letters." : "Save my enquiry."}{" "}
        Local simulation only.
      </label>
      <button className="btn">{news ? "Subscribe" : "Submit enquiry"}</button>
      <output>{msg}</output>
    </form>
  );
}
export function Footer({ extra = "" }: { extra?: string }) {
  const [label, path] = extra.split("|");
  return (
    <footer className="tiles">
      {Object.entries({
        "Make something": {
          Photobooks: "/photobooks",
          Zines: "/shop/zines",
          Shop: "/shop",
          "Upload your design": "/photobooks/upload",
          "Design assistance": "/photobooks/assisted",
        },
        "The Club": {
          "Join the Club": "/club",
          Bookshelf: "/club/bookshelf",
          Passport: "/club/passport",
          Travels: "/club/travels",
          Stories: "/club/stories",
        },
        "For creators": {
          Publish: "/publish",
          Artists: "/discover/artists",
          "Design guides": "/photobooks/upload",
          Studio: "/club/studio",
          ...(path?.match(/^\/[a-z-]+$/) ? { [label]: path } : {}),
        },
        "Useful information": {
          About: "/about",
          Contact: "/contact",
          Tracking: "/club/orders",
          "Shipping & returns": "/shipping",
          Privacy: "/privacy",
          Terms: "/terms",
          Copyright: "/copyright",
        },
      }).map(([h, links]) => (
        <div key={h}>
          <h3>{h}</h3>
          {Object.entries(links).map(([l, u]) => (
            <Link href={u} key={l}>
              {l}
            </Link>
          ))}
        </div>
      ))}
    </footer>
  );
}
