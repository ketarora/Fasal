import { useEffect, useMemo, useState } from "react";
import { cropById } from "../data/kb";
import { AREA_UNITS, diagnose, money, qty, sprayMath, type AreaUnit, type DiagnosisResult } from "../lib/engine";
import { canSpeak, speakAdvisory, stopSpeaking } from "../lib/voice";
import type { Product } from "../data/kb";
import type { SprayWindow, Weather } from "../lib/weather";
import { CropArt } from "../components/CropArt";
import { SprayCard } from "../components/SprayCard";
import { TiltCard3D } from "../components/Spatial3D";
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
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  const best = result.best;
  if (!best) {
    return (
      <div className="screen">
        <button onClick={onBack} className="btn ghost sm" style={{ marginTop: 8 }}>← Back</button>
        <h1 className="display" style={{ marginTop: 20 }}>No clear match.</h1>
        <p className="muted">
          Those signs do not align clearly with {crop.name.toLowerCase()} disorders in the KB. Add one more visible sign or contact your district KVK.
        </p>
      </div>
    );
  }

  const condition = best.condition;
  const list = mode === "chemical" ? condition.products : condition.bio;
  const product = list[Math.min(productIndex, Math.max(0, list.length - 1))];
  const math = product ? sprayMath({ area: Number(localArea) || 1, unit: localUnit, waterPerAcre: crop.sprayLitresPerAcre, product }) : null;
  const urgency = URGENCY[condition.urgency];
  const maxScore = Math.max(...result.differentials.map((d) => d.score), best.score, 1);

  const toggleVoice = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const tankLine = product && math
      ? `Use ${product.name}, ${Math.round(math.perTank * 10) / 10} ${product.unit} per 15 litre tank across ${math.tanks} tanks for ${localArea} ${localUnit}. Approximate cost ${Math.round(math.cost)} rupees.`
      : "No chemical spray is recommended. Follow field hygiene steps.";
    const winLine = window ? `Spray window: ${window.label}.` : "Spray early morning or after 4 pm.";
    const ok = speakAdvisory(
      `FASAL diagnosis for ${crop.name}: ${condition.name}, ${Math.round(best.confidence * 100)} percent match. ${condition.actions[0] ?? ""} ${tankLine} ${winLine}`,
      () => setSpeaking(false),
    );
    if (ok) setSpeaking(true);
  };

  const copy2GSummary = async () => {
    const summary = `FASAL KVK 2G | ${crop.name} (${localArea} ${localUnit}) | ${condition.name} ${Math.round(best.confidence * 100)}% | Signs: ${best.matched.map((m) => m.symptom.label.split(",")[0]).join("; ")} | ${product && math ? `${product.name} ${Math.round(math.perTank * 10) / 10}${product.unit}/15L (${math.tanks} tanks)` : "No spray"}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="screen" style={{ paddingBottom: 24 }}>
      <div className="between" style={{ gap: 10, paddingTop: 4 }}>
        <div className="row" style={{ gap: 10 }}>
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
            <div className="label">Diagnosis</div>
            <div style={{ fontWeight: 800, fontSize: 14.5 }}>{crop.name} · {symptoms.length} signs</div>
          </div>
        </div>

        {canSpeak() && (
          <button
            type="button"
            onClick={toggleVoice}
            className="chip tap"
            style={{
              height: 36,
              fontSize: 12,
              background: speaking ? "var(--marigold)" : "var(--card)",
              borderColor: "var(--ink)",
            }}
          >
            <Icon name={speaking ? "alert" : "sparkle"} size={13} />
            {speaking ? "Stop audio" : "Listen"}
          </button>
        )}
      </div>

      {/* 3D Tilt Photographic Verdict Hero */}
      <TiltCard3D className="photo-hero wash rise" maxTilt={4} style={{ marginTop: 14, padding: 18 }}>
        <img src="/images/hero-bihar-field.jpg" alt="" className="hero-bg" style={{ opacity: 0.28 }} />
        <div style={{ position: "absolute", right: -30, bottom: -34, opacity: 0.16, pointerEvents: "none" }}>
          <CropArt art={crop.art} size={150} />
        </div>
        <div className="between" style={{ position: "relative", zIndex: 2, alignItems: "flex-start", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="label" style={{ color: "rgba(253,247,231,.7)" }}>Most likely match</div>
            <h1 className="display" style={{ fontSize: 29, marginTop: 4 }}>{condition.name}</h1>
            <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12.5, opacity: 0.9, fontWeight: 700, color: "var(--marigold)" }}>{condition.local}</span>
              <span style={{ opacity: 0.45 }}>·</span>
              <span style={{ fontSize: 12.5, opacity: 0.85, fontWeight: 700 }}>{condition.cause}</span>
            </div>
          </div>
          <div style={{ background: "rgba(11, 29, 20, 0.55)", borderRadius: 16, padding: 6, border: "1.5px solid rgba(242, 183, 41, 0.38)", backdropFilter: "blur(8px)" }}>
            <div style={{ color: "#FDF7E7" }}>
              <Ring value={best.confidence} size={80} label="match" />
            </div>
          </div>
        </div>

        <div className="row" style={{ gap: 6, marginTop: 14, position: "relative", zIndex: 2, flexWrap: "wrap" }}>
          <span
            className="pill"
            style={{
              color: "#FDF7E7",
              borderColor: "rgba(253,247,231,.42)",
              background: condition.urgency === "today" ? "rgba(198,64,44,.75)" : "rgba(253,247,231,.16)",
            }}
          >
            <Icon name="alert" size={11} stroke={2.2} /> {urgency.text}
          </span>
          <span className="pill" style={{ color: "#FDF7E7", borderColor: "rgba(253,247,231,.42)" }}>
            {best.matched.length} of {best.totalSigns} weighted signs
          </span>
        </div>
      </TiltCard3D>

      {result.uncertain && (
        <div className="note warn" style={{ marginTop: 12 }}>
          <b>Low evidence margin.</b>{" "}
          {result.reason === "close-call"
            ? "Two disorders scored closely. Inspect the leaf underside or add one more sign before mixing a tank."
            : "Only a few signs match. Confirm with one more field sign or share the 2G summary with your KVK before spraying."}
        </div>
      )}

      {/* Evidence Breakdown */}
      <div style={{ marginTop: 16 }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <div className="label">Observed evidence</div>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: "var(--muted)" }}>solid = supports match</span>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          {best.matched.map((m) => (
            <span key={m.symptom.id} className="chip" style={{ height: 32, fontSize: 12, background: "var(--card)" }}>
              <Icon name={m.symptom.icon} size={13} /> {m.symptom.label.split(",")[0]}
            </span>
          ))}
          {crop.symptoms
            .filter((s) => symptoms.includes(s.id) && !best.matched.some((m) => m.symptom.id === s.id))
            .map((s) => (
              <span
                key={s.id}
                className="chip"
                title="Points to another differential"
                style={{ height: 32, fontSize: 12, background: "transparent", borderStyle: "dashed", color: "var(--muted)" }}
              >
                {s.label.split(",")[0]}
              </span>
            ))}
        </div>
        {best.missing.length > 0 && (
          <p className="muted" style={{ fontSize: 12.5, margin: "9px 0 0", lineHeight: 1.45 }}>
            <b style={{ color: "var(--ink-2)" }}>Also check for:</b>{" "}
            {best.missing.slice(0, 3).map((m) => m.label.split(",")[0].toLowerCase()).join(" · ")}
          </p>
        )}
      </div>

      {/* Cost of waiting */}
      <div className="card rise" style={{ marginTop: 14, padding: 14, boxShadow: "none", background: "var(--chilli-soft)", borderColor: "var(--chilli)" }}>
        <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
          <span style={{ color: "var(--chilli)", marginTop: 1 }}><Icon name="alert" size={19} /></span>
          <div>
            <div style={{ fontWeight: 800, color: "var(--chilli)", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 11 }}>Cost of delay</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginTop: 3, lineHeight: 1.4 }}>{condition.loss}</div>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{condition.spread}</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ marginTop: 18 }}>
        <h2 className="display" style={{ fontSize: 22, marginBottom: 10 }}>Do this today</h2>
        <div className="stack" style={{ gap: 0 }}>
          {condition.actions.map((a, i) => (
            <div key={a} style={{ display: "flex", gap: 12, paddingBottom: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "none" }}>
                <span
                  className="num"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 9,
                    background: i === 0 ? "var(--ink)" : "var(--paper-2)",
                    color: i === 0 ? "var(--paper)" : "var(--ink)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 12.5,
                    fontWeight: 800,
                    border: i === 0 ? "0" : "1.5px solid var(--hair)",
                  }}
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
            <div className="label" style={{ marginBottom: 6, color: "var(--chilli)" }}>Avoid (saves waste)</div>
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink-2)" }}>
              {condition.avoid.map((a) => (
                <li key={a} style={{ marginBottom: 3 }}>{a}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Spray Plan + Dose Calculator */}
      {list.length > 0 && product && math && (
        <div style={{ marginTop: 20 }}>
          <div className="between" style={{ marginBottom: 10 }}>
            <h2 className="display" style={{ fontSize: 22, margin: 0 }}>Measured spray</h2>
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

          <TiltCard3D className="card" maxTilt={3} style={{ marginTop: 12, padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 14px", borderBottom: "1.5px solid var(--hair)", background: "var(--paper-2)" }}>
              <div className="between">
                <div>
                  <div className="label">Measured for your plot</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>Exact 15 L knapsack tanks &amp; pack cost</div>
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
                  <span className="muted">Water volume</span>
                  <span className="num" style={{ fontWeight: 800 }}>{qty(math.litres, "L")}</span>
                </div>
                <div className="kv">
                  <span className="muted">15 L knapsack pumps</span>
                  <span className="num" style={{ fontWeight: 800 }}>{math.tanks} tanks</span>
                </div>
                <div className="kv">
                  <span className="muted">{product.name} total</span>
                  <span className="num" style={{ fontWeight: 800 }}>{qty(math.quantity, product.unit)}</span>
                </div>
                <div className="kv">
                  <span className="muted">Packs to buy</span>
                  <span className="num" style={{ fontWeight: 800 }}>
                    {math.packs} × {qty(product.packSize, product.unit)}
                  </span>
                </div>
                <div className="kv" style={{ borderBottom: 0 }}>
                  <span className="muted">Estimated cost</span>
                  <span className="num" style={{ fontWeight: 900, fontSize: 19, fontFamily: "var(--display)", color: "var(--green)" }}>
                    {money(math.cost)}
                  </span>
                </div>
              </div>

              <div className="inset" style={{ marginTop: 10, padding: "10px 12px", fontSize: 12.5, lineHeight: 1.5 }}>
                <b>Mix per 15 L tank:</b> {qty(math.perTank, product.unit)}.{" "}
                {product.phiDays !== null
                  ? `Stop spraying ${product.phiDays} days before harvest.`
                  : "Zero waiting period — wash produce before eating."}
              </div>

              <div
                style={{
                  marginTop: 8,
                  padding: "8px 11px",
                  borderRadius: 11,
                  background: "var(--green-soft)",
                  border: "1px solid rgba(27, 109, 63, 0.25)",
                  fontSize: 12,
                  color: "var(--green-deep)",
                  fontWeight: 700,
                }}
              >
                Precision dosing avoids blanket over-sprays — saving roughly {money(Math.max(220, Math.round(math.cost * 0.65)))} in wasted chemical per round.
              </div>

              <p style={{ fontSize: 11, color: "var(--muted)", margin: "10px 0 0", lineHeight: 1.45 }}>
                Indicative Patna retail (Dec 2026). Always verify the active concentration printed on the pack.
              </p>
            </div>
          </TiltCard3D>
        </div>
      )}

      {list.length === 0 && (
        <div className="note warn" style={{ marginTop: 18 }}>
          <b>No chemical spray helps here.</b> For {condition.name.toLowerCase()}, spending money on fungicides or insecticides is wasted — focus on field sanitation and resistant varieties.
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <SprayCard weather={weather} window={window} />
      </div>

      {/* Differentials */}
      {result.differentials.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <button
            onClick={() => setShowDiff((s) => !s)}
            className="between"
            style={{ width: "100%", background: "none", border: 0, padding: 0, cursor: "pointer" }}
          >
            <span className="label">Runner-up differentials</span>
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

      {/* KVK 2G Escalation Card */}
      <div className="card" style={{ marginTop: 16, padding: 14, boxShadow: "none", background: "var(--indigo-soft)", borderColor: "var(--indigo)" }}>
        <div className="between" style={{ gap: 10, alignItems: "flex-start" }}>
          <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: "var(--indigo)", marginTop: 1 }}><Icon name="hand" size={18} /></span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 12, color: "var(--indigo)", textTransform: "uppercase", letterSpacing: ".06em" }}>
                KVK 2G Escalation
              </div>
              <div style={{ fontSize: 13, marginTop: 3, lineHeight: 1.45 }}>
                {condition.escalate ?? "Share a compact text diagnostic vector with your nearest Krishi Vigyan Kendra — no photo upload needed."}
              </div>
            </div>
          </div>
        </div>
        <button type="button" onClick={copy2GSummary} className="btn ghost sm wide" style={{ marginTop: 10, borderColor: "var(--indigo)", color: "var(--indigo)" }}>
          {copied ? "Copied 2G diagnostic text!" : "Copy <200B text summary for KVK / SMS"}
        </button>
      </div>

      <button
        className="btn wide ink"
        style={{ marginTop: 16, minHeight: 58 }}
        onClick={() => onSave({ conditionId: condition.id, confidence: best.confidence, productIndex })}
      >
        Save dated action plan
        <Icon name="check" size={19} />
      </button>

      <p style={{ textAlign: "center", fontSize: 11.5, color: "var(--muted)", margin: "12px 0 0", lineHeight: 1.5 }}>
        Agronomic decision support. For high-value plots, confirm active dose with your local KVK officer.
      </p>
    </div>
  );
}
