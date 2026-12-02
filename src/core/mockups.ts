import { makeLayer, type Layer } from "./scene";
export const MOCKUP_KINDS = [
  "book",
  "box",
  "laptop",
  "tablet",
  "phone",
  "browser",
  "stack",
  "course",
  "prompt-pack",
  "bundle",
] as const;
export type MockupKind = (typeof MOCKUP_KINDS)[number];
export function makeMockup(
  source: string,
  kind: MockupKind,
  canvasWidth = 1600,
  canvasHeight = 1200,
) {
  const layers: Layer[] = [],
    groupId = crypto.randomUUID(),
    x = canvasWidth * 0.5,
    y = canvasHeight * 0.15,
    w = canvasWidth * 0.42,
    h = canvasHeight * 0.68;
  const common = { groupId };
  const shape = (
    name: string,
    px: number,
    py: number,
    pw: number,
    ph: number,
    fill: string,
    radius = 16,
  ) =>
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        type: "shape",
        shape: "rect",
        name,
        x: x + px * w,
        y: y + py * h,
        width: pw * w,
        height: ph * h,
        fill,
        radius,
        ...common,
      }),
    );
  const image = (
    name: string,
    px: number,
    py: number,
    pw: number,
    ph: number,
    extra: Record<string, unknown> = {},
  ) =>
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        type: "image",
        name,
        source,
        x: x + px * w,
        y: y + py * h,
        width: pw * w,
        height: ph * h,
        fit: "contain",
        ...common,
        ...extra,
      }),
    );
  const label = (text: string, px: number, py: number) =>
    layers.push(
      makeLayer({
        id: crypto.randomUUID(),
        type: "text",
        name: "Legenda do mockup",
        text,
        x: x + px * w,
        y: y + py * h,
        width: w * 0.85,
        height: h * 0.1,
        fontSize: Math.max(14, w * 0.025),
        fill: "#b4adbf",
        ...common,
      }),
    );
  if (kind === "laptop") {
    shape("Tela do notebook", 0, 0.08, 1, 0.64, "#17151d", 20);
    image("Conteúdo real · notebook", 0.025, 0.105, 0.95, 0.59);
    shape("Base do notebook", -0.06, 0.72, 1.12, 0.035, "#a7a1b1", 5);
    shape("Trackpad", 0.4, 0.72, 0.2, 0.01, "#4b4557", 3);
  } else if (kind === "tablet" || kind === "phone") {
    const width = kind === "phone" ? 0.57 : 0.85;
    shape("Moldura do dispositivo", 0.15, 0, width, 1, "#16131b", 38);
    image("Conteúdo real · dispositivo", 0.17, 0.035, width - 0.04, 0.93, {
      radius: 25,
    });
    shape("Câmera", 0.15 + width / 2 - 0.025, 0.01, 0.05, 0.008, "#534760", 8);
  } else if (kind === "browser" || kind === "course") {
    shape("Janela de apresentação", 0, 0.1, 1, 0.72, "#f6f1fc", 16);
    shape("Barra da janela", 0, 0.1, 1, 0.045, "#2a2038", 12);
    image("Conteúdo real · interface", 0.02, 0.17, 0.96, 0.62);
    if (kind === "course") label("PRÉVIA DO CONTEÚDO", 0.05, 0.88);
  } else if (kind === "stack" || kind === "bundle") {
    for (let i = 2; i >= 0; i--) {
      shape("Borda da pilha", i * 0.035, i * 0.04, 0.76, 0.84, "#40364e", 10);
      image(
        `Conteúdo real · cópia visual ${i + 1}`,
        i * 0.035 + 0.01,
        i * 0.04 + 0.01,
        0.74,
        0.82,
        { rotation: i * 3 },
      );
    }
    label("MESMO ARQUIVO EM MÚLTIPLAS VISTAS", 0, 0.97);
  } else {
    shape("Lombada do produto", -0.045, 0.025, 0.055, 0.91, "#4a2a68", 3);
    shape(
      "Capa do produto",
      0,
      0,
      0.8,
      0.95,
      kind === "box" ? "#30213e" : "#20182b",
      12,
    );
    image("Conteúdo real · capa", 0.01, 0.01, 0.78, 0.93, {
      skew: kind === "book" ? -0.08 : 0,
      effects: { shadow: 20 },
    });
    if (kind === "prompt-pack") label("PRÉVIA DO PACK", 0, 0.98);
  }
  const bounds = {
    x: Math.min(...layers.map((l) => l.x)),
    y: Math.min(...layers.map((l) => l.y)),
    width: 0,
    height: 0,
  };
  bounds.width = Math.max(...layers.map((l) => l.x + l.width)) - bounds.x;
  bounds.height = Math.max(...layers.map((l) => l.y + l.height)) - bounds.y;
  return [
    makeLayer({
      id: groupId,
      name: "Mockup · " + kind,
      type: "group",
      ...bounds,
    }),
    ...layers,
  ];
}
