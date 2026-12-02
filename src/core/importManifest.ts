import { briefSchema } from "../creative/engine";
export function parseManifest(value: unknown) {
  const v = value as Record<string, unknown>;
  if (!v || typeof v !== "object") throw Error("Manifesto inválido");
  const p = (v.product ?? v.produto ?? v) as Record<string, unknown>;
  return briefSchema.parse({
    name: p.name ?? p.title ?? p.nome,
    description: p.description ?? p.descricao ?? "",
    category: p.category ?? p.categoria,
    audience: p.audience ?? p.publico,
    benefit: p.benefit ?? p.subtitle ?? p.subtitulo,
    included: p.included ?? p.deliverables ?? p.entregaveis ?? [],
    quantity: p.quantity,
    brand: p.brand ?? "Nullysh",
    thumbnailText: p.thumbnailText ?? p.textoThumbnail,
    image: p.image,
    secondaryImage: p.secondaryImage,
  });
}
export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(cell.replace(/\r$/, ""));
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (quoted) throw Error("CSV com aspas abertas");
  row.push(cell.replace(/\r$/, ""));
  if (row.some(Boolean)) rows.push(row);
  const header = rows.shift()?.map((s) => s.trim());
  if (!header?.includes("name")) throw Error("CSV precisa da coluna name");
  return rows
    .filter((r) => r.some(Boolean))
    .map((r) =>
      parseManifest(
        Object.fromEntries(
          header.map((key, i) => [
            key,
            key === "included"
              ? (r[i] || "").split("|").filter(Boolean)
              : r[i] || "",
          ]),
        ),
      ),
    );
}
