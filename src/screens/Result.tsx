import { useMemo, useState } from "react";
import { cropById } from "../data/kb";
import { AREA_UNITS, diagnose, money, qty, sprayMath, type AreaUnit, type DiagnosisResult } from "../lib/engine";
import type { Product } from "../data/kb";
import type { SprayWindow, Weather } from "../lib/weather";
import { CropArt } from "../components/CropArt";
import { SprayCard } from "../components/SprayCard";
import { Icon, Ring } from "../components/UI";

const URGENCY: Record<string, { tone: "chilli" | "marigold" | "green"; text: string }> = {
  today: { tone: "chilli", text: "Act today" },
  "this-week": { tone: "marigold", text: "This week" },
  watch: { tone: "green", text: "Watch it" },
};

function ProductCard({
  product,
  active,
  onClick,
}: {
  product: Product;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button className="option" data-on={active} onClick={onClick} style={{ padding: 12 }}>
      <span className="optbox" data-on={active} style={{ borderRadius: 99 }}>
        {active && <Icon name="check" size={13} stroke={3} />}
      </span>
      <span style={{ flex: 1 }}>
        <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ fontWeight: 800, fontSize: 14.5 }}>{product.name}</span>
          <span className="num" style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)", whiteSpace: "nowrap" }}>
            {product.dosePerLitre} {product.unit}/L
          </span>
        </span>
        <span style={{ display: "block", fontSize: 12, color: "var(--muted)", marginTop: 1 }}>{product.active}</span>
        <span style={{ display: "block", fontSize: 12, marginTop: 4, lineHeight: 1.4 }}>{product.note}</span>
        {product.phiDays !== null && (
          <span style={{ display: "inline-block", marginTop: 6, fontSize: 11, fontWeight: 800, color: "var(--green)" }}>
            Wait {product.phiDays} days before harvest
          </span>
        )}
      </span>
    </button>
  );
}

export function Result({
  cropId,
  symptoms,
  area,
  unit,
  weather,
  window,
  onBack,
  onSave,
}: {
  cropId: string;
  symptoms: string[];
  area: number;
  unit: AreaUnit;
  weather: Weather | null;
  window: SprayWindow | null;
  onBack: () => void;
  onSave: (args: { conditionId: string; confidence: number; productIndex: number }) => void;
}) {
  const crop = cropById(cropId)!;
  const result: DiagnosisResult = useMemo(() => diagnose(crop, symptoms), [crop, symptoms]);
  const [mode, setMode] = useState<"chemical" | "bio">("chemical");
  const [productIndex, setProductIndex] = useState(0);
  const [localArea, setLocalArea] = useState(String(area));
  const [localUnit, setLocalUnit] = useState<AreaUnit>(unit);
  const [showDiff, setShowDiff] = useState(false);

  const best = result.best;
  if (!best) {
    return (
      <div className="screen">
        <button onClick={onBack} className="btn ghost sm" style={{ marginTop: 8 }}>← Back</button>
        <h1 className="display" style={{ marginTop: 20 }}>No clear match.</h1>
        <p className="muted">Those signs do not line up with anything in our books for {crop.name.toLowerCase()}. Try adding one more sign, or send a photo to your KVK.</p>
      </div>
    );
  }

  const condition = best.condition;
  const list = mode === "chemical" ? condition.products : condition.bio;
  const product = list[Math.min(productIndex, Math.max(0, list.length - 1))];
  const math = product ? sprayMath({ area: Number(localArea) || 1, unit: localUnit, waterPerAcre: crop.sprayLitresPerAcre, product }) : null;
  const urgency = URGENCY[condition.urgency];
  const maxScore = Math.max(...result.differentials.map((d) => d.score), best.score, 1);

  return (
    <div className="screen" style={{ paddingBottom: 22 }}>
      <div className="row" style={{ gap: 10, paddingTop: 2 }}>
        <button
          onClick={onBack}
          aria-label="Back"
          style={{ width: 44, height: 44, borderRadius: 13, border: "1.5px solid var(--hair)", background: "var(--card)", display: "grid", placeItems: "center", cursor: "pointer" }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
        </button>
        <div style={{ flex: 1 }}>
          <div className="label">Diagnosis</div>
          <div style={{ fontWeight: 800, fontSize: 14.5 }}>{crop.name} · {symptoms.length} signs</div>
        </div>
      </div>

      {/* verdict */}
      <div className="card wash rise" style={{ marginTop: 14, padding: 18, overflow: "hidden", border: "2px solid var(--ink)" }}>
        <div style={{ position: "absolute", right: -30, bottom: -34, opacity: 0.16 }}>
          <CropArt art={crop.art} size={150} />
        </div>
        <div className="between" style={{ position: "relative", alignItems: "flex-start", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="label" style={{ color: "rgba(253,247,231,.6)" }}>Most likely</div>
            <h1 className="display" style={{ fontSize: 30, marginTop: 4 }}>{condition.name}</h1>
            <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12.5, opacity: 0.82, fontWeight: 700 }}>{condition.local}</span>
              <span style={{ opacity: 0.4 }}>·</span>
              <span style={{ fontSize: 12.5, opacity: 0.82, fontWeight: 700 }}>{condition.cause}</span>
            </div>
          </div>
          <div style={{ background: "rgba(253,247,231,.1)", borderRadius: 16, padding: 6, border: "1.5px solid rgba(253,247,231,.22)" }}>
            <div style={{ color: "#FDF7E7" }}>
              <Ring value={best.confidence} size={82} label="match" />
            </div>
          </div>
        </div>

        <div className="row" style={{ gap: 6, marginTop: 14, position: "relative", flexWrap: "wrap" }}>
          <span
            className="pill"
            style={{
              color: "#FDF7E7",
              borderColor: "rgba(253,247,231,.42)",
              background: condition.urgency === "today" ? "rgba(198,64,44,.55)" : "rgba(253,247,231,.14)",
            }}
          >
            <Icon name="alert" size={11} stroke={2.2} /> {urgency.text}
          </span>
          <span className="pill" style={{ color: "#FDF7E7", borderColor: "rgba(253,247,231,.42)" }}>
            {best.matched.length} of {best.totalSigns} signs match
          </span>
        </div>
      </div>

      {result.uncertain && (
        <div className="note warn" style={{ marginTop: 12 }}>
          <b>The picture is not complete.</b>{" "}
          {result.reason === "close-call"
            ? "Two problems fit almost equally. Add one more sign, or check the underside of a leaf before you spend money."
            : "We have too few signs to be confident. Add another sign — or send a photo to your KVK before spraying."}
        </div>
      )}

      {/* what we saw */}
      <div style={{ marginTop: 18 }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <div className="label">What you told us</div>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--muted)" }}>solid = fits this</span>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          {best.matched.map((m) => (
            <span key={m.symptom.id} className="chip" style={{ height: 32, fontSize: 12.5, background: "var(--card)" }}>
              <Icon name={m.symptom.icon} size={13} /> {m.symptom.label.split(",")[0]}
            </span>
          ))}
          {crop.symptoms
            .filter((s) => symptoms.includes(s.id) && !best.matched.some((m) => m.symptom.id === s.id))
            .map((s) => (
              <span
                key={s.id}
                className="chip"
                title="This sign points at a different problem"
                style={{ height: 32, fontSize: 12.5, background: "transparent", borderStyle: "dashed", color: "var(--muted)" }}
              >
                {s.label.split(",")[0]}
              </span>
            ))}
        </div>
        {best.matched.length < symptoms.length && (
          <p className="muted" style={{ fontSize: 12, margin: "8px 0 0", lineHeight: 1.4 }}>
            The dashed sign points at a different problem — that is why the match is not higher.
          </p>
        )}
        {best.missing.length > 0 && (
          <p className="muted" style={{ fontSize: 12.5, margin: "10px 0 0", lineHeight: 1.45 }}>
            <b style={{ color: "var(--ink-2)" }}>Not seen:</b>{" "}
            {best.missing.slice(0, 3).map((m) => m.label.split(",")[0].toLowerCase()).join(" · ")} — if any of these appear, add them to the check.
          </p>
        )}
      </div>

      {/* loss */}
      <div className="card rise" style={{ marginTop: 16, padding: 14, boxShadow: "none", background: "var(--chilli-soft)", borderColor: "var(--chilli)" }}>
        <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
          <span style={{ color: "var(--chilli)", marginTop: 1 }}><Icon name="alert" size={19} /></span>
          <div>
            <div style={{ fontWeight: 800, color: "var(--chilli)", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 11 }}>Cost of waiting</div>
            <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 3, lineHeight: 1.4 }}>{condition.loss}</div>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{condition.spread}</div>
          </div>
        </div>
      </div>

      {/* actions */}
      <div style={{ marginTop: 20 }}>
        <h2 className="display" style={{ fontSize: 22, marginBottom: 10 }}>Do this today</h2>
        <div className="stack" style={{ gap: 0 }}>
          {condition.actions.map((a, i) => (
            <div key={a} style={{ display: "flex", gap: 12, paddingBottom: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "none" }}>
                <span
                  className="num"
                  style={{ width: 26, height: 26, borderRadius: 9, background: i === 0 ? "var(--ink)" : "var(--paper-2)", color: i === 0 ? "var(--paper)" : "var(--ink)", display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 800, border: i === 0 ? "0" : "1.5px solid var(--hair)" }}
                >
                  {i + 1}
                </span>
                {i < condition.actions.length - 1 && <span style={{ flex: 1, width: 1.5, background: "var(--hair)", marginTop: 3 }} />}
              </div>
              <p style={{ margin: "2px 0 0", fontSize: 14.5, lineHeight: 1.45 }}>{a}</p>
            </div>
          ))}
        </div>

        {condition.avoid.length > 0 && (
          <div className="card" style={{ padding: 12, marginTop: 4, boxShadow: "none", background: "transparent", borderStyle: "dashed" }}>
            <div className="label" style={{ marginBottom: 6, color: "var(--chilli)" }}>Do not</div>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink-2)" }}>
              {condition.avoid.map((a) => (
                <li key={a} style={{ marginBottom: 3 }}>{a}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* spray plan */}
      {list.length > 0 && product && math && (
        <div style={{ marginTop: 22 }}>
          <div className="between" style={{ marginBottom: 10 }}>
            <h2 className="display" style={{ fontSize: 22, margin: 0 }}>Your spray</h2>
            <div className="row" style={{ gap: 4, background: "var(--paper-2)", padding: 3, borderRadius: 11, border: "1px solid var(--hair)" }}>
              {(["chemical", "bio"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setProductIndex(0);
                  }}
                  style={{
                    border: 0,
                    background: mode === m ? "var(--card)" : "transparent",
                    color: mode === m ? "var(--ink)" : "var(--muted)",
                    fontWeight: 800,
                    fontSize: 11.5,
                    padding: "5px 9px",
                    borderRadius: 8,
                    cursor: "pointer",
                    boxShadow: mode === m ? "0 1px 2px rgba(22,35,28,.12)" : "none",
                  }}
                >
                  {m === "chemical" ? "Chemical" : "Low-cost bio"}
                </button>
              ))}
            </div>
          </div>

          <div className="stack">
            {list.map((p, i) => (
              <ProductCard key={p.name} product={p} active={i === productIndex} onClick={() => setProductIndex(i)} />
            ))}
          </div>

          {/* dose calculator */}
          <div className="card" style={{ marginTop: 12, padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 14px", borderBottom: "1.5px solid var(--hair)", background: "var(--paper-2)" }}>
              <div className="between">
                <div>
                  <div className="label">Measured for your field</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>Not for one acre — for your land.</div>
                </div>
                <Icon name="tank" size={22} />
              </div>
            </div>

            <div style={{ padding: 14 }}>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <div className="stepper" style={{ flex: 1 }}>
                  <button onClick={() => setLocalArea((a) => String(Math.max(0.25, Math.round((Number(a) - 0.25) * 4) / 4)))} aria-label="Less">−</button>
                  <input
                    value={localArea}
                    onChange={(e) => setLocalArea(e.target.value.replace(/[^0-9.]/g, ""))}
                    inputMode="decimal"
                    aria-label="Area"
                  />
                  <button onClick={() => setLocalArea((a) => String(Math.round((Number(a) + 0.25) * 4) / 4))} aria-label="More">+</button>
                </div>
                <div style={{ flex: 1.1, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                  {AREA_UNITS.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => setLocalUnit(u.id)}
                      className="tap"
                      style={{
                        height: 26,
                        fontSize: 11,
                        fontWeight: 800,
                        borderRadius: 7,
                        border: "1.5px solid " + (localUnit === u.id ? "var(--ink)" : "var(--hair)"),
                        background: localUnit === u.id ? "var(--ink)" : "transparent",
                        color: localUnit === u.id ? "var(--paper)" : "var(--muted)",
                        cursor: "pointer",
                      }}
                    >
                      {u.short}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <div className="kv">
                  <span className="muted">Water needed</span>
                  <span className="num" style={{ fontWeight: 800 }}>{qty(math.litres, "L")}</span>
                </div>
                <div className="kv">
                  <span className="muted">Knapsack tanks (15 L)</span>
                  <span className="num" style={{ fontWeight: 800 }}>{math.tanks} tanks</span>
                </div>
                <div className="kv">
                  <span className="muted">{product.name}</span>
                  <span className="num" style={{ fontWeight: 800 }}>{qty(math.quantity, product.unit)}</span>
                </div>
                <div className="kv">
                  <span className="muted">Buy</span>
                  <span className="num" style={{ fontWeight: 800 }}>
                    {math.packs} × {qty(product.packSize, product.unit)}
                  </span>
                </div>
                <div className="kv" style={{ borderBottom: 0 }}>
                  <span className="muted">Approx. cost</span>
                  <span className="num" style={{ fontWeight: 900, fontSize: 19, fontFamily: "var(--display)" }}>{money(math.cost)}</span>
                </div>
              </div>

              <div className="inset" style={{ marginTop: 10, padding: "10px 12px", fontSize: 12.5, lineHeight: 1.5 }}>
                <b>Per tank:</b> {qty(math.perTank, product.unit)} in 15 L of water.{" "}
                {product.phiDays !== null
                  ? `Stop spraying ${product.phiDays} days before you pick.`
                  : "No waiting period — but still wash the crop before eating."}
              </div>

              <p style={{ fontSize: 11, color: "var(--muted)", margin: "10px 0 0", lineHeight: 1.45 }}>
                Prices are indicative Patna retail (Nov 2026). Always match the printed label dose on the pack you buy —
                a different brand can have a different concentration.
              </p>
            </div>
          </div>
        </div>
      )}

      {list.length === 0 && (
        <div className="note warn" style={{ marginTop: 18 }}>
          <b>No spray will fix this.</b> For {condition.name.toLowerCase()}, the effective actions are field hygiene and
          variety choice — buying a chemical here would waste your money.
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <SprayCard weather={weather} window={window} />
      </div>

      {/* differentials */}
      {result.differentials.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <button
            onClick={() => setShowDiff((s) => !s)}
            className="between"
            style={{ width: "100%", background: "none", border: 0, padding: 0, cursor: "pointer" }}
          >
            <span className="label">Also considered</span>
            <span style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)" }}>{showDiff ? "Hide" : "Show"}</span>
          </button>
          <div className="stack" style={{ marginTop: 10, display: showDiff ? "block" : "none" }}>
            {result.differentials.map((d) => (
              <div key={d.condition.id} className="card" style={{ padding: 12, boxShadow: "none" }}>
                <div className="between" style={{ marginBottom: 6 }}>
                  <span style={{ fontWeight: 800, fontSize: 13.5 }}>{d.condition.name}</span>
                  <span className="num" style={{ fontSize: 11.5, fontWeight: 800, color: "var(--muted)" }}>
                    {Math.round(d.confidence * 100)}%
                  </span>
                </div>
                <div style={{ height: 4, borderRadius: 99, background: "var(--paper-2)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(d.score / maxScore) * 100}%`, background: "var(--muted)", opacity: 0.45 }} />
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                  Matches {d.matched.map((m) => m.symptom.label.split(",")[0].toLowerCase()).join(", ")}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {condition.escalate && (
        <div className="card" style={{ marginTop: 16, padding: 14, boxShadow: "none", background: "var(--indigo-soft)", borderColor: "var(--indigo)" }}>
          <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: "var(--indigo)", marginTop: 1 }}><Icon name="hand" size={18} /></span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: "var(--indigo)", textTransform: "uppercase", letterSpacing: ".06em" }}>When to ask a human</div>
              <div style={{ fontSize: 13.5, marginTop: 3, lineHeight: 1.45 }}>{condition.escalate}</div>
            </div>
          </div>
        </div>
      )}

      <button
        className="btn wide ink"
        style={{ marginTop: 18, minHeight: 58 }}
        onClick={() => onSave({ conditionId: condition.id, confidence: best.confidence, productIndex })}
      >
        Save this plan
        <Icon name="check" size={19} />
      </button>

      <p style={{ textAlign: "center", fontSize: 11.5, color: "var(--muted)", margin: "12px 0 0", lineHeight: 1.5 }}>
        This is decision support, not a prescription. For a crop worth more than ₹20,000, a ₹0 call to your KVK is
        always cheaper than a wrong spray.
      </p>
    </div>
  );
}
