"use client";
import { useEffectEvent, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useRouter } from "next/navigation";
import { services as s } from "@/lib/services";
import {
  createBook,
  createZine,
  templates,
  type Book,
  type Issue,
} from "@/lib/document";
import { embeddedLocations } from "@/lib/preflight";
import { spec } from "@/lib/catalogue";
import { campaignPath } from "@/lib/campaign";
import {
  correct,
  download,
  guide,
  inspectPdf,
  sequence,
  sheets,
  pt,
} from "@/lib/preflight";
import { Settings } from "./configure";
import { Lazy } from "./render";
import Link from "./journey-link";
export function Drop({ receive }: { receive?: (file: File) => Promise<void> }) {
  const router = useRouter(),
    [error, set] = useState("");
  async function take(list: FileList) {
    if (list.length !== 1 || list[0].size > spec.maxPdf) {
      set("Choose one PDF up to 100 MB.");
      return;
    }
    try {
      set("Opening…");
      const f = list[0];
      if (receive) await receive(f);
      else {
        await s.repo.put("pending", s.auth.current()?.id ?? "upload", f);
        await s.repo.remove("manual", s.auth.current()?.id ?? "upload");
        router.push(campaignPath("/photobooks/upload"));
      }
      set("");
    } catch (e) {
      set(String(e));
    }
  }
  return (
    <div
      className="drop"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void take(e.dataTransfer.files);
      }}
    >
      <label>
        Drop one PDF with covers and interiors
        <input
          type="file"
          accept=".pdf,application/pdf"
          aria-label="Choose PDF"
          onChange={(e) => {
            if (e.target.files?.length) void take(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error}
      {!receive && (
        <button
          type="button"
          onClick={async () => {
            const { download, guide } = await import("@/lib/preflight");
            download(
              await guide(createBook(templates[0], "Guide")),
              "hardcover-8in.pdf",
            );
          }}
        >
          Download design guide · 8″ hardcover
        </button>
      )}
      <small>
        Import from Canva · Coming later
        <br />
        Import from Adobe InDesign · Coming later
      </small>
    </div>
  );
}
async function openPDF(blob: Blob) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const task = pdf.getDocument({
    data: await blob.arrayBuffer(),
    stopAtErrors: true,
  });
  const doc = await task.promise;
  if (doc.numPages > spec.maxSheets) throw Error("Too many pages");
  return doc;
}
function PdfImage({
  pdf,
  n,
  size = 700,
}: {
  pdf: PDFDocumentProxy;
  n: number;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [err, set] = useState(false);
  useEffect(() => {
    let live = true,
      cancel = () => {};
    pdf
      .getPage(n)
      .then(async (page) => {
        if (!live) return;
        const base = page.getViewport({ scale: 1 }),
          viewport = page.getViewport({
            scale: size / Math.max(base.width, base.height),
          }),
          canvas = ref.current!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const r = page.render({ canvas, viewport });
        cancel = () => r.cancel();
        await r.promise;
      })
      .catch(() => {
        if (live) set(true);
      });
    return () => {
      live = false;
      cancel();
    };
  }, [pdf, n, size]);
  return (
    <>
      {err && "Cannot display page"}
      <canvas aria-label={"PDF page " + n} ref={ref} />
    </>
  );
}
function PdfViewer({ file, after }: { file: Blob; after?: Blob }) {
  const [pdf, set] = useState<PDFDocumentProxy>(),
    [corrected, fix] = useState<PDFDocumentProxy>(),
    [n, go] = useState(() =>
      Math.max(1, Number(location.hash.split("-")[1]) || 1),
    ),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true,
      base: PDFDocumentProxy,
      second: PDFDocumentProxy;
    openPDF(file)
      .then((doc) => {
        if (!live) return doc.loadingTask.destroy();
        go((n) => Math.min(n, doc.numPages));
        base = doc;
        set(doc);
      })
      .catch((e) => fail(String(e)));
    if (after)
      openPDF(after)
        .then((doc) => {
          if (!live) return doc.loadingTask.destroy();
          second = doc;
          fix(doc);
        })
        .catch((e) => fail(String(e)));
    return () => {
      live = false;
      void base?.loadingTask.destroy();
      void second?.loadingTask.destroy();
    };
  }, [file, after]);
  return (
    <div className="pdfview">
      {error}
      {pdf && (
        <>
          <div className="pdfpair">
            <div>
              {after ? "Original" : ""}
              <PdfImage pdf={pdf} n={n} />
            </div>
            {after && corrected && (
              <div>
                Corrected
                <PdfImage pdf={corrected} n={n} />
              </div>
            )}
          </div>
          <div className="tools">
            <button disabled={n === 1} onClick={() => go(n - 1)}>
              Previous
            </button>{" "}
            {n} / {pdf.numPages}
            <button disabled={n === pdf.numPages} onClick={() => go(n + 1)}>
              Next
            </button>
          </div>
          <div className="strip">
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <button
                key={i}
                onClick={() => go(i + 1)}
                aria-pressed={n === i + 1}
              >
                <Lazy>
                  <PdfImage pdf={pdf} n={i + 1} size={100} />
                </Lazy>
                {i + 1}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function ManualPreview({ b }: { b: Book }) {
  const [file, set] = useState<Blob>();
  useEffect(() => {
    if (b.manual)
      s.assets
        .read(b.manual.corrected ?? b.manual.original, "original")
        .then(set);
  }, [b]);
  return file ? <PdfViewer file={file} /> : <>Opening artwork…</>;
}
async function browserCheck(
  f: Blob,
  book: Book,
  progress: (msg: string) => void,
) {
  const bytes = new Uint8Array(await f.arrayBuffer()),
    report = await inspectPdf(bytes, book);
  const pdf = await import("pdfjs-dist"),
    doc = await openPDF(f);
  try {
    const canvas = document.createElement("canvas");
    for (let i = 1; i <= doc.numPages; i++) {
      progress("Checking page " + i + " / " + doc.numPages);
      const page = await doc.getPage(i),
        ops = await page.getOperatorList(),
        v = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: (i === 1 ? 460 : 80) / Math.max(v.width, v.height),
      });
      const c = i === 1 ? canvas : document.createElement("canvas");
      c.width = viewport.width;
      c.height = viewport.height;
      await page.render({ canvas: c, viewport }).promise;
      if (!ops.fnArray.length)
        report.push({ page: i, level: "Warning", message: "Empty page" });
      let matrix = [1, 0, 0, 1, 0, 0];
      const stack: number[][] = [];
      ops.fnArray.forEach((op, k) => {
        const args = ops.argsArray[k];
        if (op === pdf.OPS.save) stack.push(matrix);
        if (op === pdf.OPS.restore) matrix = stack.pop() ?? matrix;
        if (op === pdf.OPS.transform) matrix = pdf.Util.transform(matrix, args);
        if (op === pdf.OPS.paintImageXObject) {
          const dpi = Math.min(
            (args[1] * 72) / Math.hypot(matrix[0], matrix[1]),
            (args[2] * 72) / Math.hypot(matrix[2], matrix[3]),
          );
          if (dpi < spec.warn)
            report.push({
              page: i,
              level: dpi < spec.severe ? "Critical" : "Warning",
              message: "Estimated raster " + Math.floor(dpi) + " DPI",
            });
        }
      });
      page.cleanup();
    }
    const v = (await doc.getPage(1)).getViewport({ scale: 1 });
    const front = document.createElement("canvas");
    const width =
      book.binding === "Softcover"
        ? canvas.width
        : Math.round((canvas.width * book.widthMm) / sheets(book)[0].width);
    front.width = width;
    front.height = canvas.height;
    front
      .getContext("2d")!
      .drawImage(
        canvas,
        canvas.width - width,
        0,
        width,
        canvas.height,
        0,
        0,
        width,
        canvas.height,
      );
    const thumb = await new Promise<Blob>((r, j) =>
      front.toBlob((b) => (b ? r(b) : j(Error("Cannot preview")))),
    );
    return {
      report,
      thumb,
      label:
        doc.numPages +
        " pages · " +
        Math.round(v.width / pt) +
        " × " +
        Math.round(v.height / pt) +
        " mm",
    };
  } finally {
    await doc.loadingTask.destroy();
  }
}
export function Inspect({
  initial,
  zine = false,
}: {
  initial?: Book;
  zine?: boolean;
}) {
  const uploadKey =
    (zine || initial?.publicationType === "zine" ? "zine-" : "") +
    (s.auth.current()?.id ?? "upload");
  const [b, set] = useState(
      () =>
        initial ??
        (zine
          ? createZine(templates[2], "My zine")
          : createBook(templates[0], "My PDF")),
    ),
    router = useRouter();
  const [file, load] = useState<Blob>(),
    [after, fix] = useState<Blob>(),
    [report, show] = useState<Issue[]>([]),
    [message, note] = useState(""),
    [busy, wait] = useState(false),
    [margin, pad] = useState(0),
    [rotate, turn] = useState(false),
    [accepted, approve] = useState(false),
    thumb = useRef<Blob>(undefined);
  const serial = useRef(0);
  async function check(f: Blob, next: Book = b, resized = false) {
    const ticket = ++serial.current;
    wait(true);
    show([]);
    approve(false);
    note("Reading PDF…");
    try {
      const data = await browserCheck(f, next, (v) => {
        if (serial.current === ticket) note(v);
      });
      if (serial.current !== ticket) return;
      thumb.current = data.thumb;
      if (resized)
        data.report.push({
          page: 0,
          level: "Warning",
          message: "Added margins are not genuine bleed. Confirm safe borders.",
        });
      show(data.report);
      note(data.label);
      if (resized) fix(f);
      else {
        load(f);
        fix(undefined);
      }
    } catch (e) {
      if (serial.current !== ticket) return;
      note("Cannot use this file. Choose a valid, unlocked PDF. " + String(e));
      load(undefined);
      fix(undefined);
    } finally {
      if (ticket === serial.current) wait(false);
    }
  }
  async function receive(f: File) {
    await s.repo.put("pending", uploadKey, f);
    const next = {
      ...b,
      title: f.name.replace(/\.pdf$/i, "").slice(0, 70) || "Artwork",
    };
    set(next);
    if (!initial) await s.repo.put("manual", uploadKey, next);
    await check(f, next);
  }
  const restore = useEffectEvent(async (alive: () => boolean) => {
    const saved = initial?.manual;
    const f = saved
      ? await s.assets.read(saved.original, "original")
      : await s.repo.read("pending", uploadKey);
    if (!alive() || !f) return;
    if (f instanceof File && !saved) {
      const pending = await s.repo.read("manual", uploadKey);
      if (pending) {
        set(pending);
        await check(f, pending);
      } else await receive(f);
    } else await check(f);
    if (saved?.corrected)
      await check(await s.assets.read(saved.corrected, "original"), b, true);
  });
  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (live) void restore(() => live).catch((e) => note(String(e)));
    });
    return () => {
      live = false;
    };
  }, [initial?.id]);
  async function submit() {
    if (!file || !thumb.current) return;
    wait(true);
    try {
      const original = await s.assets.save(file, thumb.current),
        corrected = after
          ? await s.assets.save(after, thumb.current)
          : undefined;
      const next = {
        ...b,
        manual: {
          original,
          places: await embeddedLocations(
            new Uint8Array(await file.arrayBuffer()),
          ),
          corrected,
          report,
          confirmed: accepted,
          thumb: corrected ?? original,
        },
        cover: corrected ?? original,
      };
      await s.projects.save(next);
      await s.repo.remove("pending", uploadKey);
      await s.repo.remove("manual", uploadKey);
      router.push(campaignPath("/studio/" + b.id + "/review"));
    } catch (e) {
      note(String(e));
    } finally {
      wait(false);
    }
  }
  const codes = [...new Set(report.map((r) => r.message))];
  return (
    <section className="config">
      <div>
        <h1>
          {b.publicationType === "zine"
            ? "Print your zine"
            : "Bring your design"}
        </h1>
        <p>
          {sequence(b)} Expected {sheets(b).length} PDF pages. Include{" "}
          {spec.bleed} mm bleed around each sheet.
        </p>
        <Drop receive={receive} />
        <button
          className="secondary"
          onClick={async () => download(await guide(b), "yesterday-guide.pdf")}
        >
          Download selected format guide
        </button>
        <p role="status">{message}</p>
        {file && (
          <PdfViewer
            file={file}
            after={after}
            key={file.size + "-" + (after?.size ?? 0)}
          />
        )}
      </div>
      <div className="stack">
        <Settings
          b={b}
          set={(next) => {
            set(next);
            if (!initial)
              void s.repo
                .put("manual", uploadKey, next)
                .catch((e) => note(String(e)));
            if (file) void check(file, next);
          }}
        />
        {report.length > 0 && (
          <>
            <h2>Local preflight</h2>
            <small>
              Browser checks cannot certify print readiness. Ambiguous results
              need production review.
            </small>
            {codes.map((msg) => {
              const matches = report.filter((v) => v.message === msg);
              return (
                <div key={msg}>
                  <b>{matches[0].level}</b> · {msg} ·{" "}
                  {matches.map((v) => v.page || "File").join(", ")}
                </div>
              );
            })}
            <label>
              Extra margin (mm)
              <input
                type="number"
                min={0}
                max={30}
                value={margin}
                onChange={(e) =>
                  pad(Math.max(0, Math.min(30, +e.target.value)))
                }
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={rotate}
                onChange={() => turn(!rotate)}
              />{" "}
              Rotate 90°
            </label>
            <button
              className="secondary"
              disabled={busy || !file}
              onClick={async () => {
                try {
                  const bytes = await correct(
                    new Uint8Array(await file!.arrayBuffer()),
                    b,
                    margin,
                    rotate,
                  );
                  await check(
                    new Blob([new Uint8Array(bytes)], {
                      type: "application/pdf",
                    }),
                    b,
                    true,
                  );
                } catch (e) {
                  note(String(e));
                }
              }}
            >
              Scale proportionally & centre
            </button>
            {after && (
              <button onClick={() => check(file!)}>Restore original</button>
            )}
            <label>
              <input
                type="checkbox"
                checked={accepted}
                onChange={() => approve(!accepted)}
              />{" "}
              I confirm the page sequence, cover mapping, warnings and{" "}
              {after ? "corrected" : "original"} artwork.
            </label>
            <button
              className="btn"
              disabled={
                !accepted || busy || report.some((r) => r.level === "Critical")
              }
              onClick={submit}
            >
              Review PDF
            </button>
          </>
        )}
        <Link href="/photobooks">Back to photobooks</Link>
      </div>
    </section>
  );
}
