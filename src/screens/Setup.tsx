import { useState } from "react";
import { CROPS } from "../data/kb";
import { AREA_UNITS, type AreaUnit } from "../lib/engine";
import { BIHAR_DISTRICTS } from "../lib/weather";
import type { Field, State } from "../lib/store";
import { CropArt } from "../components/CropArt";
import { Icon } from "../components/UI";

const today = () => new Date().toISOString().slice(0, 10);

export function Setup({
  state,
  onBack,
  onSave,
}: {
  state: State;
  onBack: () => void;
  onSave: (field: Field, name: string) => void;
}) {
  const [cropId, setCropId] = useState(state.field?.cropId ?? "paddy");
  const [area, setArea] = useState(String(state.field?.area ?? 1));
  const [unit, setUnit] = useState<AreaUnit>(state.field?.unit ?? "bigha");
  const [sowing, setSowing] = useState(state.field?.sowing ?? today());
  const [district, setDistrict] = useState(state.field?.district ?? state.district);
  const [name, setName] = useState(state.name);

  return (
    <div className="screen" style={{ paddingBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 2 }}>
        <button
          onClick={onBack}
          aria-label="Back"
          style={{ width: 44, height: 44, borderRadius: 13, border: "1.5px solid var(--hair)", background: "var(--card)", display: "grid", placeItems: "center", cursor: "pointer" }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
        </button>
        <div>
          <div className="label">Your field</div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>Three answers, once</div>
        </div>
      </div>

      <h1 className="display" style={{ marginTop: 16, fontSize: 32 }}>
        Tell us what you <em>grow</em>.
      </h1>
      <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
        Every dose after this is calculated for exactly this much land — no mental maths in the field.
      </p>

      <div style={{ marginTop: 20 }}>
        <div className="label" style={{ marginBottom: 9 }}>Crop</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {CROPS.map((c) => {
            const on = cropId === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCropId(c.id)}
                className="tap"
                style={{
                  padding: "9px 3px 7px",
                  borderRadius: 13,
                  border: "1.5px solid " + (on ? "var(--ink)" : "var(--hair)"),
                  background: on ? "#fff8e3" : "var(--card)",
                  boxShadow: on ? "var(--hard-sm)" : "none",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <CropArt art={c.art} size={30} muted={!on} />
                <span style={{ fontSize: 10.5, fontWeight: on ? 800 : 700, color: on ? "var(--ink)" : "var(--muted)" }}>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="label" style={{ marginBottom: 9 }}>Area</div>
        <div className="row" style={{ gap: 8 }}>
          <div className="stepper" style={{ flex: 1 }}>
            <button onClick={() => setArea((a) => String(Math.max(0.25, Math.round((Number(a) - 0.25) * 4) / 4)))}>−</button>
            <input value={area} onChange={(e) => setArea(e.target.value.replace(/[^0-9.]/g, ""))} inputMode="decimal" aria-label="Area" />
            <button onClick={() => setArea((a) => String(Math.round((Number(a) + 0.25) * 4) / 4))}>+</button>
          </div>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as AreaUnit)}
            className="field"
            style={{ flex: 1.2, appearance: "none", cursor: "pointer" }}
          >
            {AREA_UNITS.map((u) => (
              <option key={u.id} value={u.id}>{u.label}</option>
            ))}
          </select>
        </div>
        <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "7px 0 0", lineHeight: 1.45 }}>
          1 bigha (Patna) = 27,220 sq ft = 0.625 acre. 1 bigha = 20 kattha. If you farm in a different district, choose
          kattha or decimal to be exact.
        </p>
      </div>

      <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <div className="label" style={{ marginBottom: 9 }}>Sowing date</div>
          <input type="date" value={sowing} max={today()} onChange={(e) => setSowing(e.target.value)} className="field" />
        </div>
        <div>
          <div className="label" style={{ marginBottom: 9 }}>Your name</div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" className="field" />
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="label" style={{ marginBottom: 9 }}>District</div>
        <div className="scroll-x" style={{ paddingBottom: 6 }}>
          {BIHAR_DISTRICTS.map((d) => (
            <button
              key={d.name}
              onClick={() => setDistrict(d.name)}
              className="chip"
              style={{
                background: district === d.name ? "var(--ink)" : "transparent",
                color: district === d.name ? "var(--paper)" : "var(--muted)",
                borderColor: district === d.name ? "var(--ink)" : "var(--hair)",
              }}
            >
              {d.name}
            </button>
          ))}
        </div>
        <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "6px 0 0" }}>
          Used only for the local forecast that picks your spray hour.
        </p>
      </div>

      <button
        className="btn wide"
        style={{ marginTop: 22, minHeight: 58 }}
        onClick={() => onSave({ cropId, area: Number(area) || 1, unit, sowing, district }, name.trim())}
      >
        Save my field
        <Icon name="check" size={19} />
      </button>

      <p style={{ textAlign: "center", fontSize: 11.5, color: "var(--muted)", marginTop: 12 }}>
        Stored on this phone only. No account, no login, no data spent.
      </p>
    </div>
  );
}
