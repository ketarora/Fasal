import { cropById } from "../data/kb";
import { addDays, buildPlan, daysSince, money, sprayMath, type AreaUnit } from "../lib/engine";
import type { SprayWindow, Weather } from "../lib/weather";
import type { State } from "../lib/store";
import { CropArt } from "../components/CropArt";
import { SprayCard } from "../components/SprayCard";
import { Icon, Pill, Ring } from "../components/UI";

const KIND = {
  spray: { label: "Spray", tone: "chilli" as const, icon: "flask" as const },
  check: { label: "Check", tone: "marigold" as const, icon: "clock" as const },
  field: { label: "Field", tone: "green" as const, icon: "leaf" as const },
  safe: { label: "Harvest", tone: "indigo" as const, icon: "shield" as const },
};

export function Plan({
  state,
  weather,
  window,
  onCheck,
  onOpen,
  toggleDone,
}: {
  state: State;
  weather: Weather | null;
  window: SprayWindow | null;
  onCheck: () => void;
  onOpen: (id: string) => void;
  toggleDone: (id: string) => void;
}) {
  const field = state.field;
  const check = state.checks[0];
  const checkCrop = check ? cropById(check.cropId) : undefined;
  const condition = check && checkCrop ? checkCrop.conditions.find((c) => c.id === check.conditionId) : undefined;

  if (!check || !condition || !checkCrop) {
    return (
      <div className="screen">
        <div style={{ paddingTop: 8 }}>
          <div className="label">Your plan</div>
          <h1 className="display" style={{ marginTop: 8 }}>Nothing to do yet — <em>that is good news.</em></h1>
          <p className="muted" style={{ fontSize: 15, marginTop: 10 }}>
            Once you check a crop, this page becomes a dated calendar: what to spray, when to look again, and the first
            safe day to harvest.
          </p>
        </div>

        <div className="card" style={{ marginTop: 18, padding: 18, textAlign: "center", borderStyle: "dashed" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 12 }}>
            {(["paddy", "wheat", "tomato"] as const).map((a) => (
              <CropArt key={a} art={a} size={36} muted />
            ))}
          </div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>Your field is quiet</div>
          <p className="muted" style={{ fontSize: 13.5, margin: "6px 0 14px" }}>
            Walk it once. If something looks off, a 4-tap check takes under a minute.
          </p>
          <button className="btn wide" onClick={onCheck}>Check my crop</button>
        </div>

        <div style={{ marginTop: 18 }}>
          <SprayCard weather={weather} window={window} />
        </div>
      </div>
    );
  }

  const das = daysSince(checkCrop.id === field?.cropId ? (field?.sowing ?? new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10));
  const items = buildPlan({
    crop: checkCrop,
    condition,
    phiDays: condition.products[0]?.phiDays ?? null,
    daysToHarvest: checkCrop.daysToHarvest,
    das,
  });
  const doneCount = items.filter((i) => state.done[i.id]).length;
  const pct = Math.round((doneCount / items.length) * 100);
  const product = condition.products[0];
  const math = product
    ? sprayMath({ area: check.area, unit: check.unit as AreaUnit, waterPerAcre: checkCrop.sprayLitresPerAcre, product })
    : null;
  const phi = product?.phiDays ?? null;

  return (
    <div className="screen">
      <div style={{ paddingTop: 6 }}>
        <div className="between">
          <div className="label">Your plan</div>
          <Pill tone="green" icon="check">{doneCount}/{items.length} done</Pill>
        </div>
        <h1 className="display" style={{ marginTop: 8, fontSize: 32 }}>
          {condition.name.split(" ")[0]} <em>plan</em>
        </h1>
        <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>
          {checkCrop.name} · {check.area} {check.unit} · saved {new Date(check.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </p>
      </div>

      <div className="rail" style={{ marginTop: 12 }}>
        <span style={{ width: `${Math.max(4, pct)}%` }} />
      </div>

      {/* spray summary */}
      {product && math && (
        <div className="card" style={{ marginTop: 14, padding: 14 }}>
          <div className="between" style={{ alignItems: "flex-start" }}>
            <div>
              <div className="label" style={{ marginBottom: 3 }}>Stock to buy</div>
              <div style={{ fontWeight: 800, fontSize: 15.5 }}>{product.name}</div>
              <div className="muted" style={{ fontSize: 12.5 }}>{product.active}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 22 }}>{money(math.cost)}</div>
              <div className="muted" style={{ fontSize: 11.5, fontWeight: 700 }}>{math.packs} pack{math.packs > 1 ? "s" : ""} · {math.tanks} tanks</div>
            </div>
          </div>
          <hr className="dash" style={{ margin: "11px 0" }} />
          <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
            <span className="chip soft" style={{ height: 28, fontSize: 11.5 }}>{math.litres} L water</span>
            <span className="chip soft" style={{ height: 28, fontSize: 11.5 }}>{product.dosePerLitre} {product.unit}/litre</span>
            {phi !== null && <span className="chip soft" style={{ height: 28, fontSize: 11.5 }}>wait {phi} days</span>}
          </div>
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <SprayCard weather={weather} window={window} compact />
      </div>

      {/* timeline */}
      <div style={{ marginTop: 20 }}>
        <div className="label" style={{ marginBottom: 10 }}>Day by day</div>
        <div>
          {items.map((item, idx) => {
            const k = KIND[item.kind];
            const done = !!state.done[item.id];
            return (
              <div key={item.id} style={{ display: "flex", gap: 12 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "none", width: 34 }}>
                  <button
                    onClick={() => toggleDone(item.id)}
                    aria-label={done ? "Mark not done" : "Mark done"}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 99,
                      border: "1.8px solid " + (done ? "var(--green)" : "var(--ink)"),
                      background: done ? "var(--green)" : "var(--card)",
                      color: done ? "#fff" : "var(--muted)",
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      flex: "none",
                    }}
                  >
                    {done ? <Icon name="check" size={15} stroke={3} /> : <span className="num" style={{ fontSize: 10.5, fontWeight: 800 }}>{item.day}</span>}
                  </button>
                  {idx < items.length - 1 && <span style={{ flex: 1, width: 1.5, background: done ? "var(--green)" : "var(--hair)", margin: "3px 0", minHeight: 22 }} />}
                </div>
                <div style={{ flex: 1, paddingBottom: 16 }}>
                  <div className="between" style={{ alignItems: "baseline", gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 14.5, textDecoration: done ? "line-through" : "none", opacity: done ? 0.55 : 1 }}>
                      {item.title}
                    </span>
                    <span className="num" style={{ fontSize: 11, fontWeight: 800, color: "var(--muted)", whiteSpace: "nowrap" }}>
                      {item.day === 0 ? "Today" : addDays(item.day)}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 13, lineHeight: 1.45, marginTop: 2 }}>{item.detail}</div>
                  <span className={`pill ${k.tone}`} style={{ marginTop: 7, height: 20, fontSize: 9.5 }}>
                    {k.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* history */}
      {state.checks.length > 1 && (
        <div style={{ marginTop: 8 }}>
          <div className="label" style={{ marginBottom: 8 }}>Earlier checks</div>
          <div className="stack" style={{ gap: 8 }}>
            {state.checks.slice(1).map((c) => {
              const cc = cropById(c.cropId);
              const co = cc?.conditions.find((x) => x.id === c.conditionId);
              return (
                <button key={c.id} onClick={() => onOpen(c.id)} className="card tap between" style={{ width: "100%", textAlign: "left", padding: 11, boxShadow: "none", cursor: "pointer" }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{co?.name ?? "Check"}</div>
                    <div className="muted" style={{ fontSize: 11.5 }}>
                      {cc?.name} · {new Date(c.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {Math.round(c.confidence * 100)}%
                    </div>
                  </div>
                  <Icon name="check" size={15} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
        <button className="btn ghost sm" onClick={onCheck}>
          <Icon name="camera" size={16} /> Check again
        </button>
      </div>

      {phi !== null && (
        <div className="card" style={{ marginTop: 16, padding: 14, background: "var(--green-soft)", borderColor: "var(--green)", boxShadow: "none" }}>
          <div className="row" style={{ gap: 12 }}>
            <Ring value={1 - Math.min(1, phi / 30)} size={52} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: "var(--green-deep)" }}>Harvest safety</div>
              <div style={{ fontSize: 12.5, color: "var(--green-deep)", opacity: 0.85, lineHeight: 1.4, marginTop: 2 }}>
                Safe to pick from <b>{addDays(phi)}</b>. Grain picked before that can carry residue a buyer or lab will catch.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
