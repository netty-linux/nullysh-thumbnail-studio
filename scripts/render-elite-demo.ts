import fs from "node:fs/promises";
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { ELITE_DIRECTIONS } from "../src/creative/eliteTemplates";
import { createCreative } from "../src/creative/engine";
import { DEFAULT_CONFIG } from "../src/data/presets";
import { renderThumbnailNode } from "../server/nodeCanvasRenderer";
import { mapSceneImages } from "../src/core/assets";
const out = path.resolve(
  process.env.STUDIO_ELITE_OUTPUT || "work/elite-previews",
);
await fs.mkdir(out, { recursive: true });
const sheet = createCanvas(1920, 640),
  ctx = sheet.getContext("2d");
ctx.fillStyle = "#111019";
ctx.fillRect(0, 0, sheet.width, sheet.height);
const results = [];
for (const [i, d] of ELITE_DIRECTIONS.entries()) {
  const spec = createCreative(
    { name: "Direção criativa Nullysh", character: d.id !== "elite-focus" },
    { direction: d.id, seed: 1 },
  );
  const rendered = await renderThumbnailNode(
    { ...DEFAULT_CONFIG, scene: spec.scene },
    { scale: 2 },
  );
  if (rendered.width !== 3840 || rendered.height !== 2160)
    throw Error("Resolução 4K incorreta");
  await fs.writeFile(path.join(out, d.id + ".png"), rendered.buffer);
  const portable = await mapSceneImages(spec.scene, async (src) => {
    if (src.startsWith("data:")) return src;
    return (
      "data:image/png;base64," +
      (
        await fs.readFile(path.resolve("public", src.replace(/^\//, "")))
      ).toString("base64")
    );
  });
  await fs.writeFile(
    path.join(out, d.id + ".nullysh.json"),
    JSON.stringify({
      application: "nullysh-creative-studio",
      schemaVersion: 1,
      name: d.name,
      config: { ...DEFAULT_CONFIG, scene: portable },
    }),
  );
  const x = (i % 4) * 480,
    y = Math.floor(i / 4) * 320;
  ctx.drawImage(await loadImage(rendered.buffer), x + 8, y + 8, 464, 261);
  ctx.font = '20px "Inter Variable"';
  ctx.fillStyle = "#f4f1ff";
  ctx.fillText(d.name, x + 10, y + 301);
  results.push({
    id: d.id,
    width: rendered.width,
    height: rendered.height,
    bytes: rendered.buffer.length,
    layers: spec.scene.layers.length,
    words: spec.headline.split(/\s+/).length,
  });
}
await fs.writeFile(
  path.join(out, "comparativo-elite.png"),
  await sheet.encode("png"),
);
await fs.writeFile(
  path.join(out, "validacao.json"),
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
