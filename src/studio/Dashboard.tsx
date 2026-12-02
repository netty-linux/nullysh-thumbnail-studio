import { createCreative, DIRECTIONS } from "../creative/engine";
import { isElite } from "../creative/eliteTemplates";
import type { RefObject } from "react";
import {
  Plus,
  Shapes,
  Upload,
  Search,
  FolderOpen,
  Star,
  Copy,
  Download,
} from "lucide-react";
import { CATEGORY_PRESETS, DEFAULT_CONFIG } from "../data/presets";
import type { ThumbnailConfig } from "../types/thumbnail";
import type { ProjectSummary } from "./contracts";
import type { ExportEntry } from "./Workspace";
import { labels, type View } from "./studioNavigation";
import { TemplateCard, BrandKit } from "./LibraryPanels";
interface Props {
  view: View;
  setNewName: (v: string) => void;
  setCreating: (v: boolean) => void;
  setView: (v: View) => void;
  importRef: RefObject<HTMLInputElement | null>;
  filtered: ProjectSummary[];
  loading: boolean;
  query: string;
  setQuery: (v: string) => void;
  open: (id: string) => Promise<void>;
  favorite: (id: string) => Promise<void>;
  duplicate: (id: string) => Promise<void>;
  create: (name: string, config?: ThumbnailConfig) => Promise<void>;
  exports: ExportEntry[];
  setNotice: (v: string) => void;
  setError: (v: string) => void;
}
export function Dashboard({
  view,
  setNewName,
  setCreating,
  setView,
  importRef,
  filtered,
  loading,
  query,
  setQuery,
  open,
  favorite,
  duplicate,
  create,
  exports,
  setNotice,
  setError,
}: Props) {
  return (
    <main className="cs-content">
      <div className="cs-breadcrumb">
        Workspace <span>/</span> {labels[view]}
      </div>
      <div className="cs-page-heading">
        <div>
          <h1>{labels[view]}</h1>
          <p>
            {view === "projects"
              ? "Da primeira ideia ao próximo criativo. Um espaço para o seu trabalho."
              : view === "templates"
                ? "Composições prontas para adaptar ao seu produto."
                : view === "favorites"
                  ? "Os criativos que você marcou para encontrar mais rápido."
                  : view === "characters"
                    ? "Referências oficiais, com identidade preservada."
                    : view === "exports"
                      ? "Arquivos gerados por você neste navegador."
                      : "A identidade que conecta o seu trabalho."}
          </p>
        </div>
        <button
          className="cs-primary"
          onClick={() => {
            setNewName("");
            setCreating(true);
          }}
        >
          <Plus size={16} />
          Novo projeto
        </button>
      </div>
      {(view === "projects" || view === "favorites") && (
        <>
          {view === "projects" && (
            <div className="cs-start-strip">
              <button
                className="cs-create-tile"
                onClick={() => setCreating(true)}
              >
                <Plus size={22} />
                <strong>Criar um criativo</strong>
                <span>Comece com um novo canvas</span>
              </button>
              <button onClick={() => setView("templates")}>
                <Shapes size={20} />
                <strong>Escolher um template</strong>
                <span>
                  {DIRECTIONS.length + CATEGORY_PRESETS.length} composições
                  editáveis
                </span>
              </button>
              <button onClick={() => importRef.current?.click()}>
                <Upload size={20} />
                <strong>Trazer um projeto</strong>
                <span>Importe um arquivo .nullysh.json</span>
              </button>
            </div>
          )}
          <div className="cs-section-title">
            <h2>
              {view === "favorites" ? "Seus favoritos" : "Projetos recentes"}{" "}
              <span>{filtered.length}</span>
            </h2>
            <label className="cs-search">
              <Search size={14} />
              <input
                aria-label="Pesquisar projetos"
                placeholder="Pesquisar projetos…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          {loading ? (
            <div className="cs-skeleton" role="status">
              Carregando projetos…
            </div>
          ) : filtered.length ? (
            <div className="cs-project-grid">
              {filtered.map((p) => (
                <article className="cs-project-card" key={p.id}>
                  <button
                    className="cs-artwork"
                    aria-label={"Abrir " + p.name}
                    onClick={() => void open(p.id)}
                  >
                    {p.preview ? (
                      <img src={p.preview} alt={"Prévia de " + p.name} />
                    ) : (
                      <FolderOpen size={30} />
                    )}
                  </button>
                  <div className="cs-project-info">
                    <button onClick={() => void open(p.id)}>
                      <h3>{p.name}</h3>
                      <span>
                        Editado{" "}
                        {new Date(p.updatedAt).toLocaleDateString("pt-BR")} · v
                        {p.revision}
                      </span>
                    </button>
                    <button
                      aria-label={
                        p.favorite
                          ? "Remover dos favoritos"
                          : "Favoritar projeto"
                      }
                      aria-pressed={p.favorite}
                      onClick={() => void favorite(p.id)}
                    >
                      <Star
                        size={15}
                        fill={p.favorite ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      aria-label={"Duplicar " + p.name}
                      onClick={() => void duplicate(p.id)}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="cs-empty">
              <FolderOpen size={28} />
              <h3>
                {query
                  ? "Nenhum projeto encontrado"
                  : view === "favorites"
                    ? "Seus favoritos aparecem aqui"
                    : "Seu próximo projeto começa aqui"}
              </h3>
              <p>
                {query
                  ? "Tente outro nome."
                  : "Crie um projeto ou importe uma arte. O editor clássico continua disponível."}
              </p>
            </div>
          )}
        </>
      )}
      {view === "templates" && (
        <section className="elite-intro">
          <span className="cs-eyebrow">NOVA COLEÇÃO · ELITE YOUTUBE</span>
          <h2>Uma história em um quadro.</h2>
          <p>
            8 novos templates 16:9. Foco dominante, 2–4 palavras e Gray Seller
            mais expressivo. Abra, substitua as imagens e exporte em 4K com 2×.
          </p>
          <small>
            As imagens de exemplo são ilustrativas. Use cenas e comparações que
            representem seu conteúdo.
          </small>
        </section>
      )}
      {view === "templates" && (
        <div className="cs-project-grid">
          {[...DIRECTIONS]
            .sort((a, b) => Number(isElite(b.id)) - Number(isElite(a.id)))
            .map((d) => {
              const config = {
                ...DEFAULT_CONFIG,
                scene: createCreative(
                  {
                    name: "SEU PRÓXIMO PRODUTO",
                    benefit: "Recursos para criar e evoluir",
                    character:
                      (isElite(d.id) && d.id !== "elite-focus") ||
                      [
                        "alien-cyberpunk",
                        "anime-editorial",
                        "viral-ugc",
                      ].includes(d.id),
                  },
                  { direction: d.id, seed: 1 },
                ).scene,
              };
              return (
                <TemplateCard
                  key={d.id}
                  label={d.name}
                  config={config}
                  onClick={() => void create(d.name, config)}
                />
              );
            })}
          {CATEGORY_PRESETS.map((p) => (
            <TemplateCard
              key={p.id}
              label={p.label}
              config={{ ...DEFAULT_CONFIG, ...p.config }}
              onClick={() =>
                void create(p.label, { ...DEFAULT_CONFIG, ...p.config })
              }
            />
          ))}
        </div>
      )}
      {view === "characters" && (
        <div className="cs-character-feature">
          <img
            src="/assets/gray-seller.png"
            alt="Retrato oficial do Gray Seller"
          />
          <div>
            <span className="cs-eyebrow">ASSET OFICIAL · 1 RETRATO</span>
            <h2>Gray Seller</h2>
            <p>
              Alien, anime e techwear. O retrato original da Nullysh, pronto
              para entrar em uma composição. A biblioteca de novas poses ainda
              não foi produzida.
            </p>
            <div className="cs-tags">
              <span>Confiante</span>
              <span>Busto</span>
              <span>Identidade original</span>
            </div>
            <button
              className="cs-primary"
              onClick={() =>
                void create("Gray Seller", {
                  ...DEFAULT_CONFIG,
                  ...CATEGORY_PRESETS[0].config,
                })
              }
            >
              Criar com Gray Seller
            </button>
          </div>
        </div>
      )}
      {view === "characters" && (
        <div className="cs-character-feature">
          <img
            src="/assets/gray-seller-presenting.png"
            alt="Gray Seller apresentando, com transparência real"
          />
          <div>
            <span className="cs-eyebrow">ASSET ISOLADO · PNG RGBA</span>
            <h2>Gray Seller · apresentando</h2>
            <p>
              Personagem criado a partir da referência oficial, sem círculo ou
              logotipo no fundo. Escala, posição, espelhamento, máscara e
              efeitos continuam editáveis.
            </p>
            <button
              className="cs-primary"
              onClick={() =>
                void create("Gray Seller · apresentando", {
                  ...DEFAULT_CONFIG,
                  scene: createCreative(
                    { name: "SEU PRÓXIMO PRODUTO", character: true },
                    { direction: "anime-editorial", seed: 1 },
                  ).scene,
                })
              }
            >
              Criar com personagem transparente
            </button>
          </div>
        </div>
      )}
      {view === "brand" && <BrandKit notify={setNotice} fail={setError} />}
      {view === "exports" &&
        (exports.length ? (
          <div className="cs-export-list">
            {exports.map((e, i) => (
              <article key={e.at + "-" + i}>
                <Download size={18} />
                <div>
                  <strong>{e.name}</strong>
                  <span>
                    {e.format.toUpperCase()} · {e.width} × {e.height} ·{" "}
                    {new Date(e.at).toLocaleString("pt-BR")}
                  </span>
                </div>
                <button onClick={() => void open(e.id)}>Abrir projeto</button>
              </article>
            ))}
          </div>
        ) : (
          <div className="cs-empty">
            <Download size={28} />
            <h3>Seu histórico de exportações</h3>
            <p>Exporte um PNG ou WebP dentro de um projeto.</p>
          </div>
        ))}
      <footer className="cs-dashboard-footer">
        <span>NULLYSH CREATIVE STUDIO · 2.0 beta</span>
        <span>Sem IA ou API paga obrigatória</span>
      </footer>
    </main>
  );
}
