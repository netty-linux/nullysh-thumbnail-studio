import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ThumbnailConfig } from "../types/thumbnail";
import { generatePreviewSnapshot } from "../utils/canvasRenderer";
import { setting } from "./settings";
export function TemplateCard({
  label,
  config,
  onClick,
}: {
  label: string;
  config: ThumbnailConfig;
  onClick: () => void;
}) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void generatePreviewSnapshot(config).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [label]);
  return (
    <button className="cs-template-card" onClick={onClick}>
      {src ? (
        <img src={src} alt={"Template " + label} />
      ) : (
        <div className="cs-skeleton">Preparando…</div>
      )}
      <strong>
        {label}
        <ArrowUpRight size={15} />
      </strong>
      <span>
        {config.scene?.style.startsWith("elite-")
          ? "YouTube 16:9 · 4K em 2×"
          : config.character === "gray-seller"
            ? "Com personagem oficial"
            : "Composição editável"}
      </span>
    </button>
  );
}
export function BrandKit({
  notify,
  fail,
}: {
  notify: (s: string) => void;
  fail: (s: string) => void;
}) {
  const [brand, setBrand] = useState(() =>
    setting("nullysh-cs-brand", {
      name: "Nullysh",
      slogan: "Tecnologia de outro mundo.",
      colors: ["#09070E", "#7C3AED", "#A855F7", "#D946EF", "#F4F1FF"],
    }),
  );
  return (
    <div className="cs-brand-kit">
      <span className="cs-eyebrow">BRAND KIT · LOCAL</span>
      <h2>Identidade {brand.name}</h2>
      <label>
        Nome da marca
        <input
          value={brand.name}
          maxLength={80}
          onChange={(e) => setBrand({ ...brand, name: e.target.value })}
        />
      </label>
      <label>
        Slogan
        <input
          value={brand.slogan}
          maxLength={160}
          onChange={(e) => setBrand({ ...brand, slogan: e.target.value })}
        />
      </label>
      <div className="cs-colors">
        {brand.colors.map((color, i) => (
          <label key={i}>
            <input
              aria-label={"Cor da marca " + (i + 1)}
              type="color"
              value={color}
              onChange={(e) =>
                setBrand({
                  ...brand,
                  colors: brand.colors.map((v, j) =>
                    j === i ? e.target.value : v,
                  ),
                })
              }
            />
            <code>{color}</code>
          </label>
        ))}
      </div>
      <button
        className="cs-primary"
        onClick={() => {
          try {
            localStorage.setItem("nullysh-cs-brand", JSON.stringify(brand));
            notify("Brand Kit salvo neste navegador.");
          } catch {
            fail("Não foi possível salvar o Brand Kit.");
          }
        }}
      >
        Salvar Brand Kit
      </button>
      <p>
        Cadastro de referência. O vínculo automático com as composições será
        implementado no motor de cores.
      </p>
    </div>
  );
}
