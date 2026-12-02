import { useState } from "react";
type Entry = {
  name: string;
  impressions: number;
  clicks: number;
  notes: string;
};
export function ABStudio() {
  const [rows, setRows] = useState<Entry[]>(() => {
      try {
        return JSON.parse(localStorage.getItem("nullysh.ab-results") || "[]");
      } catch {
        return [];
      }
    }),
    [name, setName] = useState(""),
    [impressions, setImpressions] = useState(0),
    [clicks, setClicks] = useState(0),
    [error, setError] = useState("");
  return (
    <section>
      <h3>Catálogo A/B · resultados informados</h3>
      <p>
        Compare as artes lado a lado acima. Registre apenas resultados reais da
        mesma campanha e período; CTR é cliques ÷ impressões, sem previsão ou
        significância estatística.
      </p>
      <label>
        Versão / período
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Impressões
        <input
          type="number"
          min={0}
          value={impressions}
          onChange={(e) => setImpressions(Number(e.target.value))}
        />
      </label>
      <label>
        Cliques
        <input
          type="number"
          min={0}
          value={clicks}
          onChange={(e) => setClicks(Number(e.target.value))}
        />
      </label>
      <button
        onClick={() => {
          if (
            !name ||
            !Number.isInteger(impressions) ||
            !Number.isInteger(clicks) ||
            clicks > impressions ||
            impressions < 0 ||
            clicks < 0
          ) {
            setError("Informe um nome e contagens válidas.");
            return;
          }
          const next = [...rows, { name, impressions, clicks, notes: "" }];
          localStorage.setItem("nullysh.ab-results", JSON.stringify(next));
          setRows(next);
          setError("");
        }}
      >
        Registrar resultado
      </button>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Versão</th>
            <th>Impressões</th>
            <th>Cliques</th>
            <th>CTR</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.impressions}</td>
              <td>{r.clicks}</td>
              <td>
                {r.impressions
                  ? ((100 * r.clicks) / r.impressions).toFixed(2) + "%"
                  : "Sem dados"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
