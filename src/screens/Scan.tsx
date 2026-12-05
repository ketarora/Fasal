import { useMemo, useState } from "react";
import { CROPS, cropById, type Crop, type Part } from "../data/kb";
import { diagnose } from "../lib/engine";
import { CropArt } from "../components/CropArt";
import { Icon } from "../components/UI";

const PARTS: Record<Part, { label: string; hint: string; icon: "leaf" | "stem" | "ear" | "fruit" | "wilt" }> = {
  leaf: { label: "Leaves", hint: "Spots, colour, curling, drying", icon: "leaf" },
  stem: { label: "Stem & base", hint: "Rot, holes, insects at the waterline", icon: "stem" },
  ear: { label: "Grain head", hint: "Empty heads, black grains, clusters", icon: "ear" },
  fruit: { label: "Fruit or pod", hint: "Holes, rot, sunken patches", icon: "fruit" },
  plant: { label: "The whole plant", hint: "Patches, sudden collapse, stunting", icon: "wilt" },
};

export function Scan({
  initialCropId,
  initialArea,
  initialUnit,
  onBack,
  onDiagnose,
}: {
  initialCropId?: string;
  initialArea: number;
  initialUnit: "bigha" | "kattha" | "acre" | "decimal";
  onBack: () => void;
  onDiagnose: (args: { cropId: string; symptoms: string[]; area: number; unit: "bigha" | "kattha" | "acre" | "decimal" }) => void;
}) {
  const [step, setStep] = useState(initialCropId ? 1 : 0);
  const [cropId, setCropId] = useState(initialCropId ?? "");
  const [part, setPart] = useState<Part | "all" | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const area = String(initialArea);
  const unit = initialUnit;

  const crop: Crop | undefined = cropId ? cropById(cropId) : undefined;

  const parts = useMemo(() => {
    if (!crop) return [] as Part[];
    const set = new Set(crop.symptoms.map((s) => s.part));
    return (Object.keys(PARTS) as Part[]).filter((p) => set.has(p));
  }, [crop]);

  const visible = useMemo(() => {
    if (!crop) return [];
    if (part === "all" || part === null) return crop.symptoms;
    return crop.symptoms.filter((s) => s.part === part);
  }, [crop, part]);

  const live = useMemo(() => (crop && picked.length >= 2 ? diagnose(crop, picked) : null), [crop, picked]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 4 ? p : [...p, id]));

  const stepLabel = ["Choose the crop", "Where do you see it?", "What does it look like?"][step];

  const back = () => {
    if (step === 0) return onBack();
    if (step === 1) {
      setStep(0);
      setPart(null);
      return;
    }
    setStep(1);
  };

  return (
    <div className="screen" style={{ paddingBottom: 0, display: "flex", flexDirection: "column" }}>
      {/* header */}
      <div style={{ paddingTop: 2, display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={back}
          aria-label="Back"
          style={{ width: 44, height: 44, borderRadius: 13, border: "1.5px solid var(--hair)", background: "var(--card)", display: "grid", placeItems: "center", cursor: "pointer", flex: "none" }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 8 12l7 7" />
          </svg>
        </button>
        <div style={{ flex: 1 }}>
          <div className="label">Step {step + 1} of 3</div>
          <div style={{ fontWeight: 800, fontSize: 15.5, letterSpacing: "-.01em" }}>{stepLabel}</div>
        </div>
        {crop && (
          <div style={{ width: 40, height: 40, borderRadius: 12, border: "1.5px solid var(--hair)", display: "grid", placeItems: "center", background: "var(--card)" }}>
            <CropArt art={crop.art} size={28} />
          </div>
        )}
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 5 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= step ? "var(--ink)" : "var(--hair)", transition: "background .3s" }} />
        ))}
      </div>

      <div style={{ flex: 1, overflowY: "auto", paddingTop: 18, paddingBottom: 16, margin: "0 -18px", paddingLeft: 18, paddingRight: 18 }}>
        {step === 0 && (
          <div className="rise">
            <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
              Eight crops cover most of Bihar&rsquo;s kharif and rabi area.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {CROPS.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCropId(c.id);
                    setPicked([]);
                    setPart(null);
                    setStep(1);
                  }}
                  className="card tap"
                  style={{
                    textAlign: "left",
                    padding: 13,
                    background: "var(--card)",
                    cursor: "pointer",
                    animationDelay: `${i * 25}ms`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <CropArt art={c.art} size={44} />
                    <span style={{ color: "var(--hair)" }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </div>
                  <div style={{ marginTop: 10, fontWeight: 800, fontSize: 15.5, letterSpacing: "-.01em" }}>{c.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{c.local}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && crop && (
          <div className="rise">
            <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
              Go to the worst plant, not the best one. Start where the damage is clearest.
            </p>
            <div className="stack">
              {parts.map((p) => {
                const count = crop.symptoms.filter((s) => s.part === p).length;
                return (
                  <button
                    key={p}
                    onClick={() => {
                      setPart(p);
                      setStep(2);
                    }}
                    className="card tap between"
                    style={{ width: "100%", textAlign: "left", padding: 14, cursor: "pointer" }}
                  >
                    <div className="row" style={{ gap: 12 }}>
                      <span style={{ width: 42, height: 42, borderRadius: 11, background: "var(--paper-2)", display: "grid", placeItems: "center", border: "1.5px solid var(--hair)" }}>
                        <Icon name={PARTS[p].icon} size={21} />
                      </span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15.5 }}>{PARTS[p].label}</div>
                        <div className="muted" style={{ fontSize: 12.5 }}>{PARTS[p].hint}</div>
                      </div>
                    </div>
                    <span className="num" style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)" }}>{count}</span>
                  </button>
                );
              })}
              <button
                onClick={() => {
                  setPart("all");
                  setStep(2);
                }}
                className="btn ghost wide sm"
              >
                Show every sign for {crop.name.toLowerCase()}
              </button>
            </div>
          </div>
        )}

        {step === 2 && crop && (
          <div className="rise">
            <p className="muted" style={{ margin: "0 0 12px", fontSize: 14 }}>
              Pick what you can actually see — two to four signs is enough.
            </p>

            <div className="between" style={{ marginBottom: 10 }}>
              <div className="row" style={{ gap: 6 }}>
                {(["all", ...parts] as (Part | "all")[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPart(p)}
                    className="chip"
                    style={{
                      height: 31,
                      fontSize: 12,
                      padding: "0 10px",
                      background: part === p ? "var(--ink)" : "transparent",
                      color: part === p ? "var(--paper)" : "var(--muted)",
                      borderColor: part === p ? "var(--ink)" : "var(--hair)",
                    }}
                  >
                    {p === "all" ? "All" : PARTS[p].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="stack">
              {visible.map((s) => {
                const on = picked.includes(s.id);
                return (
                  <button key={s.id} className="option" data-on={on} onClick={() => toggle(s.id)}>
                    <span className="optbox" data-on={on}>
                      {on && <Icon name="check" size={14} stroke={3} />}
                    </span>
                    <span style={{ flex: 1 }}>
                      <span style={{ display: "block", fontWeight: 800, fontSize: 14.5, lineHeight: 1.3 }}>{s.label}</span>
                      <span style={{ display: "block", color: "var(--muted)", fontSize: 12.5, marginTop: 2, lineHeight: 1.4 }}>{s.detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* live read of the engine */}
            {live && (
              <div className="note good" style={{ marginTop: 14, display: "flex", gap: 9, alignItems: "center" }}>
                <Icon name="sparkle" size={16} />
                <span style={{ fontSize: 13.5 }}>
                  Leaning towards <b>{live.best?.condition.name ?? "nothing clear"}</b>
                  {live.best ? ` · ${Math.round(live.best.confidence * 100)}%` : ""}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* footer */}
      <div
        style={{
          position: "sticky",
          bottom: 0,
          padding: "12px 0 calc(14px + env(safe-area-inset-bottom))",
          background: "linear-gradient(to top, var(--paper) 55%, rgba(250,244,230,.86))",
          borderTop: "1.5px solid var(--hair)",
          marginTop: "auto",
        }}
      >
        {step === 2 ? (
          <button
            className="btn wide"
            disabled={picked.length < 2}
            onClick={() => onDiagnose({ cropId, symptoms: picked, area: Number(area) || 1, unit })}
          >
            {picked.length < 2 ? `Pick ${2 - picked.length} more sign${picked.length === 1 ? "" : "s"}` : `Diagnose ${picked.length} signs`}
            {picked.length >= 2 && <Icon name="sparkle" size={18} />}
          </button>
        ) : (
          <div className="between" style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 700 }}>
            <span className="row" style={{ gap: 6 }}>
              <Icon name="offline" size={14} /> No signal needed
            </span>
            <span>{picked.length}/4 picked</span>
          </div>
        )}
      </div>
    </div>
  );
}
