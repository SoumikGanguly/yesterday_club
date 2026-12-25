"use client";
import { useCallback, useState } from "react";
import { services as s } from "@/lib/services";
import { mock } from "@/lib/mock";
import { money, papers, spec, rules } from "@/lib/catalogue";
import { works, makeLine, artists, earnings } from "@/lib/world";
import { Office } from "./finance";
import {
  createBook,
  layouts,
  spineWidth,
  templates,
  products,
  quote,
  type Book,
} from "@/lib/document";
import { stages, type Job, type Purchase } from "@/lib/local";
import { download, sheets, pt } from "@/lib/preflight";
import { Reader } from "./reader";
import { Thumb } from "./render";
import { useData } from "./ui";
const modules = [
  "Overview",
  "Orders",
  "Projects",
  "Assisted design",
  "Production",
  "Catalogue",
  "Templates",
  "Club",
  "Publishing",
];
async function demo(seed: boolean) {
  await s.admin.reset();
  const ids = {
    approval: "demo-edition",
    brief: "demo-brief",
    job: "demo-failed",
    purchase: "demo-order",
    shelf: "demo-edition",
    contribution: "demo-friend",
    passport: "demo-member",
  } as const;
  for (const k of Object.keys(ids) as (keyof typeof ids)[])
    await s.repo.remove(k, ids[k]);
  await s.repo.remove("ledger", "demo-order-work-00-0");
  if (!seed) return;
  const edition = works[0],
    line = makeLine(edition, edition.variants[0], 1, artists),
    date = new Date().toISOString();
  await s.repo.put("ledger", "demo-order-" + line.id, {
    id: "demo-order-" + line.id,
    creator: edition.owner,
    collector: "demo-member",
    date,
    order: ids.purchase,
    region: "Goa",
    line,
    status: "Pending",
    fulfilment: "Payment received",
    adjustment: 0,
    ...earnings(line.price, edition.variants[0].cost, 12),
  });
  const books = templates.map((t, i) =>
    createBook(
      t,
      t.title,
      products.find(
        (p) =>
          p.binding === ["Hardcover", "Softcover", "Layflat", "Hardcover"][i],
      )!,
      true,
    ),
  );
  for (const b of books) await s.projects.save(b);
  const book = {
    ...books[0],
    revision: ids.approval,
    locations: ["Ladakh", "Goa"],
  };
  const customer = {
    name: "Fictional traveller",
    email: "demo@example.invalid",
    address: "Demo Lane",
    phone: "0000000000",
    method: "Simulated",
    delivery: "Standard",
    billing: "Demo Lane",
  };
  await s.repo.put("approval", book.revision, book);
  await s.repo.put("shelf", book.revision, {
    member: "demo-member",
    visibility: "private",
    eligibility: "pending",
    book,
    order: ids.purchase,
    id: book.revision,
  });
  await s.repo.put("purchase", ids.purchase, {
    id: ids.purchase,
    member: "demo-member",
    customer,
    books: [book],
    lines: [line],
    totalPaise: quote(book) + line.price,
    status: "Payment received",
    history: [{ status: "Payment received", date: new Date().toISOString() }],
  });
  await s.repo.put("brief", ids.brief, {
    ...customer,
    id: "demo-member",
    ref: ids.brief,
    created: new Date().toISOString(),
    notes: "A train journey across India",
    type: "Hardcover",
    status: "New",
  });
  await s.repo.put("job", ids.job, {
    id: ids.job,
    project: book.id,
    revision: book.revision,
    status: "failed",
    format: "PDF",
    validation: [],
    reason: "Simulated worker timeout",
    created: new Date().toISOString(),
  });
  await s.repo.put("contribution", ids.contribution, {
    id: ids.contribution,
    project: book.id,
    name: "Demo friend",
    date: new Date().toISOString(),
    status: "pending",
    token: "demo",
    photo: {
      asset: { source: "sample", name: "sea" },
      name: "Coast",
      width: 1000,
      height: 667,
    },
  });
  const { PDFDocument } = await import("pdf-lib"),
    doc = await PDFDocument.create(),
    manual = {
      ...books[1],
      id: "demo-manual",
      title: "Fictional design study",
    };
  for (const sheet of sheets(manual)) {
    const p = doc.addPage([(sheet.width + 6) * pt, (sheet.height + 6) * pt]);
    p.drawText("Yesterday Club / " + sheet.label, { x: 36, y: 80 });
  }
  const file = new Blob([new Uint8Array(await doc.save())], {
      type: "application/pdf",
    }),
    asset = await s.assets.save(file, file);
  await s.projects.save({
    ...manual,
    manual: {
      original: asset,
      confirmed: true,
      report: [{ page: 0, level: "Manual review", message: "Fictional PDF" }],
    },
  });
}
function previewFile(job: Job) {
  if (job.file)
    download(job.file, job.id + (job.format === "PDF" ? ".pdf" : ".zip"));
}
function OrderRow({ o, refresh }: { o: Purchase; refresh: () => void }) {
  const index = stages.indexOf(o.status);
  return (
    <details>
      <summary>
        {o.id} · {o.status} · {money(o.totalPaise)}
      </summary>
      <p>
        {o.customer.name} · {o.customer.email} · {o.customer.phone} ·{" "}
        {o.customer.address}
      </p>
      <p>
        Mock payment {index >= 9 ? o.status : "received"} · Production{" "}
        {o.status} · Shipping{" "}
        {index === 7 || index === 8 ? o.status : "Inactive"}
      </p>
      {o.lines?.map((l) => (
        <p key={l.id}>
          {l.title} · {l.variant} × {l.qty} · {l.creator || "House"} ·{" "}
          {l.revision} · {money(l.price * l.qty)} · {o.status}
        </p>
      ))}
      {o.books.map((b) => (
        <p key={b.id}>
          {b.title} · {b.binding} · {b.widthMm} × {b.heightMm} mm · {b.paper} ·{" "}
          {b.material} · {b.pages.length} pages × {b.qty ?? 1} · {b.revision}
        </p>
      ))}
      {o.history.map((h) => (
        <small key={h.status}>
          {h.status} · {h.date}
          <br />
        </small>
      ))}
      <div className="tools">
        {stages
          .filter(
            (st, i) => index < 9 && ((i === index + 1 && i < 9) || i >= 9),
          )
          .map((st) => (
            <button
              key={st}
              onClick={async () => {
                await s.transition(o.id, st);
                refresh();
              }}
            >
              {st}
            </button>
          ))}
      </div>
    </details>
  );
}
export function Admin() {
  const [logged, login] = useState(false),
    [tab, set] = useState("Overview"),
    [tick, bump] = useState(0),
    [preview, show] = useState<Book>(),
    [msg, note] = useState("");
  const refresh = () => bump((v) => v + 1);
  const data = useData(
    useCallback(
      async () =>
        logged
          ? {
              tick,
              books: await mock.projects.list(),
              members: (await s.repo.list("account")).map(
                ({ id, name, email }) => ({ id, name, email }),
              ),
              orders: await s.repo.list("purchase"),
              jobs: await s.repo.list("job"),
              briefs: await s.repo.list("brief"),
              copies: await s.repo.list("approval"),
              shelf: await s.repo.list("shelf"),
              art: await s.repo.list("art"),
              volumes: await s.repo.list("passport"),
            }
          : null,
      [logged, tick],
    ),
  );
  async function run(b: Book, format: Job["format"], id?: string) {
    note("Preparing files…");
    try {
      const job = await (await import("@/lib/export")).runExport(b, format, id);
      previewFile(job);
      note(job.reason ?? job.status);
    } catch (e) {
      note(String(e));
    }
    refresh();
  }
  if (!logged)
    return (
      <section className="narrow">
        <h1>Club office</h1>
        <p>
          Local administrator simulation. Includes private demo and customer
          data on this device. No production access controls.
        </p>
        <button
          className="btn"
          onClick={() => {
            sessionStorage.setItem("yc:office", "open");
            login(true);
          }}
        >
          Enter mock admin
        </button>
      </section>
    );
  if (!data) return <p>Opening office…</p>;
  const { books, orders, briefs, jobs, copies } = data;
  const counts = {
    Orders: orders.length,
    "Active projects": books.length,
    Enquiries: briefs.length,
    "Pending jobs": jobs.filter(
      (j) => j.status === "running" || j.status === "pending integration",
    ).length,
    "Failed exports": jobs.filter((j) => j.status === "failed").length,
    "Mock revenue": money(
      orders.reduce(
        (n, o) =>
          n + (["Cancelled", "Refunded"].includes(o.status) ? 0 : o.totalPaise),
        0,
      ),
    ),
  };
  return (
    <section className="office">
      <small>YESTERDAY CLUB / LOCAL ADMIN</small>
      <h1>{tab}</h1>
      <div className="tools">
        {modules.map((m) => (
          <button
            key={m}
            aria-pressed={m === tab}
            onClick={() => {
              set(m);
              show(undefined);
              refresh();
            }}
          >
            {m}
          </button>
        ))}
        <button
          onClick={() => {
            sessionStorage.removeItem("yc:office");
            login(false);
          }}
        >
          End session
        </button>
      </div>
      <p role="status">{msg}</p>
      {tab === "Publishing" && <Office />}
      {tab === "Overview" && (
        <>
          <div className="metrics">
            {Object.entries(counts).map(([label, v]) => (
              <div key={label}>
                {label}
                <h2>{v}</h2>
              </div>
            ))}
          </div>
          <p>
            Development fixtures · fictional customers and orders only. Reset
            removes the labelled sample projects, bag items and fixture records.
          </p>
          <div className="tools">
            {[false, true].map((seed) => (
              <button
                key={String(seed)}
                onClick={async () => {
                  await demo(seed);
                  note(seed ? "Fictional fixtures ready" : "Samples removed");
                  refresh();
                }}
              >
                {seed ? "Seed samples" : "Reset samples"}
              </button>
            ))}
          </div>
        </>
      )}
      {tab === "Orders" &&
        (orders.length
          ? orders.map((o) => <OrderRow o={o} refresh={refresh} key={o.id} />)
          : "No simulated orders yet.")}
      {tab === "Projects" && (
        <>
          {preview && <Reader b={preview} />}
          {books.map((b) => (
            <details key={b.id}>
              <summary>
                {b.title} · {b.manual ? "PDF" : b.template} · {b.scope}
              </summary>
              <button className="secondary" onClick={() => show(b)}>
                Preview project
              </button>
              {b.manual && (
                <>
                  <button
                    onClick={async () =>
                      download(
                        await s.assets.read(b.manual!.original, "original"),
                        "original.pdf",
                      )
                    }
                  >
                    Original PDF
                  </button>
                  <p>{b.manual.report.map((r) => r.message).join(" / ")}</p>
                </>
              )}
              <div className="tools">
                {b.library.map((a) => (
                  <button
                    key={a.name}
                    onClick={async () =>
                      download(await s.assets.read(a.asset, "original"), a.name)
                    }
                  >
                    <Thumb a={a.asset} />
                    {a.name}
                  </button>
                ))}
              </div>
              {copies
                .filter((c) => c.id === b.id)
                .map((c) => (
                  <button key={c.revision} onClick={() => show(c)}>
                    Approved {c.revision}
                  </button>
                ))}
            </details>
          ))}
        </>
      )}
      {tab === "Assisted design" &&
        (briefs.length
          ? briefs.map((q) => (
              <article key={q.ref}>
                <h2>
                  {q.ref} · {q.type}
                </h2>
                {q.name} · {q.email} · {q.phone}
                <p>{q.notes}</p>
                <select
                  aria-label="Enquiry status"
                  value={q.status}
                  onChange={async (e) => {
                    await s.repo.put("brief", q.ref, {
                      ...q,
                      status: e.target.value,
                    });
                    refresh();
                  }}
                >
                  {["New", "Contacted", "Designing", "Closed"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </article>
            ))
          : "No design briefs yet.")}
      {tab === "Production" && (
        <>
          <p>
            Prototype exports only. Interchange includes project JSON, manifest
            and editable SVG pages or supplied PDFs. Native CDR requires
            licensed conversion.
          </p>
          {copies.map((c) => (
            <article key={c.revision}>
              <strong>{c.title}</strong> · {c.revision}
              <div className="tools">
                {(["PDF", "Interchange", "CDR"] as const).map((k) => (
                  <button key={k} onClick={() => run(c, k)}>
                    {k}
                  </button>
                ))}
              </div>
            </article>
          ))}
          {jobs.map((j) => (
            <article key={j.id}>
              {j.format} · {j.status} · {j.reason} · {j.created}
              <small>
                {j.id} · {j.revision}
              </small>
              {j.file && (
                <button onClick={() => previewFile(j)}>Download</button>
              )}
              {j.status === "failed" && (
                <button
                  onClick={() =>
                    run(
                      copies.find((b) => b.revision === j.revision)!,
                      j.format,
                      j.id,
                    )
                  }
                >
                  Retry
                </button>
              )}
              <details>
                <summary>Validation</summary>
                {j.validation.map((v, i) => (
                  <p key={i}>
                    {v.level} · {v.message}
                  </p>
                ))}
              </details>
            </article>
          ))}
        </>
      )}
      {tab === "Catalogue" && (
        <>
          {products.map((p) => (
            <p key={p.id}>
              {p.binding} / {p.name} · {p.min} pages · {money(p.pricePaise)} ·
              spine {spineWidth(createBook(templates[0], "Test", p))} mm
            </p>
          ))}
          <pre>{JSON.stringify({ rules, papers, spec }, null, 2)}</pre>
        </>
      )}
      {tab === "Templates" &&
        templates.map((t) => (
          <article key={t.slug}>
            <h2>{t.family}</h2>
            {t.intro} · {t.bg} · Available for all formats
            <p>{Object.keys(layouts).join(" / ")}</p>
          </article>
        ))}
      {tab === "Club" && (
        <>
          <h2>Members</h2>
          {data.members.map((m) => (
            <p key={m.id}>
              {m.name} · {m.email}
            </p>
          ))}
          <h2>Private editions</h2>
          {data.shelf.map((x) => (
            <p key={x.id}>
              {x.book.title} · {x.visibility} · {x.eligibility} ·{" "}
              {x.book.locations.join(", ")}
            </p>
          ))}
          <h2>Passport volumes and artwork</h2>
          <pre>{JSON.stringify([data.volumes, data.art], null, 2)}</pre>
        </>
      )}
    </section>
  );
}
