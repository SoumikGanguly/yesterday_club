import { artists, works, samples, url } from "@/lib/world";
import Public from "@/components/public";
import Club from "@/components/club";
type Props = { params: Promise<{ path: string[] }> };
export async function generateMetadata({ params }: Props) {
  const { path } = await params,
    route = "/" + path.join("/"),
    a = artists.find((x) => x.username === path[0]),
    w = works.find((x) => url(x, artists) === route),
    e = samples.find((x) => x.owner === a?.id && x.slug === path[2]);
  const title =
      (w?.title || e?.title || a?.name || path.join(" / ")) +
      " | Yesterday Club",
    description =
      w?.description ||
      e?.subtitle ||
      a?.tagline ||
      "Make photobooks, collect independent editions and publish photography.",
    canonical = "https://www.yesterdayclub.in" + route;
  return {
    title,
    description,
    alternates: { canonical },
    robots: {
      index:
        !!a ||
        ["shop", "discover", "about", "publish", "contact"].includes(path[0]),
    },
    openGraph: {
      title,
      description,
      url: canonical,
      images: [
        "https://www.yesterdayclub.in" +
          (w?.image || e?.image || a?.hero || "/journey.webp"),
      ],
    },
  };
}
export default async function Page({ params }: Props) {
  const { path } = await params;
  return path[0] === "club" ? (
    <Club path={path} key={path.join("/")} />
  ) : (
    <Public path={path} key={path.join("/")} />
  );
}
