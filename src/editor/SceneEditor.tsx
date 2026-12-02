import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Image as ImageIcon,
  Type,
  Copy,
  Trash2,
  Group,
  Ungroup,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import {
  type Scene,
  type Layer,
  makeLayer,
  cloneScene,
  groupLayers,
  ungroupLayers,
  duplicateLayers,
  removeLayers,
  patchLayer,
  resizeScene,
} from "../core/scene";
import { SceneCanvas } from "./SceneCanvas";
import { LayerInspector } from "./LayerInspector";
import { MaskPainter } from "./MaskPainter";
import { ProductionPanel } from "./ProductionPanel";
import { AssetLibrary } from "./AssetLibrary";
import "./editor.css";
const readData = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
export function SceneEditor({
  scene,
  onChange,
}: {
  scene: Scene;
  onChange: (s: Scene) => void;
}) {
  const [production, setProduction] = useState(false);
  const [library, setLibrary] = useState(false);
  const [selected, setSelected] = useState<string[]>([]),
    [snap, setSnap] = useState(false),
    [safe, setSafe] = useState(true),
    [zoom, setZoom] = useState(0),
    [mask, setMask] = useState(false),
    [status, setStatus] = useState("");
  const upload = useRef<HTMLInputElement>(null),
    fontUpload = useRef<HTMLInputElement>(null),
    clipboard = useRef<Layer[]>([]),
    worker = useRef<Worker | null>(null);
  const latest = useRef(scene);
  latest.current = scene;
  const maskTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function align(
    axis: "left" | "center" | "right" | "top" | "middle" | "bottom",
  ) {
    let n = scene;
    for (const id of selected) {
      const l = n.layers.find((l) => l.id === id);
      if (!l) continue;
      const patch =
        axis === "left"
          ? { x: 0 }
          : axis === "center"
            ? { x: (scene.width - l.width) / 2 }
            : axis === "right"
              ? { x: scene.width - l.width }
              : axis === "top"
                ? { y: 0 }
                : axis === "middle"
                  ? { y: (scene.height - l.height) / 2 }
                  : { y: scene.height - l.height };
      n = patchLayer(n, id, patch);
    }
    onChange(n);
  }
  const active = scene.layers.find((l) => l.id === selected[0]);
  const edit = (patch: Partial<Layer>) => {
    if (active) onChange(patchLayer(scene, active.id, patch));
  };
  useEffect(
    () => () => {
      worker.current?.terminate();
      if (maskTimer.current) clearTimeout(maskTimer.current);
    },
    [],
  );
  function add(type: "text" | "shape" | "image", source?: string) {
    const id = crypto.randomUUID();
    const l = makeLayer({
      id,
      name:
        type === "text" ? "Novo texto" : type === "image" ? "Imagem" : "Forma",
      type,
      x: scene.width * 0.12,
      y: scene.height * 0.2,
      width: scene.width * 0.4,
      height: type === "text" ? scene.height * 0.2 : scene.height * 0.4,
      ...(type === "text"
        ? {
            text: "SEU TÍTULO",
            fontSize: Math.round(scene.width * 0.06),
            fill: "#f4f1ff",
            fontFamily: "Inter Variable",
          }
        : type === "shape"
          ? { shape: "rect", fill: "#7c3aed", radius: 18 }
          : { source, fit: "contain" }),
    });
    onChange({ ...scene, layers: [...scene.layers, l] });
    setSelected([id]);
  }
  function remove() {
    onChange(removeLayers(scene, selected));
    setSelected([]);
  }
  function duplicate() {
    onChange(duplicateLayers(scene, selected));
  }
  function reorder(direction: number) {
    if (!active) return;
    const n = cloneScene(scene),
      index = n.layers.findIndex((l) => l.id === active.id),
      target = Math.max(0, Math.min(n.layers.length - 1, index + direction));
    const [l] = n.layers.splice(index, 1);
    n.layers.splice(target, 0, l);
    onChange(n);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("dialog")) return;
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) ||
        t.isContentEditable
      )
        return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicate();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        e.preventDefault();
        clipboard.current = structuredClone(
          scene.layers.filter(
            (l) =>
              selected.includes(l.id) || selected.includes(l.groupId ?? ""),
          ),
        );
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "v" &&
        clipboard.current.length
      ) {
        e.preventDefault();
        const ids = new Map(
          clipboard.current.map((l) => [l.id, crypto.randomUUID()]),
        );
        onChange({
          ...scene,
          layers: [
            ...scene.layers,
            ...clipboard.current.map((l) => ({
              ...l,
              id: ids.get(l.id)!,
              groupId: l.groupId ? (ids.get(l.groupId) ?? null) : null,
              x: l.x + 25,
              y: l.y + 25,
            })),
          ],
        });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function autoMask() {
    if (active?.type !== "image") return;
    const id = active.id,
      original = active.source;
    worker.current?.terminate();
    if (maskTimer.current) clearTimeout(maskTimer.current);
    const w = new Worker(
      new URL("../utils/vision.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.current = w;
    setStatus("Preparando recorte…");
    const timer = (maskTimer.current = setTimeout(() => {
      w.terminate();
      worker.current = null;
      setStatus(
        "O recorte excedeu o tempo. Use o pincel manual ou tente outra imagem.",
      );
    }, 180000));
    w.onerror = () => {
      clearTimeout(timer);
      w.terminate();
      worker.current = null;
      setStatus("Motor indisponível. O pincel manual continua disponível.");
    };
    w.onmessage = (e) => {
      if (e.data.type === "progress") setStatus(e.data.message);
      if (e.data.type === "error") {
        clearTimeout(timer);
        w.terminate();
        worker.current = null;
        setStatus(e.data.message);
      }
      if (e.data.type === "result") {
        clearTimeout(timer);
        void (async () => {
          const bitmap = await createImageBitmap(e.data.result.cutout);
          if (worker.current !== w) {
            bitmap.close();
            return;
          }
          const c = document.createElement("canvas");
          c.width = bitmap.width;
          c.height = bitmap.height;
          const ctx = c.getContext("2d")!;
          ctx.drawImage(bitmap, 0, 0);
          bitmap.close();
          const pixels = ctx.getImageData(0, 0, c.width, c.height);
          for (let i = 0; i < pixels.data.length; i += 4) {
            pixels.data[i] = 255;
            pixels.data[i + 1] = 255;
            pixels.data[i + 2] = 255;
          }
          ctx.putImageData(pixels, 0, 0);
          const current = latest.current.layers.find((l) => l.id === id);
          if (current?.type !== "image" || current.source !== original) {
            setStatus("A imagem mudou; recorte descartado.");
            return;
          }
          onChange(
            patchLayer(latest.current, id, {
              mask: c.toDataURL("image/png"),
              analysis: {
                bounds: {
                  x: e.data.result.bounds.xmin / e.data.result.width,
                  y: e.data.result.bounds.ymin / e.data.result.height,
                  width:
                    (e.data.result.bounds.xmax - e.data.result.bounds.xmin) /
                    e.data.result.width,
                  height:
                    (e.data.result.bounds.ymax - e.data.result.bounds.ymin) /
                    e.data.result.height,
                },
                subjects: e.data.result.subjects.map(
                  (s: { label: string; score: number }) =>
                    s.label + " " + Math.round(s.score * 100) + "%",
                ),
                recommendation:
                  e.data.result.warning ||
                  (e.data.result.recommendation === "cutout"
                    ? "O fundo tem muitos detalhes; compare a versão sem fundo."
                    : "Compare as duas versões antes de escolher."),
              },
            } as Partial<Layer>),
          );
          setStatus(
            "Máscara aplicada. Confira as bordas ou refine com o pincel.",
          );
        })()
          .catch(() => {
            if (worker.current === w)
              setStatus(
                "Não foi possível aplicar a máscara. O original foi preservado.",
              );
          })
          .finally(() => {
            w.terminate();
            if (worker.current === w) worker.current = null;
          });
      }
    };
    w.postMessage({
      source: active.source,
      detectObjects: true,
      mode: "object",
    });
  }
  return (
    <div className="professional-editor">
      <div className="scene-toolbar">
        <button onClick={() => setProduction(true)}>
          Produção · PDF · revisão · exportar
        </button>
        <button onClick={() => setLibrary(true)}>Biblioteca de assets</button>
      </div>
      {library && (
        <AssetLibrary
          onClose={() => setLibrary(false)}
          onInsert={(layer) => {
            onChange({ ...scene, layers: [...scene.layers, layer] });
            setSelected([layer.id]);
          }}
        />
      )}
      {production && (
        <ProductionPanel
          scene={scene}
          onChange={onChange}
          onClose={() => setProduction(false)}
        />
      )}
      <div className="scene-toolbar">
        <button onClick={() => add("text")}>
          <Type size={14} />
          Texto
        </button>
        <button onClick={() => add("shape")}>
          <Plus size={14} />
          Forma
        </button>
        <button onClick={() => upload.current?.click()}>
          <ImageIcon size={14} />
          Imagem
        </button>
        <button
          onClick={() => add("image", "/assets/gray-seller-presenting.png")}
        >
          Gray Seller
        </button>
        <button onClick={() => fontUpload.current?.click()}>Fonte local</button>
        <button
          disabled={selected.length < 2}
          onClick={() => {
            onChange(groupLayers(scene, selected));
            setSelected([]);
          }}
        >
          <Group size={14} />
          Agrupar
        </button>
        <button
          disabled={active?.type !== "group"}
          onClick={() => {
            onChange(ungroupLayers(scene, selected));
            setSelected([]);
          }}
        >
          <Ungroup size={14} />
          <span>Desagrupar</span>
        </button>
        <label>
          <input
            type="checkbox"
            checked={snap}
            onChange={(e) => setSnap(e.target.checked)}
          />
          Grid 20 px
        </label>
        <label>
          <input
            type="checkbox"
            checked={safe}
            onChange={(e) => setSafe(e.target.checked)}
          />
          Área segura
        </label>
        <select
          aria-label="Zoom do editor"
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        >
          <option value={0}>Ajustar</option>
          {[0.25, 0.5, 0.75, 1, 1.5, 2].map((v) => (
            <option key={v} value={v}>
              {v * 100}%
            </option>
          ))}
        </select>
      </div>
      <input
        ref={upload}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && f.size <= 18_000_000)
            void readData(f).then((src) => add("image", src));
          else if (f) setStatus("Use uma imagem de até 18 MB.");
          e.target.value = "";
        }}
      />
      <input
        ref={fontUpload}
        type="file"
        accept=".ttf,.otf,.woff,.woff2"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && f.size <= 10_000_000)
            void (async () => {
              try {
                const family = f.name
                  .replace(/\.[^.]+$/, "")
                  .replace(/[^a-zA-Z0-9 _-]/g, "")
                  .slice(0, 70);
                const face = new FontFace(family, await f.arrayBuffer());
                await face.load();
                document.fonts.add(face);
                onChange({
                  ...scene,
                  fonts: [
                    ...scene.fonts,
                    { family, source: await readData(f) },
                  ].slice(-10),
                });
                setStatus("Fonte adicionada ao projeto.");
              } catch {
                setStatus("Arquivo de fonte inválido.");
              }
            })();
          e.target.value = "";
        }}
      />
      {status && (
        <div role="status" className="scene-status">
          {status}
          {worker.current && (
            <button
              onClick={() => {
                worker.current?.terminate();
                worker.current = null;
                if (maskTimer.current) clearTimeout(maskTimer.current);
                setStatus("Recorte cancelado.");
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      )}
      <div className="scene-toolbar">
        <span>Alinhar à prancheta</span>
        {(["left", "center", "right", "top", "middle", "bottom"] as const).map(
          (axis, i) => (
            <button
              key={axis}
              disabled={!selected.length}
              onClick={() => align(axis)}
            >
              {["Esquerda", "Centro", "Direita", "Topo", "Meio", "Base"][i]}
            </button>
          ),
        )}
        <small>Alt + arraste para deslocar a visualização ampliada.</small>
      </div>
      <div className="scene-layout">
        <aside className="layer-list">
          <h3>
            Camadas <span>{scene.layers.length}</span>
          </h3>
          <div className="layer-actions">
            <button
              aria-label="Duplicar camadas"
              disabled={!selected.length}
              onClick={duplicate}
            >
              <Copy size={14} />
            </button>
            <button
              aria-label="Remover camadas"
              disabled={!selected.length}
              onClick={remove}
            >
              <Trash2 size={14} />
            </button>
            <button aria-label="Subir camada" onClick={() => reorder(1)}>
              <ChevronUp size={14} />
            </button>
            <button aria-label="Descer camada" onClick={() => reorder(-1)}>
              <ChevronDown size={14} />
            </button>
          </div>
          {[...scene.layers].reverse().map((l) => (
            <div
              key={l.id}
              className={
                "layer-row" + (selected.includes(l.id) ? " selected" : "")
              }
              style={{ paddingLeft: l.groupId ? 18 : 0 }}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain"),
                  n = cloneScene(scene),
                  old = n.layers.findIndex((i) => i.id === id),
                  target = n.layers.findIndex((i) => i.id === l.id);
                if (old >= 0 && target >= 0) {
                  const [layer] = n.layers.splice(old, 1);
                  n.layers.splice(target, 0, layer);
                  onChange(n);
                }
              }}
            >
              <button
                className="layer-name"
                onClick={(e) =>
                  setSelected(
                    e.shiftKey ? [...new Set([...selected, l.id])] : [l.id],
                  )
                }
              >
                {l.type === "group"
                  ? "▤"
                  : l.type === "text"
                    ? "T"
                    : l.type === "image"
                      ? "▧"
                      : "◇"}{" "}
                <span>{l.name}</span>
              </button>
              <button
                aria-label={"Visibilidade " + l.name}
                onClick={() => {
                  const n = cloneScene(scene);
                  n.layers.find((i) => i.id === l.id)!.visible = !l.visible;
                  onChange(n);
                }}
              >
                {l.visible ? <Eye size={12} /> : <EyeOff size={12} />}
              </button>
              <button
                aria-label={"Bloqueio " + l.name}
                onClick={() => {
                  const n = cloneScene(scene);
                  n.layers.find((i) => i.id === l.id)!.locked = !l.locked;
                  onChange(n);
                }}
              >
                {l.locked ? <Lock size={12} /> : <Unlock size={12} />}
              </button>
            </div>
          ))}
        </aside>
        <SceneCanvas
          scene={scene}
          selected={selected}
          onSelect={setSelected}
          onChange={onChange}
          snap={snap}
          safe={safe}
          zoom={zoom}
        />
        <LayerInspector
          layer={active}
          scene={scene}
          onPatch={edit}
          onCanvas={(patch) =>
            onChange(
              patch.width || patch.height
                ? resizeScene(
                    scene,
                    patch.width ?? scene.width,
                    patch.height ?? scene.height,
                  )
                : { ...scene, ...patch },
            )
          }
          onMask={() => setMask(true)}
          onAutoMask={() => void autoMask()}
        />
      </div>
      {mask && active?.type === "image" && (
        <MaskPainter
          source={active.source}
          mask={active.mask}
          onClose={() => setMask(false)}
          onApply={(src) => {
            edit({ mask: src } as Partial<Layer>);
            setMask(false);
          }}
        />
      )}
    </div>
  );
}
