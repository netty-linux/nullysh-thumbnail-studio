import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sceneSchema,
  makeLayer,
  groupLayers,
  moveLayers,
  patchLayer,
  duplicateLayers,
  resizeScene,
} from "./src/core/scene";
import { renderThumbnailNode } from "./server/nodeCanvasRenderer";
import { DEFAULT_CONFIG } from "./src/data/presets";
import { sceneToSvg, svgUnsupported } from "./src/core/svg";
import { createCanvas } from "@napi-rs/canvas";
import { DIRECTIONS, createCreative } from "./src/creative/engine";
test("todas as direções exportam após redução de formato sem fontes inválidas", async () => {
  for (const d of DIRECTIONS) {
    const scene = resizeScene(
      createCreative(
        { name: "ALIEN PROMPT ENGINEERING", benefit: "Método ÓRBITA" },
        { direction: d.id },
      ).scene,
      800,
      600,
    );
    const result = await renderThumbnailNode(
      { ...DEFAULT_CONFIG, scene },
      { scale: 1 },
    );
    assert.equal(result.width, 800);
    assert.equal(result.height, 600);
    assert.ok(result.buffer.length > 2000, d.id);
  }
});
test("SVG mantém texto escapado e recusa efeitos sem suporte", async () => {
  const scene = sceneSchema.parse({
    version: 1,
    width: 800,
    height: 600,
    background: "#ffffff",
    layers: [
      makeLayer({
        id: "t",
        name: "Título",
        type: "text",
        text: "A & B < C",
        x: 50,
        y: 50,
        width: 700,
        height: 300,
        fontSize: 60,
        fill: "#111111",
      }),
    ],
  });
  assert.equal(svgUnsupported(scene), false);
  const svg = await sceneToSvg(
    scene,
    async (s) => s,
    createCanvas(1, 1).getContext("2d") as unknown as CanvasRenderingContext2D,
  );
  assert.match(svg, /A &amp; B &lt; C/);
  scene.layers[0].effects.blur = 5;
  await assert.rejects(
    sceneToSvg(
      scene,
      async (s) => s,
      createCanvas(1, 1).getContext(
        "2d",
      ) as unknown as CanvasRenderingContext2D,
    ),
  );
});
const initial = () =>
  sceneSchema.parse({
    version: 1,
    width: 800,
    height: 600,
    background: "#09070e",
    layers: [
      makeLayer({
        id: "a",
        name: "Título",
        type: "text",
        x: 50,
        y: 50,
        width: 400,
        height: 100,
        text: "AÇÃO CRIATIVA",
        fontSize: 48,
        fill: "#ffffff",
        fontFamily: "Inter Variable",
      }),
      makeLayer({
        id: "b",
        name: "Produto",
        type: "shape",
        x: 50,
        y: 220,
        width: 300,
        height: 200,
        shape: "rect",
        fill: "#7c3aed",
      }),
    ],
  });
test("camadas agrupam, transformam e duplicam preservando o original", () => {
  const scene = initial(),
    g = groupLayers(scene, ["a", "b"]),
    group = g.layers.find((l) => l.type === "group")!;
  assert.equal(scene.layers[0].groupId, null);
  const moved = moveLayers(g, [group.id], 20, 30);
  assert.equal(moved.layers.find((l) => l.id === "a")!.x, 70);
  const scaled = patchLayer(g, group.id, { width: group.width * 2 });
  assert.equal(scaled.layers.find((l) => l.id === "a")!.width, 800);
  assert.equal(duplicateLayers(g, [group.id]).layers.length, 6);
  assert.equal(resizeScene(scene, 1600, 1200).layers[0].width, 800);
});
test("renderer compartilhado gera PNG com dimensões exatas e conteúdo editável", async () => {
  const scene = initial();
  const result = await renderThumbnailNode(
    { ...DEFAULT_CONFIG, scene },
    { scale: 1, format: "png" },
  );
  assert.equal(result.buffer.readUInt32BE(16), 800);
  assert.equal(result.buffer.readUInt32BE(20), 600);
  assert.ok(result.buffer.length > 5000);
  assert.equal(scene.layers[0].type, "text");
});
test("schema recusa IDs repetidos, imagens remotas e grupos inválidos", () => {
  const s = initial();
  assert.throws(() =>
    sceneSchema.parse({ ...s, layers: [s.layers[0], s.layers[0]] }),
  );
  assert.throws(() =>
    makeLayer({
      id: "x",
      type: "image",
      name: "SSRF",
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      source: "http://127.0.0.1/private",
    }),
  );
  assert.throws(() =>
    sceneSchema.parse({
      ...s,
      layers: [{ ...s.layers[0], groupId: "missing" }],
    }),
  );
});
