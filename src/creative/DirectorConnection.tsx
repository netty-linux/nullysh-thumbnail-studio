import { useState, useRef } from "react";
import { createCreative, type DirectionId } from "./engine";
import type { Scene } from "../core/scene";
export function DirectorConnection({
  name,
  onApply,
}: {
  name: string;
  onApply: (scene: Scene) => void;
}) {
  const [token, setToken] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    controller = useRef<AbortController | null>(null);
  async function request(generate: boolean) {
    controller.current?.abort();
    controller.current = new AbortController();
    setBusy(true);
    try {
      const r = await fetch(
        generate ? "/api/v1/director/codex" : "/api/v1/providers",
        {
          method: generate ? "POST" : "GET",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          ...(generate ? { body: JSON.stringify({ name }) } : {}),
          signal: controller.current.signal,
        },
      );
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "Diretor indisponível");
      if (generate) {
        const spec = createCreative(
          { name, benefit: result.subheadline },
          { direction: result.direction as DirectionId },
        );
        const title = spec.scene.layers.find(
          (l) => l.type === "text" && l.name === "Headline",
        );
        if (title?.type === "text") title.text = result.headline;
        onApply(spec.scene);
        setStatus(
          "Direção do Codex recebida e convertida em camadas editáveis: " +
            result.rationale,
        );
      } else setStatus(JSON.stringify(result));
    } catch (e) {
      setStatus(
        controller.current.signal.aborted ? "Pedido cancelado." : String(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h3>Diretor de IA opcional</h3>
      <p>
        O motor local funciona sem conexão. Para Codex, habilite o provedor e a
        API no computador. A chave abaixo fica apenas na memória desta janela.
        Nenhum login é solicitado aqui.
      </p>
      <input
        type="password"
        aria-label="Chave da API local"
        autoComplete="off"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Chave local configurada no .env"
      />
      <button disabled={busy || !token} onClick={() => void request(false)}>
        Verificar provedores
      </button>
      <button disabled={busy || !token} onClick={() => void request(true)}>
        Pedir direção ao Codex
      </button>
      <button disabled={!busy} onClick={() => controller.current?.abort()}>
        Cancelar pedido
      </button>
      <p role="status">{status}</p>
      <p>
        ComfyUI: integração indisponível sem workflow local e modelos de
        referência configurados. Nenhuma pose extra é simulada.
      </p>
    </section>
  );
}
