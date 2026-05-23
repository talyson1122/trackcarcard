import type { Track } from "@/lib/domain";

interface TrackCardProps {
  track: Track;
}

function weightBars(track: Track) {
  return [
    { label: "Potencia", value: track.powerWeight },
    { label: "Torque", value: track.torqueWeight },
    { label: "Aceleracao", value: track.accelerationWeight },
    { label: "Velocidade", value: track.topSpeedWeight },
    { label: "Power/Weight", value: track.powerToWeightWeight },
    { label: "Conforto", value: track.comfortWeight },
    { label: "Handling", value: track.handlingWeight },
    { label: "Freios", value: track.brakeWeight },
    { label: "Eficiência", value: track.efficiencyWeight },
    { label: "Suspensao", value: track.suspensionWeight },
  ];
}

export function TrackCard({ track }: TrackCardProps) {
  return (
    <article className="card track-card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{track.name}</h3>
          <p className="card-subtitle">
            {track.country} • {track.type}
          </p>
        </div>
        <span className="badge badge-gold">Track</span>
      </div>

      <p className="support-line">{track.description}</p>

      <div className="track-bars">
        {weightBars(track)
          .filter((item) => item.value > 0)
          .map((item) => (
            <div key={item.label} className="track-bar">
              <div className="track-bar-header">
                <span>{item.label}</span>
                <strong>{Math.round(item.value * 100)}%</strong>
              </div>
              <div className="track-bar-track">
                <div className="track-bar-fill" style={{ width: `${item.value * 100}%` }} />
              </div>
            </div>
          ))}
      </div>
    </article>
  );
}
