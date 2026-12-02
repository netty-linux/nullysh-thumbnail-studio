import type { Scene } from "./scene";
export async function mapSceneImages(
  scene: Scene,
  mapper: (value: string) => Promise<string>,
): Promise<Scene> {
  const next = structuredClone(scene);
  for (const l of next.layers)
    if (l.type === "image") {
      l.source = await mapper(l.source);
      if (l.mask) l.mask = await mapper(l.mask);
    }
  return next;
}
