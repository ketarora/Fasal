import { useEffect, useState } from "react";
import { useStore } from "./lib/store";
import { cropById, stageFor } from "./data/kb";
import { fetchWeather, sprayWindow, BIHAR_DISTRICTS, type Weather } from "./lib/weather";
import { daysSince, uid, type AreaUnit } from "./lib/engine";
import { Home } from "./screens/Home";
import { Scan } from "./screens/Scan";
import { Result } from "./screens/Result";
import { Plan } from "./screens/Plan";
import { Setup } from "./screens/Setup";
import { Icon } from "./components/UI";
import { FieldDiorama3D, FieldTerrain3D, TiltCard3D } from "./components/Spatial3D";
import { CopilotDrawer } from "./components/CopilotDrawer";

type View =
  | { k: "home" }
  | { k: "plan" }
  | { k: "setup" }
  | { k: "scan"; cropId?: string }
  | { k: "result"; cropId: string; symptoms: string[]; area: number; unit: AreaUnit; savedId?: string };

function BrandLogo({ size = 30 }: { size?: number }) {
  return (
    <img
      src="/images/fasal-logo.jpg"
      alt="FASAL emblem"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        objectFit: "cover",
        border: "1.5px solid rgba(242, 183, 41, 0.72)",
        boxShadow: "0 4px 12px rgba(13, 36, 25, 0.3)",
        flex: "none",
      }}
    />
  );
}

export function App() {
  const { state, update, toggleDone } = useStore();
  const [view, setView] = useState<View>({ k: "home" });
  const [weather, setWeather] = useState<Weather | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const districtName = state.field?.district ?? state.district;

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    const d = BIHAR_DISTRICTS.find((x) => x.name === districtName) ?? BIHAR_DISTRICTS[0];
    let alive = true;
    fetchWeather(d.lat, d.lon, d.name)
      .then((w) => alive && setWeather(w))
      .catch(() => {
        /* offline: the app keeps working; spray card uses safe baseline guidance */
      });
    return () => {
      alive = false;
    };
  }, [districtName]);

  const win = weather ? sprayWindow(weather) : null;
  const isTab = view.k === "home" || view.k === "plan";
  const startCheck = () => setView({ k: "scan", cropId: state.field?.cropId });

  const activeCrop = state.field ? cropById(state.field.cropId) : cropById("paddy");
  const activeDas = state.field ? daysSince(state.field.sowing) : 42;
  const activeStage = activeCrop ? stageFor(activeCrop, activeDas) : "Tillering";
  const activePct = activeCrop ? Math.min(100, Math.round((activeDas / activeCrop.daysToHarvest) * 100)) : 35;

  return (
    <div className="stage">
      {/* Live 3D WebGL-style topographic crop canopy & wind-drift atmosphere */}
      <FieldTerrain3D windKmh={weather?.now.wind ?? 7} tone={win?.tone ?? "good"} />

      <aside className="story">
        <div className="row" style={{ gap: 12 }}>
          <BrandLogo size={46} />
          <div>
            <div className="row" style={{ gap: 8 }}>
              <span style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 28, letterSpacing: "-0.03em", lineHeight: 1 }}>
                FASAL
              </span>
              <span className="eyebrow-dark">AgriTech Bihar · Patna</span>
            </div>
            <div style={{ fontSize: 12.5, color: "rgba(246, 240, 223, 0.68)", fontWeight: 600, marginTop: 4 }}>
              Offline-first crop pathology &amp; precision knapsack calculator
            </div>
          </div>
        </div>

        <h2 className="display" style={{ fontSize: "clamp(36px, 3.6vw, 48px)", lineHeight: 0.96, maxWidth: "13ch", color: "#FAF4E6" }}>
          Field intelligence built for <em>zero signal</em>.
        </h2>

        <p style={{ fontSize: 15, color: "rgba(246, 240, 223, 0.82)", lineHeight: 1.55, maxWidth: "46ch", margin: 0 }}>
          Snap a leaf or tap four field signs. Get a weighted diagnosis, exact chemical or bio doses scaled to{" "}
          <strong style={{ color: "var(--marigold)" }}>bigha</strong> and 15 L knapsack tanks, and today&rsquo;s safest
          wind-free spray window.
        </p>

        {/* 3D Interactive Photo Showcase + Live 3D Plot Twin */}
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 14, alignItems: "stretch" }}>
          <TiltCard3D className="glass-dark" style={{ overflow: "hidden", padding: 0, minHeight: 184 }}>
            <img
              src="/images/hero-bihar-field.jpg"
              alt="Golden hour paddy and mustard terraces in Bihar"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.9 }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(180deg, rgba(8,24,17,0.12) 0%, rgba(8,24,17,0.88) 100%)",
                padding: 14,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
              }}
            >
              <div style={{ transform: "translateZ(20px)" }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.12em", color: "var(--marigold)", textTransform: "uppercase" }}>
                  Built for real fields
                </div>
                <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 17, lineHeight: 1.15, marginTop: 3 }}>
                  12 Bihar districts · Patna bigha standard
                </div>
              </div>
            </div>
          </TiltCard3D>

          <FieldDiorama3D
            cropName={activeCrop?.name ?? "Paddy"}
            stage={activeStage}
            progressPct={activePct}
            windKmh={weather?.now.wind ?? 7}
            humidity={weather?.now.humidity ?? 64}
            temp={weather?.now.temp ?? 26}
          />
        </div>

        <div className="glass-dark" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, padding: "14px 16px" }}>
          {[
            ["8", "Bihar crops"],
            ["32", "Pathologies"],
            ["15 L", "Tank maths"],
            ["0 KB", "Per-scan data"],
          ].map(([n, l]) => (
            <div key={l}>
              <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 24, lineHeight: 1, color: "var(--marigold)" }}>
                {n}
              </div>
              <div style={{ marginTop: 4, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(246,240,223,0.72)" }}>
                {l}
              </div>
            </div>
          ))}
        </div>
      </aside>

      <div className="appframe">
        {isTab && (
          <div className="topbar">
            <div className="brand">
              <BrandLogo size={30} />
              <span>FASAL</span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button
                onClick={() => setView({ k: "setup" })}
                className="chip soft tap"
                style={{ height: 32, fontSize: 12, background: "rgba(255,253,247,0.7)" }}
              >
                <Icon name="sun" size={13} />
                {districtName.split(" ")[0]}
              </button>
              <span
                className="chip soft"
                style={{
                  height: 32,
                  fontSize: 11.5,
                  background: "rgba(255,253,247,0.7)",
                  color: online ? "var(--green)" : "var(--chilli)",
                  borderColor: online ? "var(--hair)" : "var(--chilli)",
                }}
                title={online ? "Offline cache active" : "Offline — everything still works"}
              >
                <Icon name={online ? "check" : "offline"} size={12} />
                {online ? "Ready" : "Offline"}
              </span>
            </div>
          </div>
        )}

        {view.k === "home" && (
          <Home
            state={state}
            weather={weather}
            window={win}
            onCheck={startCheck}
            onSetup={() => setView({ k: "setup" })}
            onQuickDemo={() => {
              const d = new Date();
              d.setDate(d.getDate() - 42);
              update({
                name: "Ramesh",
                district: "Patna",
                field: {
                  cropId: "paddy",
                  area: 2,
                  unit: "bigha",
                  sowing: d.toISOString().slice(0, 10),
                  district: "Patna",
                },
              });
            }}
            onPlan={() => setView({ k: "plan" })}
            onOpenCheck={(id) => {
              const c = state.checks.find((x) => x.id === id);
              if (c) setView({ k: "result", cropId: c.cropId, symptoms: c.symptoms, area: c.area, unit: c.unit as AreaUnit, savedId: c.id });
            }}
          />
        )}

        {view.k === "scan" && (
          <Scan
            initialCropId={view.cropId}
            initialArea={state.field?.area ?? 1}
            initialUnit={state.field?.unit ?? "bigha"}
            onBack={() => setView({ k: "home" })}
            onDiagnose={({ cropId, symptoms, area, unit }) => setView({ k: "result", cropId, symptoms, area, unit })}
          />
        )}

        {view.k === "result" && (
          <Result
            cropId={view.cropId}
            symptoms={view.symptoms}
            area={view.area}
            unit={view.unit}
            weather={weather}
            window={win}
            onBack={() => setView({ k: "home" })}
            onSave={({ conditionId, confidence }) => {
              if (!view.savedId) {
                update((s) => ({
                  checks: [
                    {
                      id: uid(),
                      at: Date.now(),
                      cropId: view.cropId,
                      conditionId,
                      symptoms: view.symptoms,
                      confidence,
                      area: view.area,
                      unit: view.unit,
                    },
                    ...s.checks,
                  ].slice(0, 20),
                }));
              }
              setView({ k: "plan" });
            }}
          />
        )}

        {view.k === "plan" && (
          <Plan
            state={state}
            weather={weather}
            window={win}
            onCheck={startCheck}
            onOpen={(id) => {
              const c = state.checks.find((x) => x.id === id);
              if (c) setView({ k: "result", cropId: c.cropId, symptoms: c.symptoms, area: c.area, unit: c.unit as AreaUnit, savedId: c.id });
            }}
            toggleDone={toggleDone}
          />
        )}

        {view.k === "setup" && (
          <Setup
            state={state}
            onBack={() => setView({ k: "home" })}
            onSave={(field, name) => {
              update({ field, name, district: field.district });
              setView({ k: "home" });
            }}
          />
        )}

        {(isTab || view.k === "result") && (
          <CopilotDrawer
            state={state}
            weather={weather}
            window={win}
            open={copilotOpen}
            onToggle={setCopilotOpen}
          />
        )}

        {isTab && (
          <nav className="tabbar" aria-label="Main">
            <button className="tab" data-on={view.k === "home"} onClick={() => setView({ k: "home" })}>
              <span className="tabicon"><Icon name="leaf" size={19} /></span>
              Field
            </button>
            <button className="tab" data-on={false} onClick={startCheck} aria-label="Check crop">
              <span
                className="tabicon"
                style={{
                  background: "var(--marigold)",
                  color: "var(--ink)",
                  border: "1.5px solid var(--ink)",
                  width: 50,
                  boxShadow: "0 3px 0 0 var(--ink)",
                }}
              >
                <Icon name="camera" size={19} />
              </span>
              Scan
            </button>
            <button className="tab" data-on={view.k === "plan"} onClick={() => setView({ k: "plan" })}>
              <span className="tabicon"><Icon name="clock" size={19} /></span>
              Plan
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
