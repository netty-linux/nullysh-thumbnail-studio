import { storeSceneAssets, hydrateSceneAssets } from "./sceneAssets.js";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import {
  briefSchema,
  generateVariations,
  DIRECTIONS,
  locksSchema,
} from "../src/creative/engine.js";
import { sceneSchema, type Scene } from "../src/core/scene.js";
import { inspectScene } from "../src/creative/quality.js";
import { DEFAULT_CONFIG } from "../src/data/presets.js";
import { renderThumbnailNode } from "./nodeCanvasRenderer.js";
export const generationSchema = z.object({
  brief: briefSchema,
  count: z.number().int().min(1).max(24).default(6),
  seed: z.number().int().default(1),
  locks: locksSchema.partial().default({}),
  base: sceneSchema.optional(),
  collection: z.enum(["all", "elite", "studio"]).default("all"),
});
export const batchSchema = z.object({
  products: z.array(generationSchema).min(1).max(30),
});
export type Job = {
  id: string;
  status:
    "queued" | "running" | "complete" | "cancelled" | "interrupted" | "error";
  done: number;
  total: number;
  projects: string[];
  error?: string;
  createdAt: number;
};
export class StudioService {
  db: DatabaseSync;
  active = false;
  closed = false;
  controllers = new Map<string, AbortController>();
  constructor(
    public root = path.resolve(
      process.env.STUDIO_DATA_DIR || "work/studio-data",
    ),
  ) {
    fs.mkdirSync(root, { recursive: true });
    this.db = new DatabaseSync(path.join(root, "studio.sqlite"));
    this.db.exec(
      "PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY,mime TEXT NOT NULL,data BLOB NOT NULL);CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, scene TEXT NOT NULL, created INTEGER NOT NULL);CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, data TEXT NOT NULL, input TEXT NOT NULL);",
    );
    for (const row of this.db.prepare("SELECT id,data FROM jobs").all() as {
      id: string;
      data: string;
    }[]) {
      const j = JSON.parse(row.data) as Job;
      if (j.status === "running" || j.status === "queued") {
        j.status = "interrupted";
        j.error =
          "Processo interrompido. Reenvie o lote para retomar a produção.";
        this.saveJob(j);
      }
    }
  }
  close() {
    this.closed = true;
    for (const c of this.controllers.values()) c.abort();
    this.db.close();
  }
  list() {
    return this.db
      .prepare("SELECT id,name,created FROM projects ORDER BY created DESC")
      .all();
  }
  get(id: string) {
    const row = this.db.prepare("SELECT * FROM projects WHERE id=?").get(id) as
      { id: string; name: string; scene: string; created: number } | undefined;
    return row
      ? {
          ...row,
          scene: hydrateSceneAssets(
            this.db,
            sceneSchema.parse(JSON.parse(row.scene)),
          ),
        }
      : null;
  }
  save(input: unknown) {
    const p = z
      .object({ name: z.string().min(1).max(120), scene: sceneSchema })
      .parse(input);
    if (JSON.stringify(p).length > 40_000_000)
      throw Error("Projeto excede 40 MB.");
    const id = randomUUID();
    this.db.exec("BEGIN");
    try {
      const stored = storeSceneAssets(this.db, p.scene);
      this.db
        .prepare("INSERT INTO projects VALUES(?,?,?,?)")
        .run(id, p.name, JSON.stringify(stored), Date.now());
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
    return this.get(id)!;
  }
  generate(input: unknown) {
    const b = generationSchema.parse(input);
    return generateVariations(
      b.brief,
      b.count,
      b.seed,
      b.locks,
      b.base,
      b.collection,
    ).map((spec, i) => ({
      spec,
      project: this.save({
        name: `${b.brief.name} · ${i + 1}`,
        scene: spec.scene,
      }),
    }));
  }
  evaluate(input: unknown) {
    return {
      issues: inspectScene(sceneSchema.parse(input)),
      method: "Heurística técnica; não prevê vendas.",
    };
  }
  async export(scene: Scene, format: "png" | "webp" = "png", scale: 1 | 2 = 1) {
    scene = sceneSchema.parse(scene);
    if (scene.width * scene.height * scale * scale > 48_000_000)
      throw Error("Limite de 48 megapixels.");
    return renderThumbnailNode({ ...DEFAULT_CONFIG, scene }, { format, scale });
  }
  saveJob(j: Job, input?: unknown) {
    if (input)
      this.db
        .prepare("INSERT INTO jobs VALUES(?,?,?)")
        .run(j.id, JSON.stringify(j), JSON.stringify(input));
    else
      this.db
        .prepare("UPDATE jobs SET data=? WHERE id=?")
        .run(JSON.stringify(j), j.id);
  }
  job(id: string) {
    const row = this.db.prepare("SELECT data FROM jobs WHERE id=?").get(id) as
      { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Job) : null;
  }
  enqueue(input: unknown) {
    const b = batchSchema.parse(input);
    const pending = (
      this.db.prepare("SELECT data FROM jobs").all() as { data: string }[]
    ).filter((r) => ["queued", "running"].includes(JSON.parse(r.data).status));
    if (pending.length >= 5)
      throw Error("Fila cheia: aguarde um dos cinco lotes.");
    const j: Job = {
      id: randomUUID(),
      status: "queued",
      done: 0,
      total: b.products.reduce((n, p) => n + p.count, 0),
      projects: [],
      createdAt: Date.now(),
    };
    this.saveJob(j, b);
    setImmediate(() => void this.drain());
    return j;
  }
  cancel(id: string) {
    const j = this.job(id);
    if (!j) return null;
    if (j.status === "queued" || j.status === "running") {
      j.status = "cancelled";
      this.saveJob(j);
      this.controllers.get(id)?.abort();
    }
    return j;
  }
  async drain() {
    if (this.active || this.closed) return;
    this.active = true;
    try {
      for (;;) {
        const row = (
          this.db
            .prepare("SELECT id,data,input FROM jobs ORDER BY rowid")
            .all() as { id: string; data: string; input: string }[]
        ).find((r) => JSON.parse(r.data).status === "queued");
        if (!row) break;
        const j = JSON.parse(row.data) as Job,
          b = batchSchema.parse(JSON.parse(row.input)),
          controller = new AbortController();
        this.controllers.set(j.id, controller);
        j.status = "running";
        this.saveJob(j);
        try {
          for (const p of b.products) {
            const specs = generateVariations(
              p.brief,
              p.count,
              p.seed,
              p.locks,
              p.base,
              p.collection,
            );
            for (const spec of specs) {
              await new Promise<void>((r) => setImmediate(r));
              if (controller.signal.aborted) break;
              const saved = this.save({
                name: p.brief.name + " · " + (j.done + 1),
                scene: spec.scene,
              });
              j.projects.push(saved.id);
              j.done++;
              this.saveJob(j);
            }
            if (controller.signal.aborted) break;
          }
          j.status = controller.signal.aborted ? "cancelled" : "complete";
        } catch (e) {
          j.status = "error";
          j.error = String(e);
        } finally {
          this.saveJob(j);
          this.controllers.delete(j.id);
        }
      }
    } finally {
      this.active = false;
    }
  }
}
export const capabilities = {
  version: "2.0",
  renderer: "shared-canvas",
  directions: DIRECTIONS.length,
  formats: ["png", "webp"],
  providers: {
    local: true,
    codex: "opt-in",
    comfyui: "requires-local-workflow",
  },
  storage: "SQLite",
  batch: { concurrency: 1, maxProducts: 30, maxVariations: 24 },
};
