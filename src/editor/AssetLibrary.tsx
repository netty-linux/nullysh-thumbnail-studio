import { useState } from "react";
import { StudioDialog } from "../studio/StudioDialog";
import { makeLayer, type Layer } from "../core/scene";
import {
  CHARACTER_ASSETS as assets,
  CHARACTER_POSES,
  CHARACTER_EXPRESSIONS,
} from "../core/characters";
export function AssetLibrary({
  onInsert,
  onClose,
}: {
  onInsert: (layer: Layer) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(""),
    [favorites, setFavorites] = useState<string[]>(() => {
      try {
        return JSON.parse(
          localStorage.getItem("nullysh.asset-favorites") || "[]",
        );
      } catch {
        return [];
      }
    });
  return (
    <StudioDialog title="Biblioteca de assets" onClose={onClose}>
      <input
        aria-label="Pesquisar assets"
        placeholder="Pesquisar personagem, transparente, grid…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p>
        Identidade preservada a partir da referência. {assets.length} artes
        disponíveis; as demais poses e expressões são categorias para expansão.
      </p>
      <div className="creative-grid">
        {assets
          .filter((a) =>
            (a.name + " " + a.tags).toLowerCase().includes(query.toLowerCase()),
          )
          .map((a) => (
            <article key={a.id}>
              <img
                src={a.source}
                alt={a.name}
                style={{ width: "100%", height: 180, objectFit: "contain" }}
              />
              <h3>{a.name}</h3>
              <small>
                {a.transparent
                  ? "Transparência real"
                  : "Retrato com fundo e marca"}
              </small>
              <button
                onClick={() => {
                  onInsert(
                    makeLayer({
                      id: crypto.randomUUID(),
                      name: a.name,
                      type: "image",
                      source: a.source,
                      x: 100,
                      y: 100,
                      width: 600,
                      height: 600,
                      effects: { shadow: 18 },
                    }),
                  );
                  onClose();
                }}
              >
                Inserir
              </button>
              <button
                aria-pressed={favorites.includes(a.id)}
                onClick={() => {
                  const v = favorites.includes(a.id)
                    ? favorites.filter((id) => id !== a.id)
                    : [...favorites, a.id];
                  setFavorites(v);
                  localStorage.setItem(
                    "nullysh.asset-favorites",
                    JSON.stringify(v),
                  );
                }}
              >
                ☆
              </button>
            </article>
          ))}
      </div>
      <h3>Elementos vetoriais editáveis</h3>
      <div className="scene-toolbar">
        {(
          [
            "rect",
            "ellipse",
            "triangle",
            "star",
            "grid",
            "arrow",
            "line",
          ] as const
        )
          .filter((s) => s.includes(query.toLowerCase()) || !query)
          .map((shape) => (
            <button
              key={shape}
              onClick={() => {
                onInsert(
                  makeLayer({
                    id: crypto.randomUUID(),
                    name: shape,
                    type: "shape",
                    shape,
                    x: 100,
                    y: 100,
                    width: 300,
                    height: 300,
                    fill: "#a855f7",
                  }),
                );
                onClose();
              }}
            >
              {shape}
            </button>
          ))}
      </div>
      <details>
        <summary>Taxonomia preparada · disponibilidade real</summary>
        <p>30 poses: {CHARACTER_POSES.join(" · ")}</p>
        <p>20 expressões: {CHARACTER_EXPRESSIONS.join(" · ")}</p>
        <p>
          Gerar poses adicionais depende de um provedor configurado. Categorias
          sem arquivo não são apresentadas como artes prontas.
        </p>
      </details>
    </StudioDialog>
  );
}
