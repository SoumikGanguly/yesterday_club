import { mock } from "./mock";
import type { Services } from "./contracts";
import {
  auth,
  collaboration,
  payment,
  approve,
  repo,
  session,
  transition,
} from "./local";
const base: Services = mock;
export const services = {
  ...base,
  auth: {
    ...auth,
    async enter(...args: Parameters<typeof auth.enter>) {
      const m = await auth.enter(...args);
      for (const b of await base.projects.list())
        if (!b.owner && b.scope === "personal")
          await base.projects.save({ ...b, owner: m.id });
      for (const b of await base.cart.list())
        if (b.revision && !b.owner) await repo.put("claim", b.revision, m.id);
      return m;
    },
  },
  collaboration,
  payment,
  approve,
  repo,
  transition,
  projects: {
    ...base.projects,
    async get(id: string) {
      const b = await base.projects.get(id);
      return b?.owner && b.owner !== session()?.id ? undefined : b;
    },
    async save(b: import("./document").Book) {
      const old = await base.projects.get(b.id);
      if ([old?.owner, b.owner].some((x) => x && x !== session()?.id))
        throw Error("Private project");
      const next = {
        ...b,
        owner:
          b.owner ??
          old?.owner ??
          (b.scope === "personal" ? session()?.id : undefined),
      };
      delete next.revision;
      delete next.qty;
      await base.projects.save(next);
      const item = (await base.cart.list()).find((c) => c.id === b.id);
      if (item?.revision) await base.cart.remove(b.id);
    },
    async list() {
      return (await base.projects.list()).filter(
        (b) => !b.owner || b.owner === session()?.id,
      );
    },
  },
  bookshelf: {
    async list() {
      const owned = (await repo.list("shelf")).filter(
        (x) => x.member === session()?.id && x.eligibility !== "revoked",
      );
      return [
        ...owned.map((x) => x.book),
        ...(await base.projects.list()).filter(
          (b) => b.scope === "demo" && !owned.some((x) => x.book.id === b.id),
        ),
      ];
    },
  },
};
