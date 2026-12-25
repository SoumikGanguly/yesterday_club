"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "./journey-link";
import { catalog, available, capture, publishProfile } from "@/lib/club";
import { repo } from "@/lib/local";
import { useData } from "./ui";
import { Storefront } from "./storefront";
import { type Profile, slug } from "@/lib/world";
import type { MemberProps } from "./club";
import Editions from "./editions";
import { Accounts } from "./finance";
export default function Studio(props: MemberProps) {
  const router = useRouter();
  const { data, update, path } = props,
    { a, published } = data;
  const [p, set] = useState({ ...a.draft, creator: a.creator }),
    [msg, note] = useState(""),
    [mobile, size] = useState(false);
  const c = useData(catalog),
    studio = path[1] === "studio",
    tab = path[2];
  if (studio && !a.creator)
    return (
      <>
        <h1>Give your work a home.</h1>
        <p>
          Activate a creator space on your existing membership. Keep your
          personal shelf and projects private. Publish only work you have rights
          to share. Print checks and a simulated proof apply. All earnings are
          illustrative.
        </p>
        <form
          className="fields"
          onSubmit={async (e) => {
            e.preventDefault();
            await update({ ...a, creator: true });
            router.push("/club/studio/storefront");
          }}
        >
          <label>
            <input required type="checkbox" /> I understand the local publishing
            and rights conditions.
          </label>
          <button className="btn">Activate creator mode</button>
        </form>
      </>
    );
  function edit(patch: Partial<Profile>) {
    set({ ...p, ...patch });
  }
  return (
    <>
      <h2>{studio ? "Creator Studio" : "Member settings"}</h2>
      {a.creator && (
        <div className="links">
          {[
            "Storefront",
            "Books",
            "Prints",
            "Gallery",
            "Stories",
            "Orders",
            "Analytics",
            "Earnings",
            "Settings",
          ].map((x) => (
            <Link
              key={x}
              href={
                x === "Stories" ? "/club/stories" : "/club/studio/" + slug(x)
              }
            >
              {x}
            </Link>
          ))}
        </div>
      )}
      {published && (
        <Link href={"/" + published.username}>View public profile</Link>
      )}
      {studio && !tab ? (
        <>
          <p>
            Publish an approved edition, share a portfolio or open your mock
            sales ledger.
          </p>
          <Accounts tab="Overview" />
        </>
      ) : tab === "books" || tab === "prints" ? (
        <Editions kind={tab} data={data} />
      ) : tab && ["orders", "analytics", "earnings"].includes(tab) ? (
        <Accounts tab={tab} />
      ) : (
        <>
          <div className="fields">
            {(
              [
                "username",
                "name",
                "discipline",
                "city",
                "bio",
                "tagline",
                "social",
              ] as const
            ).map((k) => (
              <label key={k}>
                {
                  {
                    username: "Username",
                    name: "Public display name",
                    discipline: "Discipline",
                    city: "Public location",
                    bio: "Biography",
                    tagline: "Tagline",
                    social: "Social URL",
                  }[k]
                }
                <input
                  maxLength={k === "bio" ? 1000 : 100}
                  value={p[k] || ""}
                  onChange={(e) => edit({ [k]: e.target.value })}
                />
              </label>
            ))}
            <button
              onClick={async () => {
                try {
                  note(
                    (await available(p.username, a.id)) ? "Available" : "Taken",
                  );
                } catch {
                  note(
                    "Use 3–30 letters, numbers or hyphens. System names are reserved.",
                  );
                }
              }}
            >
              Check username availability
            </button>
            {(["hero", "avatar", "logo"] as const).map((k) => (
              <label key={k}>
                {k} image
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    try {
                      if (f) edit({ [k]: (await capture(f)).image });
                    } catch (err) {
                      note(String(err));
                    }
                  }}
                />
              </label>
            ))}
            <label>
              Theme
              <select
                value={p.theme}
                onChange={(e) => edit({ theme: e.target.value })}
              >
                {["Editorial", "Gallery", "Darkroom"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Accent
              <select
                value={p.accent}
                onChange={(e) => edit({ accent: e.target.value })}
              >
                <option value="#c94329">Vermilion</option>
                <option value="#267b7b">Teal</option>
                <option value="#e9b83d">Mustard</option>
              </select>
            </label>
            <label>
              Type
              <select
                value={p.type}
                onChange={(e) => edit({ type: e.target.value })}
              >
                <option>Archivo</option>
                <option>Serif</option>
              </select>
            </label>
            <label>
              Gallery columns
              <select
                value={p.columns || 2}
                onChange={(e) => edit({ columns: +e.target.value })}
              >
                <option>2</option>
                <option>1</option>
              </select>
            </label>
            <label>
              Featured work
              <select
                value={p.featured}
                onChange={(e) => edit({ featured: e.target.value })}
              >
                <option value="">Automatic</option>
                {c?.live
                  .filter((w) => w.owner === a.id)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!p.contact}
                onChange={(e) => edit({ contact: e.target.checked })}
              />{" "}
              Show contact link
            </label>
            <label>
              Title placement
              <select
                value={p.position ?? "Left"}
                onChange={(e) => edit({ position: e.target.value })}
              >
                <option>Left</option>
                <option>Right</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!p.stats}
                onChange={(e) => edit({ stats: e.target.checked })}
              />{" "}
              Show aggregate dispatched copies publicly
            </label>
            {Array.from(
              new Set([
                ...p.sections,
                "Books",
                "Prints",
                "Gallery",
                "Stories",
                "Travels",
                "Bookshelf",
                "About",
              ]),
            ).map((x, i) => (
              <div key={x} className="flex justify-between">
                <label>
                  <input
                    type="checkbox"
                    checked={p.sections.includes(x)}
                    onChange={(e) =>
                      edit({
                        sections: e.target.checked
                          ? [...p.sections, x]
                          : p.sections.filter((s) => s !== x),
                      })
                    }
                  />{" "}
                  {x}
                </label>
                <button
                  disabled={!i || !p.sections.includes(x)}
                  onClick={() => {
                    const next = p.sections.slice();
                    next.splice(i, 1);
                    next.splice(i - 1, 0, x);
                    edit({ sections: next });
                  }}
                >
                  Move up
                </button>
              </div>
            ))}
          </div>
          <div className="links">
            <button
              onClick={async () => {
                await update({ ...a, draft: p });
                note("Draft saved");
              }}
            >
              Save draft
            </button>
            <button onClick={() => size(!mobile)}>
              {mobile ? "Desktop" : "Mobile"} preview
            </button>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await publishProfile({ ...a }, p);
                  location.reload();
                } catch (err) {
                  note(String(err));
                }
              }}
            >
              Publish profile
            </button>
            {published && (
              <button
                onClick={async () => {
                  await repo.remove("profile", a.id);
                  location.reload();
                }}
              >
                Unpublish profile
              </button>
            )}
          </div>
          <p role="status">{msg}</p>
          <small>
            Local preview · Links work only within this browser profile.
          </small>
          <div style={{ maxWidth: mobile ? 375 : "100%" }}>
            {c && <Storefront p={p} c={c} preview />}
          </div>
        </>
      )}
    </>
  );
}
