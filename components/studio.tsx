"use client";
import { useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { services as s } from "@/lib/services";
import { campaignPath } from "@/lib/campaign";
import { useData } from "./ui";
import { Workspace } from "./workspace";
import { issues, usageIndex } from "@/lib/engine";
import { quote, type Book } from "@/lib/document";
import { money } from "@/lib/catalogue";
import { Reader } from "./reader";
import { Inspect } from "./manual";
import Link from "./journey-link";
import places from "@/public/places.json";
export { Configure } from "./configure";
export { Contribute } from "./contribute";
export { Inspect } from "./manual";
function useBook() {
  const { projectId } = useParams<{ projectId: string }>();
  return useData(
    useCallback(async () => {
      const b = await s.projects.get(projectId);
      return b && (!b.owner || b.owner === s.auth.current()?.id) ? b : null;
    }, [projectId]),
  );
}
export function Studio() {
  const b = useBook();
  if (!b)
    return (
      <p>
        {b === null
          ? "Open this project in its owner account and browser."
          : "Opening…"}
      </p>
    );
  return b.manual ? (
    <Inspect initial={b} />
  ) : (
    <Workspace key={b.id} initial={b} />
  );
}
export function Summary({ b }: { b: Book }) {
  return (
    <>
      <h3>{b.title}</h3>
      {b.publicationType === "zine" ? "Zine · " : ""}
      {b.binding} · {b.widthMm} × {b.heightMm} mm ·{" "}
      {b.widthMm === b.heightMm
        ? "Square"
        : b.widthMm > b.heightMm
          ? "Landscape"
          : "Portrait"}{" "}
      · {b.pages.length} pages · {b.paper} · {b.material}
      <span className="swatch" style={{ background: b.front.bg }} />
    </>
  );
}
function TripChoice() {
  const a = useData(
    useCallback(
      async () =>
        s.auth.current() ? (await import("@/lib/club")).archive() : null,
      [],
    ),
  );
  return a ? (
    <label>
      Travel log
      <select name="trip">
        <option value="">Skip travel logging</option>
        <option value="new">Create a private trip</option>
        {a.entries
          .filter((x) => x.kind === "travels")
          .map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
      </select>
    </label>
  ) : null;
}
export function Review() {
  const b = useBook();
  return b ? (
    <Final b={b} />
  ) : (
    <p>{b === null ? "Project unavailable" : "Opening…"}</p>
  );
}
function Final({ b }: { b: Book }) {
  const report = issues(b),
    router = useRouter(),
    groups = new Map<string, number>();
  const usage = usageIndex(b);
  for (const place of b.manual?.places ?? [])
    groups.set(place, (groups.get(place) ?? 0) + 1);
  for (const photo of b.library)
    if (
      photo.place &&
      usage.has(
        photo.asset.source === "local" ? photo.asset.id : photo.asset.name,
      )
    )
      groups.set(photo.place, 1 + (groups.get(photo.place) ?? 0));
  const [locations, set] = useState([
      ...new Set([...b.locations, ...groups.keys()]),
    ]),
    [place, input] = useState(""),
    [mode, pick] = useState<NonNullable<Book["locationDecision"]>>(
      b.locationDecision ?? "Destinations",
    ),
    [busy, wait] = useState(false),
    [message, note] = useState("");
  const blocking = report.some((r) => r.level === "Critical");
  return (
    <section className="config final">
      <div>
        <h1>One last look.</h1>
        <Reader b={b} />
        <div className="tools">
          <Link className="secondary" href={"/studio/" + b.id}>
            Edit book
          </Link>
          <button
            disabled={blocking || busy}
            onClick={async () => {
              wait(true);
              try {
                const { build } = await import("@/lib/export");
                const { download } = await import("@/lib/preflight");
                download(await build(b), "prototype.pdf");
              } catch (e) {
                note(String(e));
              } finally {
                wait(false);
              }
            }}
          >
            Prototype PDF
          </button>
        </div>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (blocking || busy) return;
          const f = new FormData(e.currentTarget);
          wait(true);
          try {
            const next = {
              ...b,
              locationDecision: mode,
              locations:
                mode === "Destinations"
                  ? [...new Set([...locations, place.trim()].filter(Boolean))]
                  : [],
              dates: [f.get("from"), f.get("to")].filter(Boolean).join(" – "),
            };
            await s.projects.save(next);
            const approved = await s.approve(next);
            await s.cart.add(approved);
            const link = String(f.get("trip") || "");
            if (link && s.auth.current()) {
              const { archive, save } = await import("@/lib/club");
              const a = await archive();
              if (link === "new") {
                const id = crypto.randomUUID();
                a.entries.push({
                  id,
                  owner: a.id,
                  slug: id,
                  kind: "travels",
                  title: next.title,
                  subtitle: "",
                  places: next.locations.join(", "),
                  date: String(f.get("from") || ""),
                  end: String(f.get("to") || ""),
                  book: b.id,
                  trip: "",
                  image: "",
                  blocks: [],
                  photos: next.library,
                });
              } else
                a.entries = a.entries.map((t) =>
                  t.kind === "travels" && t.id === link
                    ? { ...t, book: b.id }
                    : t,
                );
              await save(a);
            }
            router.push(campaignPath("/cart"));
          } catch (e) {
            note(String(e));
            wait(false);
          }
        }}
      >
        <div>
          <Summary b={b} />
        </div>
        <details open={blocking}>
          <summary>Print checks · {report.length}</summary>
          {report.map((r, i) => (
            <div key={i} className={r.level === "Critical" ? "danger" : ""}>
              <Link
                className="underline"
                href={"/studio/" + b.id + "#page-" + r.page}
              >
                {r.page ? "Page " + r.page : "Cover / file"}
              </Link>{" "}
              · {r.level} · {r.message}
            </div>
          ))}
        </details>
        <h2>Where is this photobook about?</h2>
        <div>
          Every yesterday happened somewhere. Tell us where yours belongs.
        </div>
        <select
          aria-label="Location preference"
          value={mode}
          onChange={(e) => pick(e.target.value as typeof mode)}
        >
          {["Destinations", "Not about a specific place", "Skip"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {mode === "Destinations" && (
          <>
            <div className="tools">
              {locations.map((l) => (
                <button
                  type="button"
                  key={l}
                  onClick={() => set(locations.filter((k) => k !== l))}
                >
                  {l} {groups.get(l) ? "· " + groups.get(l) + " photos" : ""} ×
                </button>
              ))}
            </div>
            <label>
              State or destination
              <input
                list="places"
                value={place}
                onChange={(e) => input(e.target.value)}
              />
            </label>
            <datalist id="places">
              {places.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                if (place.trim())
                  set([...new Set([...locations, place.trim()])]);
                input("");
              }}
            >
              Add location
            </button>
            <small>
              Indian region suggestions use geoBoundaries / DataMeet. Check
              boundary matches. PDFs and international trips may need manual
              entry.
            </small>
          </>
        )}
        <div className="tools">
          <label>
            Travel date
            <input
              type="date"
              name="from"
              defaultValue={b.dates.split(" – ")[0]}
            />
          </label>
          <label>
            Until
            <input
              type="date"
              name="to"
              defaultValue={b.dates.split(" – ")[1]}
            />
          </label>
        </div>
        <label>
          <input type="checkbox" required /> I reviewed the cover, cropping,
          page order, captions and all print warnings, including any empty
          frames.
        </label>
        <TripChoice />
        {blocking && (
          <strong role="alert">Fix critical issues before approval.</strong>
        )}
        <button className="btn" disabled={busy || blocking}>
          Continue to cart {blocking ? "" : money(quote(b))}
        </button>
        <span role="status">{message}</span>
      </form>
    </section>
  );
}
