import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { ThumbnailConfig } from "../types/thumbnail";
import type { ProjectRecord, Snapshot } from "./contracts";
import { historyStep, type History } from "./history";
import { saveProject } from "./projectRepository";
import { generatePreviewSnapshot } from "../utils/canvasRenderer";

export function useProjectSession(project: ProjectRecord) {
  const [history, dispatch] = useReducer(historyStep<Snapshot>, {
    past: [],
    present: { name: project.name, config: project.config },
    future: [],
  } as History<Snapshot>);
  const [status, setStatus] = useState<
    "saved" | "pending" | "saving" | "error"
  >("saved");
  const [error, setError] = useState(""),
    [savedAt, setSavedAt] = useState(project.updatedAt);
  const snapshot = useRef(history.present);
  snapshot.current = history.present;
  const revision = useRef(project.revision),
    generation = useRef(0),
    savedGeneration = useRef(0);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const previewReady = useRef(Boolean(project.previewId));
  const change = useCallback((value: Snapshot) => {
    generation.current++;
    setStatus("pending");
    dispatch({ type: "change", value });
  }, []);
  const undo = () => {
    if (history.past.length) {
      generation.current++;
      setStatus("pending");
      dispatch({ type: "undo" });
    }
  };
  const redo = () => {
    if (history.future.length) {
      generation.current++;
      setStatus("pending");
      dispatch({ type: "redo" });
    }
  };
  const flush = useCallback(() => {
    queue.current = queue.current
      .catch(() => false)
      .then(async () => {
        if (
          savedGeneration.current === generation.current &&
          previewReady.current
        )
          return true;
        const target = snapshot.current,
          epoch = generation.current;
        setStatus("saving");
        setError("");
        try {
          const preview = await generatePreviewSnapshot(target.config);
          const result = await saveProject(
            project.id,
            target,
            revision.current,
            await (await fetch(preview)).blob(),
          );
          revision.current = result.revision;
          previewReady.current = true;
          savedGeneration.current = epoch;
          setSavedAt(result.updatedAt);
          setStatus(epoch === generation.current ? "saved" : "pending");
          return true;
        } catch (e) {
          setStatus("error");
          setError(
            e instanceof Error
              ? e.message
              : "Não foi possível salvar. Exporte o projeto para preservar sua cópia.",
          );
          return false;
        }
      });
    return queue.current;
  }, [project.id]);
  useEffect(() => {
    if (!previewReady.current) void flush();
  }, [flush]);
  useEffect(() => {
    if (status !== "pending") return;
    const timer = setTimeout(() => void flush(), 750);
    return () => clearTimeout(timer);
  }, [history.present, status, flush]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (generation.current !== savedGeneration.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, []);
  const patch = (patch: Partial<ThumbnailConfig>) =>
    change({
      ...snapshot.current,
      config: { ...snapshot.current.config, ...patch },
    });
  return {
    snapshot: history.present,
    change,
    patch,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    status,
    error,
    savedAt,
    flush,
  };
}
