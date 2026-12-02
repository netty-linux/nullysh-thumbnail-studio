import { useRef, useState } from "react";
import { zipSync } from "fflate";
import { parseCsv, parseManifest } from "../core/importManifest";
import { generateVariations, type Brief } from "./engine";
import { renderThumbnailToCanvas } from "../utils/canvasRenderer";
import { DEFAULT_CONFIG } from "../data/presets";
export function BatchStudio() {
  const [products, setProducts] = useState<Brief[]>([]),
    [status, setStatus] = useState(""),
    [running, setRunning] = useState(false),
    [count, setCount] = useState(6),
    [done, setDone] = useState(0),
    cancel = useRef(false);
  async function load(file: File) {
    try {
      if (file.size > 2_000_000)
        throw Error("Manifestos de até 2 MB. Importe as imagens pelo editor.");
      const text = await file.text(),
        value = file.name.endsWith(".csv") ? parseCsv(text) : JSON.parse(text);
      const list = file.name.endsWith(".csv")
        ? value
        : (Array.isArray(value) ? value : (value.products ?? [value])).map(
            (v: unknown) => parseManifest((v as any).brief ?? v),
          );
      if (list.length > 30) throw Error("Até 30 produtos por lote");
      setProducts(list);
      localStorage.setItem(
        "nullysh.batch-recovery",
        JSON.stringify({ products: list, count, done: 0 }),
      );
      setDone(0);
      setStatus(`${list.length} produtos carregados.`);
    } catch (e) {
      setStatus(String(e));
    }
  }
  async function run() {
    setRunning(true);
    cancel.current = false;
    setDone(0);
    const files: Record<string, Uint8Array> = {};
    let completed = 0;
    try {
      for (const [i, brief] of products.entries()) {
        for (const [j, spec] of generateVariations(
          brief,
          count,
          1 + i * count,
        ).entries()) {
          if (cancel.current) break;
          const canvas = document.createElement("canvas");
          await renderThumbnailToCanvas(canvas, {
            ...DEFAULT_CONFIG,
            scene: spec.scene,
          });
          const blob = await new Promise<Blob>((r, j) =>
            canvas.toBlob((b) => (b ? r(b) : j(Error("PNG indisponível")))),
          );
          const prefix = `${i + 1}-${brief.name.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 50)}/${j + 1}-${spec.direction}`;
          files[prefix + ".png"] = new Uint8Array(await blob.arrayBuffer());
          files[prefix + ".nullysh.json"] = new TextEncoder().encode(
            JSON.stringify({
              application: "nullysh-creative-studio",
              schemaVersion: 1,
              name: brief.name,
              config: { ...DEFAULT_CONFIG, scene: spec.scene },
            }),
          );
          completed++;
          setDone(completed);
          localStorage.setItem(
            "nullysh.batch-recovery",
            JSON.stringify({ products, count, done: completed }),
          );
          await new Promise((r) => setTimeout(r, 0));
        }
        if (cancel.current) break;
      }
      if (completed) {
        const blob = new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], {
            type: "application/zip",
          }),
          u = URL.createObjectURL(blob),
          a = document.createElement("a");
        a.href = u;
        a.download = "nullysh-producao.zip";
        a.click();
        setTimeout(() => URL.revokeObjectURL(u), 10000);
      }
      setStatus(
        cancel.current
          ? `Cancelado após ${completed} criativos. ZIP contém os concluídos.`
          : `${completed} criativos concluídos e organizados por produto.`,
      );
      if (!cancel.current) localStorage.removeItem("nullysh.batch-recovery");
    } catch (e) {
      setStatus(String(e));
    } finally {
      setRunning(false);
    }
  }
  return (
    <section>
      <h3>Produção em lote · local</h3>
      <p>
        JSON, CSV ou manifest.json da Nullysh Product Studio. CSV: name,
        description, benefit, included (itens separados por |). Até 30 produtos;
        processamento sequencial.
      </p>
      <input
        aria-label="Importar lote de produtos"
        type="file"
        accept=".json,.csv"
        disabled={running}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
          e.target.value = "";
        }}
      />
      <label>
        Artes por produto
        <select
          disabled={running}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        >
          {[1, 6, 12].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <button disabled={running || !products.length} onClick={() => void run()}>
        Produzir lote e ZIP
      </button>
      <button
        disabled={!running}
        onClick={() => {
          cancel.current = true;
        }}
      >
        Cancelar
      </button>
      <button
        disabled={running}
        onClick={() => {
          try {
            const saved = JSON.parse(
              localStorage.getItem("nullysh.batch-recovery") || "null",
            );
            if (!saved) throw Error("Nenhum lote interrompido.");
            setProducts(saved.products.map(parseManifest));
            setCount(saved.count);
            setStatus(
              `Lote recuperado; ${saved.done} artes haviam sido concluídas. A nova execução recria o lote completo deterministicamente.`,
            );
          } catch (e) {
            setStatus(String(e));
          }
        }}
      >
        Recuperar último lote
      </button>
      <p role="status">{status}</p>
      {running && <progress value={done} max={products.length * count} />}
      <ul>
        {products.map((p, i) => (
          <li key={i}>{p.name}</li>
        ))}
      </ul>
    </section>
  );
}
