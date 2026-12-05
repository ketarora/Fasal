import { useEffect, useState } from "react";
import { useStore } from "./lib/store";
import { fetchWeather, sprayWindow, BIHAR_DISTRICTS, type Weather } from "./lib/weather";
import { uid, type AreaUnit } from "./lib/engine";
import { Home } from "./screens/Home";
import { Scan } from "./screens/Scan";
import { Result } from "./screens/Result";
import { Plan } from "./screens/Plan";
import { Setup } from "./screens/Setup";
import { Icon } from "./components/UI";

type View =
  | { k: "home" }
  | { k: "plan" }
  | { k: "setup" }
  | { k: "scan"; cropId?: string }
  | { k: "result"; cropId: string; symptoms: string[]; area: number; unit: AreaUnit; savedId?: string };

function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="7" fill="var(--ink)" />
      <path d="M12 19V9" stroke="#F2A71B" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 12.4c-2.7 0-4.2-1.7-4.2-3.8 2.7 0 4.2 1.7 4.2 3.8Z" fill="#8FBF6A" />
      <path d="M12 12.4c2.7 0 4.2-1.7 4.2-3.8-2.7 0-4.2 1.7-4.2 3.8Z" fill="#E9C46A" />
      <path d="M12 16.2c-2.7 0-4.2-1.7-4.2-3.8 2.7 0 4.2 1.7 4.2 3.8Z" fill="#E9C46A" />
      <path d="M12 16.2c2.7 0 4.2-1.7 4.2-3.8-2.7 0-4.2 1.7-4.2 3.8Z" fill="#8FBF6A" />
    </svg>
  );
}

export function App() {
  const { state, update, toggleDone } = useStore();
  const [view, setView] = useState<View>({ k: "home" });
  const [weather, setWeather] = useState<Weather | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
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
    const ctrl = new AbortController();
    fetchWeather(d.lat, d.lon, d.name)
      .then((w) => alive && setWeather(w))
      .catch(() => {
        /* offline: the app keeps working, the spray card degrades to standard advice */
      });
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [districtName]);

  const win = weather ? sprayWindow(weather) : null;
  const isTab = view.k === "home" || view.k === "plan";

  const startCheck = () => setView({ k: "scan", cropId: state.field?.cropId });

  return (
    <div className="stage">
      <aside className="story">
        <div className="row" style={{ gap: 10 }}>
          <Mark size={34} />
          <div>
            <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 26, letterSpacing: "-.03em", lineHeight: 1 }}>FASAL</div>
            <div className="label" style={{ marginTop: 3 }}>Crop doctor · Bihar</div>
          </div>
        </div>

        <h2 className="display" style={{ fontSize: 52, lineHeight: 0.94, maxWidth: "11ch" }}>
          A crop doctor that works where the <em>signal</em> dies.
        </h2>

        <p style={{ fontSize: 16, color: "var(--ink-2)", lineHeight: 1.55, maxWidth: "42ch", margin: 0 }}>
          Four taps. A named disease, a dose measured in <b>bigha</b> and knapsack tanks, the money it costs, and the one
          hour today it is safe to spray. No internet needed once the page has loaded once.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginTop: 6, maxWidth: 460 }}>
          {[
            ["8", "crops covered"],
            ["32", "pests & diseases"],
            ["0", "rupees of data"],
          ].map(([n, l]) => (
            <div key={l}>
              <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 30, lineHeight: 1 }}>{n}</div>
              <div className="label" style={{ marginTop: 4, letterSpacing: ".1em" }}>{l}</div>
            </div>
          ))}
        </div>

        <div style={{ borderTop: "1.5px solid var(--hair)", paddingTop: 14, maxWidth: 460 }}>
          <div className="label">Built for</div>
          <p style={{ fontSize: 13.5, color: "var(--ink-2)", margin: "6px 0 0", lineHeight: 1.55 }}>
            A 4-inch screen, one thumb, a ₹6,000 phone, and a field with one bar of signal. Everything is sized for a
            glove, not a cursor.
          </p>
        </div>
      </aside>

      <div className="appframe">
        {isTab && (
          <div className="topbar">
            <div className="brand">
              <Mark />
              FASAL
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button
                onClick={() => setView({ k: "setup" })}
                className="chip soft tap"
                style={{ height: 32, fontSize: 12 }}
              >
                <Icon name="sun" size={13} />
                {districtName}
              </button>
              <span
                className="chip soft"
                style={{ height: 32, fontSize: 11.5, color: online ? "var(--green)" : "var(--chilli)", borderColor: online ? "var(--hair)" : "var(--chilli)" }}
                title={online ? "Connected" : "Offline — everything still works"}
              >
                <Icon name={online ? "check" : "offline"} size={12} />
                {online ? "Saved" : "Offline"}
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

        {isTab && (
          <nav className="tabbar" aria-label="Main">
            <button className="tab" data-on={view.k === "home"} onClick={() => setView({ k: "home" })}>
              <span className="tabicon"><Icon name="leaf" size={19} /></span>
              Field
            </button>
            <button className="tab" data-on={false} onClick={startCheck} aria-label="Check crop">
              <span className="tabicon" style={{ background: "var(--marigold)", color: "var(--ink)", border: "1.5px solid var(--ink)", width: 46 }}>
                <Icon name="camera" size={19} />
              </span>
              Check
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
