import type { Book } from "./document";
const pt = 72 / 25.4;
export async function inspect(file: File, canvas: HTMLCanvasElement) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise,
      page = await doc.getPage(1),
      size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: 650 / Math.max(size.width, size.height),
    });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return {
      pages: doc.numPages,
      widthMm: size.width / pt,
      heightMm: size.height / pt,
    };
  } finally {
    await task.destroy();
  }
}
export async function proof(b: Book) {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.setTitle(b.title);
  for (let i = 0; i <= b.pages.length; i++) {
    const page = pdf.addPage([b.widthMm * pt, b.heightMm * pt]);
    page.drawText("TRIM PROOF / " + (i || "COVER") + " / " + b.template, {
      x: 20,
      y: 20,
      size: 10,
    });
  }
  return pdf.save();
}
