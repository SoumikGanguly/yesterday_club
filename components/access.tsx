"use client";
import { useEffect, useState } from "react";
import { services as s } from "@/lib/services";
import { bindings } from "@/lib/catalogue";
import type { Member } from "@/lib/local";
import Link from "./journey-link";
export function Access({
  assisted = false,
  onDone,
}: {
  assisted?: boolean;
  onDone?: (m: Member) => void;
}) {
  const [member, set] = useState<Member>(),
    [mode, choose] = useState<"sign up" | "sign in" | "recover">(
      assisted ? "sign up" : "sign in",
    ),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [ref, done] = useState("");
  useEffect(() => {
    const m = s.auth.current();
    if (m) queueMicrotask(() => set(m));
  }, []);
  if (ref)
    return (
      <div role="status">
        <h3>We’ve saved your story.</h3>
        <p>Enquiry {ref} is in the local design queue. No message was sent.</p>
        <Link href="/account/projects" className="btn">
          My projects
        </Link>
      </div>
    );
  if (member && !assisted)
    return (
      <div className="stack">
        <h3>{member.name}</h3>
        {member.email}
        <button
          className="btn"
          onClick={() => {
            s.auth.logout();
            set(undefined);
            location.reload();
          }}
        >
          Sign out
        </button>
      </div>
    );
  return (
    <form
      className="access"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          v = (k: string) => String(f.get(k) ?? "").trim();
        wait(true);
        fail("");
        try {
          const profile =
            member ??
            (await s.auth.enter(
              mode,
              { email: v("email"), phone: v("phone"), name: v("name") },
              String(f.get("password")),
            ));
          if (assisted) {
            const ref = "YC-" + crypto.randomUUID().slice(0, 8).toUpperCase();
            await s.repo.put("brief", ref, {
              ...profile,
              ref,
              type: v("type"),
              notes: v("notes"),
              status: "New",
              created: new Date().toISOString(),
            });
            done(ref);
          }
          set(profile);
          onDone?.(profile);
        } catch (e) {
          fail(String(e));
        } finally {
          wait(false);
        }
      }}
    >
      {!member && (
        <div className="segments">
          {(["sign up", "sign in", "recover"] as const).map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={mode === k}
              onClick={() => {
                choose(k);
                fail("");
              }}
            >
              {k}
            </button>
          ))}
        </div>
      )}
      {mode === "recover" && !member && (
        <strong>
          Mock reset only. This browser can change a local password without
          email verification.
        </strong>
      )}
      {(member || mode === "sign up") && (
        <>
          <label>
            Full name
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              pattern=".*\S.*"
              defaultValue={member?.name}
              readOnly={!!member}
            />
          </label>
          <label>
            Phone number
            <input
              name="phone"
              type="tel"
              required
              pattern="[+0-9 ]{8,18}"
              defaultValue={member?.phone}
              readOnly={!!member}
            />
          </label>
        </>
      )}
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          defaultValue={member?.email}
          readOnly={!!member}
        />
      </label>
      {!member && (
        <label>
          {mode === "recover" ? "New password" : "Password"}
          <input
            name="password"
            autoComplete={
              mode === "sign in" ? "current-password" : "new-password"
            }
            type="password"
            required
            minLength={8}
          />
        </label>
      )}
      {assisted && (
        <>
          <label>
            Intended book type
            <select name="type">
              <option>Help me decide</option>
              {bindings.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Project notes
            <textarea
              name="notes"
              rows={3}
              maxLength={2000}
              defaultValue={s.assisted.read()}
            />
          </label>
        </>
      )}
      <small>
        Local mock account. Use fictional details and a unique test password.
        This browser stores contact details and a salted password verifier. No
        email or phone messages are sent.
      </small>
      {(assisted || mode !== "sign in") && (
        <label>
          <input type="checkbox" required /> I agree to local storage of my
          details{assisted ? " and enquiry" : ""}.
        </label>
      )}
      {error && <strong role="alert">{error}</strong>}
      <button disabled={busy} className="btn capitalize">
        {assisted
          ? "Save enquiry"
          : mode === "recover"
            ? "Reset password"
            : mode}
      </button>
    </form>
  );
}
export function Gate({ children }: { children: React.ReactNode }) {
  const [ready, set] = useState(false);
  useEffect(() => {
    if (s.auth.current()) queueMicrotask(() => set(true));
  }, []);
  return ready ? children : <Access onDone={() => set(true)} />;
}
