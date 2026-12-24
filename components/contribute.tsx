"use client";
import { useCallback, useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { services as s } from "@/lib/services";
import { batch } from "@/lib/photos";
import { useData } from "./ui";
import { Gate } from "./access";
import { Thumb } from "./render";
import { key, type Book } from "@/lib/document";
import { used } from "@/lib/engine";
import type { Edit } from "@/lib/editor";
export function Contribute() {
  const { token } = useParams<{ token: string }>();
  const info = useData(useCallback(() => s.collaboration.info(token), [token]));
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <section className="narrow">
      <h1>{info?.title ?? "Yesterday Club"}</h1>
      {info === undefined ? (
        "Opening…"
      ) : !info ? (
        "This invitation is full, expired or unavailable in this browser."
      ) : (
        <>
          <p>
            You’re invited to share photographs for this book. The owner can see
            your photos, optional name and any metadata in originals. Local demo
            only, in this browser. {info.remaining} uploads available when
            opened.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              wait(true);
              await batch(
                f.getAll("photos") as File[],
                (photo) =>
                  s.collaboration.submit(token, photo, String(f.get("name"))),
                set,
              );
              wait(false);
            }}
          >
            <label>
              Your name (optional)
              <input name="name" maxLength={80} />
            </label>
            <label>
              Photographs
              <input
                name="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                required
              />
            </label>
            <button disabled={busy} className="btn">
              Share photographs
            </button>
          </form>
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
export function Sharing({
  b,
  change,
}: {
  b: Book;
  change: (fn: Edit) => void;
}) {
  const [tick, refresh] = useState(0),
    [message, set] = useState("");
  useEffect(() => {
    const f = () => refresh((n) => n + 1);
    window.addEventListener("focus", f);
    return () => window.removeEventListener("focus", f);
  }, []);
  const data = useData(
    useCallback(
      async () => ({
        tick,
        now: Date.now(),
        links: (await s.repo.list("invite")).filter((t) => t.project === b.id),
        items: (await s.repo.list("contribution")).filter(
          (c) => c.project === b.id && c.status !== "removed",
        ),
      }),
      [tick, b.id],
    ),
  );
  return (
    <Gate>
      <div className="stack">
        <strong>Invite friends</strong>
        <small>
          Works only in this browser. 50 photos per link, valid for 7 days.
        </small>
        <button
          className="btn"
          onClick={async () => {
            try {
              await s.collaboration.issue(b);
              change((x) => (x.owner = s.auth.current()?.id));
              refresh(tick + 1);
            } catch (e) {
              set(String(e));
            }
          }}
        >
          Create invite
        </button>
        {message}
        {data?.links.map((t) => (
          <div key={t.id}>
            {t.revoked ? (
              "Revoked"
            ) : t.expires < data.now ? (
              "Expired"
            ) : (
              <>
                <a
                  target="_blank"
                  rel="noopener"
                  className="underline"
                  href={"/contribute/" + t.id}
                >
                  Open invitation
                </a>
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(
                      location.origin + "/contribute/" + t.id,
                    )
                  }
                >
                  Copy link
                </button>
                <button
                  onClick={async () => {
                    await s.collaboration.revoke(t.id);
                    refresh(tick + 1);
                  }}
                >
                  Revoke
                </button>
              </>
            )}
          </div>
        ))}
        <button onClick={() => refresh(tick + 1)}>Refresh contributions</button>
        {data?.items.map((c) => (
          <div key={c.id}>
            <Thumb a={c.photo.asset} />
            {c.name} · {c.date.slice(0, 10)} · {c.status} ·{" "}
            {used(b, c.photo).length ? "Used" : "Unused"}
            <div className="tools">
              {(["accepted", "hidden", "removed"] as const).map((status) => (
                <button
                  key={status}
                  onClick={async () => {
                    await s.repo.put("contribution", c.id, { ...c, status });
                    change((x) => {
                      x.library = x.library.filter(
                        (a) =>
                          key(a.asset) !== key(c.photo.asset) ||
                          used(x, a).length,
                      );
                      if (
                        status === "accepted" &&
                        !x.library.some(
                          (a) => key(a.asset) === key(c.photo.asset),
                        )
                      )
                        x.library.push(c.photo);
                    });
                    refresh(tick + 1);
                  }}
                >
                  {status === "accepted"
                    ? "Accept"
                    : status === "hidden"
                      ? "Hide"
                      : "Remove"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Gate>
  );
}
