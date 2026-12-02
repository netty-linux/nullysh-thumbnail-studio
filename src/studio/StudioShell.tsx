import { Dashboard } from "./Dashboard";
import { setting } from "./settings";
import { labels, type View } from "./studioNavigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Star,
  Orbit,
  Shapes,
  Palette,
  Download,
  Sun,
  Moon,
  Command,
  ArrowLeft,
  FolderOpen,
  LayoutGrid,
  ArrowUpRight,
} from "lucide-react";
import { DEFAULT_CONFIG } from "../data/presets";
import { generatePreviewSnapshot } from "../utils/canvasRenderer";
import type { ThumbnailConfig } from "../types/thumbnail";
import { parsePortableProject, type ProjectSummary } from "./contracts";
import * as repository from "./projectRepository";
import { Workspace, type ExportEntry } from "./Workspace";
import { StudioDialog } from "./StudioDialog";
import LegacyStudio from "../LegacyStudio";
import "@fontsource-variable/inter";
import '@fontsource/barlow-condensed/800.css';
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./studio.css";

type Loaded = Awaited<ReturnType<typeof repository.loadProject>>;
const navigation = [
  ["projects", LayoutGrid],
  ["templates", Shapes],
  ["characters", Orbit],
  ["brand", Palette],
  ["favorites", Star],
  ["exports", Download],
] as const;
export function StudioShell() {
  const [view, setView] = useState<View>("projects"),
    [projects, setProjects] = useState<ProjectSummary[]>([]),
    [active, setActive] = useState<Loaded | null>(null);
  const [query, setQuery] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [theme, setTheme] = useState(() =>
    setting<"dark" | "light">("nullysh-cs-theme", "dark"),
  );
  const [exports, setExports] = useState(() =>
    setting<ExportEntry[]>("nullysh-cs-exports", []),
  );
  const [creating, setCreating] = useState(false),
    [newName, setNewName] = useState(""),
    [palette, setPalette] = useState(false),
    [commandQuery, setCommandQuery] = useState("");
  const [legacy, setLegacy] = useState(false),
    [opening, setOpening] = useState(false);
  const importRef = useRef<HTMLInputElement>(null),
    urls = useRef<string[]>([]),
    activeRef = useRef<Loaded | null>(null);
  activeRef.current = active;
  const refresh = useCallback(async () => {
    const rows = await repository.listProjects();
    const previous = urls.current;
    urls.current = rows.flatMap((p) => (p.preview ? [p.preview] : []));
    setProjects(rows);
    previous.forEach(URL.revokeObjectURL);
  }, []);
  useEffect(() => {
    void repository
      .migrateLegacyGallery()
      .then((result) => {
        if (result.imported)
          setNotice(
            `${result.imported} arte(s) importadas da galeria anterior. Os originais foram preservados.`,
          );
        if (result.skipped)
          setError(
            `${result.skipped} arte(s) não puderam ser importadas. Elas continuam no editor clássico.`,
          );
      })
      .catch((e) => setError(String(e)))
      .then(refresh)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
    return () => {
      urls.current.forEach(URL.revokeObjectURL);
      activeRef.current?.release();
    };
  }, [refresh]);
  useEffect(() => {
    try {
      localStorage.setItem("nullysh-cs-theme", JSON.stringify(theme));
    } catch {
      setError("Não foi possível guardar o tema.");
    }
  }, [theme]);
  async function open(id: string) {
    setOpening(true);
    setError("");
    try {
      const p = await repository.loadProject(id);
      activeRef.current?.release();
      setActive(p);
      setCreating(false);
      setPalette(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao abrir projeto.");
    } finally {
      setOpening(false);
    }
  }
  async function create(
    name: string,
    config: ThumbnailConfig = DEFAULT_CONFIG,
  ) {
    setOpening(true);
    setError("");
    try {
      const preview = await generatePreviewSnapshot(config);
      const p = await repository.saveProject(
        crypto.randomUUID(),
        {
          name: name.trim() || "Novo criativo",
          config: { ...config, tags: [...config.tags] },
        },
        0,
        await (await fetch(preview)).blob(),
      );
      await refresh();
      await open(p.id);
    } catch (e) {
      setError(String(e));
    } finally {
      setOpening(false);
    }
  }
  async function exit() {
    activeRef.current?.release();
    setActive(null);
    await refresh();
  }
  async function importFile(file?: File) {
    if (!file) return;
    if (file.size > 40_000_000) {
      setError("O arquivo ultrapassa 40 MB.");
      return;
    }
    setOpening(true);
    try {
      const parsed = parsePortableProject(JSON.parse(await file.text()));
      const preview = await generatePreviewSnapshot(parsed.config);
      const p = await repository.importProject(
        parsed,
        await (await fetch(preview)).blob(),
      );
      await refresh();
      await open(p.id);
      setNotice("Projeto importado como uma nova cópia.");
    } catch {
      setError(
        "Projeto incompatível. Use um .nullysh.json exportado pelo Studio. Nenhum projeto existente foi alterado.",
      );
    } finally {
      setOpening(false);
      if (importRef.current) importRef.current.value = "";
    }
  }
  async function duplicate(id: string) {
    try {
      const p = await repository.loadProject(id);
      try {
        const portable = {
          ...(await repository.exportProject(p)),
          name: p.name.slice(0, 105) + " — cópia",
        };
        const preview = await generatePreviewSnapshot(portable.config);
        const clone = await repository.importProject(
          portable,
          await (await fetch(preview)).blob(),
        );
        await refresh();
        await open(clone.id);
      } finally {
        p.release();
      }
    } catch (e) {
      setError(String(e));
    }
  }
  const favorite = async (id: string) => {
    try {
      await repository.favoriteProject(id);
      await refresh();
    } catch (e) {
      setError(String(e));
    }
  };
  const recordExport = (entry: ExportEntry) => {
    const next = [entry, ...exports].slice(0, 100);
    setExports(next);
    try {
      localStorage.setItem("nullysh-cs-exports", JSON.stringify(next));
    } catch {
      setError("Arquivo exportado, mas o histórico não pôde ser salvo.");
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const commands = active
    ? []
    : [
        { label: "Criar novo projeto", run: () => setCreating(true) },
        {
          label: "Importar projeto JSON",
          run: () => importRef.current?.click(),
        },
        { label: "Editor clássico", run: () => setLegacy(true) },
        ...navigation.map(([key]) => ({
          label: labels[key],
          run: () => {
            setView(key);
            setQuery("");
          },
        })),
      ];
  const filtered = projects.filter(
    (p) =>
      (view !== "favorites" || p.favorite) &&
      p.name
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR")),
  );
  if (legacy)
    return (
      <div className="cs-root" data-theme={theme}>
        <div className="cs-legacy-return">
          <button
            onClick={() => {
              setLegacy(false);
              void repository
                .migrateLegacyGallery()
                .then(refresh)
                .catch((e) => setError(String(e)));
            }}
          >
            <ArrowLeft size={14} />
            Voltar ao Creative Studio 2.0
          </button>
          <span>Galeria original preservada</span>
        </div>
        <LegacyStudio />
      </div>
    );
  return (
    <div className="cs-root" data-theme={theme}>
      <header className="cs-topbar">
        <div className="cs-brand">
          <span className="cs-mark">N</span>
          <span>
            NULLYSH <b>CREATIVE STUDIO</b>
            <small>2.0</small>
          </span>
        </div>
        <button
          aria-label="Buscar projetos e ações"
          className="cs-command-trigger"
          onClick={() => setPalette(true)}
        >
          <Search size={14} />
          <span>Buscar projetos e ações</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          aria-label={
            theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
          }
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => void importFile(e.target.files?.[0])}
      />
      {error && (
        <div className="cs-error" role="alert">
          {error}
          <button aria-label="Fechar aviso" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}
      {notice && (
        <div className="cs-notice" role="status">
          {notice}
          <button aria-label="Dispensar mensagem" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
      {active ? (
        <Workspace
          key={active.id}
          project={active}
          onExit={() => void exit()}
          onCopy={(id) => void open(id)}
          onExport={recordExport}
        />
      ) : (
        <div className="cs-dashboard">
          <nav className="cs-nav" aria-label="Bibliotecas do Creative Studio">
            <p className="cs-nav-caption">WORKSPACE</p>
            {navigation.map(([key, Icon]) => (
              <button
                key={key}
                aria-current={view === key ? "page" : undefined}
                onClick={() => {
                  setView(key);
                  setQuery("");
                }}
              >
                <Icon size={16} />
                {labels[key]}
                {key === "projects" && <span>{projects.length}</span>}
              </button>
            ))}
            <div className="cs-nav-bottom">
              <p>
                AI-Powered
                <br />
                Commercial Design Engine
              </p>
              <button onClick={() => setLegacy(true)}>
                <ArrowUpRight size={14} />
                Editor clássico
              </button>
              <span>
                Projetos locais neste navegador.
                <br />
                Exporte JSON para ter um backup.
              </span>
            </div>
          </nav>
          <Dashboard
            view={view}
            setNewName={setNewName}
            setCreating={setCreating}
            setView={setView}
            importRef={importRef}
            filtered={filtered}
            loading={loading}
            query={query}
            setQuery={setQuery}
            open={open}
            favorite={favorite}
            duplicate={duplicate}
            create={create}
            exports={exports}
            setNotice={setNotice}
            setError={setError}
          />
        </div>
      )}
      {opening && (
        <div className="cs-busy" role="status">
          Preparando projeto…
        </div>
      )}
      {creating && (
        <StudioDialog title="Novo projeto" onClose={() => setCreating(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void create(newName);
            }}
          >
            <label>
              Nome do projeto
              <input
                autoFocus
                aria-label="Nome do novo projeto"
                placeholder="Ex.: Alien Prompt Engineering"
                required
                maxLength={120}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
            <p>
              Canvas inicial 1280 × 720. A proporção pode ser alterada no
              workspace.
            </p>
            <button className="cs-primary" disabled={opening} type="submit">
              Criar projeto
            </button>
          </form>
        </StudioDialog>
      )}
      {palette && (
        <StudioDialog
          title="Buscar no Creative Studio"
          onClose={() => setPalette(false)}
        >
          <div className="cs-command-search">
            <Search size={18} />
            <input
              autoFocus
              aria-label="Buscar comandos e projetos"
              value={commandQuery}
              onChange={(e) => setCommandQuery(e.target.value)}
              placeholder="Busque uma ação ou projeto…"
            />
          </div>
          <div className="cs-command-list">
            {commands
              .filter((c) =>
                c.label
                  .toLocaleLowerCase()
                  .includes(commandQuery.toLocaleLowerCase()),
              )
              .map((c) => (
                <button
                  key={c.label}
                  onClick={() => {
                    setPalette(false);
                    c.run();
                  }}
                >
                  <Command size={14} />
                  {c.label}
                </button>
              ))}
            {!active &&
              projects
                .filter((p) =>
                  p.name
                    .toLocaleLowerCase()
                    .includes(commandQuery.toLocaleLowerCase()),
                )
                .slice(0, 8)
                .map((p) => (
                  <button key={p.id} onClick={() => void open(p.id)}>
                    <FolderOpen size={14} />
                    {p.name}
                  </button>
                ))}
          </div>
          {active && (
            <p>
              Use “Voltar aos projetos” para salvar e abrir outra biblioteca.
            </p>
          )}
        </StudioDialog>
      )}
    </div>
  );
}
