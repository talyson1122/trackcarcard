"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";

type ImportResult = {
  url: string;
  ok: boolean;
  rawId?: string;
  carId?: string;
  reviewStatus?: string;
  message: string;
  missingFields?: string[];
};

interface ImportWorkspaceProps {
  recentLogs: Array<{
    id: string;
    sourceUrl: string;
    level: string;
    message: string;
    createdAt: string;
  }>;
}

function parseUrls(input: string) {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function ImportWorkspace({ recentLogs }: ImportWorkspaceProps) {
  const [value, setValue] = useState("");
  const [delayMs, setDelayMs] = useState("1200");
  const [results, setResults] = useState<ImportResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const urls = useMemo(() => parseUrls(value), [value]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(() => {
      void (async () => {
        try {
          const response = await fetch("/api/admin/import", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              urls,
              delayMs: Number(delayMs) || 1200,
            }),
          });

          const payload = await response.json();
          if (!response.ok) {
            throw new Error(payload?.error ?? "Falha na importacao.");
          }

          setResults(payload.results ?? []);
        } catch (error_) {
          setError(error_ instanceof Error ? error_.message : "Falha na importacao.");
        }
      })();
    });
  }

  return (
    <div className="grid-2">
      <form className="panel form-grid" onSubmit={handleSubmit}>
        <h2 className="panel-title">Importar por URL</h2>
        <p className="section-note">
          Cole uma URL por linha. O importador aceita fichas tecnicas e catalogos, processa de forma sequencial
          e respeita um delay entre as requisicoes.
        </p>

        <div className="field">
          <label htmlFor="urls">URLs do Carros na Web</label>
          <textarea
            id="urls"
            className="textarea"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="https://www.carrosnaweb.com.br/..."
          />
        </div>

        <div className="form-grid two">
          <div className="field">
            <label htmlFor="delay">Delay entre requisicoes (ms)</label>
            <input
              id="delay"
              className="input"
              type="number"
              min={500}
              max={10000}
              step={100}
              value={delayMs}
              onChange={(event) => setDelayMs(event.target.value)}
            />
          </div>

          <div className="field">
            <label>&nbsp;</label>
            <button className="button" type="submit" disabled={isPending || urls.length === 0}>
              {isPending ? "Importando..." : "Importar URLs"}
            </button>
          </div>
        </div>

        <div className="support-line">
          URLs detectadas: {urls.length} • Limite sugerido: 20 por lote • Fonte salva em sourceName e sourceUrl.
        </div>

        {error ? <div className="result-banner">{error}</div> : null}

        {results.length > 0 ? (
          <div className="admin-list">
            {results.map((result, index) => (
              <div key={`${result.url}-${index}`} className={`log-row ${result.ok ? "info" : "error"}`}>
                <strong>{result.ok ? "Importado" : "Erro"}</strong>
                <span className="muted small">{result.url}</span>
                <span>{result.message}</span>
                {result.missingFields?.length ? (
                  <span className="small muted">Campos ausentes: {result.missingFields.join(", ")}</span>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </form>

      <aside className="panel">
        <h2 className="panel-title">Logs recentes</h2>
        <div className="admin-list">
          {recentLogs.length ? (
            recentLogs.map((log) => (
              <div key={log.id} className={`log-row ${log.level === "error" ? "error" : "info"}`}>
                <strong>{log.level}</strong>
                <span className="muted small">{log.message}</span>
                <span className="small">{log.sourceUrl}</span>
                <span className="small muted">{new Date(log.createdAt).toLocaleString("pt-BR")}</span>
              </div>
            ))
          ) : (
            <div className="empty-state">Ainda nao ha logs de importacao.</div>
          )}
        </div>
      </aside>
    </div>
  );
}
