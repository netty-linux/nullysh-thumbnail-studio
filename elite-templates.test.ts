import { test } from "node:test";
import assert from "node:assert/strict";
import { ELITE_DIRECTIONS } from "./src/creative/eliteTemplates";
import {
  createCreative,
  generateVariations,
  briefSchema,
} from "./src/creative/engine";
test("Elite oferece oito cenas 16:9 distintas, curtas e sem títulos comerciais inventados", () => {
  const specs = ELITE_DIRECTIONS.map((d) =>
    createCreative(
      {
        name: "Título completo do vídeo que não deve ser repetido",
        character: true,
      },
      { direction: d.id, seed: 1 },
    ),
  );
  assert.equal(specs.length, 8);
  assert.equal(
    new Set(
      specs.map((s) =>
        JSON.stringify(
          s.scene.layers.map((l) => [l.type, l.x, l.y, l.width, l.height]),
        ),
      ),
    ).size,
    8,
  );
  for (const s of specs) {
    assert.equal(s.scene.width, 1920);
    assert.equal(s.scene.height, 1080);
    assert.ok(s.headline.trim().split(/\s+/).length <= 4);
    assert.ok(!s.scene.layers.some((l) => l.name === "Marca"));
    assert.ok(s.scene.layers.every((l) => l.effects.glow === 0));
  }
  assert.ok(
    specs.every((s) => {
      const title = s.scene.layers.find(
        (l) => l.type === "text" && l.name === "Headline",
      );
      return title?.type === "text" && title.fontSize >= 120;
    }),
    "As legendas de exemplo precisam continuar legíveis em miniatura.",
  );
  const variations = generateVariations(
    { name: "Guia real", thumbnailText: "MINHA IDEIA EM FOCO" },
    8,
    1,
    {},
    undefined,
    "elite",
  );
  assert.equal(new Set(variations.map((s) => s.direction)).size, 8);
  assert.ok(variations.every((s) => s.headline === "MINHA IDEIA EM FOCO"));
  assert.throws(() =>
    briefSchema.parse({
      name: "Guia real",
      thumbnailText: "Este texto possui mais de quatro palavras",
    }),
  );
});
test("comparação usa a segunda imagem fornecida, sem fabricar antes/depois", () => {
  const a = "data:image/png;base64,AAAA",
    b = "data:image/png;base64,BBBB";
  const s = createCreative(
    { name: "Comparação real", image: a, secondaryImage: b },
    { direction: "elite-contrast" },
  );
  assert.ok(s.scene.layers.some((l) => l.type === "image" && l.source === a));
  assert.ok(s.scene.layers.some((l) => l.type === "image" && l.source === b));
  assert.equal(s.character.available, false);
});
