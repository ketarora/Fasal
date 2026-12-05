import { cropById, stageFor } from "../data/kb";
import type { SprayWindow, Weather } from "../lib/weather";
import { daysSince, todayLabel } from "../lib/engine";
import type { State } from "../lib/store";
import { CropArt, Rosette } from "../components/CropArt";
import { SprayCard } from "../components/SprayCard";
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
      title: "Fungal weather",
      detail: "Humidity is high and rain is likely. Blight and blasts start in exactly this weather — walk the field tomorrow morning.",
      tone: "warn",
    });
  }
  if (cropId === "mustard" && das > 40) {
    out.push({
      icon: "bug",
      title: "Aphid watch",
      detail: "Mustard past bolting is where aphids explode. Check the top 10 cm of 10 plants, twice a week.",
      tone: "warn",
    });
  }
  if (cropId === "paddy" && das >= 30 && das <= 70) {
    out.push({
      icon: "bug",
      title: "Stem borer window",
      detail: "Tillering paddy is when dead hearts appear. Part the plants and look for a dried central shoot.",
      tone: "info",
    });
  }
  if (cropId === "potato" || cropId === "tomato") {
    out.push({
      icon: "sun",
      title: "Water at the base",
      detail: "Overhead evening watering keeps leaves wet overnight — that is how blight gets its start.",
      tone: "good",
    });
  }
  if (cropId === "wheat" && das >= 45) {
    out.push({
      icon: "leaf",
      title: "Rust check",
      detail: "Rub a leaf between your fingers. Yellow dust means stripe rust — spray the same day.",
      tone: "warn",
    });
  }
  if (!out.length) {
    out.push({
      icon: "leaf",
      title: "Walk and look",
      detail: "Ten plants, three corners. Two minutes of looking beats a spray you did not need.",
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
  onPlan,
  onOpenCheck,
}: {
  state: State;
  weather: Weather | null;
  window: SprayWindow | null;
  onCheck: () => void;
  onSetup: () => void;
  onPlan: () => void;
  onOpenCheck: (id: string) => void;
}) {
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
      <div className="rise" style={{ paddingTop: 6 }}>
        <div className="label" style={{ marginBottom: 8 }}>{todayLabel()}</div>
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
        <p className="muted" style={{ margin: "10px 0 0", fontSize: 15, maxWidth: "34ch" }}>
          {field && crop
            ? `Your ${crop.name.toLowerCase()} is ${das} days old and at ${stage.toLowerCase()}. Anything look wrong today?`
            : "Tell us your crop and area once. Every check after that is four taps."}
        </p>
      </div>

      {/* the field */}
      {field && crop ? (
        <button
          onClick={onSetup}
          className="card wash tap rise"
          style={{ width: "100%", textAlign: "left", padding: 16, marginTop: 16, overflow: "hidden", border: "2px solid var(--ink)" }}
        >
          <div style={{ position: "absolute", right: -58, top: -46, color: "#FDF7E7", opacity: 0.14 }}>
            <Rosette size={230} />
          </div>
          <div className="between" style={{ position: "relative" }}>
            <div className="row" style={{ gap: 11 }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: "#FDF7E7", display: "grid", placeItems: "center", border: "1.5px solid #FDF7E7" }}>
                <CropArt art={crop.art} size={34} />
              </div>
              <div>
                <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 19, letterSpacing: "-.02em" }}>{crop.name}</div>
                <div style={{ fontSize: 12, opacity: 0.75, fontWeight: 600 }}>
                  {crop.local} · {field.area} {field.unit} · {field.district}
                </div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 26, lineHeight: 1 }}>D{das}</div>
              <div style={{ fontSize: 10.5, opacity: 0.7, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase" }}>{stage}</div>
            </div>
          </div>

          <div style={{ position: "relative", marginTop: 15 }}>
            <div style={{ height: 6, borderRadius: 99, background: "rgba(253,247,231,.22)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: "var(--marigold)", borderRadius: 99, transition: "width .6s ease" }} />
            </div>
            <div className="between" style={{ marginTop: 7, fontSize: 10.5, fontWeight: 700, opacity: 0.78, letterSpacing: ".04em" }}>
              <span>SOWN {new Date(field.sowing).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
              <span>{toHarvest > 0 ? `${toHarvest} DAYS TO HARVEST` : "HARVEST WINDOW"}</span>
            </div>
          </div>
        </button>
      ) : (
        <button onClick={onSetup} className="card tap rise" style={{ width: "100%", textAlign: "left", padding: 16, marginTop: 16, borderStyle: "dashed" }}>
          <div className="row" style={{ gap: 12 }}>
            <div style={{ display: "flex" }}>
              {(["paddy", "wheat", "tomato", "potato"] as const).map((a, i) => (
                <span key={a} style={{ marginLeft: i ? -12 : 0, background: "var(--card)", borderRadius: 99, width: 38, height: 38, display: "grid", placeItems: "center", border: "1.5px solid var(--hair)" }}>
                  <CropArt art={a} size={26} />
                </span>
              ))}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 15.5 }}>Set up your field</div>
              <div className="muted" style={{ fontSize: 13 }}>Crop, area in bigha, sowing date. 30 seconds.</div>
            </div>
            <Icon name="check" size={18} />
          </div>
        </button>
      )}

      {/* primary action */}
      <button onClick={onCheck} className="btn wide rise" style={{ marginTop: 14, minHeight: 62, fontSize: 17.5, animationDelay: "60ms" }}>
        <Icon name="camera" size={21} />
        Check my crop
        <span style={{ marginLeft: "auto", opacity: 0.55, fontSize: 12, fontWeight: 800, letterSpacing: ".04em" }}>4 TAPS</span>
      </button>

      <div style={{ marginTop: 14, animationDelay: "90ms" }} className="rise">
        <SprayCard weather={weather} window={window} />
      </div>

      {/* season watch */}
      <div className="rise" style={{ marginTop: 14, animationDelay: "120ms" }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <div className="label">Watch list</div>
          <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>for your stage</span>
        </div>
        <div className="stack">
          {advisories(field?.cropId ?? "", das, weather).map((a) => (
            <div key={a.title} className="card" style={{ padding: 13, boxShadow: "none" }}>
              <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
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
                  <div className="muted" style={{ fontSize: 13, lineHeight: 1.45, marginTop: 2 }}>{a.detail}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* last check */}
      {last && lastCond && (
        <div className="rise" style={{ marginTop: 14, animationDelay: "150ms" }}>
          <div className="between" style={{ marginBottom: 8 }}>
            <div className="label">Last check</div>
            <button onClick={onPlan} style={{ background: "none", border: 0, fontWeight: 800, fontSize: 12.5, color: "var(--green)", cursor: "pointer" }}>
              Open plan →
            </button>
          </div>
          <button onClick={() => onOpenCheck(last.id)} className="card tap" style={{ width: "100%", textAlign: "left", padding: 14 }}>
            <div className="between" style={{ gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 7, marginBottom: 5 }}>
                  <Pill tone={last.conditionId.includes("blight") ? "chilli" : "green"}>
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
          </button>
        </div>
      )}

      <div className="row" style={{ gap: 7, justifyContent: "center", marginTop: 22, color: "var(--muted)", fontSize: 11.5, fontWeight: 700 }}>
        <Icon name="offline" size={14} />
        Works with no signal · under 100 kB, once
      </div>
    </div>
  );
}
