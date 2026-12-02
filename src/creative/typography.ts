import type { Scene, TextLayer } from "../core/scene";
// Conservative initial fit. Final line wrapping uses actual font metrics in the shared renderer.
export function fitTypography(scene: Scene) {
  for (const layer of scene.layers) {
    if (layer.type !== "text") continue;
    const l = layer as TextLayer;
    const width = (s: string) =>
      s.length * l.fontSize * 0.64 +
      Math.max(0, s.length - 1) * l.letterSpacing;
    for (let attempt = 0; attempt < 80; attempt++) {
      let lines = 0,
        overflow = false;
      for (const paragraph of l.text.split("\n")) {
        let current = "";
        lines++;
        for (const word of paragraph.split(/\s+/)) {
          if (width(word) > l.width) overflow = true;
          if (current && width(current + " " + word) > l.width) {
            lines++;
            current = word;
          } else current = current ? current + " " + word : word;
        }
      }
      if (!overflow && lines * l.fontSize * l.lineHeight <= l.height) break;
      if (l.fontSize <= 14) break;
      l.fontSize = Math.max(14, Math.floor(l.fontSize * 0.96));
    }
  }
  return scene;
}
