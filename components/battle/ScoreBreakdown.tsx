interface ScoreBreakdownProps {
  title: string;
  score: {
    total: number;
    breakdown: {
      performance: number;
      comfort: number;
      efficiency: number;
      handling: number;
      brake: number;
      suspension: number;
    };
  };
  accent?: "orange" | "teal";
  highlight?: boolean;
}

const rows = [
  { key: "performance", label: "Performance" },
  { key: "comfort", label: "Conforto" },
  { key: "efficiency", label: "Eficiência" },
  { key: "handling", label: "Handling" },
  { key: "brake", label: "Freios" },
  { key: "suspension", label: "Suspensao" },
] as const;

export function ScoreBreakdown({ title, score, accent = "orange", highlight = false }: ScoreBreakdownProps) {
  return (
    <div className={`card ${highlight ? "score-row active" : ""}`}>
      <div className="card-header">
        <div>
          <h4 className="card-title" style={{ fontSize: "1rem" }}>
            {title}
          </h4>
          <p className="card-subtitle">Total: {score.total.toFixed(2)}</p>
        </div>
        <span className={`badge ${accent === "orange" ? "badge-accent" : "badge-teal"}`}>Score</span>
      </div>

      <div className="score-table">
        {rows.map((row) => {
          const value = score.breakdown[row.key];
          return (
            <div key={row.key} className="score-row">
              <div className="score-row-header">
                <span>{row.label}</span>
                <strong>{value.toFixed(2)}</strong>
              </div>
              <div className="score-bar-track">
                <div
                  className="score-bar-fill"
                  style={{
                    width: `${Math.min(100, value)}%`,
                    background:
                      accent === "orange"
                        ? "linear-gradient(90deg, #ff8a3d, #ffd166)"
                        : "linear-gradient(90deg, #49d6c1, #6ee7ff)",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
