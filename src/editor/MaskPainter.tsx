import { useEffect, useRef, useState } from "react";
import { StudioDialog } from "../studio/StudioDialog";
import { loadImageCached } from "../utils/canvasRenderer";
export function MaskPainter({
  source,
  mask,
  onApply,
  onClose,
}: {
  source: string;
  mask: string | null;
  onApply: (mask: string) => void;
  onClose: () => void;
}) {
  const display = useRef<HTMLCanvasElement>(null),
    maskCanvas = useRef<HTMLCanvasElement | null>(null),
    image = useRef<HTMLCanvasElement | null>(null),
    painting = useRef(false);
  const [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const [mode, setMode] = useState<"remove" | "restore">("remove"),
    [size, setSize] = useState(35),
    [background, setBackground] = useState("#272230");
  const draw = () => {
    const d = display.current,
      m = maskCanvas.current,
      img = image.current;
    if (!d || !m || !img) return;
    const c = d.getContext("2d")!;
    c.clearRect(0, 0, d.width, d.height);
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = "destination-in";
    c.drawImage(m, 0, 0);
    c.globalCompositeOperation = "source-over";
  };
  useEffect(() => {
    void (async () => {
      const img = await loadImageCached(source);
      if (!img) throw Error("Imagem indisponível");
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height)),
        w = Math.round(img.width * scale),
        h = Math.round(img.height * scale);
      for (const ref of [image, maskCanvas]) {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        ref.current = canvas;
      }
      image.current!.getContext("2d")!.drawImage(img, 0, 0, w, h);
      const ctx = maskCanvas.current!.getContext("2d")!;
      if (mask) {
        const previous = await loadImageCached(mask);
        if (previous) ctx.drawImage(previous, 0, 0, w, h);
      } else {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, w, h);
      }
      if (display.current) {
        display.current.width = w;
        display.current.height = h;
      }
      draw();
      setReady(true);
    })().catch((e) => setError(String(e)));
  }, [source, mask]);
  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!painting.current) return;
    const d = display.current,
      m = maskCanvas.current;
    if (!d || !m) return;
    const rect = d.getBoundingClientRect(),
      ctx = m.getContext("2d")!;
    ctx.globalCompositeOperation =
      mode === "remove" ? "destination-out" : "source-over";
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(
      ((e.clientX - rect.left) * m.width) / rect.width,
      ((e.clientY - rect.top) * m.height) / rect.height,
      (size * m.width) / rect.width / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    draw();
  };
  return (
    <StudioDialog title="Máscara não destrutiva" onClose={onClose}>
      {error && <p role="alert">{error}</p>}
      <p>
        O original permanece intacto. Pinte para remover ou restaurar áreas.
      </p>
      <div className="scene-toolbar">
        <button
          onClick={() => setMode("remove")}
          aria-pressed={mode === "remove"}
        >
          Remover
        </button>
        <button
          onClick={() => setMode("restore")}
          aria-pressed={mode === "restore"}
        >
          Restaurar
        </button>
        <label>
          Pincel
          <input
            type="range"
            min={5}
            max={120}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>
        <input
          aria-label="Fundo de comparação"
          type="color"
          value={background}
          onChange={(e) => setBackground(e.target.value)}
        />
      </div>
      <div style={{ background }}>
        <canvas
          ref={display}
          style={{ maxWidth: "100%", maxHeight: "55vh", touchAction: "none" }}
          aria-label="Pintura da máscara"
          onPointerDown={(e) => {
            painting.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            paint(e);
          }}
          onPointerMove={paint}
          onPointerUp={() => (painting.current = false)}
          onPointerCancel={() => (painting.current = false)}
        />
      </div>
      <button
        disabled={!ready}
        className="cs-primary"
        onClick={() => {
          if (maskCanvas.current)
            onApply(maskCanvas.current.toDataURL("image/png"));
        }}
      >
        Aplicar máscara
      </button>
    </StudioDialog>
  );
}
