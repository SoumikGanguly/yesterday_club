import { services as s } from "./services";
import { spec } from "./catalogue";
import { key, type Asset, type Photo } from "./document";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
type States = FeatureCollection<Polygon | MultiPolygon>;
let data: Promise<States> | undefined;
export function match(
  states: States,
  lat?: number,
  lon?: number,
): string | undefined {
  if (
    lat == null ||
    lon == null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon)
  )
    return;
  return states.features.find((f) => booleanPointInPolygon([lon, lat], f))
    ?.properties?.shapeName;
}
export async function metadata(file: Blob | Uint8Array) {
  const exif = await import("exifr");
  const raw = await exif.default
    .parse(file, {
      pick: [
        "DateTimeOriginal",
        "GPSLatitude",
        "GPSLongitude",
        "GPSLatitudeRef",
        "GPSLongitudeRef",
      ],
    })
    .catch(() => null);
  const time =
    raw?.DateTimeOriginal instanceof Date
      ? raw.DateTimeOriginal.getTime()
      : undefined;
  const gps = await exif.default.gps(file).catch(() => undefined);
  if (!gps) return { time };
  const states = await (data ??= fetch("/states.json").then((r) => r.json()));
  return { time, place: match(states, gps.latitude, gps.longitude) };
}
function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Could not resize"))),
      "image/jpeg",
      0.89,
    ),
  );
}
export async function processPhoto(file: File): Promise<Photo> {
  if (
    file.size > spec.maxPhoto ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("Choose JPEG, WebP or PNG up to 40 MB.");
  const meta = await metadata(file);
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap,
      c = document.createElement("canvas"),
      ctx = c.getContext("2d")!;
    function resize(max: number) {
      const scale = Math.min(1, max / Math.max(width, height));
      c.width = Math.max(1, Math.round(width * scale));
      c.height = Math.max(1, Math.round(height * scale));
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    }
    resize(1600);
    const display = await jpeg(c);
    resize(220);
    const thumb = await jpeg(c);
    c.width = 8;
    c.height = 8;
    ctx.drawImage(bitmap, 0, 0, 8, 8);
    const signature = Array.from(ctx.getImageData(0, 0, 8, 8).data, (n) =>
      (n >> 5).toString(),
    ).join("");
    const asset = await s.assets.save(file, display);
    await s.repo.put("thumb", key(asset), thumb);
    return { asset, width, height, name: file.name, signature, ...meta };
  } finally {
    bitmap.close();
  }
}
export async function source(asset: Asset, small = false) {
  if (small) {
    const t = await s.repo.read("thumb", key(asset));
    if (t) return t;
  }
  return s.assets.read(asset, "display");
}
export async function batch(
  files: File[],
  save: (photo: Photo) => Promise<void>,
  progress: (v: string) => void,
) {
  let count = 0;
  const failed: string[] = [];
  for (const f of files) {
    progress("Uploading " + (count + 1) + " of " + files.length);
    try {
      await save(await processPhoto(f));
    } catch (e) {
      failed.push(f.name + " · " + String(e));
    }
    count++;
  }
  progress(
    failed.length ? failed.join(" / ") : count + " photos saved locally",
  );
}
