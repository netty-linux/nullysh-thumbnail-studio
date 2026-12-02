import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createCreative,
  DIRECTIONS,
  generateVariations,
} from "./src/creative/engine";
import { contrast, inspectScene } from "./src/creative/quality";
import { parseCsv, parseManifest } from "./src/core/importManifest";
test("direções diferentes, determinísticas e sem provas inventadas", () => {
  const brief = {
    name: "ALIEN PROMPT ENGINEERING",
    included: ["14 módulos", "Método ÓRBITA"],
  };
  const scenes = DIRECTIONS.map((d) =>
    createCreative(brief, { direction: d.id, seed: 7 }),
  );
  assert.equal(
    new Set(
      scenes.map((s) =>
        JSON.stringify(
          s.scene.layers.map((l) => [l.type, l.x, l.y, l.width, l.height]),
        ),
      ),
    ).size,
    DIRECTIONS.length,
  );
  assert.deepEqual(
    createCreative(brief, { seed: 3 }),
    createCreative(brief, { seed: 3 }),
  );
  assert.equal(generateVariations(brief, 12).length, 12);
  assert.throws(() => generateVariations(brief, 200));
  assert.ok(scenes.every((s) => s.facts.length === 2));
});
test("avaliação detecta legibilidade sem inventar score comercial", () => {
  assert.equal(contrast("#ffffff", "#000000"), 21);
  const s = createCreative({ name: "Produto real" }).scene;
  const l = s.layers.find((l) => l.type === "text")!;
  l.x = -100;
  assert.ok(inspectScene(s).some((i) => i.code === "bounds"));
});
test("manifesto e CSV com aspas, vírgulas e quebras reais", () => {
  assert.equal(
    parseManifest({ product: { name: "Guia real", deliverables: ["Guia"] } })
      .included[0],
    "Guia",
  );
  const rows = parseCsv(
    'name,description,included\n"Guia, premium","Linha 1\nLinha 2",PDF|Exercícios',
  );
  assert.equal(rows[0].name, "Guia, premium");
  assert.equal(rows[0].included.length, 2);
  assert.throws(() => parseCsv('name\n"aberto'));
});
