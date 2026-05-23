import type { CarRecord } from "@/lib/domain";
import { formatDecimal } from "@/lib/utils";
import type { ReactNode } from "react";

interface CarCardProps {
  car: CarRecord;
  emphasis?: "winner" | "neutral" | "loser";
  footer?: ReactNode;
}

function badgeClass(name: string | null | undefined) {
  const normalized = (name ?? "").toLowerCase();
  if (normalized.includes("lend")) return "badge badge-gold";
  if (normalized.includes("ep")) return "badge badge-teal";
  if (normalized.includes("raro")) return "badge badge-teal";
  if (normalized.includes("rejeit")) return "badge badge-red";
  return "badge badge-accent";
}

export function CarCard({ car, emphasis = "neutral", footer }: CarCardProps) {
  const title = [car.brand, car.model].filter(Boolean).join(" ") || "Carro sem nome";
  const subtitle = [car.version, car.year ? String(car.year) : null].filter(Boolean).join(" • ");

  return (
    <article className={`card ${emphasis === "winner" ? "score-row active" : ""}`}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          <p className="card-subtitle">{subtitle || car.sourceName}</p>
        </div>
        <div className="badges">
          <span className={badgeClass(car.rarity)}>{car.rarity}</span>
          {car.category ? <span className="badge badge-teal">{car.category}</span> : null}
        </div>
      </div>

      <div className="card-metrics">
        <div className="metric-card">
          <span className="metric-label">Potencia</span>
          <div className="metric-value">{formatDecimal(car.powerCv, 0)} cv</div>
        </div>
        <div className="metric-card">
          <span className="metric-label">Torque</span>
          <div className="metric-value">{formatDecimal(car.torqueKgfm, 1)} kgfm</div>
        </div>
        <div className="metric-card">
          <span className="metric-label">Peso</span>
          <div className="metric-value">{formatDecimal(car.weightKg, 0)} kg</div>
        </div>
        <div className="metric-card">
          <span className="metric-label">0-100</span>
          <div className="metric-value">{formatDecimal(car.zeroToHundredSeconds, 1)} s</div>
        </div>
      </div>

      <div className="support-line">
        Velocidade maxima: {formatDecimal(car.topSpeedKmh, 0)} km/h • Consumo urbano:{" "}
        {formatDecimal(car.cityConsumptionKml, 1)} km/l • Rodoviario: {formatDecimal(car.roadConsumptionKml, 1)} km/l
      </div>

      <div className="chips" style={{ marginTop: 12 }}>
        {car.traction ? <span className="chip">{car.traction}</span> : null}
        {car.gearbox ? <span className="chip">{car.gearbox}</span> : null}
        {car.frontSuspension ? <span className="chip">{car.frontSuspension}</span> : null}
        {car.rearSuspension ? <span className="chip">{car.rearSuspension}</span> : null}
      </div>

      <div className="divider" />

      <div className="detail-grid">
        <div className="metric-card">
          <span className="metric-label">Comprimento</span>
          <div className="metric-value">{formatDecimal(car.lengthMm, 0)} mm</div>
        </div>
        <div className="metric-card">
          <span className="metric-label">Entre-eixos</span>
          <div className="metric-value">{formatDecimal(car.wheelbaseMm, 0)} mm</div>
        </div>
      </div>

      {footer ? <div>{footer}</div> : null}
    </article>
  );
}
