import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG } from "./src/data/presets";
import {
  saveProject,
  loadProject,
  listProjects,
  listVersions,
  exportProject,
  importProject,
  migrateLegacyGallery,
} from "./src/studio/projectRepository";

const values = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  },
});
test("persistência atômica, deduplicação de blobs, conflito, JSON e migração sem apagar galeria", async () => {
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=";
  const blob = new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], {
      type: "image/png",
    }),
    url = URL.createObjectURL(blob);
  const snapshot = {
    name: "Criação ÓRBITA",
    config: { ...DEFAULT_CONFIG, mockupDataUrl: url },
  };
  const initial = await saveProject("test-main", snapshot, 0);
  assert.equal(initial.revision, 1);
  assert.match(initial.config.mockupDataUrl!, /^asset:/);
  const restored = await loadProject(initial.id);
  assert.match(restored.config.mockupDataUrl!, /^blob:/);
  assert.equal(
    (await (await fetch(restored.config.mockupDataUrl!)).blob()).size,
    blob.size,
  );
  const next = await saveProject(
    initial.id,
    { ...snapshot, name: "Atualizado" },
    1,
  );
  assert.equal(next.revision, 2);
  await assert.rejects(
    saveProject(initial.id, { ...snapshot, name: "Conflito" }, 1),
    /outra aba/,
  );
  assert.equal((await loadProject(initial.id)).name, "Atualizado");
  assert.equal((await listVersions(initial.id)).length, 2);
  const portable = await exportProject(restored);
  assert.match(portable.config.mockupDataUrl!, /^data:image\/png;base64,/);
  const imported = await importProject(portable);
  assert.notEqual(imported.id, initial.id);
  values.set(
    "nullysh_thumbnail_studio_gallery_v1",
    JSON.stringify([
      { id: "legacy-1", name: "Arte antiga", config: DEFAULT_CONFIG },
    ]),
  );
  const before = values.get("nullysh_thumbnail_studio_gallery_v1");
  assert.equal((await migrateLegacyGallery()).imported, 1);
  assert.equal((await migrateLegacyGallery()).imported, 0);
  assert.equal(values.get("nullysh_thumbnail_studio_gallery_v1"), before);
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("nullysh-creative-studio");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  const assetCount = await new Promise<number>((resolve) => {
    const r = database.transaction("assets").objectStore("assets").count();
    r.onsuccess = () => resolve(r.result);
  });
  assert.equal(
    assetCount,
    1,
    "imagem idêntica não deve ser duplicada no banco",
  );
  let revision = 2;
  for (let i = 0; i < 33; i++)
    revision = (
      await saveProject(
        initial.id,
        { ...snapshot, name: "Versão " + i },
        revision,
      )
    ).revision;
  assert.equal((await listVersions(initial.id)).length, 30);
  await assert.rejects(
    saveProject(
      "bad-image",
      {
        name: "Imagem inválida",
        config: {
          ...DEFAULT_CONFIG,
          mockupDataUrl: "data:image/png;base64,aW52YWxpZA==",
        },
      },
      0,
    ),
    /Formato/,
  );
  await assert.rejects(loadProject("bad-image"), /não encontrado/);
  database.close();
  const rows = await listProjects();
  assert.equal(rows.length, 3);
  rows.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
  restored.release();
  URL.revokeObjectURL(url);
});
