import type { Scene, Layer, TextLayer } from "./scene";

export interface RenderAdapter {
  createCanvas: (width: number, height: number) => HTMLCanvasElement;
  loadImage: (source: string) => Promise<CanvasImageSource | null>;
}
export function wrapText(ctx: CanvasRenderingContext2D, l: TextLayer) {
  const lines: string[] = [];
  for (const paragraph of l.text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width > l.width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}
export async function renderScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  adapter: RenderAdapter,
) {
  const images = new Map<string, CanvasImageSource>();
  await Promise.all(
    scene.layers
      .filter((l) => l.type === "image")
      .map(async (l) => {
        if (l.type !== "image") return;
        for (const src of [l.source, l.mask].filter((s): s is string => !!s)) {
          const img = await adapter.loadImage(src);
          if (!img) throw Error("Imagem indisponível: " + l.name);
          images.set(src, img);
        }
      }),
  );
  ctx.clearRect(0, 0, scene.width, scene.height);
  if (!scene.transparent) {
    ctx.fillStyle = scene.background;
    ctx.fillRect(0, 0, scene.width, scene.height);
  }
  const groups = new Map(
    scene.layers.filter((l) => l.type === "group").map((l) => [l.id, l]),
  );
  const ordered = scene.layers
    .filter((l) => !l.groupId)
    .flatMap((l) =>
      l.type === "group" ? scene.layers.filter((c) => c.groupId === l.id) : [l],
    );
  for (const l of ordered) {
    const parent = l.groupId ? groups.get(l.groupId) : null;
    if (l.type === "group" || !l.visible || parent?.visible === false) continue;
    ctx.save();
    ctx.globalAlpha = l.opacity * (parent?.opacity ?? 1);
    ctx.globalCompositeOperation = l.blend;
    ctx.translate(l.x + l.width / 2, l.y + l.height / 2);
    ctx.rotate((l.rotation * Math.PI) / 180);
    ctx.transform(1, 0, l.skew, 1, 0, 0);
    ctx.translate(-l.width / 2, -l.height / 2);
    const e = l.effects;
    ctx.filter = `blur(${e.blur}px) brightness(${e.brightness}) contrast(${e.contrast}) saturate(${e.duotone ? 0 : e.saturation})`;
    if (e.shadow || e.glow) {
      ctx.shadowColor = e.glow ? e.strokeColor : "#0009";
      ctx.shadowBlur = Math.max(e.shadow, e.glow);
      ctx.shadowOffsetY = e.glow ? 0 : e.shadow * 0.35;
    }
    const fill = (a: string, b: string | null) => {
      if (!b) return a;
      const g = ctx.createLinearGradient(0, 0, l.width, l.height);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      return g;
    };
    const draw = () => {
      if (l.type === "text") {
        ctx.font = `${l.italic ? "italic " : ""}${l.fontWeight} ${l.fontSize}px "${l.fontFamily}", sans-serif`;
        ctx.textBaseline = "top";
        ctx.textAlign = l.align;
        const lines = wrapText(ctx, l),
          x =
            l.align === "center"
              ? l.width / 2
              : l.align === "right"
                ? l.width
                : 0;
        ctx.fillStyle = fill(l.fill, l.gradient);
        ctx.lineWidth = e.stroke;
        ctx.strokeStyle = e.strokeColor;
        ctx.lineJoin = "round";
        lines.forEach((text, i) => {
          const y = i * l.fontSize * l.lineHeight;
          if (l.extrusion) {
            const f = ctx.fillStyle;
            ctx.fillStyle = "#100c1f";
            for (let d = l.extrusion; d > 0; d--)
              ctx.fillText(text, x + d, y + d);
            ctx.fillStyle = f;
          }
          if (e.stroke) ctx.strokeText(text, x, y);
          if (l.curve || l.letterSpacing) {
            let cursor =
              l.align === "center"
                ? (l.width - ctx.measureText(text).width) / 2
                : l.align === "right"
                  ? l.width - ctx.measureText(text).width
                  : 0;
            ctx.save();
            ctx.textAlign = "left";
            for (const ch of text) {
              const off = cursor / l.width - 0.5;
              ctx.save();
              ctx.translate(
                cursor,
                y + Math.abs(l.curve) * l.fontSize * off * off,
              );
              ctx.rotate(l.curve * off * 0.5);
              ctx.fillText(ch, 0, 0);
              ctx.restore();
              cursor += ctx.measureText(ch).width + l.letterSpacing;
            }
            ctx.restore();
          } else ctx.fillText(text, x, y);
        });
      } else if (l.type === "image") {
        const original = images.get(l.source)!;
        const ow = Number(
            (original as HTMLImageElement).naturalWidth ||
              (original as HTMLCanvasElement).width,
          ),
          oh = Number(
            (original as HTMLImageElement).naturalHeight ||
              (original as HTMLCanvasElement).height,
          ),
          crop = l.crop ?? { x: 0, y: 0, width: 1, height: 1 },
          iw = ow * crop.width,
          ih = oh * crop.height;
        const off = adapter.createCanvas(
            Math.ceil(l.width),
            Math.ceil(l.height),
          ),
          c = off.getContext("2d")!;
        const scale =
          l.fit === "cover"
            ? Math.max(l.width / iw, l.height / ih)
            : Math.min(l.width / iw, l.height / ih);
        c.drawImage(
          original,
          ow * crop.x,
          oh * crop.y,
          iw,
          ih,
          (l.width - iw * scale) / 2,
          (l.height - ih * scale) / 2,
          iw * scale,
          ih * scale,
        );
        if (e.duotone) {
          c.globalCompositeOperation = "source-atop";
          c.globalAlpha = 0.35;
          c.fillStyle = e.strokeColor;
          c.fillRect(0, 0, l.width, l.height);
          c.globalAlpha = 1;
        }
        if (l.mask) {
          c.globalCompositeOperation = "destination-in";
          c.filter = `blur(${l.feather}px)`;
          const mask = images.get(l.mask)! as HTMLImageElement;
          const mw = Number(mask.naturalWidth || mask.width),
            mh = Number(mask.naturalHeight || mask.height);
          c.drawImage(
            mask,
            mw * crop.x,
            mh * crop.y,
            mw * crop.width,
            mh * crop.height,
            (l.width - iw * scale) / 2,
            (l.height - ih * scale) / 2,
            iw * scale,
            ih * scale,
          );
        }
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, 0, l.width, l.height, l.radius);
        ctx.clip();
        if (e.stroke) {
          const outline = adapter.createCanvas(off.width, off.height),
            oc = outline.getContext("2d")!;
          oc.drawImage(off, 0, 0);
          oc.globalCompositeOperation = "source-in";
          oc.fillStyle = e.strokeColor;
          oc.fillRect(0, 0, off.width, off.height);
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 8)
            ctx.drawImage(
              outline,
              Math.cos(a) * e.stroke,
              Math.sin(a) * e.stroke,
            );
        }
        if (l.flipX) {
          ctx.translate(l.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(off, 0, 0);
        ctx.restore();
      } else if (l.type === "shape") {
        ctx.fillStyle = fill(l.fill, l.gradient);
        ctx.strokeStyle = e.strokeColor;
        ctx.lineWidth = Math.max(1, e.stroke);
        ctx.beginPath();
        if (l.shape === "ellipse")
          ctx.ellipse(
            l.width / 2,
            l.height / 2,
            l.width / 2,
            l.height / 2,
            0,
            0,
            Math.PI * 2,
          );
        else if (l.shape === "triangle") {
          ctx.moveTo(l.width / 2, 0);
          ctx.lineTo(l.width, l.height);
          ctx.lineTo(0, l.height);
          ctx.closePath();
        } else if (l.shape === "star") {
          for (let i = 0; i < 10; i++) {
            const r = i % 2 ? 0.23 : 0.5,
              a = (i * Math.PI) / 5 - Math.PI / 2;
            const x = l.width / 2 + Math.cos(a) * l.width * r,
              y = l.height / 2 + Math.sin(a) * l.height * r;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.closePath();
        } else if (l.shape === "line") {
          ctx.moveTo(0, l.height / 2);
          ctx.lineTo(l.width, l.height / 2);
          ctx.strokeStyle = l.fill;
          ctx.stroke();
          return;
        } else if (l.shape === "grid") {
          ctx.strokeStyle = l.fill;
          for (let x = 0; x < l.width; x += 40) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, l.height);
          }
          for (let y = 0; y < l.height; y += 40) {
            ctx.moveTo(0, y);
            ctx.lineTo(l.width, y);
          }
          ctx.stroke();
          return;
        } else if (l.shape === "arrow") {
          ctx.moveTo(0, l.height * 0.3);
          ctx.lineTo(l.width * 0.65, l.height * 0.3);
          ctx.lineTo(l.width * 0.65, 0);
          ctx.lineTo(l.width, l.height / 2);
          ctx.lineTo(l.width * 0.65, l.height);
          ctx.lineTo(l.width * 0.65, l.height * 0.7);
          ctx.lineTo(0, l.height * 0.7);
          ctx.closePath();
        } else ctx.roundRect(0, 0, l.width, l.height, l.radius);
        ctx.fill();
        if (e.stroke) ctx.stroke();
      }
    };
    if (e.motionBlur) {
      ctx.save();
      ctx.globalAlpha *= 0.15;
      for (let i = 1; i <= 4; i++) {
        ctx.save();
        ctx.translate((-i * e.motionBlur) / 4, 0);
        draw();
        ctx.restore();
      }
      ctx.restore();
    }
    if (e.chromatic) {
      const baseFilter = ctx.filter;
      for (const [offset, hue] of [
        [-e.chromatic, 290],
        [e.chromatic, 130],
      ]) {
        ctx.save();
        ctx.globalAlpha *= 0.25;
        ctx.filter = baseFilter + ` sepia(1) saturate(8) hue-rotate(${hue}deg)`;
        ctx.translate(offset, 0);
        draw();
        ctx.restore();
      }
    }
    draw();
    ctx.shadowBlur = 0;
    ctx.filter = "none";
    if (e.innerShadow) {
      ctx.strokeStyle = "#0006";
      ctx.lineWidth = e.innerShadow;
      ctx.strokeRect(0, 0, l.width, l.height);
    }
    if (e.vignette) {
      const g = ctx.createRadialGradient(
        l.width / 2,
        l.height / 2,
        0,
        l.width / 2,
        l.height / 2,
        l.width * 0.65,
      );
      g.addColorStop(0, "#0000");
      g.addColorStop(1, `rgba(0,0,0,${e.vignette})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, l.width, l.height);
    }
    if (e.noise) {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha *= e.noise;
      for (let i = 0; i < Math.min(3000, (l.width * l.height) / 300); i++) {
        const x = (((i * 137 + scene.seed * 31) % 1000) / 1000) * l.width,
          y = (((i * 271 + scene.seed * 19) % 1000) / 1000) * l.height;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }
}
