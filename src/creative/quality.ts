import type { Scene } from "../core/scene";
export type QualityIssue = {
  code: string;
  layer?: string;
  message: string;
  severity: "warning" | "error";
};
function rgb(hex: string) {
  const h = hex.replace("#", "");
  return h.length === 3
    ? h.split("").map((c) => parseInt(c + c, 16))
    : [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function contrast(a: string, b: string) {
  const luminance = (s: string) =>
    rgb(s)
      .map((v) => v / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function inspectScene(scene: Scene): QualityIssue[] {
  const issues: QualityIssue[] = [];
  for (const l of scene.layers.filter((l) => l.visible && l.type !== "group")) {
    const add = (
      code: string,
      message: string,
      severity: "warning" | "error" = "warning",
    ) =>
      issues.push({
        code,
        layer: l.id,
        message: `${l.name}: ${message}`,
        severity,
      });
    if (l.type === "text") {
      if (
        l.x < 0 ||
        l.y < 0 ||
        l.x + l.width > scene.width ||
        l.y + l.height > scene.height
      )
        add("bounds", "texto ultrapassa a prancheta.", "error");
      if ((l.fontSize / scene.width) * 320 < 10)
        add("small", "texto ficará menor que 10 px numa vitrine de 320 px.");
      if (contrast(l.fill, scene.background) < 3)
        add(
          "contrast",
          "contraste com o fundo-base abaixo de 3:1; confira também as imagens atrás.",
        );
      const estimatedLines = l.text
        .split("\n")
        .reduce(
          (n, p) =>
            n +
            Math.max(1, Math.ceil((p.length * l.fontSize * 0.52) / l.width)),
          0,
        );
      if (estimatedLines * l.fontSize * l.lineHeight > l.height)
        add(
          "overflow",
          "o texto pode exceder a caixa. Reduza a fonte ou amplie a caixa.",
        );
    }
  }
  const visible = scene.layers.filter((l) => l.visible && l.type !== "group");
  for (const text of visible.filter((l) => l.type === "text"))
    for (const image of visible.filter(
      (l) =>
        l.type === "image" && l.opacity > 0.5 && !l.name.startsWith("Décor"),
    )) {
      const area =
        Math.max(
          0,
          Math.min(text.x + text.width, image.x + image.width) -
            Math.max(text.x, image.x),
        ) *
        Math.max(
          0,
          Math.min(text.y + text.height, image.y + image.height) -
            Math.max(text.y, image.y),
        );
      if (area > text.width * text.height * 0.2)
        issues.push({
          code: "collision",
          layer: text.id,
          message: `${text.name}: caixa de texto sobrepõe ${image.name}; confira a leitura e o recorte.`,
          severity: "warning",
        });
    }
  if (scene.layers.filter((l) => l.visible && l.type === "text").length > 8)
    issues.push({
      code: "density",
      message:
        "Há mais de oito blocos de texto. Confira a leitura em tamanho pequeno.",
      severity: "warning",
    });
  return issues;
}
export function structuralSimilarity(a: Scene, b: Scene) {
  const signature = (s: Scene) =>
    s.layers
      .filter((l) => l.type === "image" || l.type === "text")
      .map((l) =>
        [
          l.type,
          Math.round((l.x / s.width) * 5),
          Math.round((l.y / s.height) * 5),
          Math.round((l.width / s.width) * 5),
        ].join(":"),
      );
  const x = signature(a),
    y = new Set(signature(b));
  return x.length
    ? x.filter((v) => y.has(v)).length / Math.max(x.length, y.size)
    : 0;
}
export function paletteFromPixels(data: Uint8ClampedArray) {
  const counts = new Map<string, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const k = [0, 1, 2]
      .map((c) => Math.round(data[i + c] / 51) * 51)
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("");
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([c]) => "#" + c);
}
export function colorHarmony(
  hex: string,
  mode: "complementary" | "analogous" | "monochrome",
) {
  const [r, g, b] = rgb(hex).map((v) => v / 255),
    max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h =
    d === 0
      ? 270
      : max === r
        ? 60 * (((g - b) / d) % 6)
        : max === g
          ? 60 * ((b - r) / d + 2)
          : 60 * ((r - g) / d + 4);
  h = (h + 360) % 360;
  const convert = (angle: number, l: number) => {
    const s = 0.65,
      a = s * Math.min(l, 1 - l),
      f = (n: number) => {
        const k = (n + angle / 30) % 12;
        return Math.round(
          255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))),
        )
          .toString(16)
          .padStart(2, "0");
      };
    return "#" + f(0) + f(8) + f(4);
  };
  return mode === "complementary"
    ? [convert(h, 0.09), convert(h, 0.96), convert((h + 180) % 360, 0.62)]
    : mode === "analogous"
      ? [
          convert((h + 330) % 360, 0.1),
          convert(h, 0.96),
          convert((h + 30) % 360, 0.6),
        ]
      : [convert(h, 0.09), convert(h, 0.95), convert(h, 0.6)];
}
