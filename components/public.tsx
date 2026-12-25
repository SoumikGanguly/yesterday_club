"use client";
import { useCallback } from "react";
import { useData } from "./ui";
import { catalog } from "@/lib/club";
import { repo } from "@/lib/local";
import { Browse } from "./archive";
import { slug } from "@/lib/world";
import { Cards, Footer, Letter, Pic } from "./paper";
import { Product, Storefront } from "./storefront";
import Link from "./journey-link";
const copy: Record<string, string[]> = {
  publish: [
    "Your photographs deserve more than a feed.",
    "A shelf for your books. A wall for your prints. Start with your existing Club account. Choose a name, arrange a storefront, then review a proof or a print format. No follower threshold. You need rights to publish your work. Prices cover production, packing and provisional platform and payment fees. Local previews and simulated earnings only.",
  ],
  about: [
    "Yesterday was a good day.",
    "We’re making a place for the photos you keep coming back to. Turn a journey into a book, discover independent voices and keep the whole collection on one shelf.",
  ],
  shipping: [
    "Shipping & returns",
    "This local shop simulates standard shipping. No goods ship. Use Club orders to follow simulated fulfilment. Contact the Club with your test order reference to request a mock return.",
  ],
  privacy: [
    "Privacy in this preview",
    "This browser stores your information. Use test data. Public pages display work you publish here. Anyone with access to this browser can inspect local storage. Unpublish in the Club to withdraw a page.",
  ],
  terms: [
    "Prototype terms",
    "All pricing, orders, printing and settlements are illustrative. No real payment is taken. Use only materials you have permission to share.",
  ],
  copyright: [
    "Respect the artist",
    "Share only work you own or have permission to publish. Report copyright and attribution concerns with a page link. This local queue sends no email.",
  ],
  trade: [
    "Trade partnerships",
    "Tell us about your bookshop, studio or exhibition in the local enquiry form.",
  ],
  contact: [
    "Write to the Club",
    "Use fictional details. This form records local enquiries and reports.",
  ],
};
export default function Public({ path }: { path: string[] }) {
  const [root, tab, id] = path;
  const c = useData(
    useCallback(async () => {
      const c = await catalog(),
        alias = await repo.read("alias", root.toLowerCase()),
        p = c.people.find(
          (x) => x.id === alias || x.username === root.toLowerCase(),
        );
      if (p && root !== p.username)
        location.replace(
          "/" + [p.username, ...path.slice(1)].join("/") + location.search,
        );
      return { ...c, p };
    }, [root, path]),
  );
  if (!c) return <p>Opening the collection…</p>;
  const info = Object.hasOwn(copy, root) ? copy[root] : undefined,
    product = c.live.find(
      (w) =>
        root === "shop" &&
        w.kind === "shop" &&
        w.slug === id &&
        slug(w.category) === tab,
    );
  return (
    <div className="press">
      {c.p ? (
        <Storefront p={c.p} c={c} path={path} />
      ) : info ? (
        <>
          <div className="duet">
            <div>
              <h1>{info[0]}</h1>
              <p>{info[1]}</p>
              {root === "publish" ? (
                <div className="links">
                  <Link href="/club/studio" className="btn">
                    Start publishing
                  </Link>
                  <Link href="/discover/artists">Meet creators</Link>
                </div>
              ) : (
                root !== "contact" && (
                  <Link href="/contact">Contact the Club</Link>
                )
              )}
            </div>
            {["contact", "trade"].includes(root) ? (
              <Letter />
            ) : (
              <Pic src="/journey.webp" alt="Open travel photobook" />
            )}
          </div>
          {root === "publish" && (
            <>
              <h2>Author’s Shelf · samples</h2>
              <Cards
                list={c.live.filter((w) => w.kind === "books").slice(0, 3)}
                people={c.people}
              />
            </>
          )}
        </>
      ) : product ? (
        <Product w={product} c={c} />
      ) : ["shop", "discover", "search"].includes(root) ? (
        <Browse path={path} c={c} />
      ) : (
        <>
          <h1>Off the shelf.</h1>
          <p>This page is private or unavailable.</p>
          <Link href="/discover">Explore public editions</Link>
        </>
      )}
      <Footer extra={c.config.footer} />
    </div>
  );
}
