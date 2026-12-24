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
  auth,
  collaboration,
  payment,
  approve,
  repo,
  transition,
  projects: {
    ...base.projects,
    async save(b: import("./document").Book) {
      const next = { ...b };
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
