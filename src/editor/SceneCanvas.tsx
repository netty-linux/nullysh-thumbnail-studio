import { useEffect, useRef, useState } from "react";
import type { Scene } from "../core/scene";
import { moveLayers, patchLayer } from "../core/scene";
import { renderScene } from "../core/renderer";
import { ensureSceneFonts } from "../core/browserFonts";
import { loadImageCached } from "../utils/canvasRenderer";

export function SceneCanvas({
  scene,
  selected,
  onSelect,
  onChange,
  snap,
  safe,
  zoom,
}: {
  scene: Scene;
  selected: string[];
  onSelect: (ids: string[]) => void;
  onChange: (scene: Scene) => void;
  snap: boolean;
  safe: boolean;
  zoom: number;
}) {
  const pan = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    container = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Scene | null>(null),
    [available, setAvailable] = useState({ width: 800, height: 600 }),
    [error, setError] = useState("");
  const drag = useRef<{
      mode: "move" | "resize" | "rotate";
      id: string;
      ids: string[];
      x: number;
      y: number;
      scene: Scene;
    } | null>(null),
    draftRef = useRef<Scene | null>(null);
  const shown = draft ?? scene,
    scale = Math.max(
      0.05,
      zoom ||
        Math.min(
          (available.width - 60) / scene.width,
          (available.height - 60) / scene.height,
          1,
        ),
    );
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(([r]) =>
      setAvailable({
        width: r.contentRect.width,
        height: r.contentRect.height,
      }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let active = true;
    const off = document.createElement("canvas");
    off.width = shown.width;
    off.height = shown.height;
    void ensureSceneFonts(shown)
      .then(() =>
        renderScene(off.getContext("2d")!, shown, {
          createCanvas: (w, h) => {
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            return c;
          },
          loadImage: loadImageCached,
        }),
      )
      .then(() => {
        if (active && canvas.current) {
          canvas.current.width = shown.width;
          canvas.current.height = shown.height;
          canvas.current.getContext("2d")!.drawImage(off, 0, 0);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [shown]);
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  return (
    <div className="scene-canvas-area" ref={container}>
      {error && <p role="alert">{error}</p>}
      <div
        className="scene-surface"
        style={{
          width: scene.width * Math.max(0.02, scale),
          height: scene.height * Math.max(0.02, scale),
        }}
      >
        <canvas ref={canvas} aria-label="Canvas de camadas" />
        <svg
          viewBox={`0 0 ${scene.width} ${scene.height}`}
          onPointerDown={(e) => {
            if (e.button === 1 || e.altKey) {
              if (container.current)
                pan.current = {
                  x: e.clientX,
                  y: e.clientY,
                  left: container.current.scrollLeft,
                  top: container.current.scrollTop,
                };
              e.currentTarget.setPointerCapture(e.pointerId);
              return;
            }
            const id = (e.target as SVGElement).getAttribute("data-id");
            if (!id) {
              onSelect([]);
              return;
            }
            const layer = scene.layers.find((l) => l.id === id);
            if (!layer || layer.locked) return;
            const targetId = layer.groupId ?? id,
              parent = scene.layers.find((l) => l.id === targetId);
            if (parent?.locked) return;
            const mode = ((e.target as SVGElement).getAttribute(
              "data-handle",
            ) ?? "move") as "move" | "resize" | "rotate";
            const ids = e.shiftKey
              ? selected.includes(targetId)
                ? selected.filter((i) => i !== targetId)
                : [...selected, targetId]
              : selected.includes(targetId)
                ? selected
                : [targetId];
            onSelect(ids);
            const p = point(e);
            drag.current = { mode, id: targetId, ids, x: p.x, y: p.y, scene };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (pan.current && container.current) {
              container.current.scrollLeft =
                pan.current.left - (e.clientX - pan.current.x);
              container.current.scrollTop =
                pan.current.top - (e.clientY - pan.current.y);
              return;
            }
            const d = drag.current;
            if (!d) return;
            const p = point(e),
              l = d.scene.layers.find((l) => l.id === d.id)!;
            let next: Scene;
            if (d.mode === "move") {
              let dx = p.x - d.x,
                dy = p.y - d.y;
              if (!snap) {
                for (const x of [0, scene.width / 2, scene.width]) {
                  if (Math.abs(l.x + dx - x) < 7) dx = x - l.x;
                  if (Math.abs(l.x + l.width / 2 + dx - x) < 7)
                    dx = x - l.x - l.width / 2;
                }
                for (const y of [0, scene.height / 2, scene.height])
                  if (Math.abs(l.y + dy - y) < 7) dy = y - l.y;
              }
              next = moveLayers(d.scene, d.ids, dx, dy, snap ? 20 : 0);
            } else if (d.mode === "resize")
              next = patchLayer(d.scene, d.id, {
                width: Math.max(20, l.width + p.x - d.x),
                height: Math.max(20, l.height + p.y - d.y),
              });
            else {
              const cx = l.x + l.width / 2,
                cy = l.y + l.height / 2;
              next = patchLayer(d.scene, d.id, {
                rotation: (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90,
              });
            }
            draftRef.current = next;
            setDraft(next);
          }}
          onPointerUp={(e) => {
            pan.current = null;
            if (!drag.current) return;
            e.currentTarget.releasePointerCapture(e.pointerId);
            if (draftRef.current) onChange(draftRef.current);
            drag.current = null;
            draftRef.current = null;
            setDraft(null);
          }}
          onPointerCancel={() => {
            pan.current = null;
            drag.current = null;
            draftRef.current = null;
            setDraft(null);
          }}
        >
          {Array.from({ length: Math.floor(scene.width / 200) + 1 }, (_, i) => (
            <text
              key={"r" + i}
              x={i * 200}
              y={-10 / scale}
              fontSize={9 / scale}
              fill="#999"
              pointerEvents="none"
            >
              {i * 200}
            </text>
          ))}
          {safe && (
            <rect
              x={scene.width * 0.05}
              y={scene.height * 0.05}
              width={scene.width * 0.9}
              height={scene.height * 0.9}
              fill="none"
              stroke="#ffffff77"
              strokeDasharray="8 8"
              pointerEvents="none"
            />
          )}
          <line
            x1={scene.width / 2}
            y1={0}
            x2={scene.width / 2}
            y2={scene.height}
            stroke={drag.current ? "#a855f766" : "transparent"}
            pointerEvents="none"
          />
          {shown.layers
            .filter((l) => l.visible && l.type !== "group")
            .map((l) => (
              <rect
                key={l.id}
                data-id={l.id}
                x={l.x}
                y={l.y}
                width={l.width}
                height={l.height}
                transform={`rotate(${l.rotation} ${l.x + l.width / 2} ${l.y + l.height / 2})`}
                fill="transparent"
                stroke={
                  selected.includes(l.id) || selected.includes(l.groupId ?? "")
                    ? "#a855f7"
                    : "transparent"
                }
                strokeWidth={2 / Math.max(0.05, scale)}
                className="scene-hit"
              />
            ))}
          {shown.layers
            .filter((l) => selected.includes(l.id))
            .map((l) => (
              <g key={l.id}>
                <rect
                  x={l.x}
                  y={l.y}
                  width={l.width}
                  height={l.height}
                  fill="none"
                  stroke="#a855f7"
                  pointerEvents="none"
                />
                <rect
                  data-id={l.id}
                  data-handle="resize"
                  x={l.x + l.width - 7 / scale}
                  y={l.y + l.height - 7 / scale}
                  width={14 / scale}
                  height={14 / scale}
                  fill="#a855f7"
                />
                <circle
                  data-id={l.id}
                  data-handle="rotate"
                  cx={l.x + l.width / 2}
                  cy={l.y - 22 / scale}
                  r={6 / scale}
                  fill="#a855f7"
                />
              </g>
            ))}
        </svg>
      </div>
    </div>
  );
}
