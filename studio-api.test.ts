import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import express from "express";
import { StudioService } from "./server/studioService";
import { studioApi } from "./server/studioApi";
import { createCreative } from "./src/creative/engine";
import { makeLayer } from "./src/core/scene";
import { createCanvas } from "@napi-rs/canvas";
test("SQLite deduplica imagens, reabre projetos e sinaliza lote interrompido", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "nullysh-recovery-"));
  let service = new StudioService(dir);
  try {
    const scene = createCreative({ name: "Persistência QA" }).scene;
    const canvas = createCanvas(20, 20);
    canvas.getContext("2d").fillRect(0, 0, 20, 20);
    const source = canvas.toDataURL("image/png");
    scene.layers.push(
      makeLayer({
        id: "image",
        name: "Imagem real",
        type: "image",
        source,
        x: 0,
        y: 0,
        width: 100,
        height: 100,
      }),
    );
    const p = service.save({ name: "Um", scene });
    service.save({ name: "Dois", scene });
    assert.equal(
      (
        service.db.prepare("SELECT COUNT(*) AS n FROM assets").get() as {
          n: number;
        }
      ).n,
      1,
    );
    const j = service.enqueue({
      products: [{ brief: { name: "Recuperação QA" }, count: 1 }],
    });
    j.status = "running";
    service.saveJob(j);
    service.close();
    service = new StudioService(dir);
    assert.equal(
      service.get(p.id)?.scene.layers.find((l) => l.type === "image")?.type,
      "image",
    );
    assert.equal(service.job(j.id)?.status, "interrupted");
    assert.equal(
      (service.get(p.id)?.scene.layers.find((l) => l.type === "image") as any)
        .source,
      source,
    );
  } finally {
    service.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
test("API local exige chave, rejeita origem externa e gera/exporta sem Basefy", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "nullysh-api-")),
    service = new StudioService(dir),
    app = express();
  app.use(express.json());
  app.use("/api/v1", studioApi(service, "local-test-token"));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  const address = server.address() as { port: number },
    url = `http://127.0.0.1:${address.port}/api/v1`,
    headers = {
      Authorization: "Bearer local-test-token",
      "Content-Type": "application/json",
    };
  try {
    assert.equal((await fetch(url + "/health")).status, 401);
    assert.equal(
      (
        await fetch(url + "/health", {
          headers: { ...headers, Origin: "https://example.com" },
        })
      ).status,
      403,
    );
    assert.equal((await fetch(url + "/health", { headers })).status, 200);
    assert.equal(
      (
        await fetch(url + "/creatives/generate", {
          method: "POST",
          headers,
          body: '{"count":500}',
        })
      ).status,
      400,
    );
    const generated = (await (
      await fetch(url + "/creatives/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({ brief: { name: "Produto QA" }, count: 1 }),
      })
    ).json()) as any;
    assert.equal(generated.length, 1);
    const scene = generated[0].spec.scene;
    scene.width = 800;
    scene.height = 600;
    const exported = (await (
      await fetch(url + "/creatives/export", {
        method: "POST",
        headers,
        body: JSON.stringify({ scene }),
      })
    ).json()) as any;
    const bytes = Buffer.from(exported.base64, "base64");
    assert.equal(bytes.subarray(1, 4).toString(), "PNG");
    assert.equal(bytes.readUInt32BE(16), 800);
    assert.equal(service.list().length, 1);
    const job = service.enqueue({
      products: [{ brief: { name: "Lote QA" }, count: 2 }],
    });
    service.cancel(job.id);
    await service.drain();
    assert.equal(service.job(job.id)?.status, "cancelled");
  } finally {
    await new Promise<void>((r, j) => server.close((e) => (e ? j(e) : r())));
    service.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
