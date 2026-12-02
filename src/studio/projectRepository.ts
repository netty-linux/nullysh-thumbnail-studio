import type { ThumbnailConfig } from "../types/thumbnail";
import { DEFAULT_CONFIG } from "../data/presets";
import {mapSceneImages} from '../core/assets';
import {
  parsePortableProject,
  type ProjectRecord,
  type ProjectSummary,
  type VersionRecord,
  type Snapshot,
} from "./contracts";

const DB = "nullysh-creative-studio",
  VERSION = 1;
const imageFields = [
  "mockupDataUrl",
  "extraImageDataUrl",
  "mockupOriginalDataUrl",
] as const;
const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () =>
      reject(tx.error ?? Error("A gravação foi interrompida."));
  });
let opening: Promise<IDBDatabase> | undefined;
async function db() {
  opening ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("projects"))
        d.createObjectStore("projects", { keyPath: "id" });
      if (!d.objectStoreNames.contains("assets"))
        d.createObjectStore("assets", { keyPath: "id" });
      if (!d.objectStoreNames.contains("versions"))
        d.createObjectStore("versions", { keyPath: "id" }).createIndex(
          "projectId",
          "projectId",
        );
      if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => {
        r.result.close();
        opening = undefined;
      };
      resolve(r.result);
    };
    r.onerror = () => {
      opening = undefined;
      reject(r.error);
    };
    r.onblocked = () => {
      opening = undefined;
      reject(
        Error("Feche outras abas do Studio para atualizar o banco local."),
      );
    };
  });
  return opening;
}
async function blobAsset(blob: Blob) {
  if (blob.size > 18_000_000)
    throw Error("A imagem ultrapassa 18 MB. Reduza o arquivo antes de salvar.");
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const png =
    header[0] === 137 &&
    header[1] === 80 &&
    header[2] === 78 &&
    header[3] === 71;
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const webp =
    String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...header.slice(8, 12)) === "WEBP";
  if (!png && !jpeg && !webp)
    throw Error("Formato de imagem inválido. Use PNG, JPEG ou WebP.");
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return {
    id: [...new Uint8Array(hash)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(""),
    blob,
  };
}
async function encode(config: ThumbnailConfig) {
  const stored = { ...config },
    assets: { id: string; blob: Blob }[] = [];
  for (const field of imageFields) {
    const value = config[field];
    if (!value || value.startsWith("asset:")) continue;
    if (
      !value.startsWith("data:image/") &&
      !value.startsWith("blob:") &&
      !value.startsWith("/assets/")
    )
      throw Error("Fonte de imagem não permitida para um projeto local.");
    const response = await fetch(value);
    if (!response.ok) throw Error("Uma imagem não pôde ser salva.");
    const asset = await blobAsset(await response.blob());
    assets.push(asset);
    stored[field] = "asset:" + asset.id;
  }
  if(config.scene)stored.scene=await mapSceneImages(config.scene,async value=>{
    if(value.startsWith('asset:'))return value;
    if(!/^(data:image\/|blob:|\/assets\/|\/src\/assets\/)/.test(value))throw Error('Imagem de camada inválida');
    const response=await fetch(value);if(!response.ok)throw Error('Imagem de camada indisponível');
    const asset=await blobAsset(await response.blob());assets.push(asset);return 'asset:'+asset.id;
  });
  return { stored, assets };
}
async function hydrate(config: ThumbnailConfig) {
  const value = { ...DEFAULT_CONFIG, ...config },
    urls: string[] = [];
  const database = await db();
  for (const field of imageFields) {
    const id = value[field];
    if (!id?.startsWith("asset:")) continue;
    const row = await req(
      database.transaction("assets").objectStore("assets").get(id.slice(6)),
    );
    if (!row?.blob)
      throw Error(
        "Uma imagem deste projeto não foi encontrada. O registro original foi preservado.",
      );
    value[field] = URL.createObjectURL(row.blob);
    urls.push(value[field]);
  }
  if(config.scene)value.scene=await mapSceneImages(config.scene,async source=>{
    if(!source.startsWith('asset:'))return source;
    const row=await req(database.transaction('assets').objectStore('assets').get(source.slice(6)));if(!row?.blob)throw Error('Imagem de camada não encontrada');
    const url=URL.createObjectURL(row.blob);urls.push(url);return url;
  });
  return {
    config: value,
    release: () => urls.forEach((u) => URL.revokeObjectURL(u)),
  };
}
export async function saveProject(
  id: string,
  snapshot: Snapshot,
  revision: number,
  preview?: Blob,
) {
  const { stored, assets } = await encode(snapshot.config);
  const thumb = preview ? await blobAsset(preview) : null;
  if (thumb) assets.push(thumb);
  const database = await db(),
    tx = database.transaction(["projects", "assets", "versions"], "readwrite"),
    finished = done(tx);
  const projects = tx.objectStore("projects"),
    current: ProjectRecord | undefined = await req(projects.get(id));
  if (current && current.revision !== revision) {
    tx.abort();
    await finished.catch(() => {});
    throw Error(
      "Este projeto mudou em outra aba. Reabra a versão salva antes de continuar.",
    );
  }
  if (!current && revision !== 0) {
    tx.abort();
    await finished.catch(() => {});
    throw Error("Projeto indisponível. Exporte sua cópia antes de continuar.");
  }
  const now = Date.now();
  const record: ProjectRecord = {
    id,
    name: snapshot.name.trim() || "Projeto sem nome",
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
    revision: revision + 1,
    favorite: current?.favorite ?? false,
    config: stored,
    previewId: thumb?.id ?? current?.previewId ?? null,
    source: current?.source,
  };
  for (const a of assets) tx.objectStore("assets").put(a);
  projects.put(record);
  const versions = tx.objectStore("versions");
  versions.put({
    id: crypto.randomUUID(),
    projectId: id,
    createdAt: now,
    name: record.name,
    revision: record.revision,
    config: stored,
  } satisfies VersionRecord);
  const history: VersionRecord[] = await req(
    versions.index("projectId").getAll(id),
  );
  history
    .sort((a, b) => b.revision - a.revision)
    .slice(30)
    .forEach((v) => versions.delete(v.id));
  await finished;
  return record;
}
export async function listProjects(): Promise<ProjectSummary[]> {
  const database = await db();
  const records: ProjectRecord[] = await req(
    database.transaction("projects").objectStore("projects").getAll(),
  );
  return Promise.all(
    records
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(async ({ config: _, ...p }) => {
        const asset = p.previewId
          ? await req(
              database
                .transaction("assets")
                .objectStore("assets")
                .get(p.previewId),
            )
          : null;
        return {
          ...p,
          preview: asset ? URL.createObjectURL(asset.blob) : null,
        };
      }),
  );
}
export async function loadProject(id: string) {
  const d = await db(),
    record: ProjectRecord | undefined = await req(
      d.transaction("projects").objectStore("projects").get(id),
    );
  if (!record) throw Error("Projeto não encontrado.");
  const h = await hydrate(record.config);
  return { ...record, config: h.config, release: h.release };
}
export async function favoriteProject(id: string) {
  const d = await db(),
    tx = d.transaction("projects", "readwrite"),
    finished = done(tx),
    s = tx.objectStore("projects");
  const p = await req(s.get(id));
  if (!p) throw Error("Projeto não encontrado.");
  s.put({ ...p, favorite: !p.favorite });
  await finished;
}
export async function listVersions(id: string): Promise<VersionRecord[]> {
  const d = await db();
  return (
    await req(
      d
        .transaction("versions")
        .objectStore("versions")
        .index("projectId")
        .getAll(id),
    )
  ).sort((a, b) => b.revision - a.revision);
}
export async function loadVersion(version: VersionRecord) {
  return hydrate(version.config);
}
export async function exportProject(snapshot: Snapshot) {
  const config = { ...snapshot.config };
  for (const key of imageFields) {
    if (config[key]) {
      const response = await fetch(config[key]!);
      if (!response.ok) throw Error("Falha ao incorporar uma imagem.");
      const blob = await response.blob(),
        bytes = new Uint8Array(await blob.arrayBuffer()),
        chunks: string[] = [];
      for (let i = 0; i < bytes.length; i += 8192)
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
      config[key] = `data:${blob.type};base64,${btoa(chunks.join(""))}`;
    }
  }
  if(config.scene)config.scene=await mapSceneImages(config.scene,async source=>{
    const response=await fetch(source);if(!response.ok)throw Error('Falha ao incorporar camada');const blob=await response.blob(),bytes=new Uint8Array(await blob.arrayBuffer()),chunks:string[]=[];
    for(let i=0;i<bytes.length;i+=8192)chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));return `data:${blob.type};base64,${btoa(chunks.join(''))}`;
  });
  return parsePortableProject({
    schemaVersion: 1,
    application: "nullysh-creative-studio",
    name: snapshot.name,
    config,
  });
}
export async function importProject(input: unknown, preview?: Blob) {
  const p = parsePortableProject(input);
  return saveProject(crypto.randomUUID(), p, 0, preview);
}
export async function migrateLegacyGallery() {
  const d = await db(),
    raw = localStorage.getItem("nullysh_thumbnail_studio_gallery_v1") ?? "[]";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(raw),
  );
  const signature = [...new Uint8Array(digest)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
  if (
    (await req(
      d.transaction("meta").objectStore("meta").get("legacy-gallery-v1"),
    )) === signature
  )
    return { imported: 0, skipped: 0 };
  let items: unknown;
  try {
    items = JSON.parse(raw);
  } catch {
    throw Error(
      "A galeria anterior não pôde ser lida; seus dados foram preservados.",
    );
  }
  let imported = 0,
    skipped = 0;
  if (Array.isArray(items))
    for (const item of items.slice(0, 100)) {
      try {
        const p = parsePortableProject({
          schemaVersion: 1,
          application: "nullysh-creative-studio",
          name: String(item.name ?? "Arte anterior").slice(0, 120),
          config: { ...DEFAULT_CONFIG, ...item.config },
        });
        const id = "legacy-" + String(item.id ?? imported);
        if (
          await req(d.transaction("projects").objectStore("projects").get(id))
        )
          continue;
        const preview = item.previewDataUrl
          ? await (await fetch(item.previewDataUrl)).blob()
          : undefined;
        await saveProject(id, p, 0, preview);
        imported++;
      } catch {
        skipped++;
      }
    }
  if (skipped === 0) {
    const tx = d.transaction("meta", "readwrite"),
      finished = done(tx);
    tx.objectStore("meta").put(signature, "legacy-gallery-v1");
    await finished;
  }
  return { imported, skipped };
}
