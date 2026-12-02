import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Save,
  Download,
  History,
  PanelRight,
  SlidersHorizontal,
  FileJson,
  Copy,
} from "lucide-react";
import { EditorSidebar } from "../components/EditorSidebar";
import { CanvasPreview } from "../components/CanvasPreview";
import { DEFAULT_CONFIG, ASPECT_RATIOS } from "../data/presets";
import {
  exportThumbnail2x,
  generatePreviewSnapshot,
} from "../utils/canvasRenderer";
import { loadCustomPresets, saveCustomPresets } from "../utils/presetStorage";
import type { ThumbnailConfig } from "../types/thumbnail";
import type { ProjectRecord, VersionRecord } from "./contracts";
import {
  exportProject,
  importProject,
  listVersions,
  loadVersion,
} from "./projectRepository";
import { useProjectSession } from "./useProjectSession";
import { StudioDialog } from "./StudioDialog";
import { CreativeLab } from "../creative/CreativeLab";
import { SceneEditor } from "../editor/SceneEditor";
import { legacyToScene } from "../core/scene";

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export interface ExportEntry {
  id: string;
  name: string;
  format: string;
  width: number;
  height: number;
  at: number;
}
export function Workspace({
  project,
  onExit,
  onCopy,
  onExport,
}: {
  project: ProjectRecord;
  onExit: () => void;
  onCopy: (id: string) => void;
  onExport: (entry: ExportEntry) => void;
}) {
  const session = useProjectSession(project),
    { config, name } = session.snapshot;
  const [lab, setLab] = useState(false);
  const [controls, setControls] = useState(false),
    [inspector, setInspector] = useState(false),
    [focus, setFocus] = useState(false);
  const [versions, setVersions] = useState<VersionRecord[] | null>(null),
    [preview, setPreview] = useState(false),
    [error, setError] = useState(""),
    [exporting, setExporting] = useState(false);
  const [custom, setCustom] = useState(loadCustomPresets),
    [sticker, setSticker] = useState<string | null>(null);
  const extraReleases = useRef<(() => void)[]>([]);
  useEffect(() => () => extraReleases.current.forEach((f) => f()), []);
  async function exit() {
    if (await session.flush()) onExit();
  }
  async function save() {
    await session.flush();
  }
  async function json() {
    try {
      const p = await exportProject(session.snapshot);
      download(
        new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
        name.replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 70) + ".nullysh.json",
      );
    } catch (e) {
      setError(String(e));
    }
  }
  async function duplicate() {
    try {
      if (!(await session.flush())) return;
      const p = {
        ...(await exportProject(session.snapshot)),
        name: name.slice(0, 105) + " — cópia",
      };
      const preview = await generatePreviewSnapshot(p.config);
      const copy = await importProject(p, await (await fetch(preview)).blob());
      onCopy(copy.id);
    } catch (e) {
      setError(String(e));
    }
  }
  async function image(format: "png" | "webp") {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      await exportThumbnail2x(config, format);
      const ratio = config.scene ?? ASPECT_RATIOS[config.aspectRatio];
      onExport({
        id: project.id,
        name,
        format,
        width: ratio.width * 2,
        height: ratio.height * 2,
        at: Date.now(),
      });
    } catch {
      setError("A exportação falhou. Verifique as imagens e tente novamente.");
    } finally {
      setExporting(false);
    }
  }
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement,
        typing =
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
          target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
      if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? session.redo() : session.undo();
      }
      if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        session.redo();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });
  const apply = (patch: Partial<ThumbnailConfig>) => session.patch(patch);
  const status = {
    saved: "Salvo neste navegador",
    pending: "Alterações pendentes",
    saving: "Salvando…",
    error: "Falha ao salvar",
  }[session.status];
  return (
    <>
      <div className="cs-workbar">
        <button onClick={() => void exit()} aria-label="Voltar aos projetos">
          <ArrowLeft size={16} />
        </button>
        <div className="cs-project-name">
          <input
            aria-label="Nome do projeto"
            value={name}
            maxLength={120}
            onChange={(e) =>
              session.change({ ...session.snapshot, name: e.target.value })
            }
          />
          <span
            role="status"
            className={session.status === "error" ? "cs-danger" : ""}
          >
            {status}
          </span>
        </div>
        <div className="cs-actions">
          <button
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
            disabled={!session.canUndo}
            onClick={session.undo}
          >
            <Undo2 size={16} />
          </button>
          <button
            title="Refazer (Ctrl+Shift+Z)"
            aria-label="Refazer"
            disabled={!session.canRedo}
            onClick={session.redo}
          >
            <Redo2 size={16} />
          </button>
          <button
            onClick={() => void save()}
            title="Salvar (Ctrl+S)"
            aria-label="Salvar projeto"
          >
            <Save size={16} />
          </button>
          <button
            onClick={() =>
              void session
                .flush()
                .then((ok) =>
                  ok ? listVersions(project.id).then(setVersions) : undefined,
                )
            }
            title="Histórico"
            aria-label="Histórico de versões"
          >
            <History size={16} />
          </button>
          <button onClick={() => setPreview(true)} className="cs-text-action">
            Prévia
          </button>
          <button
            className="cs-primary"
            disabled={exporting}
            onClick={() => void image("png")}
          >
            <Download size={14} />
            {exporting ? "Exportando…" : "PNG 2×"}
          </button>
        </div>
      </div>
      {(session.error || error) && (
        <div role="alert" className="cs-error">
          {session.error || error}{" "}
          <button onClick={() => void json()}>Baixar cópia JSON</button>
        </div>
      )}
      <div className="cs-work-tools">
        <button onClick={() => setControls(!controls)}>
          <SlidersHorizontal size={14} />
          Controles
        </button>
        <span>
          {(config.scene ?? ASPECT_RATIOS[config.aspectRatio]).width} ×{" "}
          {(config.scene ?? ASPECT_RATIOS[config.aspectRatio]).height}
        </span>
        <div className="cs-spacer" />
        <button onClick={() => setLab(true)}>Direção criativa</button>
        {!config.scene && (
          <button
            className="cs-primary"
            onClick={() => apply({ scene: legacyToScene(config) })}
          >
            Editar camadas
          </button>
        )}
        <button onClick={() => void duplicate()} title="Duplicar projeto">
          <Copy size={14} />
          <span>Duplicar</span>
        </button>
        <button onClick={() => void json()}>
          <FileJson size={14} />
          <span>Projeto JSON</span>
        </button>
        <button onClick={() => setFocus(!focus)}>
          {focus ? "Sair do foco" : "Modo foco"}
        </button>
        <button
          onClick={() => setInspector(!inspector)}
          aria-label="Informações do projeto"
        >
          <PanelRight size={14} />
        </button>
      </div>
      {config.scene ? (
        <SceneEditor
          scene={config.scene}
          onChange={(scene) => apply({ scene })}
        />
      ) : (
        <div className={"cs-workspace" + (focus ? " cs-focus" : "")}>
          {!focus && (
            <EditorSidebar
              config={config}
              activePresetId={null}
              customPresets={custom}
              selectedStickerId={sticker}
              onSelectSticker={setSticker}
              onChange={apply}
              onApplyPreset={(p) =>
                apply({
                  ...DEFAULT_CONFIG,
                  aspectRatio: config.aspectRatio,
                  mockupDataUrl: config.mockupDataUrl,
                  mockupOriginalDataUrl:
                    p.config.character === "gray-seller"
                      ? null
                      : config.mockupOriginalDataUrl,
                  extraImageDataUrl: config.extraImageDataUrl,
                  ...p.config,
                })
              }
              onSaveCustomPreset={(label) => {
                const {
                  mockupDataUrl: _,
                  extraImageDataUrl: _e,
                  mockupOriginalDataUrl: _o,
                  ...rest
                } = config;
                setCustom(
                  saveCustomPresets([
                    {
                      id: crypto.randomUUID(),
                      label,
                      createdAt: Date.now(),
                      config: rest,
                    },
                    ...custom,
                  ]),
                );
              }}
              onApplyCustomPreset={(p) =>
                apply({
                  ...DEFAULT_CONFIG,
                  ...p.config,
                  mockupDataUrl: config.mockupDataUrl,
                  extraImageDataUrl: config.extraImageDataUrl,
                  mockupOriginalDataUrl: config.mockupOriginalDataUrl,
                })
              }
              onDeleteCustomPreset={(id) =>
                setCustom(saveCustomPresets(custom.filter((p) => p.id !== id)))
              }
              onReset={() =>
                apply({ ...DEFAULT_CONFIG, aspectRatio: config.aspectRatio })
              }
              isOpenMobile={controls}
              onCloseMobile={() => setControls(false)}
            />
          )}
          <CanvasPreview
            config={config}
            onSelectSticker={setSticker}
            onChange={apply}
            onAspectRatioChange={(aspectRatio) => apply({ aspectRatio })}
          />
          {inspector && !focus && (
            <aside className="cs-inspector">
              <h2>Documento</h2>
              <dl>
                <dt>Resolução</dt>
                <dd>
                  {ASPECT_RATIOS[config.aspectRatio].width} ×{" "}
                  {ASPECT_RATIOS[config.aspectRatio].height}
                </dd>
                <dt>Último salvamento</dt>
                <dd>{new Date(session.savedAt).toLocaleTimeString("pt-BR")}</dd>
                <dt>Armazenamento</dt>
                <dd>Local neste navegador</dd>
              </dl>
              <p>
                Controles de composição preservados. Use Editar camadas para
                transformar esta composição em objetos independentes e
                editáveis.
              </p>
              <button onClick={() => void image("webp")} disabled={exporting}>
                Exportar WebP 2×
              </button>
              <button onClick={() => void duplicate()}>
                Salvar como cópia
              </button>
            </aside>
          )}
        </div>
      )}
      <footer className="cs-work-footer">
        <span>
          {config.scene
            ? "Camadas editáveis · Shift para seleção múltipla"
            : "Composição compatível · converta para editar camadas"}
        </span>
        <span>Ctrl+S salvar · Ctrl+Z desfazer · Ctrl+K buscar</span>
      </footer>
      {lab && (
        <CreativeLab
          name={name}
          base={config.scene}
          onApply={(scene) => apply({ scene })}
          onClose={() => setLab(false)}
        />
      )}
      {versions && (
        <StudioDialog
          title="Histórico de versões"
          onClose={() => setVersions(null)}
        >
          <p>
            Cada restauração cria uma nova versão. As últimas 30 gravações são
            preservadas.
          </p>
          <div className="cs-version-list">
            {versions.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  void loadVersion(v)
                    .then((loaded) => {
                      extraReleases.current.push(loaded.release);
                      session.change({ name: v.name, config: loaded.config });
                      setVersions(null);
                    })
                    .catch((e) => setError(String(e)));
                }}
              >
                <strong>Versão {v.revision}</strong>
                <span>
                  {v.name} · {new Date(v.createdAt).toLocaleString("pt-BR")}
                </span>
              </button>
            ))}
          </div>
        </StudioDialog>
      )}
      {preview && (
        <StudioDialog
          title="Prévia do criativo"
          onClose={() => setPreview(false)}
        >
          <CreativePreview config={config} />
          <p>
            A exportação contém somente a composição, sem os controles do
            editor.
          </p>
        </StudioDialog>
      )}
    </>
  );
}
function CreativePreview({ config }: { config: ThumbnailConfig }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void generatePreviewSnapshot(config).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [config]);
  return src ? (
    <img
      className="cs-preview-image"
      src={src}
      alt="Prévia da composição atual"
    />
  ) : (
    <p role="status">Preparando prévia…</p>
  );
}
