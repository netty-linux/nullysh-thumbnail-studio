import { Router, type Request } from "express";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { StudioService, capabilities } from "./studioService.js";
import { DIRECTIONS, briefSchema } from "../src/creative/engine.js";
import { sceneSchema, makeLayer } from "../src/core/scene.js";
import { CHARACTER_ASSETS } from "../src/core/characters.js";
import { openapi } from "./openapi.js";
import { makeMockup, MOCKUP_KINDS } from "../src/core/mockups.js";
import { providerStatus, directWithCodex } from "./director.js";
const tokenValid = (given: string, expected: string) => {
  const a = Buffer.from(given),
    b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};
export function studioApi(
  service: StudioService,
  token = process.env.STUDIO_API_TOKEN,
) {
  const router = Router();
  router.use((req, res, next) => {
    res.removeHeader("Access-Control-Allow-Origin");
    const ip = req.socket.remoteAddress || "",
      host = req.headers.host?.split(":")[0],
      origin = req.headers.origin;
    if (
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip) ||
      !["localhost", "127.0.0.1", "["].includes(host || "")
    ) {
      res.status(403).json({ error: "API local: acesso externo desativado." });
      return;
    }
    if (origin) {
      try {
        if (
          !["localhost", "127.0.0.1", "[::1]"].includes(
            new URL(origin).hostname,
          )
        )
          throw Error();
      } catch {
        res.status(403).json({ error: "Origem não permitida." });
        return;
      }
    }
    if (!token) {
      res.status(503).json({
        error:
          "Configure STUDIO_API_TOKEN localmente para habilitar a API de automação.",
      });
      return;
    }
    if (
      !tokenValid(
        req.headers.authorization?.replace(/^Bearer /, "") || "",
        token,
      )
    ) {
      res.status(401).json({ error: "Bearer token local obrigatório." });
      return;
    }
    next();
  });
  const post = (
    route: string,
    fn: (r: Request) => unknown | Promise<unknown>,
  ) =>
    router.post(route, async (req, res) => {
      try {
        const data = await fn(req);
        res.json(data);
      } catch (e) {
        res.status(e instanceof z.ZodError ? 400 : 422).json({
          error:
            e instanceof z.ZodError
              ? e.issues.map((i) => ({ path: i.path, message: i.message }))
              : String(e),
        });
      }
    });
  router.get("/openapi.json", (_q, r) => r.json(openapi));
  router.get("/providers", (_q, r) => r.json(providerStatus()));
  router.post("/director/codex", async (q, r) => {
    const c = new AbortController();
    r.on("close", () => {
      if (!r.writableEnded) c.abort();
    });
    try {
      r.json(await directWithCodex(q.body, c.signal));
    } catch {
      if (!r.destroyed)
        r.status(422).json({
          error:
            "Diretor indisponível. Confira a instalação, login, ativação local e limites do Codex no terminal.",
        });
    }
  });
  router.get("/health", (_q, r) => r.json({ ok: true, version: "2.0" }));
  router.get("/capabilities", (_q, r) => r.json(capabilities));
  router.get("/styles", (_q, r) => r.json(DIRECTIONS));
  router.get("/templates", (_q, r) =>
    r.json(
      DIRECTIONS.map((d) => ({ id: d.id, name: d.name, layout: d.layout })),
    ),
  );
  router.get("/characters", (_q, r) => r.json(CHARACTER_ASSETS));
  router.get("/projects", (_q, r) => r.json(service.list()));
  router.get("/projects/:id", (q, r) => {
    const p = service.get(String(q.params.id));
    r.status(p ? 200 : 404).json(p || { error: "Projeto não encontrado" });
  });
  post("/projects", (q) => service.save(q.body));
  post("/briefs/analyze", (q) => ({
    brief: briefSchema.parse(q.body),
    provider: "local",
    warnings: [
      "As informações do briefing são fornecidas pelo usuário; não verificam o conteúdo dos entregáveis.",
    ],
  }));
  post("/creatives/generate", (q) => service.generate(q.body));
  post("/creatives/regenerate", (q) => service.generate(q.body));
  post("/creatives/evaluate", (q) => service.evaluate(q.body.scene));
  post("/creatives/export", async (q) => {
    const p = z
        .object({
          scene: sceneSchema,
          format: z.enum(["png", "webp"]).default("png"),
          scale: z.union([z.literal(1), z.literal(2)]).default(1),
        })
        .parse(q.body),
      r = await service.export(p.scene, p.format, p.scale);
    return {
      mimeType: r.mimeType,
      width: r.width,
      height: r.height,
      base64: r.base64,
    };
  });
  post("/mockups/generate", (q) => {
    const p = z
      .object({
        source: z.string().startsWith("data:image/"),
        name: z.string().max(120).default("Mockup real"),
        kind: z.enum(MOCKUP_KINDS).default("book"),
      })
      .parse(q.body);
    return { name: p.name, layers: makeMockup(p.source, p.kind) };
  });
  post("/batches", (q) => service.enqueue(q.body));
  router.get("/jobs/:id", (q, r) => {
    const j = service.job(String(q.params.id));
    r.status(j ? 200 : 404).json(j || { error: "Lote não encontrado" });
  });
  post("/jobs/:id/cancel", (q) => {
    const j = service.cancel(String(q.params.id));
    if (!j) throw Error("Lote não encontrado");
    return j;
  });
  return router;
}
