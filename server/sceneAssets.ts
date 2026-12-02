import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Scene } from "../src/core/scene.js";
export function storeSceneAssets(db: DatabaseSync, scene: Scene) {
  const copy = structuredClone(scene);
  const encode = (source: string) => {
    if (source.startsWith("blob:"))
      throw Error("Incorpore a imagem ao JSON antes de enviar à API.");
    if (
      source.startsWith("asset:") &&
      !db.prepare("SELECT id FROM assets WHERE id=?").get(source.slice(6))
    )
      throw Error("Asset não encontrado.");
    if (!source.startsWith("data:")) return source;
    const match =
      /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+=*)$/.exec(
        source,
      );
    if (!match) throw Error("Imagem incorporada inválida.");
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length > 18_000_000) throw Error("Imagem excede 18 MB.");
    const valid =
      match[1] === "image/png"
        ? bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : match[1] === "image/jpeg"
          ? bytes[0] === 255 && bytes[1] === 216
          : bytes.subarray(0, 4).toString() === "RIFF" &&
            bytes.subarray(8, 12).toString() === "WEBP";
    if (!valid) throw Error("Conteúdo da imagem não corresponde ao formato.");
    const id = createHash("sha256").update(bytes).digest("hex");
    db.prepare("INSERT OR IGNORE INTO assets VALUES(?,?,?)").run(
      id,
      match[1],
      bytes,
    );
    return "asset:" + id;
  };
  for (const l of copy.layers)
    if (l.type === "image") {
      l.source = encode(l.source);
      if (l.mask) l.mask = encode(l.mask);
    }
  return copy;
}
export function hydrateSceneAssets(db: DatabaseSync, scene: Scene) {
  const copy = structuredClone(scene);
  const decode = (source: string) => {
    if (!source.startsWith("asset:")) return source;
    const id = source.slice(6);
    if (!/^[a-f0-9]{64}$/.test(id))
      throw Error("Referência de imagem inválida.");
    const row = db
      .prepare("SELECT mime,data FROM assets WHERE id=?")
      .get(id) as { mime: string; data: Uint8Array } | undefined;
    if (!row) throw Error("Imagem do projeto indisponível.");
    return `data:${row.mime};base64,${Buffer.from(row.data).toString("base64")}`;
  };
  for (const l of copy.layers)
    if (l.type === "image") {
      l.source = decode(l.source);
      if (l.mask) l.mask = decode(l.mask);
    }
  return copy;
}
