import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG } from "./src/data/presets";
import { parsePortableProject } from "./src/studio/contracts";
import { historyStep, type History } from "./src/studio/history";
test("JSON portátil preserva português e recusa URLs remotas, resolução inválida e schema futuro", () => {
  const p = {
    schemaVersion: 1,
    application: "nullysh-creative-studio",
    name: "ÓRBITA — Criação",
    config: { ...DEFAULT_CONFIG, title: "AÇÃO\nCRIATIVA" },
  };
  assert.equal(parsePortableProject(p).config.title, "AÇÃO\nCRIATIVA");
  assert.throws(() => parsePortableProject({ ...p, schemaVersion: 999 }));
  assert.throws(() =>
    parsePortableProject({
      ...p,
      config: { ...p.config, mockupDataUrl: "https://example.com/image.png" },
    }),
  );
  assert.throws(() =>
    parsePortableProject({
      ...p,
      config: { ...p.config, aspectRatio: "invalid" },
    }),
  );
  assert.throws(() =>
    parsePortableProject({
      ...p,
      config: { ...p.config, titleSize: Infinity },
    }),
  );
});
test("undo/redo e nova edição descartam apenas o ramo futuro; histórico é limitado", () => {
  let h: History<number> = { past: [], present: 0, future: [] };
  for (let i = 1; i < 80; i++) h = historyStep(h, { type: "change", value: i });
  assert.equal(h.past.length, 50);
  h = historyStep(h, { type: "undo" });
  assert.equal(h.present, 78);
  h = historyStep(h, { type: "redo" });
  assert.equal(h.present, 79);
  h = historyStep(h, { type: "undo" });
  h = historyStep(h, { type: "change", value: 100 });
  assert.equal(h.future.length, 0);
  assert.equal(historyStep(h, { type: "redo" }).present, 100);
});
