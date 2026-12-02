import fs from "node:fs/promises";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";
export async function pdfPageImage(file: string) {
  const data = await fs.readFile(file);
  if (data.length > 30_000_000) throw Error("PDF deve ter até 30 MB");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loading = pdfjs.getDocument({
    data: new Uint8Array(data),
    standardFontDataUrl:
      path
        .resolve("node_modules/pdfjs-dist/standard_fonts")
        .split(path.sep)
        .join("/") + "/",
  });
  const document = await loading.promise;
  try {
    const page = await document.getPage(1),
      original = page.getViewport({ scale: 1 }),
      viewport = page.getViewport({
        scale: Math.min(2, 1600 / original.width, 1600 / original.height),
      }),
      canvas = createCanvas(
        Math.ceil(viewport.width),
        Math.ceil(viewport.height),
      );
    await page.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      canvasContext: canvas.getContext(
        "2d",
      ) as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;
    return {
      source: canvas.toDataURL("image/png"),
      pages: document.numPages,
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    await loading.destroy();
  }
}
