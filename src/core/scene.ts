import { z } from "zod";

const color = z.string().max(120);
const source = z
  .string()
  .max(28_000_000)
  .refine(
    (v) =>
      /^(data:image\/(png|jpeg|webp);base64,|blob:|asset:|\/assets\/|\/src\/assets\/)/.test(
        v,
      ),
    "Imagem deve ser local ou incorporada.",
  );
export const effectsSchema = z.object({
  shadow: z.number().min(0).max(100).default(0),
  glow: z.number().min(0).max(100).default(0),
  stroke: z.number().min(0).max(30).default(0),
  strokeColor: color.default("#a855f7"),
  blur: z.number().min(0).max(40).default(0),
  brightness: z.number().min(0.2).max(2).default(1),
  contrast: z.number().min(0.2).max(2).default(1),
  saturation: z.number().min(0).max(2).default(1),
  noise: z.number().min(0).max(0.3).default(0),
  vignette: z.number().min(0).max(1).default(0),
  duotone: z.boolean().default(false),
  chromatic: z.number().min(0).max(12).default(0),
  motionBlur: z.number().min(0).max(24).default(0),
  innerShadow: z.number().min(0).max(30).default(0),
});
const common = {
  id: z.string().max(120),
  name: z.string().max(120),
  x: z.number().finite().min(-8192).max(8192),
  y: z.number().finite().min(-8192).max(8192),
  width: z.number().positive().max(16384),
  height: z.number().positive().max(16384),
  rotation: z.number().min(-360).max(360).default(0),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  groupId: z.string().nullable().default(null),
  blend: z
    .enum(["source-over", "multiply", "screen", "overlay", "darken", "lighten"])
    .default("source-over"),
  skew: z.number().min(-0.7).max(0.7).default(0),
  effects: effectsSchema.default({
    shadow: 0,
    glow: 0,
    stroke: 0,
    strokeColor: "#a855f7",
    blur: 0,
    brightness: 1,
    contrast: 1,
    saturation: 1,
    noise: 0,
    vignette: 0,
    duotone: false,
    chromatic: 0,
    motionBlur: 0,
    innerShadow: 0,
  }),
};
const text = z.object({
  ...common,
  type: z.literal("text"),
  text: z.string().max(2000),
  fontFamily: z.string().max(100).default("Inter"),
  fontSize: z.number().min(10).max(500),
  fontWeight: z.number().min(100).max(900).default(700),
  italic: z.boolean().default(false),
  fill: color,
  gradient: color.nullable().default(null),
  align: z.enum(["left", "center", "right"]).default("left"),
  lineHeight: z.number().min(0.7).max(2).default(1.05),
  letterSpacing: z.number().min(-5).max(30).default(0),
  curve: z.number().min(-1).max(1).default(0),
  extrusion: z.number().min(0).max(15).default(0),
});
const image = z.object({
  ...common,
  type: z.literal("image"),
  source,
  fit: z.enum(["contain", "cover"]).default("contain"),
  flipX: z.boolean().default(false),
  radius: z.number().min(0).max(1000).default(0),
  mask: source.nullable().default(null),
  feather: z.number().min(0).max(30).default(0),
  crop: z
    .object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      width: z.number().positive().max(1),
      height: z.number().positive().max(1),
    })
    .nullable()
    .default(null),
  analysis: z
    .object({
      bounds: z.object({
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
      }),
      subjects: z.array(z.string()).max(8),
      recommendation: z.string().max(250),
    })
    .optional(),
});
const shape = z.object({
  ...common,
  type: z.literal("shape"),
  shape: z.enum([
    "rect",
    "ellipse",
    "line",
    "triangle",
    "star",
    "grid",
    "arrow",
  ]),
  fill: color,
  gradient: color.nullable().default(null),
  radius: z.number().min(0).max(500).default(0),
});
const group = z.object({ ...common, type: z.literal("group") });
export const layerSchema = z.discriminatedUnion("type", [
  text,
  image,
  shape,
  group,
]);
export const sceneSchema = z
  .object({
    version: z.literal(1),
    width: z.number().int().min(200).max(8192),
    height: z.number().int().min(200).max(8192),
    background: color,
    transparent: z.boolean().default(false),
    seed: z.number().int().default(1),
    style: z.string().max(100).default("custom"),
    layers: z.array(layerSchema).max(200),
    fonts: z
      .array(
        z.object({
          family: z.string().max(100),
          source: z.string().max(14_000_000).startsWith("data:"),
        }),
      )
      .max(10)
      .default([]),
  })
  .superRefine((s, ctx) => {
    if (s.width * s.height > 24_000_000)
      ctx.addIssue({
        code: "custom",
        message: "A prancheta excede 24 megapixels",
      });
    for (const l of s.layers)
      if (l.width * l.height > 24_000_000)
        ctx.addIssue({
          code: "custom",
          message: "Camada excede 24 megapixels",
        });
    const ids = new Set(s.layers.map((l) => l.id));
    if (ids.size !== s.layers.length)
      ctx.addIssue({ code: "custom", message: "IDs de camadas repetidos" });
    for (const l of s.layers)
      if (
        l.groupId &&
        (!s.layers.some(
          (g) => g.id === l.groupId && g.type === "group" && !g.groupId,
        ) ||
          l.type === "group")
      )
        ctx.addIssue({ code: "custom", message: "Grupo inválido" });
  });
export type Scene = z.infer<typeof sceneSchema>;
export type Layer = z.infer<typeof layerSchema>;
export type TextLayer = Extract<Layer, { type: "text" }>;
export function makeLayer(value: unknown): Layer {
  return layerSchema.parse(value);
}
export function cloneScene(scene: Scene): Scene {
  return structuredClone(scene);
}
export function moveLayers(
  scene: Scene,
  ids: string[],
  dx: number,
  dy: number,
  snap = 0,
): Scene {
  const next = cloneScene(scene),
    selected = new Set(ids);
  for (const layer of next.layers) {
    if (layer.locked) continue;
    if (!selected.has(layer.id) && !selected.has(layer.groupId ?? "")) continue;
    layer.x = snap ? Math.round((layer.x + dx) / snap) * snap : layer.x + dx;
    layer.y = snap ? Math.round((layer.y + dy) / snap) * snap : layer.y + dy;
  }
  return next;
}
export function groupLayers(scene: Scene, ids: string[]): Scene {
  const next = cloneScene(scene),
    selected = next.layers.filter(
      (l) =>
        ids.includes(l.id) && l.type !== "group" && !l.groupId && !l.locked,
    );
  if (selected.length < 2) return next;
  const x = Math.min(...selected.map((l) => l.x)),
    y = Math.min(...selected.map((l) => l.y));
  const id = crypto.randomUUID();
  const index = next.layers.findIndex((l) => l.id === selected[0].id);
  next.layers.splice(
    index,
    0,
    makeLayer({
      id,
      type: "group",
      name: "Grupo",
      x,
      y,
      width: Math.max(...selected.map((l) => l.x + l.width)) - x,
      height: Math.max(...selected.map((l) => l.y + l.height)) - y,
    }),
  );
  selected.forEach((l) => (l.groupId = id));
  return next;
}
export function ungroupLayers(scene: Scene, ids: string[]): Scene {
  const n = cloneScene(scene);
  n.layers = n.layers.filter(
    (l) => !(l.type === "group" && ids.includes(l.id)),
  );
  for (const l of n.layers) if (ids.includes(l.groupId ?? "")) l.groupId = null;
  return n;
}
export function resizeScene(
  scene: Scene,
  width: number,
  height: number,
): Scene {
  const n = cloneScene(scene),
    sx = width / scene.width,
    sy = height / scene.height;
  n.width = width;
  n.height = height;
  for (const l of n.layers) {
    l.x *= sx;
    l.y *= sy;
    l.width *= sx;
    l.height *= sy;
    if (l.type === "text")
      l.fontSize = Math.max(10, Math.min(500, l.fontSize * Math.min(sx, sy)));
  }
  return sceneSchema.parse(n);
}
export function patchLayer(
  scene: Scene,
  id: string,
  patch: Partial<Layer>,
): Scene {
  const n = cloneScene(scene),
    l = n.layers.find((l) => l.id === id);
  if (!l || l.locked) return n;
  if (l.type === "group") {
    const sx = patch.width ? patch.width / l.width : 1,
      sy = patch.height ? patch.height / l.height : 1,
      dx = (patch.x ?? l.x) - l.x,
      dy = (patch.y ?? l.y) - l.y;
    const angle =
        (((patch.rotation ?? l.rotation) - l.rotation) * Math.PI) / 180,
      cx = l.x + l.width / 2,
      cy = l.y + l.height / 2;
    for (const child of n.layers.filter((c) => c.groupId === id)) {
      if (angle) {
        const x = child.x + child.width / 2 - cx,
          y = child.y + child.height / 2 - cy;
        child.x =
          cx + x * Math.cos(angle) - y * Math.sin(angle) - child.width / 2;
        child.y =
          cy + x * Math.sin(angle) + y * Math.cos(angle) - child.height / 2;
        child.rotation += (patch.rotation ?? l.rotation) - l.rotation;
      }
      child.x = l.x + (child.x - l.x) * sx + dx;
      child.y = l.y + (child.y - l.y) * sy + dy;
      child.width *= sx;
      child.height *= sy;
      if (child.type === "text")
        child.fontSize = Math.max(
          10,
          Math.min(500, child.fontSize * Math.min(sx, sy)),
        );
    }
  }
  Object.assign(l, patch);
  return sceneSchema.parse(n);
}
export function removeLayers(scene: Scene, ids: string[]): Scene {
  ids = ids.filter((id) => !scene.layers.find((l) => l.id === id)?.locked);
  const n = cloneScene(scene);
  n.layers = n.layers.filter(
    (l) => !ids.includes(l.id) && !ids.includes(l.groupId ?? ""),
  );
  return n;
}
export function duplicateLayers(scene: Scene, ids: string[]): Scene {
  const n = cloneScene(scene),
    map = new Map<string, string>();
  for (const l of n.layers)
    if (ids.includes(l.id) || ids.includes(l.groupId ?? ""))
      map.set(l.id, crypto.randomUUID());
  for (const l of scene.layers)
    if (map.has(l.id))
      n.layers.push({
        ...structuredClone(l),
        id: map.get(l.id)!,
        groupId: l.groupId ? (map.get(l.groupId) ?? null) : null,
        name: l.name + " cópia",
        x: l.x + 20,
        y: l.y + 20,
      });
  return n;
}
export function legacyToScene(
  config: import("../types/thumbnail").ThumbnailConfig,
): Scene {
  const ratios: Record<string, [number, number]> = {
    "16:9": [1280, 720],
    "4:3": [1200, 900],
    "1:1": [1080, 1080],
    "4:5": [1080, 1350],
    "9:16": [1080, 1920],
    "3:4": [1080, 1440],
    "2:3": [1000, 1500],
    "1.91:1": [1200, 628],
    "3:2": [1200, 800],
  };
  const [w, h] = ratios[config.aspectRatio] ?? [1280, 720],
    source =
      config.character === "gray-seller"
        ? "/assets/gray-seller.png"
        : config.mockupDataUrl;
  const left = source && config.mockupPosition === "left",
    tx = left ? w * 0.5 : w * 0.065,
    tw = source ? w * 0.43 : w * 0.85;
  const layers: Layer[] = [
    makeLayer({
      id: crypto.randomUUID(),
      name: "Título",
      type: "text",
      text: config.title,
      x: tx,
      y: h * 0.25,
      width: tw,
      height: h * 0.3,
      fontSize: config.titleSize,
      fontFamily: config.titleFont === "rounded" ? "Fredoka" : "Inter Variable",
      fill: "#f4f1ff",
      effects: { shadow: 15, stroke: 2, strokeColor: "#161221" },
      align: source ? "left" : "center",
    }),
  ];
  if (config.showSubtitle)
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        name: "Benefício",
        type: "text",
        text: config.subtitle,
        x: tx,
        y: h * 0.65,
        width: tw,
        height: h * 0.12,
        fontSize: 28,
        fontFamily: "Inter Variable",
        fill: "#d5cbeb",
        fontWeight: 500,
      }),
    );
  if (source)
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        name: "Imagem principal",
        type: "image",
        source,
        x: left ? w * 0.04 : w * 0.57,
        y: h * 0.12,
        width: w * 0.39,
        height: h * 0.76,
        radius: 20,
        effects: { shadow: 22 },
      }),
    );
  if (config.showBadge)
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        name: "Marca",
        type: "text",
        text: config.badgeText,
        x: w * 0.06,
        y: h * 0.06,
        width: w * 0.45,
        height: 40,
        fontSize: 20,
        fill: "#b88aff",
      }),
    );
  return sceneSchema.parse({
    version: 1,
    width: w,
    height: h,
    background: config.background === "silver-studio" ? "#e4deec" : "#100a1c",
    style: "legacy",
    seed: 1,
    layers,
  });
}
