import { makeLayer, sceneSchema, type Layer, type Scene } from "../core/scene";
import { fitTypography } from "./typography";

export const ELITE_DIRECTIONS = [
  {
    id: "elite-extreme",
    name: "Extreme Viral",
    bg: "#1459d9",
    fg: "#ffffff",
    accent: "#ffe66d",
    layout: "elite",
    caption: "MAIOR DO QUE PARECE",
  },
  {
    id: "elite-cinema",
    name: "Cinematic Premium",
    bg: "#101019",
    fg: "#ffffff",
    accent: "#f6c69a",
    layout: "elite",
    caption: "PENSE DIFERENTE",
  },
  {
    id: "elite-focus",
    name: "Minimalist Hero",
    bg: "#f2f0eb",
    fg: "#15141b",
    accent: "#754fd3",
    layout: "elite",
    caption: "MENOS. MELHOR.",
  },
  {
    id: "elite-mystery",
    name: "Curiosity Driven",
    bg: "#0b0c13",
    fg: "#ffffff",
    accent: "#e4b4ff",
    layout: "elite",
    caption: "O QUE TEM AQUI?",
  },
  {
    id: "elite-anime",
    name: "Anime UGC Premium",
    bg: "#ece6ff",
    fg: "#251747",
    accent: "#7251cf",
    layout: "elite",
    caption: "SUA PRÓXIMA IDEIA",
  },
  {
    id: "elite-contrast",
    name: "Contrast Story",
    bg: "#eee8dd",
    fg: "#18151e",
    accent: "#6842b8",
    layout: "elite",
    caption: "QUAL VOCÊ ESCOLHE?",
  },
  {
    id: "elite-scale",
    name: "Impossible Scale",
    bg: "#11111a",
    fg: "#ffffff",
    accent: "#f4cf9e",
    layout: "elite",
    caption: "OUTRA DIMENSÃO",
  },
  {
    id: "elite-reveal",
    name: "Spotlight Reveal",
    bg: "#cfdede",
    fg: "#102e31",
    accent: "#4d797e",
    layout: "elite",
    caption: "VEJA O DETALHE",
  },
] as const;
export type EliteId = (typeof ELITE_DIRECTIONS)[number]["id"];
export function isElite(id: string): id is EliteId {
  return ELITE_DIRECTIONS.some((d) => d.id === id);
}
export const ELITE_ASSETS = {
  excited: "/assets/gray-seller-excited.png",
  confident: "/assets/gray-seller-presenting.png",
  studio: "/assets/elite-cinematic-studio.png",
  object: "/assets/elite-obsidian-cube.png",
};
interface EliteBrief {
  name: string;
  thumbnailText?: string;
  image?: string;
  secondaryImage?: string;
  character: boolean;
}
export function shortThumbnailText(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(" ")
    .toLocaleUpperCase("pt-BR");
}
export function createEliteScene(
  brief: EliteBrief,
  id: EliteId,
  seed: number,
  width = 1920,
  height = 1080,
  palette?: string[],
) {
  const style = ELITE_DIRECTIONS.find((d) => d.id === id)!;
  const colors = palette ?? [style.bg, style.fg, style.accent],
    layers: Layer[] = [];
  let seq = 0;
  const add = (value: Record<string, unknown>) => {
    const l = makeLayer({ id: `${seed}-${id}-${++seq}`, ...value });
    layers.push(l);
    return l;
  };
  const rect = (
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    extra: Record<string, unknown> = {},
  ) =>
    add({
      name,
      type: "shape",
      shape: "rect",
      x: x * width,
      y: y * height,
      width: w * width,
      height: h * height,
      fill,
      ...extra,
    });
  const img = (
    name: string,
    source: string,
    x: number,
    y: number,
    w: number,
    h: number,
    extra: Record<string, unknown> = {},
  ) =>
    add({
      name,
      type: "image",
      source,
      x: x * width,
      y: y * height,
      width: w * width,
      height: h * height,
      ...extra,
    });
  const text = shortThumbnailText(brief.thumbnailText || style.caption);
  const headline = (
    x: number,
    y: number,
    w: number,
    h: number,
    size = 0.095,
    fill = colors[1],
    extra: Record<string, unknown> = {},
  ) =>
    add({
      name: "Headline",
      type: "text",
      text,
      x: x * width,
      y: y * height,
      width: w * width,
      height: h * height,
      fontSize: Math.min(500, size * width),
      fontWeight: 800,
      fontFamily: "Barlow Condensed",
      lineHeight: 0.94,
      fill,
      ...extra,
    });
  const prop = brief.image || ELITE_ASSETS.object;
  const character = (
    x: number,
    y: number,
    w: number,
    h: number,
    excited = true,
    extra: Record<string, unknown> = {},
  ) =>
    img(
      brief.character
        ? "Gray Seller · " + (excited ? "empolgado" : "confiante")
        : "Produto principal",
      brief.character
        ? excited
          ? ELITE_ASSETS.excited
          : ELITE_ASSETS.confident
        : prop,
      x,
      y,
      w,
      h,
      {
        ...(brief.character && excited
          ? { crop: { x: 0, y: 0.1, width: 1, height: 0.9 } }
          : {}),
        ...extra,
      },
    );
  const studio = () =>
    img("Fundo · estúdio cinematográfico", ELITE_ASSETS.studio, 0, 0, 1, 1, {
      fit: "cover",
    });
  switch (id) {
    case "elite-extreme":
      rect("Luz · recorte diagonal", 0.47, -0.2, 0.4, 1.5, "#3b78ed", {
        rotation: 16,
      });
      if (brief.character) {
        img("Produto · escala dominante", prop, 0.02, 0.3, 0.53, 0.68, {
          effects: { shadow: 28 },
        });
        character(0.54, -0.04, 0.46, 1.12, true);
      } else
        img("Produto principal", prop, 0.4, 0.04, 0.6, 0.94, {
          effects: { shadow: 25 },
        });
      headline(
        0.055,
        0.065,
        brief.character ? 0.52 : 0.43,
        0.31,
        0.1,
        colors[1],
        { effects: { shadow: 12 } },
      );
      break;
    case "elite-cinema":
      studio();
      rect("Sombra · espaço do título", 0, 0, 0.55, 1, "#0b0d14", {
        gradient: "#0b0d1400",
      });
      character(
        0.51,
        0.015,
        0.51,
        1.02,
        false,
        brief.character
          ? {
              crop: { x: 0.3, y: 0, width: 0.7, height: 1 },
              effects: { shadow: 16 },
            }
          : {},
      );
      headline(0.065, 0.3, 0.49, 0.47, 0.105, colors[1], {
        fontFamily: "Space Grotesk Variable",
        fontWeight: 700,
        letterSpacing: -1,
      });
      break;
    case "elite-focus":
      add({
        name: "Sombra de contato",
        type: "shape",
        shape: "ellipse",
        x: width * 0.4,
        y: height * 0.83,
        width: width * 0.48,
        height: height * 0.06,
        fill: "#29223a22",
        effects: { blur: 20 },
      });
      img("Produto principal", prop, 0.34, 0.035, 0.63, 0.92);
      headline(0.065, 0.19, 0.35, 0.4, 0.105, colors[1], {
        fontFamily: "Space Grotesk Variable",
        letterSpacing: -2,
      });
      break;
    case "elite-mystery":
      rect("Luz · fundo de revelação", 0.35, 0, 0.65, 1, "#312341", {
        gradient: "#0d101b",
      });
      img("Produto · revelação parcial", prop, 0.47, 0.08, 0.53, 0.85, {
        effects: { brightness: 0.45, shadow: 20 },
      });
      if (brief.character)
        character(-0.055, 0.14, 0.55, 0.98, false, {
          flipX: true,
          crop: { x: 0.18, y: 0, width: 0.82, height: 1 },
        });
      rect("Mistério · ocultação editável", 0.72, 0.25, 0.24, 0.5, "#0a0b12", {
        rotation: 8,
      });
      headline(0.08, 0.065, 0.73, 0.25, 0.09, colors[1]);
      add({
        name: "Símbolo de mistério",
        type: "text",
        text: "?",
        fontFamily: "Space Grotesk Variable",
        fontWeight: 800,
        fontSize: Math.min(500, width * 0.2),
        fill: colors[2],
        x: width * 0.73,
        y: height * 0.27,
        width: width * 0.2,
        height: height * 0.48,
        align: "center",
      });
      break;
    case "elite-anime":
      add({
        name: "Luz · fundo suave",
        type: "shape",
        shape: "ellipse",
        x: width * -0.12,
        y: height * -0.23,
        width: width * 0.75,
        height: height * 1.55,
        fill: "#fff0d5",
      });
      character(-0.015, -0.04, 0.57, 1.12, true, { flipX: true });
      headline(0.565, 0.2, 0.39, 0.56, 0.115, colors[1], {
        fontFamily: "Space Grotesk Variable",
        fontWeight: 800,
        letterSpacing: -2,
      });
      break;
    case "elite-contrast":
      rect("Cenário · versão B", 0.5, 0, 0.5, 1, "#352555");
      img(
        brief.image ? "Produto · versão A" : "Gray Seller · confiante",
        brief.image ||
          (brief.character ? ELITE_ASSETS.confident : ELITE_ASSETS.object),
        -0.01,
        0.04,
        0.52,
        0.84,
        {
          ...(brief.character && !brief.image
            ? { crop: { x: 0.2, y: 0, width: 0.8, height: 1 } }
            : {}),
        },
      );
      img(
        brief.secondaryImage
          ? "Produto · versão B"
          : brief.character
            ? "Gray Seller · empolgado"
            : "Produto · outra vista",
        brief.secondaryImage || (brief.character ? ELITE_ASSETS.excited : prop),
        0.51,
        -0.025,
        0.49,
        0.98,
        {
          ...(!brief.secondaryImage && brief.character
            ? { crop: { x: 0, y: 0.1, width: 1, height: 0.9 } }
            : {}),
        },
      );
      rect("Respiro do título", 0, 0.78, 1, 0.22, colors[0]);
      headline(0.09, 0.81, 0.82, 0.16, 0.075, colors[1], { align: "center" });
      break;
    case "elite-scale":
      studio();
      img("Produto · escala ampliada", prop, 0.015, -0.05, 0.71, 0.96, {
        effects: { shadow: 22 },
      });
      rect("Sombra · leitura do título", 0.63, 0, 0.37, 0.47, "#0b0d14c0", {
        gradient: "#0b0d1400",
      });
      if (brief.character) character(0.77, 0.57, 0.22, 0.61, true);
      headline(0.63, 0.09, 0.34, 0.38, 0.095, colors[1]);
      break;
    case "elite-reveal":
      rect("Luz · plano vertical", 0.5, 0, 0.5, 1, "#e9eeeb");
      character(-0.08, 0.08, 0.57, 1.06, false, {
        ...(brief.character
          ? { crop: { x: 0.25, y: 0, width: 0.75, height: 1 }, flipX: true }
          : {}),
      });
      if (brief.character)
        img("Produto · detalhe em foco", prop, 0.6, 0.37, 0.37, 0.59, {
          effects: { shadow: 12 },
        });
      headline(0.46, 0.09, 0.48, 0.32, 0.095, colors[1]);
      break;
  }
  const scene: Scene = sceneSchema.parse({
    version: 1,
    width,
    height,
    background: colors[0],
    seed,
    style: id,
    layers,
  });
  fitTypography(scene);
  return {
    scene,
    title: text,
    asset: brief.character
      ? id === "elite-cinema" || id === "elite-mystery" || id === "elite-reveal"
        ? ELITE_ASSETS.confident
        : ELITE_ASSETS.excited
      : null,
    concept: `${style.name}: um foco dominante, texto curto e planos separados. Assets ilustrativos substituíveis; não representam prova de resultado.`,
  };
}
