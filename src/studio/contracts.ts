import { z } from "zod";
import {sceneSchema} from '../core/scene';
import {
  DEFAULT_CONFIG,
  ASPECT_RATIOS,
  BACKGROUND_PRESETS,
} from "../data/presets";
import type { ThumbnailConfig } from "../types/thumbnail";

const image = z
  .string()
  .max(24_000_000)
  .refine(
    (v) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v),
    "Use uma imagem PNG, JPEG ou WebP incorporada ao projeto.",
  )
  .nullable();
const shape: Record<string, z.ZodType> = {};
shape.scene = sceneSchema.optional();
for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
  if (key.endsWith("DataUrl")) shape[key] = image;
  else if (typeof value === "number")
    shape[key] = z.number().finite().min(-10000).max(10000);
  else if (typeof value === "boolean") shape[key] = z.boolean();
  else if (typeof value === "string") shape[key] = z.string().max(4000);
}
shape.aspectRatio = z.enum(Object.keys(ASPECT_RATIOS) as [string, ...string[]]);
shape.background = z.enum(
  Object.keys(BACKGROUND_PRESETS) as [string, ...string[]],
);
shape.tags = z.array(z.string().max(100)).max(4);
shape.y2kStickers = z
  .array(
    z.object({
      id: z.string().max(150),
      type: z.enum([
        "star-3d",
        "heart-chrome",
        "spark-burst",
        "glyph-orbit",
        "glyph-cross",
        "lightning-chrome",
        "cd-disc",
        "butterfly-chrome",
      ]),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      scale: z.number().min(0.1).max(5),
      rotation: z.number().min(-360).max(360),
      layer: z.enum(["behind-text", "front"]),
    }),
  )
  .max(24);
shape.mockupOriginalDataUrl = image.optional();
shape.titleSize = z.number().min(24).max(200);
shape.mockupScale = z.number().min(0.1).max(3);
shape.mockupPosition = z.enum(["left", "center", "right"]);
shape.character = z.enum(["none", "gray-seller"]).optional();
shape.titleFont = z.enum(["rounded", "grotesk", "italic"]).optional();
shape.composition = z.enum(["classic", "poster", "headline"]).optional();
shape.subtitleStyle = z.enum(["paper", "neon"]).optional();
shape.badgeStyle = z.enum(["basefy-dark", "frost-light"]);
shape.speedlinesStyle = z.enum(["none", "subtle", "burst", "vortex"]);
shape.auraColor = z.enum(["none", "white", "blue", "purple", "gold"]);
shape.hookColor = z.enum(["yellow", "red", "purple", "white"]);
shape.stickerShape = z.enum(["starburst", "ribbon", "pill-neon"]);
shape.stickerColor = z.enum(["yellow", "red", "purple", "lime"]);
shape.stickerPosition = z.enum(["top-right", "bottom-right", "bottom-left"]);
shape.arrowColor = z.enum(["red", "yellow", "purple", "chrome"]);
shape.arrowTarget = z.enum(["mockup", "title", "center"]);
shape.frameStyle = z.enum(["none", "purple", "yellow", "red", "chrome"]);
shape.chromeFrame = z.enum([
  "none",
  "chrome-solid",
  "chrome-bevel",
  "chrome-dither",
  "chrome-chain",
]);
shape.extraImageLayer = z.enum(["behind-text", "front"]);
shape.sparklesCount = z.number().int().min(0).max(30);
for (const key of ["ditherIntensity", "speedlinesOpacity", "extraImageOpacity"])
  shape[key] = z.number().min(0).max(1);
export const portableProjectSchema = z
  .object({
    schemaVersion: z.literal(1),
    application: z.literal("nullysh-creative-studio"),
    name: z.string().trim().min(1).max(120),
    config: z.object(shape).strict(),
  })
  .strict();
export function parsePortableProject(value: unknown) {
  const p = portableProjectSchema.parse(value);
  return {
    ...p,
    config: { ...DEFAULT_CONFIG, ...p.config } as ThumbnailConfig,
  };
}
export interface Snapshot {
  name: string;
  config: ThumbnailConfig;
}
export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  revision: number;
  favorite: boolean;
  config: ThumbnailConfig;
  previewId: string | null;
  source?: string;
}
export interface ProjectSummary extends Omit<ProjectRecord, "config"> {
  preview: string | null;
}
export interface VersionRecord {
  id: string;
  projectId: string;
  createdAt: number;
  name: string;
  revision: number;
  config: ThumbnailConfig;
}
