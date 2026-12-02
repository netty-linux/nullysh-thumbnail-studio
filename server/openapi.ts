import { z } from "zod";
import { generationSchema, batchSchema } from "./studioService.js";
import { sceneSchema } from "../src/core/scene.js";
import { briefSchema } from "../src/creative/engine.js";
import { MOCKUP_KINDS } from "../src/core/mockups.js";
const descriptions: Record<string, string> = {
  "/health": "Saúde do serviço",
  "/capabilities": "Capacidades reais",
  "/templates": "Templates de composição",
  "/styles": "Direções artísticas",
  "/characters": "Assets oficiais e disponibilidade",
  "/projects": "Projetos locais SQLite",
  "/briefs/analyze": "Normaliza briefing sem afirmações externas",
  "/creatives/generate": "Gera cenas editáveis e salva projetos",
  "/creatives/regenerate": "Gera variações com travas",
  "/creatives/evaluate": "Alertas técnicos heurísticos",
  "/creatives/export": "Renderiza PNG/WebP em base64",
  "/mockups/generate": "Camada de mockup a partir de imagem incorporada",
  "/batches": "Enfileira produção de cenas",
  "/jobs/{id}": "Progresso do lote",
  "/jobs/{id}/cancel": "Cancela lote",
  "/projects/{id}": "Recupera cena salva",
  "/providers": "Disponibilidade dos provedores opcionais",
  "/director/codex":
    "Direção opcional via Codex, habilitada explicitamente no computador",
};
const body: Record<string, unknown> = {
  "/director/codex": z.toJSONSchema(briefSchema),
  "/projects": z.toJSONSchema(
    z.object({ name: z.string().min(1).max(120), scene: sceneSchema }),
  ),
  "/briefs/analyze": z.toJSONSchema(briefSchema),
  "/creatives/generate": { $ref: "#/components/schemas/Generation" },
  "/creatives/regenerate": { $ref: "#/components/schemas/Generation" },
  "/creatives/evaluate": z.toJSONSchema(z.object({ scene: sceneSchema })),
  "/creatives/export": z.toJSONSchema(
    z.object({
      scene: sceneSchema,
      format: z.enum(["png", "webp"]).default("png"),
      scale: z.union([z.literal(1), z.literal(2)]).default(1),
    }),
  ),
  "/mockups/generate": z.toJSONSchema(
    z.object({
      source: z.string().startsWith("data:image/"),
      name: z.string().default("Mockup real"),
      kind: z.enum(MOCKUP_KINDS).default("book"),
    }),
  ),
  "/batches": { $ref: "#/components/schemas/Batch" },
};
export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Nullysh Creative Studio · API local",
    version: "2.0.0-beta.1",
  },
  servers: [{ url: "http://127.0.0.1:3000/api/v1" }],
  security: [{ localBearer: [] }],
  paths: Object.fromEntries(
    Object.entries(descriptions).map(([p, summary]) => [
      p,
      Object.fromEntries(
        (p === "/projects"
          ? ["get", "post"]
          : body[p] || p.endsWith("/cancel")
            ? ["post"]
            : ["get"]
        ).map((method) => [
          method,
          {
            summary,
            ...(p.includes("{id}")
              ? {
                  parameters: [
                    {
                      name: "id",
                      in: "path",
                      required: true,
                      schema: { type: "string", format: "uuid" },
                    },
                  ],
                }
              : {}),
            ...(method === "post" && body[p]
              ? {
                  requestBody: {
                    required: true,
                    content: { "application/json": { schema: body[p] } },
                  },
                }
              : {}),
            responses: {
              "200": {
                description:
                  "Resultado JSON; exportação inclui mimeType,width,height,base64",
              },
              "400": { description: "Schema inválido" },
              "401": { description: "Chave local ausente ou inválida" },
              "403": { description: "Acesso externo ou origem recusados" },
              "422": { description: "Operação não pôde ser concluída" },
            },
          },
        ]),
      ),
    ]),
  ),
  components: {
    securitySchemes: { localBearer: { type: "http", scheme: "bearer" } },
    schemas: {
      Generation: z.toJSONSchema(generationSchema),
      Batch: z.toJSONSchema(batchSchema),
      Scene: z.toJSONSchema(sceneSchema),
    },
  },
};
