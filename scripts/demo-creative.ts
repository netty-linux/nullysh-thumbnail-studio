import fs from "node:fs/promises";
import path from "node:path";
import { createCreative, type DirectionId } from "../src/creative/engine";
import { inspectScene } from "../src/creative/quality";
import { renderThumbnailNode } from "../server/nodeCanvasRenderer";
import { DEFAULT_CONFIG } from "../src/data/presets";
import { mapSceneImages } from "../src/core/assets";
import { createCanvas, loadImage } from "@napi-rs/canvas";
const out = path.resolve(process.env.STUDIO_DEMO_OUTPUT || "work/demo");
await fs.mkdir(out, { recursive: true });
const brief = {
  name: "ALIEN PROMPT ENGINEERING",
  description: "O protocolo extraterrestre de engenharia de prompts.",
  category: "Guia digital sobre inteligência artificial",
  audience: "Criadores digitais, desenvolvedores, designers e usuários de IA",
  benefit: "Domine o método ÓRBITA",
  included: [
    "Guia digital",
    "14 módulos",
    "Método ÓRBITA",
    "14 prompts editáveis",
    "Exercícios",
    "Planilha de avaliação",
  ],
  brand: "Nullysh",
};
const results = [];
for (const [i, direction] of (
  [
    "alien-cyberpunk",
    "minimalist-premium",
    "viral-ugc",
    "swiss-editorial",
    "dark-luxury",
    "technical-protocol",
  ] as DirectionId[]
).entries()) {
  const spec = createCreative(
    { ...brief, character: [0, 2].includes(i) },
    { direction, seed: 42, strategy: "brand" },
  );
  const image = await renderThumbnailNode(
    { ...DEFAULT_CONFIG, scene: spec.scene },
    { scale: 1 },
  );
  await fs.writeFile(path.join(out, direction + ".png"), image.buffer);
  const portableScene = await mapSceneImages(spec.scene, async (src) => {
    if (src.startsWith("data:")) return src;
    const bytes = await fs.readFile(
      path.resolve("public", src.replace(/^\//, "")),
    );
    return "data:image/png;base64," + bytes.toString("base64");
  });
  await fs.writeFile(
    path.join(out, direction + ".nullysh.json"),
    JSON.stringify(
      {
        application: "nullysh-creative-studio",
        schemaVersion: 1,
        name: brief.name + " · " + direction,
        config: { ...DEFAULT_CONFIG, scene: portableScene },
      },
      null,
      2,
    ),
  );
  results.push({
    direction,
    width: image.width,
    height: image.height,
    bytes: image.buffer.length,
    issues: inspectScene(spec.scene),
  });
}
await fs.writeFile(
  path.join(out, "validacao.json"),
  JSON.stringify(
    {
      briefSource:
        "Briefing fornecido pelo usuário. Arquivos reais do produto não encontrados nas pastas pesquisadas; mockups sem arquivo são conceituais e identificados.",
      results,
    },
    null,
    2,
  ),
);
const sheet = createCanvas(1500, 900),
  sheetCtx = sheet.getContext("2d");
sheetCtx.fillStyle = "#141119";
sheetCtx.fillRect(0, 0, 1500, 900);
for (const [i, r] of results.entries()) {
  const x = (i % 3) * 500,
    y = Math.floor(i / 3) * 450;
  sheetCtx.drawImage(
    await loadImage(path.join(out, r.direction + ".png")),
    x + 12,
    y + 12,
    476,
    357,
  );
  sheetCtx.fillStyle = "#f4f1ff";
  sheetCtx.font = '20px "Inter Variable"';
  sheetCtx.fillText(r.direction, x + 14, y + 403);
}
await fs.writeFile(
  path.join(out, "comparativo-6-direcoes.png"),
  await sheet.encode("png"),
);
console.log(
  JSON.stringify(
    results.map(({ direction, bytes, issues }) => ({
      direction,
      bytes,
      issues: issues.length,
    })),
    null,
    2,
  ),
);
