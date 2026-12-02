import type { Scene } from "./scene";
const loading = new Map<string, Promise<void>>();
export async function ensureSceneFonts(scene: Scene) {
  for (const f of scene.fonts) {
    const key = f.family + "|" + f.source;
    let promise = loading.get(key);
    if (!promise) {
      promise = (async () => {
        const face = new FontFace(
          f.family,
          await (await fetch(f.source)).arrayBuffer(),
        );
        await face.load();
        document.fonts.add(face);
      })();
      loading.set(key, promise);
      promise.catch(() => loading.delete(key));
    }
    await promise;
  }
  const requests = [
    ...new Set(
      scene.layers
        .filter((l) => l.type === "text")
        .map((l) =>
          l.type === "text" ? `${l.fontWeight} 24px "${l.fontFamily}"` : "",
        ),
    ),
  ];
  await Promise.all(requests.map((font) => document.fonts.load(font)));
  await document.fonts.ready;
}
