#!/usr/bin/env node
import { parseManifest, parseCsv } from "../src/core/importManifest.js";
import { CHARACTER_ASSETS } from "../src/core/characters.js";
import { pdfPageImage } from "../server/pdfMockup.js";
import { DEFAULT_CONFIG } from "../src/data/presets.js";
import fs from "node:fs/promises";
import path from "node:path";
import { StudioService, capabilities } from "../server/studioService.js";
import { DIRECTIONS } from "../src/creative/engine.js";
import { makeLayer } from "../src/core/scene.js";
const args = process.argv.slice(2),
  command = args[0],
  option = (key: string) => {
    const i = args.indexOf("--" + key);
    return i < 0 ? undefined : args[i + 1];
  };
async function read(file?: string) {
  if (!file) throw Error("Informe o arquivo de entrada.");
  const text = await fs.readFile(path.resolve(file), "utf8");
  return file.endsWith(".csv") ? parseCsv(text) : JSON.parse(text);
}
let service: StudioService | undefined;
try {
  let result: unknown;
  if (command === "doctor")
    result = {
      ...capabilities,
      node: process.versions.node,
      dataDirectory: path.resolve(
        process.env.STUDIO_DATA_DIR || "work/studio-data",
      ),
      note: "Diretor local funciona sem credenciais. Codex e ComfyUI são opcionais.",
    };
  else if (command === "styles") result = DIRECTIONS;
  else if (command === "characters") result = CHARACTER_ASSETS;
  else {
    service = new StudioService();
    if (command === "generate") {
      const input = await read(option("brief"));
      result = service
        .generate({
          brief: parseManifest(input.brief ?? input),
          count: Number(option("count") || 6),
          seed: Number(option("seed") || 1),
          collection: option("collection") || "all",
        })
        .map((r) => ({
          id: r.project.id,
          name: r.project.name,
          style: r.spec.direction,
        }));
    } else if (command === "projects") result = service.list();
    else if (
      command === "evaluate" ||
      command === "export" ||
      command === "project-export"
    ) {
      const p = service.get(option("project") || "");
      if (!p) throw Error("Projeto não encontrado.");
      if (command === "project-export") {
        const file = path.resolve(
          option("output") || `work/exports/${p.id}.nullysh.json`,
        );
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(
          file,
          JSON.stringify(
            {
              application: "nullysh-creative-studio",
              schemaVersion: 1,
              name: p.name,
              config: { ...DEFAULT_CONFIG, scene: p.scene },
            },
            null,
            2,
          ),
        );
        result = {
          path: file,
          application: "nullysh-creative-studio",
          schemaVersion: 1,
        };
      } else if (command === "evaluate") result = service.evaluate(p.scene);
      else {
        const format = option("format") || "png";
        if (!["png", "webp"].includes(format))
          throw Error("CLI aceita png ou webp.");
        const r = await service.export(
            p.scene,
            format as "png" | "webp",
            option("scale") === "2" ? 2 : 1,
          ),
          file = path.resolve(
            option("output") || `work/exports/${p.id}.${format}`,
          );
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, r.buffer);
        result = { path: file, width: r.width, height: r.height, format };
      }
    } else if (command === "batch") {
      const input = await read(option("input")),
        job = service.enqueue(
          Array.isArray(input)
            ? {
                products: input.map((brief) => ({
                  brief: parseManifest(brief),
                })),
              }
            : input,
        );
      await service.drain();
      result = service.job(job.id);
    } else if (command === "mockup") {
      const file = option("input");
      if (!file) throw Error("--input obrigatório");
      const source = await fs.readFile(file),
        ext = path.extname(file).toLowerCase();
      if (![".pdf", ".png", ".jpg", ".jpeg", ".webp"].includes(ext))
        throw Error("Use PDF/PNG/JPEG/WebP.");
      if (source.length > 30_000_000) throw Error("Arquivo excede 30 MB");
      const imageSource =
        ext === ".pdf"
          ? (await pdfPageImage(file)).source
          : `data:image/${ext === ".webp" ? "webp" : ext === ".png" ? "png" : "jpeg"};base64,${source.toString("base64")}`;
      result = makeLayer({
        id: crypto.randomUUID(),
        name: path.basename(file),
        type: "image",
        source: imageSource,
        x: 880,
        y: 180,
        width: 560,
        height: 840,
        skew: -0.1,
        effects: { shadow: 25 },
      });
    } else
      throw Error(
        "Comandos: doctor, styles list, characters list, projects, generate --brief arquivo.json --count 6, evaluate --project ID, export --project ID --format png --output arquivo.png, batch --input lote.json, mockup --input imagem.png.",
      );
  }
  process.stdout.write(
    JSON.stringify({ ok: true, data: result }, null, 2) + "\n",
  );
} catch (e) {
  process.stderr.write(JSON.stringify({ ok: false, error: String(e) }) + "\n");
  process.exitCode = 1;
} finally {
  service?.close();
}
