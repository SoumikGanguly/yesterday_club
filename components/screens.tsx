"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useCallback } from "react";
import { services as s } from "@/lib/services";
import { campaignPath } from "@/lib/campaign";
import { Cover, Stamp, useData, NewBook } from "./ui";
import { Gate } from "./access";
import { Summary } from "./studio";
import { Reader } from "./reader";
import Link from "./journey-link";
import { subtotal, total, type Customer } from "@/lib/local";
import { money, shipping, linePrice, spec } from "@/lib/catalogue";
import { quote, uid, type Book } from "@/lib/document";
export { Admin } from "./admin";
export function Passport() {
  const data = useData(
    useCallback(async () => {
      const id = s.auth.current()?.id;
      return id ? await s.repo.read("passport", id) : null;
    }, []),
  );
  return (
    <>
      <h1>Yesterday Passport</h1>
      <p>
        Each confirmed destination gets a sticker when its order is dispatched.
      </p>
      {!data ? (
        <Link className="btn" href="/account/access">
          Member access
        </Link>
      ) : (
        data.map((v) => (
          <section key={v.number}>
            <h2>
              Volume {v.number} · {v.pages} pages
            </h2>
            <div className="panel">
              {v.stickers.length
                ? v.stickers.map((item, i) => (
                    <div key={i}>
                      <Stamp />
                      <h3>{item.destination}</h3>Page {item.page} · {item.dates}
                      <small>Yesterday Club</small>
                    </div>
                  ))
                : "Your first page is waiting."}
            </div>
          </section>
        ))
      )}
    </>
  );
}
export function Edition() {
  const { revision } = useParams<{ revision: string }>(),
    item = useData(
      useCallback(() => s.repo.read("shelf", revision), [revision]),
    );
  return item &&
    item.member === s.auth.current()?.id &&
    item.eligibility !== "revoked" ? (
    <>
      <Summary b={item.book} />
      <p>Private edition · {item.book.locations.join(", ")}</p>
      <Reader b={item.book} />
    </>
  ) : (
    <p>Open this book in its owner account.</p>
  );
}
function Rows({
  books,
  edit,
}: {
  books: Book[];
  edit?: (b: Book, q: number) => Promise<void>;
}) {
  return (
    <div className="basket">
      {books.map((b) => (
        <article key={b.id}>
          <div className="basketcover">
            <Cover b={b} />
          </div>
          <div>
            <Summary b={b} />
            <small>
              {money(quote(b))} each ·{" "}
              {b.revision ? "Approved copy" : "Reapproval required"}
            </small>
            {edit && (
              <div className="tools">
                <Link href={"/studio/" + b.id}>Edit project</Link>
                <button onClick={() => edit(b, 0)}>Remove</button>
              </div>
            )}
          </div>
          <div>
            {edit ? (
              <div className="tools">
                <button
                  aria-label="Reduce quantity"
                  disabled={(b.qty ?? 1) <= 1}
                  onClick={() => edit(b, (b.qty ?? 1) - 1)}
                >
                  −
                </button>
                {b.qty ?? 1}
                <button
                  aria-label="Increase quantity"
                  onClick={() => edit(b, (b.qty ?? 1) + 1)}
                >
                  +
                </button>
              </div>
            ) : (
              <small>{b.qty ?? 1} copies</small>
            )}
            <strong>{money(linePrice(quote(b), b.qty ?? 1))}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}
function Totals({ books }: { books: Book[] }) {
  return (
    <div className="totals">
      <div>
        Books <b>{money(subtotal(books))}</b>
      </div>
      <div>
        Standard shipping <b>{money(shipping(subtotal(books)))}</b>
      </div>
      <div>
        Total <b>{money(total(books))}</b>
      </div>
    </div>
  );
}
export function Cart() {
  const [tick, refresh] = useState(0),
    data = useData(
      useCallback(async () => ({ tick, books: await s.cart.list() }), [tick]),
    );
  if (!data) return <p>Opening bag…</p>;
  const books = data.books;
  return (
    <>
      <h1>Your bag</h1>
      <p>
        Editing a design removes its approved copy from the bag. Review it again
        to add the new edition.
      </p>
      {!books.length ? (
        <NewBook />
      ) : (
        <section className="shopping">
          <Rows
            books={books}
            edit={async (b, q) => {
              if (q) await s.cart.add({ ...b, qty: q });
              else await s.cart.remove(b.id);
              refresh(tick + 1);
            }}
          />
          <div className="invoice">
            <h2>Order summary</h2>
            <Totals books={books} />
            <small>
              Identical copies per edition ·{" "}
              {spec.discounts
                .map(([min, pct]) => min + "+ save " + pct + "%")
                .reverse()
                .join(" / ")}
              . Free standard delivery from {money(spec.freeAt)} after
              discounts.
            </small>
            <Link className="btn" href="/checkout">
              Checkout
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
export function Checkout() {
  return (
    <section>
      <h1>Checkout</h1>
      <p>
        Simulated payment only. Use fictional information. No money moves and no
        shipment is sent.
      </p>
      <Gate>
        <Payment />
      </Gate>
    </section>
  );
}
function Payment() {
  const books = useData(s.cart.list),
    m = s.auth.current()!,
    router = useRouter();
  const [id] = useState(uid),
    [error, note] = useState(""),
    [busy, wait] = useState(false),
    [same, set] = useState(true);
  if (!books?.length) return <Link href="/cart">Open bag</Link>;
  return (
    <section className="shopping">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const f = new FormData(e.currentTarget),
            v = (k: string) => String(f.get(k)),
            customer: Customer = {
              name: v("name"),
              email: v("email"),
              phone: v("phone"),
              address: v("address"),
              billing: same ? v("address") : v("billing"),
              method: v("method"),
              delivery: "Standard",
            };
          const result = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
            "value",
          );
          wait(true);
          try {
            const order = await s.payment.confirm(
              id,
              books,
              customer,
              result === "success"
                ? "success"
                : result === "failure"
                  ? "failure"
                  : "cancel",
            );
            for (const b of books) await s.cart.remove(b.id);
            router.push(campaignPath("/order/" + order.id));
          } catch (e) {
            note(String(e));
            wait(false);
          }
        }}
      >
        <h2>Contact</h2>
        <label>
          Full name
          <input required name="name" defaultValue={m.name} />
        </label>
        <label>
          Email
          <input type="email" required name="email" defaultValue={m.email} />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" required defaultValue={m.phone} />
        </label>
        <label>
          Shipping address with city and PIN
          <textarea name="address" required minLength={10} />
        </label>
        <label>
          <input type="checkbox" checked={same} onChange={() => set(!same)} />{" "}
          Billing address is the same
        </label>
        {!same && (
          <label>
            Billing address
            <textarea name="billing" required minLength={10} />
          </label>
        )}
        <label>
          Delivery
          <select>
            <option>Standard</option>
          </select>
        </label>
        <label>
          Mock payment method
          <select name="method">
            <option>UPI</option>
            <option>Card simulation</option>
            <option>Net banking</option>
          </select>
        </label>
        <button className="btn" disabled={busy} value="success">
          Confirm mock payment · {money(total(books))}
        </button>
        <div className="tools">
          <button disabled={busy} value="failure">
            Simulate failure
          </button>
          <button disabled={busy} value="cancel">
            Cancel payment
          </button>
        </div>
        <strong role="alert">{error}</strong>
      </form>
      <div className="invoice">
        <Rows books={books} />
        <Totals books={books} />
      </div>
    </section>
  );
}
export function Receipt() {
  const { orderId } = useParams<{ orderId: string }>();
  const data = useData(
    useCallback(
      async () => ({
        order: await s.repo.read("purchase", orderId),
        draft: await s.orders.get(orderId),
      }),
      [orderId],
    ),
  );
  if (!data) return <p>Loading…</p>;
  if (data.draft)
    return (
      <>
        <h1>Order draft</h1>
        <p>
          {data.draft.books.map((b) => b.title).join(", ")} · Saved locally. No
          order was placed.
        </p>
      </>
    );
  const o = data.order;
  return o && o.member === s.auth.current()?.id ? (
    <>
      <small>MOCK ORDER · {o.id}</small>
      <h1>A place on your shelf.</h1>
      <p>
        {o.status} · {money(o.totalPaise)} · {o.customer.delivery} ·{" "}
        {o.customer.address}
      </p>
      <Rows books={o.books} />
      <p>This is a simulated order. No payment or delivery took place.</p>
      <div className="tools">
        <Link className="btn" href="/account/bookshelf">
          View my bookshelf
        </Link>
        <Link className="secondary" href="/photobooks">
          Make another book
        </Link>
      </div>
    </>
  ) : (
    <p>Order unavailable. Sign in with the ordering account.</p>
  );
}
