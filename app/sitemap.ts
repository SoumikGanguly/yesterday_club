import { artists, works, url, goods, categories, slug } from "@/lib/world";
export default function sitemap() {
  return [
    "/",
    "/photobooks",
    "/about",
    "/publish",
    "/shop",
    "/shop/zines",
    ...categories.slice(2).map((name) => "/shop/" + slug(name)),
    ...goods.map((w) => url(w, artists)),
    "/discover/works",
    "/discover/collections",
    "/discover",
    "/discover/books",
    "/discover/prints",
    "/discover/artists",
    "/stawb/gallery/change",
    ...artists.map((a) => "/" + a.username),
    ...works.map((w) => url(w, artists)),
  ].map((path) => ({ url: "https://www.yesterdayclub.in" + path }));
}
