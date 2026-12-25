import { Pic } from "./paper";
import { isZine, type Work } from "@/lib/world";
export function ShopArt({ w }: { w: Work }) {
  const sample = w.id.startsWith("work-");
  return (
    <div
      className={
        "shop-art " +
        w.kind +
        " " +
        (w.kind === "shop" ? w.id : "") +
        (isZine(w) ? " zine" : "")
      }
    >
      <div>
        {sample && w.kind === "books" && <strong>{w.title}</strong>}
        <Pic src={w.image} alt={w.title} />
        {sample && w.kind === "books" && (
          <small>Independent editions / {w.date.slice(0, 4)}</small>
        )}
      </div>
    </div>
  );
}
