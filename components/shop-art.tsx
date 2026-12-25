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
        {w.id !== "stock-1" && <Pic src={w.image} alt={w.title} />}
        {sample && w.kind === "books" && (
          <small>Independent editions / {w.date.slice(0, 4)}</small>
        )}
        {w.id === "stock-1" && (
          <strong>
            Field notes
            <br />
            <small>Yesterday Club</small>
          </strong>
        )}
      </div>
    </div>
  );
}
