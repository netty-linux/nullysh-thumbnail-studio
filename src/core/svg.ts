import { wrapText } from "./renderer";
import type { Scene } from "./scene";
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
export function svgUnsupported(scene: Scene) {
  return scene.layers.some(
    (l) =>
      l.type === "group" ||
      l.groupId ||
      l.skew ||
      l.blend !== "source-over" ||
      Object.entries(l.effects).some(
        ([k, v]) =>
          !["strokeColor", "brightness", "contrast", "saturation"].includes(
            k,
          ) && !!v,
      ) ||
      l.effects.brightness !== 1 ||
      l.effects.contrast !== 1 ||
      l.effects.saturation !== 1 ||
      (l.type === "text" &&
        (l.curve || l.extrusion || l.letterSpacing || l.gradient)) ||
      (l.type === "image" && (l.mask || l.crop || l.flipX)) ||
      (l.type === "shape" &&
        (!["rect", "ellipse", "line", "triangle", "arrow"].includes(l.shape) ||
          l.gradient)),
  );
}
export async function sceneToSvg(
  scene: Scene,
  embed: (src: string) => Promise<string>,
  ctx: CanvasRenderingContext2D,
) {
  if (svgUnsupported(scene))
    throw Error(
      "Esta cena usa efeitos não compatíveis com SVG. Exporte PNG/WebP ou simplifique as camadas.",
    );
  const nodes: string[] = [];
  if (!scene.transparent)
    nodes.push(
      `<rect width="100%" height="100%" fill="${esc(scene.background)}"/>`,
    );
  for (const l of scene.layers) {
    if (!l.visible || l.type === "group") continue;
    let body = "";
    if (l.type === "image")
      body = `<image href="${esc(await embed(l.source))}" width="${l.width}" height="${l.height}" preserveAspectRatio="${l.fit === "cover" ? "xMidYMid slice" : "xMidYMid meet"}"/>`;
    if (l.type === "shape") {
      const common = `fill="${esc(l.fill)}"`;
      if (l.shape === "ellipse")
        body = `<ellipse cx="${l.width / 2}" cy="${l.height / 2}" rx="${l.width / 2}" ry="${l.height / 2}" ${common}/>`;
      else if (l.shape === "triangle")
        body = `<path d="M${l.width / 2} 0 L${l.width} ${l.height} L0 ${l.height}Z" ${common}/>`;
      else if (l.shape === "line")
        body = `<path d="M0 ${l.height / 2}H${l.width}" stroke="${esc(l.fill)}" stroke-width="2"/>`;
      else if (l.shape === "arrow")
        body = `<path d="M0 ${l.height * 0.3}H${l.width * 0.65}V0L${l.width} ${l.height / 2}L${l.width * 0.65} ${l.height}V${l.height * 0.7}H0Z" ${common}/>`;
      else
        body = `<rect width="${l.width}" height="${l.height}" rx="${l.radius}" ${common}/>`;
    }
    if (l.type === "text") {
      ctx.font = `${l.italic ? "italic " : ""}${l.fontWeight} ${l.fontSize}px "${l.fontFamily}", sans-serif`;
      const lines = wrapText(ctx, l);
      body = `<text fill="${esc(l.fill)}" font-family="${esc(l.fontFamily)}" font-size="${l.fontSize}" font-weight="${l.fontWeight}" font-style="${l.italic ? "italic" : "normal"}" dominant-baseline="hanging" text-anchor="${l.align === "center" ? "middle" : l.align === "right" ? "end" : "start"}">${lines.map((v, i) => `<tspan x="${l.align === "center" ? l.width / 2 : l.align === "right" ? l.width : 0}" y="${i * l.fontSize * l.lineHeight}">${esc(v)}</tspan>`).join("")}</text>`;
    }
    nodes.push(
      `<g transform="translate(${l.x} ${l.y}) rotate(${l.rotation} ${l.width / 2} ${l.height / 2})" opacity="${l.opacity}">${body}</g>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}">${nodes.join("")}</svg>`;
}
