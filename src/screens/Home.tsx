import { useState } from "react";
import { cropById, stageFor } from "../data/kb";
import type { SprayWindow, Weather } from "../lib/weather";
import { daysSince, todayLabel } from "../lib/engine";
import type { State } from "../lib/store";
import { CropArt, Rosette } from "../components/CropArt";
import { SprayCard } from "../components/SprayCard";
import { FieldDiorama3D, TiltCard3D } from "../components/Spatial3D";
import { Icon, Pill } from "../components/UI";

const greeting = (): string => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

function advisories(cropId: string, das: number, weather: Weather | null) {
  const out: { icon: "drop" | "bug" | "sun" | "leaf"; title: string; detail: string; tone: "warn" | "good" | "info" }[] = [];
  const humid = (weather?.now.humidity ?? 60) > 78;
  const rainSoon = (weather?.now.rainChance ?? 0) > 45;

  if (humid && rainSoon) {
    out.push({
      icon: "drop",
      title: "High-humidity fungal alert",
      detail: "Humidity above 78% with rain ahead triggers paddy blast and late blight. Walk the lower leaves at dawn.",
      tone: "warn",
    });
  }
  if (cropId === "mustard" && das > 40) {
    out.push({
      icon: "bug",
      title: "Mustard aphid watch",
      detail: "Past bolting, aphids cluster on the top 10 cm shoots. Check 10 plants across two bunds twice a week.",
      tone: "warn",
    });
  }
  if (cropId === "paddy" && das >= 30 && das <= 70) {
    out.push({
      icon: "bug",
      title: "Stem borer tillering window",
      detail: "Part paddy clumps and look for a dried central shoot ('dead heart') before panicle emergence.",
      tone: "info",
    });
  }
  if (cropId === "potato" || cropId === "tomato") {
    out.push({
      icon: "sun",
      title: "Irrigate ridges before noon",
      detail: "Evening overhead watering leaves foliage wet overnight — the fastest trigger for blight.",
      tone: "good",
    });
  }
  if (cropId === "wheat" && das >= 45) {
    out.push({
      icon: "leaf",
      title: "Stripe rust finger test",
      detail: "Rub suspect leaves between thumb and finger. Yellow-orange dust means stripe rust — treat same day.",
      tone: "warn",
    });
  }
  if (!out.length) {
    out.push({
      icon: "leaf",
      title: "Two-minute corner scout",
      detail: "Inspect 10 plants in three corners before buying any spray. Early spot control saves 70% input cost.",
      tone: "good",
    });
  }
  return out.slice(0, 2);
}

export function Home({
  state,
  weather,
  window,
  onCheck,
  onSetup,
  onQuickDemo,
  onPlan,
  onOpenCheck,
}: {
  state: State;
  weather: Weather | null;
  window: SprayWindow | null;
  onCheck: () => void;
  onSetup: () => void;
  onQuickDemo: () => void;
  onPlan: () => void;
  onOpenCheck: (id: string) => void;
}) {
  const [show3DPlot, setShow3DPlot] = useState(false);
  const field = state.field;
  const crop = field ? cropById(field.cropId) : undefined;
  const das = field ? daysSince(field.sowing) : 0;
  const stage = crop ? stageFor(crop, das) : "";
  const toHarvest = crop ? Math.max(0, crop.daysToHarvest - das) : 0;
  const pct = crop ? Math.min(100, Math.round((das / crop.daysToHarvest) * 100)) : 0;
  const last = state.checks[0];
  const lastCrop = last ? cropById(last.cropId) : undefined;
  const lastCond = last && lastCrop ? lastCrop.conditions.find((c) => c.id === last.conditionId) : undefined;

  return (
    <div className="screen">
      <div className="rise" style={{ paddingTop: 4 }}>
        <div className="between" style={{ marginBottom: 6 }}>
          <div className="label">{todayLabel()}</div>
          <span className="pill green" style={{ height: 20, fontSize: 9.5 }}>
            Bihar Agronomy KB
          </span>
        </div>
        <h1 className="display">
          {greeting()}
          {state.name ? (
            <>
              , <em>{state.name}</em>.
            </>
          ) : (
            ", kisan."
          )}
        </h1>
        <p className="muted" style={{ margin: "8px 0 0", fontSize: 14.5, maxWidth: "36ch" }}>
          {field && crop
            ? `Your ${crop.name.toLowerCase()} is at day ${das} (${stage.toLowerCase()}). Spot anything unusual on leaves or stems?`
            : "Set your crop and area in bigha once — every diagnosis and spray mix scales automatically."}
        </p>
      </div>

      {/* Hero Photographic 3D Field Card */}
      {field && crop ? (
        <div className="rise" style={{ marginTop: 14 }}>
          <TiltCard3D className="photo-hero" maxTilt={5}>
            <img src="/images/hero-bihar-field.jpg" alt="Bihar farm field" className="hero-bg" />
            <div className="photo-scrim" />
            <div style={{ position: "absolute", right: -54, top: -44, color: "#FDF7E7", opacity: 0.14, pointerEvents: "none" }}>
              <Rosette size={210} />
            </div>

            <div style={{ position: "relative", zIndex: 2, padding: 16 }}>
              <div className="between" style={{ alignItems: "flex-start" }}>
                <div className="row" style={{ gap: 11 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 13,
                      background: "rgba(253, 247, 231, 0.96)",
                      display: "grid",
                      placeItems: "center",
                      border: "1.5px solid var(--marigold)",
                    }}
                  >
                    <CropArt art={crop.art} size={32} />
                  </div>
                  <div>
                    <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 20, letterSpacing: "-.02em" }}>
                      {crop.name}
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.86, fontWeight: 600 }}>
                      {crop.local} · {field.area} {field.unit} · {field.district.split(" ")[0]}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 26, lineHeight: 1, color: "var(--marigold)" }}>
                    D{das}
                  </div>
                  <div style={{ fontSize: 10, opacity: 0.85, fontWeight: 800, letterSpacing: ".09em", textTransform: "uppercase" }}>
                    {stage}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 15 }}>
                <div style={{ height: 6, borderRadius: 99, background: "rgba(253,247,231,.22)", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.max(4, pct)}%`,
                      background: "linear-gradient(90deg, var(--marigold), #ffe08a)",
                      borderRadius: 99,
                      transition: "width .6s ease",
                    }}
                  />
                </div>
                <div className="between" style={{ marginTop: 8, fontSize: 10.5, fontWeight: 700, opacity: 0.86, letterSpacing: ".04em" }}>
                  <span>SOWN {new Date(field.sowing).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  <span>{toHarvest > 0 ? `${toHarvest} DAYS TO HARVEST` : "HARVEST WINDOW"}</span>
                </div>
              </div>

              <div className="row" style={{ gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={onSetup}
                  className="tap"
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.28)",
                    background: "rgba(13,36,25,0.7)",
                    color: "#FDF7E7",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Edit field plot
                </button>
                <button
                  type="button"
                  onClick={() => setShow3DPlot((s) => !s)}
                  className="tap"
                  style={{
                    flex: 1,
                    height: 34,
                    borderRadius: 10,
                    border: "1px solid rgba(242,183,41,0.55)",
                    background: show3DPlot ? "var(--marigold)" : "rgba(242,183,41,0.18)",
                    color: show3DPlot ? "var(--ink)" : "#FDF7E7",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {show3DPlot ? "Hide 3D Twin" : "Inspect 3D Twin"}
                </button>
              </div>
            </div>
          </TiltCard3D>

          {show3DPlot && (
            <div className="rise" style={{ marginTop: 10 }}>
              <FieldDiorama3D
                cropName={crop.name}
                stage={stage}
                progressPct={pct}
                windKmh={weather?.now.wind ?? 7}
                humidity={weather?.now.humidity ?? 64}
                temp={weather?.now.temp ?? 26}
              />
            </div>
          )}
        </div>
      ) : (
        <TiltCard3D className="photo-hero rise" maxTilt={5} style={{ marginTop: 14 }}>
          <img src="/images/crop-paddy-wheat.jpg" alt="Paddy and wheat crops in Bihar" className="hero-bg" />
          <div className="photo-scrim" />
          <div style={{ position: "relative", zIndex: 2, padding: 16, textAlign: "left" }}>
            <div className="between" style={{ gap: 10 }}>
              <div style={{ display: "flex" }}>
                {(["paddy", "wheat", "tomato", "potato"] as const).map((a, i) => (
                  <span
                    key={a}
                    style={{
                      marginLeft: i ? -10 : 0,
                      background: "var(--card)",
                      borderRadius: 99,
                      width: 36,
                      height: 36,
                      display: "grid",
                      placeItems: "center",
                      border: "1.5px solid var(--ink)",
                    }}
                  >
                    <CropArt art={a} size={24} />
                  </span>
                ))}
              </div>
              <span className="pill marigold" style={{ height: 22, fontSize: 10 }}>
                30 sec setup
              </span>
            </div>
            <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 19, marginTop: 12 }}>
              Pin your crop &amp; bigha area
            </div>
            <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 3 }}>
              Unlocks your live 3D plot twin, stage advisories, and exact 15 L tank doses.
            </div>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <button
                type="button"
                onClick={onSetup}
                className="tap"
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.3)",
                  background: "rgba(13,36,25,0.78)",
                  color: "#FDF7E7",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Set up my field
              </button>
              <button
                type="button"
                onClick={onQuickDemo}
                className="tap"
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 10,
                  border: "1px solid rgba(242,183,41,0.7)",
                  background: "var(--marigold)",
                  color: "var(--ink)",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Load 2-Bigha Demo
              </button>
            </div>
          </div>
        </TiltCard3D>
      )}

      {/* Primary Action CTA */}
      <button
        onClick={onCheck}
        className="btn wide rise"
        style={{ marginTop: 14, minHeight: 60, fontSize: 17, animationDelay: "60ms", boxShadow: "var(--hard-sm), var(--glow-gold)" }}
      >
        <Icon name="camera" size={21} />
        Scan leaf or check signs
        <span style={{ marginLeft: "auto", opacity: 0.72, fontSize: 11.5, fontWeight: 800, letterSpacing: ".05em" }}>
          AI + 4 TAPS
        </span>
      </button>

      <div style={{ marginTop: 14, animationDelay: "90ms" }} className="rise">
        <SprayCard weather={weather} window={window} />
      </div>

      {/* Stage Watch List */}
      <div className="rise" style={{ marginTop: 16, animationDelay: "120ms" }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <div className="label">Field watch list</div>
          <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>
            {crop ? stage : "All crops"}
          </span>
        </div>
        <div className="stack">
          {advisories(field?.cropId ?? "", das, weather).map((a) => (
            <div key={a.title} className="card" style={{ padding: 13, boxShadow: "none" }}>
              <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: "grid",
                    placeItems: "center",
                    flex: "none",
                    background: a.tone === "warn" ? "var(--marigold-soft)" : a.tone === "good" ? "var(--green-soft)" : "var(--indigo-soft)",
                    color: a.tone === "warn" ? "#8a5a00" : a.tone === "good" ? "var(--green)" : "var(--indigo)",
                  }}
                >
                  <Icon name={a.icon} size={17} />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 14.5 }}>{a.title}</div>
                  <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.45, marginTop: 2 }}>{a.detail}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Last Saved Check */}
      {last && lastCond && (
        <div className="rise" style={{ marginTop: 16, animationDelay: "150ms" }}>
          <div className="between" style={{ marginBottom: 8 }}>
            <div className="label">Recent diagnosis</div>
            <button onClick={onPlan} style={{ background: "none", border: 0, fontWeight: 800, fontSize: 12.5, color: "var(--green)", cursor: "pointer" }}>
              Open dated plan →
            </button>
          </div>
          <TiltCard3D asButton onClick={() => onOpenCheck(last.id)} className="card tap" maxTilt={4} style={{ width: "100%", textAlign: "left", padding: 14 }}>
            <div className="between" style={{ gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 7, marginBottom: 5 }}>
                  <Pill tone={last.conditionId.includes("blight") || last.conditionId.includes("blast") ? "chilli" : "green"}>
                    {Math.round(last.confidence * 100)}% match
                  </Pill>
                  <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>
                    {new Date(last.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15.5, letterSpacing: "-.01em" }}>{lastCond.name}</div>
                <div className="muted" style={{ fontSize: 12.5 }}>{lastCond.local} · {lastCond.cause}</div>
              </div>
              <Icon name="check" size={18} />
            </div>
          </TiltCard3D>
        </div>
      )}

      <div className="row" style={{ gap: 7, justifyContent: "center", marginTop: 22, color: "var(--muted)", fontSize: 11.5, fontWeight: 700 }}>
        <Icon name="offline" size={14} />
        100% offline capable · zero per-scan data
      </div>
    </div>
  );
}
