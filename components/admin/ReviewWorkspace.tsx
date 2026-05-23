"use client";

import { useMemo, useState, useTransition } from "react";
import type { CarRecord } from "@/lib/domain";
import { CarCard } from "@/components/cars/CarCard";

interface ReviewWorkspaceProps {
  initialCars: CarRecord[];
}

type Draft = {
  brand: string;
  model: string;
  version: string;
  year: string;
  category: string;
  rarity: string;
  fuel: string;
  powerCv: string;
  torqueKgfm: string;
  weightKg: string;
  powerToWeightKgPerCv: string;
  zeroToHundredSeconds: string;
  topSpeedKmh: string;
  cityConsumptionKml: string;
  roadConsumptionKml: string;
  traction: string;
  gearbox: string;
  frontSuspension: string;
  rearSuspension: string;
  frontBrake: string;
  rearBrake: string;
  lengthMm: string;
  widthMm: string;
  heightMm: string;
  wheelbaseMm: string;
  notes: string;
  reviewStatus: "needs_review" | "approved" | "rejected";
};

function buildDraft(car: CarRecord): Draft {
  return {
    brand: car.brand ?? "",
    model: car.model ?? "",
    version: car.version ?? "",
    year: car.year ? String(car.year) : "",
    category: car.category ?? "",
    rarity: car.rarity ?? "comum",
    fuel: car.fuel ?? "",
    powerCv: car.powerCv?.toString() ?? "",
    torqueKgfm: car.torqueKgfm?.toString() ?? "",
    weightKg: car.weightKg?.toString() ?? "",
    powerToWeightKgPerCv: car.powerToWeightKgPerCv?.toString() ?? "",
    zeroToHundredSeconds: car.zeroToHundredSeconds?.toString() ?? "",
    topSpeedKmh: car.topSpeedKmh?.toString() ?? "",
    cityConsumptionKml: car.cityConsumptionKml?.toString() ?? "",
    roadConsumptionKml: car.roadConsumptionKml?.toString() ?? "",
    traction: car.traction ?? "",
    gearbox: car.gearbox ?? "",
    frontSuspension: car.frontSuspension ?? "",
    rearSuspension: car.rearSuspension ?? "",
    frontBrake: car.frontBrake ?? "",
    rearBrake: car.rearBrake ?? "",
    lengthMm: car.lengthMm?.toString() ?? "",
    widthMm: car.widthMm?.toString() ?? "",
    heightMm: car.heightMm?.toString() ?? "",
    wheelbaseMm: car.wheelbaseMm?.toString() ?? "",
    notes: car.notes ?? "",
    reviewStatus: "needs_review",
  };
}

function numberOrNull(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const numeric = Number(trimmed.replace(",", "."));
  return Number.isFinite(numeric) ? numeric : null;
}

function stringOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function ReviewWorkspace({ initialCars }: ReviewWorkspaceProps) {
  const [cars, setCars] = useState(initialCars);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(
    () => Object.fromEntries(initialCars.map((car) => [car.id, buildDraft(car)])),
  );
  const [isPending, startTransition] = useTransition();

  const count = useMemo(() => cars.length, [cars.length]);

  function updateDraft(carId: string, key: keyof Draft, value: string) {
    setDrafts((current) => ({
      ...current,
      [carId]: {
        ...current[carId],
        [key]: value,
      },
    }));
  }

  async function persist(carId: string, reviewStatus: Draft["reviewStatus"]) {
    const draft = drafts[carId];
    if (!draft) return;

    const payload = {
      brand: stringOrNull(draft.brand),
      model: stringOrNull(draft.model),
      version: stringOrNull(draft.version),
      year: numberOrNull(draft.year),
      category: stringOrNull(draft.category) || null,
      rarity: stringOrNull(draft.rarity) ?? "comum",
      fuel: stringOrNull(draft.fuel),
      powerCv: numberOrNull(draft.powerCv),
      torqueKgfm: numberOrNull(draft.torqueKgfm),
      weightKg: numberOrNull(draft.weightKg),
      powerToWeightKgPerCv: numberOrNull(draft.powerToWeightKgPerCv),
      zeroToHundredSeconds: numberOrNull(draft.zeroToHundredSeconds),
      topSpeedKmh: numberOrNull(draft.topSpeedKmh),
      cityConsumptionKml: numberOrNull(draft.cityConsumptionKml),
      roadConsumptionKml: numberOrNull(draft.roadConsumptionKml),
      traction: stringOrNull(draft.traction),
      gearbox: stringOrNull(draft.gearbox),
      frontSuspension: stringOrNull(draft.frontSuspension),
      rearSuspension: stringOrNull(draft.rearSuspension),
      frontBrake: stringOrNull(draft.frontBrake),
      rearBrake: stringOrNull(draft.rearBrake),
      lengthMm: numberOrNull(draft.lengthMm),
      widthMm: numberOrNull(draft.widthMm),
      heightMm: numberOrNull(draft.heightMm),
      wheelbaseMm: numberOrNull(draft.wheelbaseMm),
      notes: stringOrNull(draft.notes),
      reviewStatus,
    };

    const response = await fetch(`/api/admin/cars/${carId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error ?? "Falha ao salvar revisao.");
    }

    return data.car as CarRecord;
  }

  function handleAction(carId: string, reviewStatus: Draft["reviewStatus"]) {
    startTransition(() => {
      void (async () => {
        try {
          const updated = await persist(carId, reviewStatus);
          if (!updated) return;

          if (reviewStatus !== "needs_review") {
            setCars((current) => current.filter((car) => car.id !== carId));
            setDrafts((current) => {
              const next = { ...current };
              delete next[carId];
              return next;
            });
          } else {
            setCars((current) => current.map((car) => (car.id === carId ? updated : car)));
          }
        } catch (error) {
          window.alert(error instanceof Error ? error.message : "Falha ao salvar revisao.");
        }
      })();
    });
  }

  if (count === 0) {
    return <div className="empty-state">Nao ha carros pendentes de revisao no momento.</div>;
  }

  return (
    <div className="admin-list">
      <div className="panel">
        <h2 className="panel-title">Carros pendentes</h2>
        <p className="section-note">
          Revise os dados importados, corrija o que precisar e depois aprove ou rejeite cada carro.
        </p>
        <div className="admin-meta" style={{ marginTop: 12 }}>
          <span className="badge badge-accent">{count} pendentes</span>
          <span className="badge badge-teal">Atualizacao em tempo real</span>
        </div>
      </div>

      {cars.map((car) => {
        const draft = drafts[car.id];
        if (!draft) return null;

        return (
          <div key={car.id} className="card admin-card">
            <div className="admin-head">
              <div>
                <h3 className="card-title">
                  {car.brand ?? "Sem marca"} {car.model ?? "Sem modelo"}
                </h3>
                <p className="card-subtitle">{car.sourceUrl}</p>
              </div>
              <div className="badges">
                <span className="badge badge-accent">{car.reviewStatus}</span>
                {car.category ? <span className="badge badge-teal">{car.category}</span> : null}
              </div>
            </div>

            <CarCard car={car} />

            <div className="form-grid two">
              {(
                [
                  ["brand", "Marca"],
                  ["model", "Modelo"],
                  ["version", "Versao"],
                  ["year", "Ano"],
                  ["category", "Classe"],
                  ["rarity", "Raridade"],
                  ["fuel", "Combustivel"],
                  ["powerCv", "Potencia cv"],
                  ["torqueKgfm", "Torque kgfm"],
                  ["weightKg", "Peso kg"],
                  ["powerToWeightKgPerCv", "Peso/potencia"],
                  ["zeroToHundredSeconds", "0-100 s"],
                  ["topSpeedKmh", "Velocidade max km/h"],
                  ["cityConsumptionKml", "Consumo urbano"],
                  ["roadConsumptionKml", "Consumo rodoviario"],
                  ["traction", "Tracao"],
                  ["gearbox", "Cambio"],
                  ["frontSuspension", "Suspensao dianteira"],
                  ["rearSuspension", "Suspensao traseira"],
                  ["frontBrake", "Freio dianteiro"],
                  ["rearBrake", "Freio traseiro"],
                  ["lengthMm", "Comprimento mm"],
                  ["widthMm", "Largura mm"],
                  ["heightMm", "Altura mm"],
                  ["wheelbaseMm", "Entre-eixos mm"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="field">
                  <label htmlFor={`${car.id}-${key}`}>{label}</label>
                  {key === "category" ? (
                    <select
                      id={`${car.id}-${key}`}
                      className="select"
                      value={draft[key]}
                      onChange={(event) => updateDraft(car.id, key, event.target.value)}
                    >
                      <option value="">Selecione</option>
                      <option value="popular">popular</option>
                      <option value="compacto">compacto</option>
                      <option value="sedan">sedan</option>
                      <option value="suv">suv</option>
                      <option value="picape">picape</option>
                      <option value="esportivo">esportivo</option>
                      <option value="luxo">luxo</option>
                      <option value="supercarro">supercarro</option>
                      <option value="classico">classico</option>
                      <option value="eletrico">eletrico</option>
                      <option value="hibrido">hibrido</option>
                    </select>
                  ) : key === "rarity" ? (
                    <select
                      id={`${car.id}-${key}`}
                      className="select"
                      value={draft[key]}
                      onChange={(event) => updateDraft(car.id, key, event.target.value)}
                    >
                      <option value="comum">comum</option>
                      <option value="incomum">incomum</option>
                      <option value="raro">raro</option>
                      <option value="epico">epico</option>
                      <option value="lendario">lendario</option>
                    </select>
                  ) : (
                    <input
                      id={`${car.id}-${key}`}
                      className="input"
                      value={draft[key]}
                      onChange={(event) => updateDraft(car.id, key, event.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="field">
              <label htmlFor={`${car.id}-notes`}>Notas</label>
              <textarea
                id={`${car.id}-notes`}
                className="textarea"
                value={draft.notes}
                onChange={(event) => updateDraft(car.id, "notes", event.target.value)}
              />
            </div>

            <div className="admin-actions">
              <button className="button-secondary" type="button" disabled={isPending} onClick={() => handleAction(car.id, "approved")}>
                Aprovar
              </button>
              <button className="button" type="button" disabled={isPending} onClick={() => handleAction(car.id, "needs_review")}>
                Salvar e manter
              </button>
              <button className="button-ghost" type="button" disabled={isPending} onClick={() => handleAction(car.id, "rejected")}>
                Rejeitar
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
