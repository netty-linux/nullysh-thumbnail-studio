import { contrast } from "./quality";
import { fitTypography } from "./typography";
import { ELITE_DIRECTIONS, isElite, createEliteScene } from "./eliteTemplates";
import { z } from "zod";
import { sceneSchema, makeLayer, type Layer, type Scene } from "../core/scene";
export const briefSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().max(4000).default(""),
  category: z.string().max(120).default("Produto digital"),
  audience: z.string().max(500).default("Criadores digitais"),
  benefit: z.string().max(180).default(""),
  included: z.array(z.string().max(180)).max(30).default([]),
  quantity: z.number().int().positive().max(100000).optional(),
  image: z.string().max(28_000_000).optional(),
  character: z.boolean().default(false),
  brand: z.string().max(80).default("Nullysh"),
  thumbnailText: z
    .string()
    .max(80)
    .refine(
      (v) => v.trim().split(/\s+/).filter(Boolean).length <= 4,
      "Use até quatro palavras no texto da thumbnail.",
    )
    .optional(),
  secondaryImage: z.string().max(28_000_000).optional(),
});
export type Brief = z.infer<typeof briefSchema>;
export const DIRECTIONS = [
  {
    id: "minimalist-premium",
    name: "Minimalist Premium",
    bg: "#f3f0e9",
    fg: "#18151f",
    accent: "#8258b8",
    layout: "negative",
  },
  {
    id: "viral-ugc",
    name: "Viral UGC",
    bg: "#fff9ef",
    fg: "#18121c",
    accent: "#eabc27",
    layout: "split",
  },
  {
    id: "alien-cyberpunk",
    name: "Alien Cyberpunk",
    bg: "#090413",
    fg: "#f4f1ff",
    accent: "#b74aff",
    layout: "orbit",
  },
  {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    bg: "#ece9e2",
    fg: "#161616",
    accent: "#e44535",
    layout: "asymmetric",
  },
  {
    id: "y2k-chrome",
    name: "Y2K Chrome",
    bg: "#16192b",
    fg: "#f5f2ff",
    accent: "#b898f0",
    layout: "center",
  },
  {
    id: "dark-luxury",
    name: "Dark Luxury",
    bg: "#11100e",
    fg: "#e9dfc5",
    accent: "#b49a63",
    layout: "luxury",
  },
  {
    id: "saas-product",
    name: "SaaS Product",
    bg: "#edf0fb",
    fg: "#142033",
    accent: "#526ce6",
    layout: "software",
  },
  {
    id: "product-3d",
    name: "3D Product Showcase",
    bg: "#e7e0ec",
    fg: "#281c38",
    accent: "#8a4bbe",
    layout: "showcase",
  },
  {
    id: "anime-editorial",
    name: "Anime Editorial",
    bg: "#12101c",
    fg: "#fcf9ff",
    accent: "#e279f0",
    layout: "portrait",
  },
  {
    id: "technical-protocol",
    name: "Technical Protocol",
    bg: "#0e1821",
    fg: "#e4f4ef",
    accent: "#7bdcb2",
    layout: "protocol",
  },
  {
    id: "clean-typography",
    name: "Clean Typography",
    bg: "#ebe4f4",
    fg: "#251434",
    accent: "#6723aa",
    layout: "type",
  },
  {
    id: "cinematic-product",
    name: "Cinematic Product",
    bg: "#090e15",
    fg: "#f2e7db",
    accent: "#dba875",
    layout: "cinema",
  },
  ...ELITE_DIRECTIONS,
] as const;
export type DirectionId = (typeof DIRECTIONS)[number]["id"];
export const STRATEGIES = [
  "benefit",
  "curiosity",
  "demo",
  "comparison",
  "discovery",
  "solution",
  "transformation",
  "quantity",
  "brand",
  "method",
  "evidence",
] as const;
export const locksSchema = z.object({
  title: z.boolean().default(false),
  character: z.boolean().default(false),
  product: z.boolean().default(false),
  palette: z.boolean().default(false),
  position: z.boolean().default(false),
  style: z.boolean().default(false),
});
export type Locks = z.infer<typeof locksSchema>;
export const creativeSpecSchema = z.object({
  headline: z.string().max(160),
  subheadline: z.string().max(250),
  concept: z.string().max(500),
  direction: z.enum(
    DIRECTIONS.map((d) => d.id) as [DirectionId, ...DirectionId[]],
  ),
  strategy: z.enum(STRATEGIES),
  palette: z.array(z.string()).min(3).max(8),
  character: z.object({
    asset: z.string().nullable(),
    pose: z.string(),
    expression: z.string(),
    available: z.boolean(),
  }),
  facts: z.array(z.string()),
  scene: sceneSchema,
});
export type CreativeSpec = z.infer<typeof creativeSpecSchema>;
function rng(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
export function headline(
  brief: Brief,
  strategy: (typeof STRATEGIES)[number],
  variant = 0,
) {
  const clean = brief.name.replace(/[!?]+/g, "").trim();
  if (strategy === "quantity" && brief.quantity)
    return `${brief.quantity} RECURSOS PARA CRIAR`;
  if (strategy === "benefit" && brief.benefit)
    return brief.benefit.slice(0, 100).toLocaleUpperCase("pt-BR");
  if (strategy === "demo") return `CONHEÇA ${clean}`.toLocaleUpperCase("pt-BR");
  if (strategy === "curiosity")
    return `EXPLORE ${clean}`.toLocaleUpperCase("pt-BR");
  if (strategy === "discovery")
    return `DESCUBRA ${clean}`.toLocaleUpperCase("pt-BR");
  if (strategy === "method") {
    const method = brief.included.find((v) =>
      /método|protocolo|processo/i.test(v),
    );
    if (method) return method.toLocaleUpperCase("pt-BR");
  }
  if (strategy === "comparison")
    return `VEJA O QUE INCLUI: ${clean}`.toLocaleUpperCase("pt-BR");
  if (strategy === "solution" && brief.benefit)
    return brief.benefit.toLocaleUpperCase("pt-BR");
  if (strategy === "transformation")
    return `DA IDEIA À PRÁTICA: ${clean}`.toLocaleUpperCase("pt-BR");
  if (strategy === "evidence" && brief.included.length)
    return `INCLUI ${brief.included[0]}`.toLocaleUpperCase("pt-BR");
  if (strategy === "evidence" && !brief.included.length)
    return clean.toLocaleUpperCase("pt-BR");
  return (
    variant % 3 === 1
      ? `CRIE COM ${clean}`
      : variant % 3 === 2
        ? `SEU PRÓXIMO PASSO: ${clean}`
        : clean
  ).toLocaleUpperCase("pt-BR");
}
export function createCreative(
  input: unknown,
  options: {
    direction?: DirectionId;
    seed?: number;
    width?: number;
    height?: number;
    strategy?: (typeof STRATEGIES)[number];
    palette?: string[];
  } = {},
): CreativeSpec {
  const b = briefSchema.parse(input),
    seed = options.seed ?? 1,
    random = rng(seed),
    style =
      DIRECTIONS.find((d) => d.id === options.direction) ??
      DIRECTIONS[Math.floor(random() * DIRECTIONS.length)],
    w = options.width ?? (isElite(style.id) ? 1920 : 1600),
    h = options.height ?? (isElite(style.id) ? 1080 : 1200);
  const palette = options.palette ?? [style.bg, style.fg, style.accent],
    bg = palette[0],
    fg = palette[1],
    accent = palette[2];
  if (isElite(style.id)) {
    const elite = createEliteScene(b, style.id, seed, w, h, palette);
    const character = elite.scene.layers.find(
      (l) =>
        b.character && l.type === "image" && l.name.startsWith("Gray Seller"),
    );
    const asset = character?.type === "image" ? character.source : null;
    return creativeSpecSchema.parse({
      headline: elite.title,
      subheadline: "",
      concept: elite.concept,
      direction: style.id,
      strategy: options.strategy ?? "curiosity",
      palette,
      character: {
        asset,
        pose: asset?.includes("excited")
          ? "Apontando para o assunto"
          : "Apresentando",
        expression: asset?.includes("excited") ? "Empolgado" : "Confiante",
        available: !!asset,
      },
      facts: b.included,
      scene: elite.scene,
    });
  }
  const strategy = options.strategy ?? "brand",
    title = headline(b, strategy, seed % 3).slice(0, 160),
    subtitle = b.benefit || b.description.slice(0, 130) || b.category;
  const layers: Layer[] = [];
  let seq = 0;
  const layer = (value: Record<string, unknown>) => {
    const l = makeLayer({
      id: `${seed}-${style.id}-${++seq}`,
      rotation: 0,
      ...value,
    });
    layers.push(l);
    return l;
  };
  const rect = (
    name: string,
    x: number,
    y: number,
    width: number,
    height: number,
    fill: string,
    radius = 0,
  ) =>
    layer({
      name,
      type: "shape",
      shape: "rect",
      x: x * w,
      y: y * h,
      width: width * w,
      height: height * h,
      fill,
      radius,
    });
  const text = (
    name: string,
    value: string,
    x: number,
    y: number,
    width: number,
    height: number,
    size: number,
    color = fg,
    extra: Record<string, unknown> = {},
  ) =>
    layer({
      name,
      type: "text",
      text: value,
      x: x * w,
      y: y * h,
      width: width * w,
      height: height * h,
      fontSize: size * w,
      fontFamily:
        style.layout === "protocol"
          ? "JetBrains Mono Variable"
          : style.layout === "split"
            ? "Barlow Condensed"
            : "Inter Variable",
      fill: color,
      ...extra,
    });
  const product = (
    x: number,
    y: number,
    width: number,
    height: number,
    extra: Record<string, unknown> = {},
  ) => {
    if (b.image)
      return layer({
        name: "Produto real",
        type: "image",
        source: b.image,
        x: x * w,
        y: y * h,
        width: width * w,
        height: height * h,
        ...extra,
      });
    const coverInk =
      contrast(accent, "#16121c") > contrast(accent, "#f4f1ff")
        ? "#16121c"
        : "#f4f1ff";
    rect("Mockup conceitual", x, y, width, height, accent, 14);
    text(
      "Capa conceitual",
      b.name,
      x + 0.025,
      y + 0.04,
      width - 0.05,
      height - 0.12,
      0.035,
      coverInk,
      { fontFamily: "Space Grotesk Variable" },
    );
    text(
      "Identificação do conceito",
      "MOCKUP CONCEITUAL",
      x + 0.025,
      y + height - 0.045,
      width - 0.05,
      0.04,
      0.011,
      coverInk,
    );
  };
  const character = (x: number, y: number, width: number, height: number) =>
    layer({
      name: "Gray Seller · apresentando",
      type: "image",
      source: "/assets/gray-seller-presenting.png",
      x: x * w,
      y: y * h,
      width: width * w,
      height: height * h,
      radius: 40,
      effects: { shadow: 25, glow: 15, strokeColor: accent },
    });
  const mark = () =>
    text("Marca", b.brand, 0.06, 0.045, 0.5, 0.04, 0.018, accent, {
      letterSpacing: 2,
      fontWeight: 600,
    });
  mark();
  switch (style.layout) {
    case "negative":
      text("Headline", title, 0.07, 0.23, 0.51, 0.36, 0.075, fg, {
        fontWeight: 500,
        lineHeight: 1.05,
      });
      text("Benefício", subtitle, 0.07, 0.68, 0.42, 0.14, 0.023, fg, {
        fontWeight: 400,
      });
      product(0.64, 0.38, 0.27, 0.42);
      rect("Décor · linha", 0.07, 0.17, 0.08, 0.004, accent);
      break;
    case "split":
      rect("Décor · bloco", 0, 0.15, 0.47, 0.85, accent);
      if (b.character) character(0.03, 0.22, 0.43, 0.65);
      else product(0.04, 0.24, 0.39, 0.62);
      text("Headline", title, 0.52, 0.2, 0.42, 0.42, 0.08, fg, {
        fontWeight: 800,
      });
      text("Benefício", subtitle, 0.52, 0.71, 0.39, 0.16, 0.027);
      break;
    case "orbit":
      layer({
        name: "Décor · grid",
        type: "shape",
        shape: "grid",
        x: w * 0.02,
        y: h * 0.12,
        width: w * 0.96,
        height: h * 0.84,
        fill: "#7c3aed33",
      });
      layer({
        name: "Décor · órbita",
        type: "shape",
        shape: "ellipse",
        x: w * 0.48,
        y: h * 0.15,
        width: w * 0.51,
        height: h * 0.7,
        fill: "#40196b",
        effects: { stroke: 5, strokeColor: accent, glow: 30 },
      });
      text("Headline", title, 0.06, 0.27, 0.49, 0.38, 0.082, fg, {
        fontFamily: "Space Grotesk Variable",
        effects: { shadow: 15 },
      });
      text("Benefício", subtitle, 0.06, 0.74, 0.42, 0.14, 0.023);
      if (b.character) character(0.55, 0.16, 0.4, 0.68);
      else product(0.58, 0.2, 0.32, 0.6);
      break;
    case "asymmetric":
      rect("Décor · faixa editorial", 0.025, 0.14, 0.014, 0.79, accent);
      text("Headline", title, 0.075, 0.18, 0.76, 0.38, 0.099, fg, {
        fontWeight: 800,
        lineHeight: 0.96,
      });
      product(0.66, 0.61, 0.25, 0.3);
      text("Benefício", subtitle, 0.08, 0.66, 0.44, 0.18, 0.025, fg, {
        fontWeight: 400,
      });
      text(
        "Categoria",
        b.category.toUpperCase(),
        0.08,
        0.91,
        0.6,
        0.04,
        0.014,
        accent,
        { letterSpacing: 3 },
      );
      break;
    case "center":
      text("Headline", title, 0.08, 0.13, 0.84, 0.24, 0.077, fg, {
        align: "center",
        curve: 0.18,
        gradient: "#a898c0",
        extrusion: 6,
        effects: { stroke: 2, strokeColor: "#161221" },
      });
      product(0.33, 0.42, 0.34, 0.43, {
        rotation: -5,
        effects: { shadow: 30 },
      });
      layer({
        name: "Décor · estrela",
        type: "shape",
        shape: "star",
        x: w * 0.76,
        y: h * 0.49,
        width: w * 0.12,
        height: h * 0.16,
        fill: accent,
        rotation: 18,
      });
      text("Benefício", subtitle, 0.1, 0.9, 0.8, 0.07, 0.021, fg, {
        align: "center",
      });
      break;
    case "luxury":
      rect("Décor · fio", 0.07, 0.13, 0.86, 0.002, accent);
      text("Headline", title, 0.1, 0.19, 0.8, 0.22, 0.061, fg, {
        fontFamily: "Space Grotesk Variable",
        fontWeight: 500,
        letterSpacing: 3,
        align: "center",
      });
      product(0.37, 0.47, 0.26, 0.37, { effects: { shadow: 40 } });
      text("Benefício", subtitle, 0.22, 0.9, 0.56, 0.07, 0.019, accent, {
        align: "center",
        fontWeight: 400,
      });
      break;
    case "software":
      text("Headline", title, 0.08, 0.14, 0.84, 0.2, 0.065, fg, {
        align: "center",
      });
      rect("Janela de apresentação", 0.14, 0.39, 0.72, 0.44, "#fff", 16);
      rect("Barra do navegador", 0.14, 0.39, 0.72, 0.045, accent, 10);
      product(0.18, 0.47, 0.64, 0.31);
      text("Benefício", subtitle, 0.14, 0.88, 0.72, 0.09, 0.022, fg, {
        align: "center",
      });
      break;
    case "showcase":
      rect("Décor · plataforma", 0.19, 0.82, 0.62, 0.045, "#c1b4d0", 20);
      product(0.44, 0.19, 0.33, 0.6, { skew: -0.17, effects: { shadow: 45 } });
      rect("Lombada do mockup", 0.405, 0.21, 0.045, 0.57, accent);
      text("Headline", title, 0.06, 0.18, 0.34, 0.44, 0.065, fg, {
        fontFamily: "Space Grotesk Variable",
      });
      text("Benefício", subtitle, 0.06, 0.7, 0.3, 0.14, 0.021);
      break;
    case "portrait":
      if (b.character) character(0.03, 0.15, 0.52, 0.79);
      else product(0.06, 0.18, 0.43, 0.72);
      rect("Décor · linha", 0.58, 0.17, 0.005, 0.7, accent);
      text("Headline", title, 0.63, 0.24, 0.32, 0.42, 0.063, fg, {
        italic: true,
        fontFamily: "Space Grotesk Variable",
      });
      text("Benefício", subtitle, 0.63, 0.73, 0.3, 0.16, 0.02, accent);
      break;
    case "protocol":
      layer({
        name: "Décor · retícula",
        type: "shape",
        shape: "grid",
        x: 0,
        y: h * 0.1,
        width: w,
        height: h * 0.9,
        fill: "#7bdcb211",
      });
      text(
        "Categoria",
        b.category.toUpperCase(),
        0.07,
        0.15,
        0.75,
        0.06,
        0.018,
        accent,
        { letterSpacing: 3 },
      );
      text("Headline", title, 0.07, 0.29, 0.54, 0.32, 0.062, fg, {
        fontWeight: 600,
      });
      text("Benefício", subtitle, 0.07, 0.76, 0.49, 0.16, 0.021);
      product(0.68, 0.27, 0.24, 0.48);
      rect("Décor · separador", 0.07, 0.66, 0.5, 0.002, accent);
      break;
    case "type":
      text("Headline", title, 0.065, 0.19, 0.87, 0.54, 0.12, fg, {
        fontWeight: 800,
        lineHeight: 0.94,
      });
      rect("Décor · sublinhado", 0.07, 0.8, 0.2, 0.015, accent);
      text("Benefício", subtitle, 0.4, 0.81, 0.51, 0.13, 0.023, fg, {
        fontWeight: 400,
      });
      break;
    case "cinema":
      if (b.image)
        layer({
          name: "Décor · fundo real",
          type: "image",
          source: b.image,
          x: 0,
          y: 0,
          width: w,
          height: h,
          fit: "cover",
          opacity: 0.2,
          effects: { blur: 20, vignette: 0.9 },
        });
      product(0.58, 0.12, 0.31, 0.59, { effects: { shadow: 45 } });
      text("Headline", title, 0.07, 0.54, 0.66, 0.3, 0.079, fg, {
        fontFamily: "Space Grotesk Variable",
        effects: { shadow: 18 },
      });
      text("Benefício", subtitle, 0.07, 0.9, 0.8, 0.06, 0.019, accent);
      break;
  }
  const scene = sceneSchema.parse({
    version: 1,
    width: w,
    height: h,
    background: bg,
    seed,
    style: style.id,
    layers,
  });
  fitTypography(scene);
  return creativeSpecSchema.parse({
    headline: title,
    subheadline: subtitle,
    concept: `${style.name}: ${style.layout}; um foco principal e conteúdo do briefing.`,
    direction: style.id,
    strategy,
    palette,
    character: {
      asset: b.character ? "/assets/gray-seller-presenting.png" : null,
      pose: "Apresentando com a mão",
      expression: "Confiante",
      available: b.character,
    },
    facts: b.included,
    scene,
  });
}
export function generateVariations(
  input: unknown,
  count: number,
  seed = 1,
  locks: Partial<Locks> = {},
  base?: Scene,
  collection: "all" | "elite" | "studio" = "all",
) {
  const brief = briefSchema.parse(input);
  if (!Number.isInteger(count) || count < 1 || count > 24)
    throw Error("Gere entre 1 e 24 variações por execução.");
  if (locks.style && base && !DIRECTIONS.some((d) => d.id === base.style))
    throw Error("Para travar o estilo, escolha primeiro uma direção do motor.");
  const pool = DIRECTIONS.filter(
    (d) =>
      collection === "all" ||
      (collection === "elite" ? isElite(d.id) : !isElite(d.id)),
  );
  const start = Math.abs(seed) % pool.length;
  return Array.from({ length: count }, (_, i) => {
    const direction =
      locks.style && base
        ? (base.style as DirectionId)
        : pool[(start + i) % pool.length].id;
    const spec = createCreative(brief, {
      direction,
      seed: seed + i,
      width: collection === "elite" ? 1920 : base?.width,
      height: collection === "elite" ? 1080 : base?.height,
      strategy: STRATEGIES[i % STRATEGIES.length],
      palette:
        locks.palette && base
          ? [
              base.background,
              base.layers.find(
                (l) => l.type === "text" && l.name === "Headline",
              )?.type === "text"
                ? (
                    base.layers.find(
                      (l) => l.type === "text" && l.name === "Headline",
                    ) as Extract<Layer, { type: "text" }>
                  ).fill
                : "#f4f1ff",
              DIRECTIONS.find((d) => d.id === base.style)?.accent ?? "#7c3aed",
            ]
          : undefined,
    });
    if (base) {
      for (const layer of spec.scene.layers) {
        const old = base.layers.find((l) => l.name === layer.name);
        if (!old) continue;
        if (
          locks.title &&
          layer.type === "text" &&
          old.type === "text" &&
          layer.name === "Headline"
        )
          layer.text = old.text;
        if (locks.position) {
          layer.x = old.x;
          layer.y = old.y;
          layer.width = old.width;
          layer.height = old.height;
        }
        if (
          (locks.product && layer.name.includes("Produto")) ||
          (locks.character && layer.name.includes("Gray Seller"))
        )
          Object.assign(layer, old);
      }
    }
    return creativeSpecSchema.parse(spec);
  });
}
