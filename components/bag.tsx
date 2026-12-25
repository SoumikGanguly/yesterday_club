"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, Minus, Truck, Check } from "lucide-react";
import { services } from "@/lib/services";
import { type Bag, subtotal } from "@/lib/local";
import { goods, works, makeLine, type Work } from "@/lib/world";
import { money, spec, shipping } from "@/lib/catalogue";
import { campaignPath } from "@/lib/campaign";
import { Cover } from "./ui";
import { Pic } from "./paper";
import Link from "./journey-link";
import { ShopArt } from "./shop-art";
export function Quantity({
  q,
  change,
  max = 999,
  disabled = false,
}: {
  q: number;
  change: (q: number) => void;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <div className="bag-qty">
      <button
        type="button"
        disabled={disabled || q <= 1}
        aria-label="Reduce quantity"
        onClick={() => change(q - 1)}
      >
        <Minus size={15} />
      </button>
      <span>{q}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || q >= max}
        onClick={() => change(q + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
export function BagDrawer({ standalone = false }: { standalone?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null),
    router = useRouter(),
    [bag, set] = useState<Bag>(),
    [msg, note] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let live = true;
    services.cart
      .bag()
      .then((x) => {
        if (live) set(x);
      })
      .catch(() => note("Could not read the bag. Reload to try again."));
    return () => {
      live = false;
      el.close();
    };
  }, []);
  function close() {
    if (standalone) router.replace(campaignPath("/shop"));
    else router.back();
  }
  async function edit(x: Bag[number], qty: number) {
    if (busy) return;
    wait(true);
    note("");
    try {
      if (!qty) await services.cart.remove(x.id);
      else if ("work" in x) {
        const w =
          goods.find((w) => w.id === x.work) ??
          (await services.repo.read("work", x.work)) ??
          works.find((w) => w.id === x.work);
        if (
          w?.limit &&
          qty + ((await services.repo.read("stock", w.id)) ?? 0) > w.limit
        )
          throw Error("No more copies available in this edition.");
        await services.cart.addLine({ ...x, qty });
      } else await services.cart.add({ ...x, qty });
      set(await services.cart.bag());
      window.dispatchEvent(new Event("yc:bag"));
    } catch (e) {
      note(String(e));
    } finally {
      wait(false);
    }
  }
  const sum = subtotal(bag ?? []),
    remaining = Math.max(0, spec.freeAt - sum),
    items = bag?.reduce((n, x) => n + (x.qty ?? 1), 0) ?? 0;
  const extras = goods
    .filter((w) => !bag?.some((x) => "work" in x && x.work === w.id))
    .sort((a, b) => a.variants[0].price - b.variants[0].price)
    .slice(0, 3);
  function extra(w: Work) {
    return (
      <button
        key={w.id}
        disabled={busy}
        onClick={() => edit(makeLine(w, w.variants[0], 1, []), 1)}
        aria-label={"Add " + w.title}
      >
        <ShopArt w={w} />
        <b>{w.title}</b>
        <span>
          {money(w.variants[0].price)}
          <Plus size={18} />
        </span>
      </button>
    );
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="bag-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="bag-modal"
    >
      <div className={"bag-sheet press" + (!extras.length ? " no-extras" : "")}>
        <div className="bag-head">
          <h2 id="bag-title">
            Your bag <span>({items})</span>
          </h2>
          <button aria-label="Close bag" onClick={close}>
            <X />
          </button>
        </div>
        <div className="bag-scroll">
          <div className="basket">
            {!bag ? (
              <p>Opening your bag…</p>
            ) : !bag.length ? (
              <div className="empty-bag">
                <h3>Room for a story.</h3>
                <p>Your bag is empty.</p>
                <Link href="/shop" className="btn">
                  Explore the shop
                </Link>
              </div>
            ) : (
              bag.map((x) => {
                const w =
                  "work" in x ? goods.find((g) => g.id === x.work) : undefined;
                return (
                  <article key={x.id}>
                    <div className="bag-art">
                      {w ? (
                        <ShopArt w={w} />
                      ) : "work" in x ? (
                        <Pic src={x.image} alt={x.title} />
                      ) : (
                        <Cover b={x} />
                      )}
                    </div>
                    <div>
                      <strong>
                        {"work" in x ? (
                          <Link href={x.url}>{x.title}</Link>
                        ) : (
                          x.title
                        )}
                      </strong>
                      <p>
                        {"work" in x
                          ? x.variant
                          : [
                              x.publicationType === "zine" ? "Zine" : "",
                              x.binding,
                              x.widthMm + " × " + x.heightMm + " mm",
                              x.pages.length + " pages",
                              x.paper,
                              x.material,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                      </p>
                      <div className="bag-actions">
                        <Quantity
                          disabled={busy}
                          q={x.qty ?? 1}
                          change={(q) => edit(x, q)}
                        />
                        <button disabled={busy} onClick={() => edit(x, 0)}>
                          Remove
                        </button>
                        {"work" in x ? null : (
                          <Link href={"/studio/" + x.id}>Edit project</Link>
                        )}
                      </div>
                    </div>
                    <b>{money(subtotal([x]))}</b>
                  </article>
                );
              })
            )}
          </div>
          {bag?.some((x) => !("work" in x)) && (
            <div className="bag-info">
              Personal book discounts ·{" "}
              {spec.discounts
                .map(([n, p]) => n + "+ save " + p + "%")
                .reverse()
                .join(" / ")}
              . Edits require a fresh approval.
            </div>
          )}
        </div>
        {!!extras.length && (
          <aside className="bag-picks">
            <h3>Complete your set</h3>
            <div>{extras.map(extra)}</div>
          </aside>
        )}
        <div className="bag-total">
          <output role="alert">{msg}</output>
          <div>
            <strong>Subtotal</strong>
            <b>{money(sum)}</b>
          </div>
          <div className="ship-meter" aria-live="polite">
            <span>
              {remaining ? <Truck size={17} /> : <Check size={17} />}
              {remaining
                ? money(remaining) + " away from free shipping"
                : "Free standard shipping unlocked"}
            </span>
            <progress
              aria-label="Free shipping progress"
              max={spec.freeAt}
              value={Math.min(sum, spec.freeAt)}
            />
          </div>
          {items > 0 && (
            <>
              <div>
                Standard shipping{" "}
                <span>{shipping(sum) ? money(shipping(sum)) : "Free"}</span>
              </div>
              <Link
                href="/checkout"
                className="bag-checkout"
                aria-label="Checkout"
              >
                <span>Checkout</span>
                <span>{money(sum + shipping(sum))}</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
