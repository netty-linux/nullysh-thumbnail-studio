import type { Layer, Scene } from "../core/scene";
export function LayerInspector({
  layer,
  scene,
  onPatch,
  onCanvas,
  onMask,
  onAutoMask,
}: {
  layer?: Layer;
  scene: Scene;
  onPatch: (patch: Partial<Layer>) => void;
  onCanvas: (patch: Partial<Scene>) => void;
  onMask: () => void;
  onAutoMask: () => void;
}) {
  const number = (
    label: string,
    value: number,
    change: (v: number) => void,
    min = -8192,
    max = 8192,
    step = 1,
  ) => (
    <label>
      {label}
      <input
        type="number"
        value={Math.round(value * 100) / 100}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          if (e.target.value !== "")
            change(Math.max(min, Math.min(max, Number(e.target.value))));
        }}
      />
    </label>
  );
  if (!layer)
    return (
      <aside className="layer-inspector">
        <h3>Documento</h3>
        <p>Selecione um objeto no canvas ou na lista de camadas.</p>
        {number(
          "Largura",
          scene.width,
          (v) => onCanvas({ width: v }),
          200,
          8192,
        )}
        {number(
          "Altura",
          scene.height,
          (v) => onCanvas({ height: v }),
          200,
          8192,
        )}
        <label>
          Fundo
          <input
            type="color"
            value={scene.background}
            onChange={(e) => onCanvas({ background: e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={scene.transparent}
            onChange={(e) => onCanvas({ transparent: e.target.checked })}
          />
          Transparente
        </label>
      </aside>
    );
  return (
    <aside className="layer-inspector">
      <h3>{layer.name}</h3>
      <label>
        Nome
        <input
          value={layer.name}
          maxLength={120}
          onChange={(e) => onPatch({ name: e.target.value })}
        />
      </label>
      <div className="layer-fields">
        {number("X", layer.x, (v) => onPatch({ x: v }))}
        {number("Y", layer.y, (v) => onPatch({ y: v }))}
        {number("Largura", layer.width, (v) => onPatch({ width: v }), 20)}
        {number("Altura", layer.height, (v) => onPatch({ height: v }), 20)}
        {number(
          "Rotação",
          layer.rotation,
          (v) => onPatch({ rotation: v }),
          -360,
          360,
        )}
        {number(
          "Opacidade",
          layer.opacity,
          (v) => onPatch({ opacity: v }),
          0,
          1,
          0.05,
        )}
      </div>
      <label>
        Mesclagem
        <select
          value={layer.blend}
          onChange={(e) => onPatch({ blend: e.target.value as Layer["blend"] })}
        >
          {[
            "source-over",
            "multiply",
            "screen",
            "overlay",
            "darken",
            "lighten",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {layer.type === "text" && (
        <>
          <label>
            Texto
            <textarea
              value={layer.text}
              maxLength={2000}
              onChange={(e) =>
                onPatch({ text: e.target.value } as Partial<Layer>)
              }
            />
          </label>
          <label>
            Fonte
            <select
              value={layer.fontFamily}
              onChange={(e) =>
                onPatch({ fontFamily: e.target.value } as Partial<Layer>)
              }
            >
              {[
                "Inter Variable",
                "Barlow Condensed",
                "Space Grotesk Variable",
                "JetBrains Mono Variable",
                "Fredoka",
                "Plus Jakarta Sans",
                ...scene.fonts.map((f) => f.family),
              ].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          {number(
            "Tamanho",
            layer.fontSize,
            (v) => onPatch({ fontSize: v } as Partial<Layer>),
            10,
            500,
          )}
          {number(
            "Peso",
            layer.fontWeight,
            (v) => onPatch({ fontWeight: v } as Partial<Layer>),
            100,
            900,
            100,
          )}
          {number(
            "Entrelinhas",
            layer.lineHeight,
            (v) => onPatch({ lineHeight: v } as Partial<Layer>),
            0.7,
            2,
            0.05,
          )}
          {number(
            "Espaçamento",
            layer.letterSpacing,
            (v) => onPatch({ letterSpacing: v } as Partial<Layer>),
            -5,
            30,
            0.5,
          )}
          <label>
            Alinhamento
            <select
              value={layer.align}
              onChange={(e) =>
                onPatch({ align: e.target.value } as Partial<Layer>)
              }
            >
              {["left", "center", "right"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={layer.italic}
              onChange={(e) =>
                onPatch({ italic: e.target.checked } as Partial<Layer>)
              }
            />
            Itálico
          </label>
          {number(
            "Curvatura",
            layer.curve,
            (v) => onPatch({ curve: v } as Partial<Layer>),
            -1,
            1,
            0.05,
          )}
          {number(
            "Extrusão 3D",
            layer.extrusion,
            (v) => onPatch({ extrusion: v } as Partial<Layer>),
            0,
            15,
          )}
        </>
      )}
      {(layer.type === "text" || layer.type === "shape") && (
        <>
          <label>
            Cor
            <input
              type="color"
              value={layer.fill}
              onChange={(e) =>
                onPatch({ fill: e.target.value } as Partial<Layer>)
              }
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!layer.gradient}
              onChange={(e) =>
                onPatch({
                  gradient: e.target.checked ? "#a855f7" : null,
                } as Partial<Layer>)
              }
            />
            Gradiente / chrome
          </label>
          {layer.gradient && (
            <input
              aria-label="Segunda cor do gradiente"
              type="color"
              value={layer.gradient}
              onChange={(e) =>
                onPatch({ gradient: e.target.value } as Partial<Layer>)
              }
            />
          )}
        </>
      )}
      {layer.type === "shape" && (
        <label>
          Forma
          <select
            value={layer.shape}
            onChange={(e) =>
              onPatch({ shape: e.target.value } as Partial<Layer>)
            }
          >
            {[
              "rect",
              "ellipse",
              "line",
              "triangle",
              "star",
              "grid",
              "arrow",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      )}
      {layer.type === "image" && (
        <>
          <label>
            Enquadramento
            <select
              value={layer.fit}
              onChange={(e) =>
                onPatch({ fit: e.target.value } as Partial<Layer>)
              }
            >
              <option value="contain">Imagem inteira</option>
              <option value="cover">Preencher</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={layer.flipX}
              onChange={(e) =>
                onPatch({ flipX: e.target.checked } as Partial<Layer>)
              }
            />
            Espelhar
          </label>
          {number(
            "Cantos",
            layer.radius,
            (v) => onPatch({ radius: v } as Partial<Layer>),
            0,
            1000,
          )}
          {number(
            "Suavizar máscara",
            layer.feather,
            (v) => onPatch({ feather: v } as Partial<Layer>),
            0,
            30,
          )}
          {layer.analysis && (
            <>
              <p>{layer.analysis.recommendation}</p>
              <p>
                Objetos:{" "}
                {layer.analysis.subjects.join(", ") ||
                  "Nenhuma categoria confiável; assunto localizado pela máscara."}
              </p>
              <button
                onClick={() =>
                  onPatch({ crop: layer.analysis!.bounds } as Partial<Layer>)
                }
              >
                Enquadrar assunto detectado
              </button>
            </>
          )}
          {layer.crop && (
            <button onClick={() => onPatch({ crop: null } as Partial<Layer>)}>
              Restaurar enquadramento inteiro
            </button>
          )}
          <button onClick={onAutoMask}>Remover fundo automaticamente</button>
          <button onClick={onMask}>Refinar máscara com pincel</button>
          {layer.mask && (
            <button onClick={() => onPatch({ mask: null } as Partial<Layer>)}>
              Restaurar fundo original
            </button>
          )}
        </>
      )}
      <details>
        <summary>Efeitos editáveis</summary>
        <label>
          Cor do efeito
          <input
            type="color"
            value={layer.effects.strokeColor}
            onChange={(e) =>
              onPatch({
                effects: { ...layer.effects, strokeColor: e.target.value },
              })
            }
          />
        </label>
        {(
          [
            ["shadow", "Sombra", 100],
            ["innerShadow", "Sombra interna", 30],
            ["glow", "Glow / rim light", 100],
            ["stroke", "Contorno", 30],
            ["blur", "Blur", 40],
            ["noise", "Grain / ruído", 0.3],
            ["vignette", "Vinheta", 1],
            ["chromatic", "Aberração cromática", 12],
            ["motionBlur", "Motion blur", 24],
            ["brightness", "Exposição", 2],
            ["contrast", "Contraste", 2],
            ["saturation", "Saturação", 2],
          ] as const
        ).map(([key, label, max]) => (
          <div key={key}>
            {number(
              label,
              layer.effects[key],
              (v) => onPatch({ effects: { ...layer.effects, [key]: v } }),
              ["brightness", "contrast"].includes(key) ? 0.2 : 0,
              max,
              max <= 2 ? 0.05 : 1,
            )}
          </div>
        ))}
        <label>
          <input
            type="checkbox"
            checked={layer.effects.duotone}
            onChange={(e) =>
              onPatch({
                effects: { ...layer.effects, duotone: e.target.checked },
              })
            }
          />
          Duotone
        </label>
        {number(
          "Inclinação / perspectiva",
          layer.skew,
          (v) => onPatch({ skew: v }),
          -0.7,
          0.7,
          0.05,
        )}
      </details>
    </aside>
  );
}
