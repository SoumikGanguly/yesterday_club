import { dataURL } from "./club";
export async function snapshot(id: string) {
  const svg = document
    .getElementById(id)
    ?.querySelector("svg")
    ?.cloneNode(true) as SVGSVGElement;
  if (!svg) throw Error("Cover unavailable");
  for (const im of svg.querySelectorAll("image")) {
    const href = im.getAttribute("href");
    if (!href) throw Error("Wait for preview images");
    im.setAttribute("href", await dataURL(await (await fetch(href)).blob()));
  }
  svg.setAttribute("width", "680");
  const [, , w, h] = svg.getAttribute("viewBox")!.split(" ").map(Number);
  svg.setAttribute("height", String((680 * h) / w));
  return (
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(svg))
  );
}
