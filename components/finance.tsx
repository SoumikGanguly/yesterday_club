"use client";
import { Atlas } from "./atlas";
import { useCallback, useState } from "react";
import { useData } from "./ui";
import { admin, finance, officeUpdate } from "@/lib/club";
import { repo } from "@/lib/local";
import { money } from "@/lib/catalogue";
import { campaign } from "@/lib/world";
export function Accounts({
  tab,
  office = false,
}: {
  tab: string;
  office?: boolean;
}) {
  const [tick, set] = useState(0),
    data = useData(
      useCallback(
        async () => ({ tick, rows: await finance(office) }),
        [office, tick],
      ),
    );
  if (!data) return <p>Opening ledger…</p>;
  const { rows } = data,
    active = rows.filter((x) => x.status !== "Reversed"),
    regions = active
      .filter((x) => x.status !== "Pending" && x.region)
      .map((x) => x.region);
  return (
    <div className="press">
      <small>{tab} · simulated settlements</small>
      <h3>
        {money(rows.reduce((n, r) => n + r.net + r.adjustment, 0))} net ·{" "}
        {new Set(active.map((x) => x.collector)).size} collectors
      </h3>
      <p>{["Pending","Eligible","Processing","Paid","Failed","Reversed"].map(status=>status+" "+money(rows.filter(r=>r.status===status).reduce((n,r)=>n+r.net,0))).join(" · ")}</p><h3>Where your work went</h3>
      {!!regions.length && <Atlas places={regions} />}
      {!regions.length && "Shared regions appear after dispatch."}
      {Array.from(new Set(regions)).map((r) => (
        <p key={r}>
          {r} · {regions.filter((x) => x === r).length} lines
        </p>
      ))}
      {rows.map((x) => (
        <div className="strip" key={x.id}>
          <b>
            {x.line.title} · {x.line.variant} × {x.line.qty}
          </b>{" "}
          · {x.date.slice(0, 10)} · {x.status} · {x.fulfilment}
          <p>
            Gross {money(x.gross)} · production & packing {money(x.production)}{" "}
            · platform {money(x.commission)} · payment {money(x.fees)} ·
            adjustments {money(x.adjustment)} · net{" "}
            {money(x.net + x.adjustment)}
          </p>
          {office &&
            ["Eligible", "Processing", "Failed"].includes(x.status) && (
              <div className="links">
                {(x.status === "Processing"
                  ? ["Paid", "Failed"]
                  : ["Processing"]
                ).map((status) => (
                  <button
                    key={status}
                    onClick={async () => {
                      await officeUpdate("ledger", x.id, { ...x, status });
                      set(tick + 1);
                    }}
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}
        </div>
      ))}
    </div>
  );
}
async function load() {
  admin();
  return {
    tickets: await repo.list("ticket"),
    config: { ...campaign, ...(await repo.read("config", "site")) },
    artists: await repo.list("archive"),
    profiles: await repo.list("profile"),
    works: await repo.list("work"),
  };
}
export function Office() {
  const [tick, bump] = useState(0),
    [msg, note] = useState(""),
    data = useData(
      useCallback(async () => ({ ...(await load()), tick }), [tick]),
    );
  if (!data) return <p>Opening content…</p>;
  return (
    <div className="press">
      <h2>Campaign & content</h2>
      <details>
        <summary>Edit site configuration</summary>
        <form
          className="fields"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              c = {
                ...data.config,
                ...Object.fromEntries(f.entries()),
                commission: Number(f.get("commission")),
              };
            if (
              ![
                c.first,
                c.second,
                c.desktop,
                c.mobile,
                c.mark,
                c.video || "/video",
              ].every((x) => /^\/[a-z0-9./-]+$/i.test(x))
            ) {
              note("Choose internal paths only");
              return;
            }
            await officeUpdate("config", "site", c);
            note("Configuration saved");
            bump(tick + 1);
          }}
        >
          {Object.entries(data.config).map(([k, v]) => (
            <label key={k}>
              {k}
              <input
                required={!!campaign[k as keyof typeof campaign]}
                name={k}
                defaultValue={v}
                type={k === "commission" ? "number" : "text"}
                min={10}
                max={15}
              />
            </label>
          ))}
          <button className="btn">Save configuration</button>
        </form>
      </details>
      <p role="status">{msg}</p>
      <h3>Members and creators</h3>
      {data.artists.map((a) => (
        <p key={a.id}>
          {a.id} · {a.creator ? "Creator" : "Member"} ·{" "}
          {data.profiles.find((x) => x.id === a.id)?.username || "Private"}
        </p>
      ))}
      <h3>Publications & artwork</h3>
      {data.works.map((w) => (
        <div key={w.id} className="links">
          {w.title} · {w.owner} · {w.revision} · {w.proof} ·{" "}
          {w.variants.map((v) => v.name).join(", ")}
          {w.proof === "Published" && (
            <button
              onClick={async () => {
                await officeUpdate("work", w.id, { ...w, proof: "Paused" });
                bump(tick + 1);
              }}
            >
              Pause
            </button>
          )}
        </div>
      ))}
      <h3>Reports & newsletter</h3>
      <a
        download="local-newsletter.json"
        href={
          "data:application/json," +
          encodeURIComponent(
            JSON.stringify(
              data.tickets
                .filter((t) => t.type === "Newsletter")
                .map((t) => t.subject),
            ),
          )
        }
      >
        Export local signups
      </a>
      {data.tickets.map((t) => (
        <form
          className="fields"
          key={t.id}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await officeUpdate(
              "ticket",
              t.type === "Newsletter" ? t.type + t.subject.toLowerCase() : t.id,
              {
                ...t,
                status: String(f.get("status")),
                notes: String(f.get("notes")),
              },
            );
            bump(tick + 1);
          }}
        >
          {t.type} · {t.subject} · {t.message}
          <input name="notes" aria-label="Staff notes" defaultValue={t.notes} />
          <select
            name="status"
            aria-label="Review status"
            defaultValue={t.status}
          >
            <option>New</option>
            <option>Reviewing</option>
            <option>Resolved</option>
          </select>
          <button>Update report</button>
        </form>
      ))}
      <Accounts tab="Creator finance" office />
    </div>
  );
}
