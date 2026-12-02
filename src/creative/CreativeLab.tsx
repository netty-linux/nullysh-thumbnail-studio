import { importProject, favoriteProject } from "../studio/projectRepository";
import { DirectorConnection } from "./DirectorConnection";
import { useState, useEffect } from "react";
import { zipSync } from "fflate";
import {
  DIRECTIONS,
  generateVariations,
  type CreativeSpec,
  type Locks,
} from "./engine";
import { inspectScene } from "./quality";
import type { Scene } from "../core/scene";
import { renderThumbnailToCanvas } from "../utils/canvasRenderer";
import { DEFAULT_CONFIG } from "../data/presets";
import { StudioDialog } from "../studio/StudioDialog";
import { BatchStudio } from "./BatchStudio";
import { ABStudio } from "./ABStudio";
import { isElite } from "./eliteTemplates";
async function renderCanvas(scene: Scene, scale: number) {
  const c = document.createElement("canvas");
  await renderThumbnailToCanvas(c, { ...DEFAULT_CONFIG, scene }, { scale });
  return c;
}
const save = (blob: Blob, name: string) => {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
};
export function CreativeLab({
  name,
  base,
  onApply,
  onClose,
}: {
  name: string;
  base?: Scene;
  onApply: (s: Scene) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState("quick"),
    [useBrand, setUseBrand] = useState(false);
  const [collection, setCollection] = useState<"all" | "elite" | "studio">(
      base && isElite(base.style) ? "elite" : "all",
    ),
    [caption, setCaption] = useState(""),
    [photo, setPhoto] = useState<string>(),
    [secondPhoto, setSecondPhoto] = useState<string>();
  async function readPhoto(file: File | undefined, second = false) {
    if (!file) return;
    if (file.size > 18_000_000) {
      setError("Escolha uma imagem de até 18 MB.");
      return;
    }
    try {
      const value = await new Promise<string>((r, j) => {
        const reader = new FileReader();
        reader.onload = () => r(String(reader.result));
        reader.onerror = j;
        reader.readAsDataURL(file);
      });
      second ? setSecondPhoto(value) : setPhoto(value);
      setError("");
    } catch {
      setError("Não foi possível abrir a imagem.");
    }
  }
  const [title, setTitle] = useState(name),
    [benefit, setBenefit] = useState(""),
    [included, setIncluded] = useState(""),
    [character, setCharacter] = useState(
      !!base?.layers.some((l) => l.name.startsWith("Gray Seller")),
    ),
    [seed, setSeed] = useState(1),
    [count, setCount] = useState(base && isElite(base.style) ? 8 : 6),
    [locks, setLocks] = useState<Partial<Locks>>({}),
    [specs, setSpecs] = useState<CreativeSpec[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [favorites, setFavorites] = useState<string[]>([]);
  async function favorite(spec: CreativeSpec) {
    try {
      const c = await renderCanvas(spec.scene, 0.25),
        preview = await new Promise<Blob>((r, j) =>
          c.toBlob(
            (b) => (b ? r(b) : j(Error("Prévia indisponível"))),
            "image/webp",
          ),
        );
      const project = await importProject(
        {
          application: "nullysh-creative-studio",
          schemaVersion: 1,
          name: title + " · " + spec.direction,
          config: { ...DEFAULT_CONFIG, scene: spec.scene },
        },
        preview,
      );
      await favoriteProject(project.id);
      setFavorites([...favorites, spec.direction]);
    } catch (e) {
      setError(String(e));
    }
  }
  async function batch() {
    setBusy(true);
    try {
      const files: Record<string, Uint8Array> = {};
      for (const [i, s] of specs.entries()) {
        const c = await renderCanvas(s.scene, 1);
        const blob = await new Promise<Blob>((r, j) =>
          c.toBlob((b) => (b ? r(b) : j(Error("PNG falhou"))), "image/png"),
        );
        files[`${i + 1}-${s.direction}.png`] = new Uint8Array(
          await blob.arrayBuffer(),
        );
        files[`${i + 1}-${s.direction}.json`] = new TextEncoder().encode(
          JSON.stringify(s, null, 2),
        );
      }
      save(
        new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], {
          type: "application/zip",
        }),
        "nullysh-variacoes.zip",
      );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <StudioDialog title="Direção criativa · motor local" onClose={onClose}>
      <div className="scene-toolbar">
        {[
          ["quick", "Criação rápida"],
          ["batch", "Produção em lote"],
          ["ab", "Comparar A/B"],
          ["ai", "Diretor de IA"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "batch" && <BatchStudio />}
      {mode === "ab" && <ABStudio />}
      {mode === "ai" && <DirectorConnection name={title} onApply={onApply} />}
      <p>
        {DIRECTIONS.length} direções com composição própria. A coleção Elite
        YouTube usa 16:9, texto curto e exportação 4K em 2×. Cenários
        ilustrativos podem ser substituídos pelas suas imagens.
      </p>
      <div className="lab-fields">
        <label>
          Coleção
          <select
            aria-label="Coleção de templates"
            value={collection}
            onChange={(e) => {
              const v = e.target.value as typeof collection;
              setCollection(v);
              setCount(v === "elite" ? 8 : 6);
            }}
          >
            <option value="elite">Elite YouTube · 8 novos templates</option>
            <option value="all">Todas as direções</option>
            <option value="studio">Studio · produtos digitais</option>
          </select>
        </label>
        <label>
          Texto da thumbnail · até 4 palavras
          <input
            aria-label="Texto curto da thumbnail"
            value={caption}
            maxLength={80}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Ex.: SUA PRÓXIMA IDEIA"
          />
        </label>
        <label>
          Imagem principal
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              void readPhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {photo && (
            <span>
              Imagem pronta{" "}
              <button onClick={() => setPhoto(undefined)}>Remover</button>
            </span>
          )}
        </label>
        <label>
          Segunda imagem · comparação opcional
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              void readPhoto(e.target.files?.[0], true);
              e.target.value = "";
            }}
          />
          {secondPhoto && (
            <span>
              Segunda imagem pronta{" "}
              <button onClick={() => setSecondPhoto(undefined)}>Remover</button>
            </span>
          )}
        </label>
        <label>
          Produto
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Benefício comprovável
          <input value={benefit} onChange={(e) => setBenefit(e.target.value)} />
        </label>
        <label>
          Conteúdo real (uma linha por item)
          <textarea
            value={included}
            onChange={(e) => setIncluded(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={character}
            onChange={(e) => setCharacter(e.target.checked)}
          />
          Gray Seller com transparência
        </label>
        <label>
          Semente
          <input
            type="number"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
          />
        </label>
        <label>
          Variações
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          >
            {(collection === "elite" ? [6, 8] : [6, 12, 24]).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <input
          type="checkbox"
          checked={useBrand}
          onChange={(e) => setUseBrand(e.target.checked)}
        />
        Aplicar paleta do Brand Kit
      </label>
      <fieldset>
        <legend>Preservar da cena atual</legend>
        {(
          [
            "title",
            "character",
            "product",
            "palette",
            "position",
            "style",
          ] as const
        ).map((k, i) => (
          <label key={k}>
            <input
              type="checkbox"
              disabled={!base}
              checked={!!locks[k]}
              onChange={(e) => setLocks({ ...locks, [k]: e.target.checked })}
            />
            {
              [
                "Título",
                "Personagem",
                "Produto",
                "Paleta",
                "Posições",
                "Estilo",
              ][i]
            }
          </label>
        ))}
      </fieldset>
      <button
        className="cs-primary"
        onClick={() => {
          try {
            setSpecs(
              generateVariations(
                {
                  name: title,
                  benefit,
                  included: included.split("\n").filter(Boolean),
                  character,
                  thumbnailText: caption || undefined,
                  image: photo,
                  secondaryImage: secondPhoto,
                  brand: JSON.parse(
                    localStorage.getItem("nullysh-cs-brand") ||
                      '{"name":"Nullysh"}',
                  ).name,
                },
                count,
                seed,
                locks,
                base,
                collection,
              ).map((s) => {
                if (useBrand) {
                  const colors = JSON.parse(
                    localStorage.getItem("nullysh-cs-brand") ||
                      '{"colors":["#09070e","#7c3aed","#f4f1ff"]}',
                  ).colors;
                  s.scene.background = colors[0];
                  for (const l of s.scene.layers) {
                    if (l.type === "text") l.fill = colors[colors.length - 1];
                    if (l.type === "shape" && l.name.startsWith("Décor"))
                      l.fill = colors[1];
                  }
                }
                return s;
              }),
            );
            setError("");
          } catch (e) {
            setError(String(e));
          }
        }}
      >
        Gerar variações editáveis
      </button>{" "}
      <button disabled={!specs.length || busy} onClick={() => void batch()}>
        {busy ? "Exportando…" : "Baixar lote PNG + JSON"}
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="creative-grid">
        {specs.map((s, i) => (
          <article key={i}>
            <SceneThumb scene={s.scene} />
            <h3>{DIRECTIONS.find((d) => d.id === s.direction)?.name}</h3>
            <p>{s.headline}</p>
            <small>
              {inspectScene(s.scene).length} observações técnicas · sem previsão
              de vendas
            </small>
            <div>
              <button
                onClick={() => {
                  onApply(s.scene);
                  onClose();
                }}
              >
                Editar esta
              </button>
              <button
                aria-pressed={favorites.includes(s.direction)}
                disabled={favorites.includes(s.direction)}
                onClick={() => void favorite(s)}
              >
                ☆ Favoritar
              </button>
            </div>
          </article>
        ))}
      </div>
    </StudioDialog>
  );
}
export function SceneThumb({ scene }: { scene: Scene }) {
  const [src, setSrc] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void renderCanvas(scene, Math.min(1, 480 / scene.width))
      .then((c) => {
        if (live) setSrc(c.toDataURL("image/webp", 0.85));
      })
      .catch((e) => {
        if (live) setError(String(e));
      });
    return () => {
      live = false;
    };
  }, [scene]);
  return src ? (
    <img
      src={src}
      alt={`Prévia ${scene.style}`}
      style={{
        width: "100%",
        aspectRatio: `${scene.width}/${scene.height}`,
        objectFit: "contain",
      }}
    />
  ) : (
    <p>{error || "Renderizando…"}</p>
  );
}
