import { sceneToSvg, svgUnsupported } from "../core/svg";
import { useState } from "react";
import { MOCKUP_KINDS, makeMockup, type MockupKind } from "../core/mockups";
import type { Scene } from "../core/scene";
import { resizeScene, makeLayer, cloneScene } from "../core/scene";
import {
  inspectScene,
  paletteFromPixels,
  colorHarmony,
} from "../creative/quality";
import { SceneThumb } from "../creative/CreativeLab";
import {
  renderThumbnailToCanvas,
  loadImageCached,
} from "../utils/canvasRenderer";
import { DEFAULT_CONFIG } from "../data/presets";
import { StudioDialog } from "../studio/StudioDialog";
export function ProductionPanel({
  scene,
  onChange,
  onClose,
}: {
  scene: Scene;
  onChange: (s: Scene) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1),
    [format, setFormat] = useState("png"),
    [quality, setQuality] = useState(0.95),
    [status, setStatus] = useState(""),
    [command, setCommand] = useState(""),
    [busy, setBusy] = useState(false);
  const issues = inspectScene(scene);
  const [mockupKind, setMockupKind] = useState<MockupKind>("book"),
    [mockupSource, setMockupSource] = useState("");
  function applyHarmony(mode: "complementary" | "analogous" | "monochrome") {
    const palette = colorHarmony(scene.background, mode),
      n = cloneScene(scene);
    n.background = palette[0];
    for (const l of n.layers) {
      if (l.locked) continue;
      if (l.type === "text")
        l.fill = l.name === "Headline" ? palette[1] : palette[2];
    }
    onChange(n);
    setStatus("Harmonia aplicada às cores da cena.");
  }
  async function svg() {
    try {
      const value = await sceneToSvg(
        scene,
        async (src) => {
          if (src.startsWith("data:")) return src;
          const blob = await (await fetch(src)).blob();
          return await new Promise<string>((r, j) => {
            const reader = new FileReader();
            reader.onload = () => r(String(reader.result));
            reader.onerror = j;
            reader.readAsDataURL(blob);
          });
        },
        document.createElement("canvas").getContext("2d")!,
      );
      const u = URL.createObjectURL(
          new Blob([value], { type: "image/svg+xml" }),
        ),
        a = document.createElement("a");
      a.href = u;
      a.download = "nullysh-vetorial.svg";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 10000);
    } catch (e) {
      setStatus(String(e));
    }
  }
  async function exportImage() {
    setBusy(true);
    try {
      if (scene.width * scene.height * scale * scale > 48_000_000)
        throw Error("Exporte até 48 megapixels por imagem.");
      const c = document.createElement("canvas");
      await renderThumbnailToCanvas(c, { ...DEFAULT_CONFIG, scene }, { scale });
      if (format === "jpeg" && scene.transparent) {
        const ctx = c.getContext("2d")!;
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = scene.background;
        ctx.fillRect(0, 0, c.width, c.height);
      }
      const b = await new Promise<Blob>((r, j) =>
        c.toBlob(
          (v) => (v ? r(v) : j(Error("Formato indisponível"))),
          `image/${format}`,
          quality,
        ),
      );
      const u = URL.createObjectURL(b),
        a = document.createElement("a");
      a.href = u;
      a.download = `nullysh-${c.width}x${c.height}.${format === "jpeg" ? "jpg" : format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 10000);
      setStatus(`Arquivo ${c.width} × ${c.height} gerado.`);
    } catch (e) {
      setStatus(String(e));
    } finally {
      setBusy(false);
    }
  }
  function localCommand() {
    const n = cloneScene(scene),
      text = command.toLowerCase();
    let applied = false;
    for (const l of n.layers) {
      if (l.locked) continue;
      if (
        l.type === "text" &&
        /aument.*(título|titulo)/.test(text) &&
        /headline|título/i.test(l.name)
      ) {
        l.fontSize = Math.min(500, l.fontSize * 1.1);
        applied = true;
      }
      if (l.type === "text" && /reduz.*(texto|título|titulo)/.test(text)) {
        l.fontSize = Math.max(10, l.fontSize * 0.9);
        applied = true;
      }
      if (l.type === "image" && /espelh/.test(text)) {
        l.flipX = !l.flipX;
        applied = true;
      }
    }
    if (/fundo\s+(claro|escuro)/.test(text)) {
      n.background = text.includes("claro") ? "#f3f0e9" : "#100a1c";
      applied = true;
    }
    if (applied) {
      onChange(n);
      setStatus("Comando local aplicado; Ctrl+Z desfaz.");
    } else
      setStatus(
        "Comando não reconhecido. Exemplos: aumentar título, reduzir texto, espelhar imagem, fundo claro ou fundo escuro.",
      );
  }
  async function extractPalette() {
    try {
      const l = scene.layers.find((l) => l.type === "image");
      if (l?.type !== "image") throw Error("Adicione uma imagem primeiro.");
      const img = await loadImageCached(l.source);
      if (!img) throw Error("Imagem indisponível");
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 64, 64);
      setStatus(
        "Cores dominantes: " +
          paletteFromPixels(ctx.getImageData(0, 0, 64, 64).data).join(" · "),
      );
    } catch (e) {
      setStatus(String(e));
    }
  }
  async function pdf(file: File) {
    setBusy(true);
    let document: import("pdfjs-dist").PDFDocumentProxy | undefined,
      loading: import("pdfjs-dist").PDFDocumentLoadingTask | undefined;
    try {
      if (file.size > 30_000_000) throw Error("PDF de até 30 MB.");
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).href;
      loading = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
      });
      document = await loading.promise;
      const page = await document.getPage(1),
        viewport = page.getViewport({
          scale: Math.min(2, 1600 / page.getViewport({ scale: 1 }).width),
        }),
        c = window.document.createElement("canvas");
      c.width = viewport.width;
      c.height = viewport.height;
      await page.render({
        canvas: c,
        canvasContext: c.getContext("2d")!,
        viewport,
      }).promise;
      onChange({
        ...scene,
        layers: [
          ...scene.layers,
          makeLayer({
            id: crypto.randomUUID(),
            name: `Página 1 real · ${file.name}`,
            type: "image",
            source: c.toDataURL("image/png"),
            x: scene.width * 0.55,
            y: scene.height * 0.15,
            width: scene.width * 0.35,
            height: scene.height * 0.7,
            skew: -0.1,
            effects: { shadow: 25 },
          }),
        ],
      });
      setStatus(
        `Página 1 importada de um PDF com ${document.numPages} páginas.`,
      );
    } catch (e) {
      setStatus(String(e));
    } finally {
      await loading?.destroy();
      setBusy(false);
    }
  }
  return (
    <StudioDialog title="Produção, prévia e exportação" onClose={onClose}>
      <p>
        Vitrine de 320 px e miniatura de 160 px. Avaliação técnica heurística,
        sem previsão de conversão.
      </p>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {[320, 160].map((w) => (
          <div key={w} style={{ width: w, maxWidth: "100%" }}>
            <SceneThumb scene={scene} />
            <small>{w} px</small>
          </div>
        ))}
      </div>
      <h3>Revisão técnica</h3>
      {issues.length ? (
        <ul>
          {issues.map((v, i) => (
            <li key={i}>{v.message}</li>
          ))}
        </ul>
      ) : (
        <p>
          Nenhum alerta nas regras verificadas. Confira visualmente antes de
          publicar.
        </p>
      )}
      <h3>Exportar</h3>
      <label>
        Formato
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          {["png", "jpeg", "webp"].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <label>
        Escala
        <select
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
        >
          {[1, 2, 3].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </label>
      <label>
        Qualidade
        <input
          type="range"
          min={0.5}
          max={1}
          step={0.05}
          value={quality}
          onChange={(e) => setQuality(Number(e.target.value))}
        />
      </label>
      <button disabled={busy} onClick={() => void exportImage()}>
        Baixar imagem
      </button>
      <button disabled={svgUnsupported(scene)} onClick={() => void svg()}>
        Exportar SVG compatível
      </button>
      <small>
        SVG para camadas simples sem efeitos, grupos, máscaras ou perspectiva.
        As fontes devem estar instaladas ao reabrir.
      </small>
      <h3>Formatos de trabalho</h3>
      {[
        [1600, 1200],
        [1280, 720],
        [1080, 1080],
        [1080, 1350],
        [1080, 1920],
      ].map(([w, h]) => (
        <button
          key={w + "x" + h}
          onClick={() => {
            onChange(resizeScene(scene, w, h));
            setStatus(`Prancheta ${w} × ${h}. Revise a composição.`);
          }}
        >
          {w} × {h}
        </button>
      ))}
      <h3>Mockup com conteúdo real</h3>
      <label>
        Arquivo já presente na cena
        <select
          aria-label="Imagem do mockup"
          value={mockupSource}
          onChange={(e) => setMockupSource(e.target.value)}
        >
          <option value="">Escolha uma imagem</option>
          {scene.layers
            .filter((l) => l.type === "image")
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Modelo de apresentação
        <select
          value={mockupKind}
          onChange={(e) => setMockupKind(e.target.value as MockupKind)}
        >
          {MOCKUP_KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <button
        disabled={!mockupSource}
        onClick={() => {
          const source = scene.layers.find((l) => l.id === mockupSource);
          if (source?.type === "image") {
            onChange({
              ...scene,
              layers: [
                ...scene.layers,
                ...makeMockup(
                  source.source,
                  mockupKind,
                  scene.width,
                  scene.height,
                ),
              ],
            });
            setStatus(
              "Mockup criado como grupo de camadas. Os modelos stack/bundle repetem o mesmo arquivo e indicam isso na arte.",
            );
          }
        }}
      >
        Criar mockup editável
      </button>
      <label>
        Importar primeira página de PDF
        <input
          type="file"
          accept="application/pdf"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void pdf(f);
            e.target.value = "";
          }}
        />
      </label>
      <button onClick={() => void extractPalette()}>
        Extrair paleta da imagem
      </button>
      <h3>Harmonias de cor</h3>
      {(["complementary", "analogous", "monochrome"] as const).map((v, i) => (
        <button key={v} onClick={() => applyHarmony(v)}>
          {["Complementar", "Análoga", "Monocromática"][i]}
        </button>
      ))}
      <h3>Comandos locais</h3>
      <p>Regras explícitas, sem simular inteligência artificial.</p>
      <input
        aria-label="Comando local"
        value={command}
        onChange={(e) => setCommand(e.target.value)}
        placeholder="aumentar título"
      />
      <button onClick={localCommand}>Aplicar comando</button>
      {status && <p role="status">{status}</p>}
    </StudioDialog>
  );
}
