import { useMemo, useRef, useState } from "react";
import { CROPS, cropById, type Crop, type Part } from "../data/kb";
import { diagnose } from "../lib/engine";
import { analyzeLeafImage, type LeafVisionReport } from "../lib/leafVision";
import { CropArt } from "../components/CropArt";
import { TiltCard3D } from "../components/Spatial3D";
import { Icon } from "../components/UI";

const PARTS: Record<Part, { label: string; hint: string; icon: "leaf" | "stem" | "ear" | "fruit" | "wilt" }> = {
  leaf: { label: "Leaves", hint: "Spots, yellowing, curling, rust dust", icon: "leaf" },
  stem: { label: "Stem & base", hint: "Rot, bore holes, hoppers at waterline", icon: "stem" },
  ear: { label: "Grain head", hint: "Empty panicles, smut balls, black ears", icon: "ear" },
  fruit: { label: "Fruit or pod", hint: "Borer holes, sunken lesions, wet rot", icon: "fruit" },
  plant: { label: "Whole plant", hint: "Patchy wilting, sudden collapse, stunting", icon: "wilt" },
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

  // Offline 3D Leaf Vision Scanner state
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [leafSrc, setLeafSrc] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [vision, setVision] = useState<LeafVisionReport | null>(null);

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

  const visionMatchedIds = useMemo(() => {
    if (!crop || !vision) return new Set<string>();
    const scored = crop.symptoms
      .filter((s) => s.part === "leaf")
      .map((s) => {
        const text = `${s.label} ${s.detail}`.toLowerCase();
        const hits = vision.suggestedKeywords.reduce((acc, k) => acc + (text.includes(k) ? 1 : 0), 0);
        return { id: s.id, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits);

    const topScore = scored[0]?.hits ?? 0;
    return new Set(scored.filter((x) => x.hits >= Math.max(1, topScore - 1)).slice(0, 2).map((x) => x.id));
  }, [crop, vision]);

  const live = useMemo(() => (crop && picked.length >= 2 ? diagnose(crop, picked) : null), [crop, picked]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 4 ? p : [...p, id]));

  const runLeafScan = async (src: string) => {
    setLeafSrc(src);
    setScanning(true);
    setVision(null);
    try {
      const [report] = await Promise.all([
        analyzeLeafImage(src),
        new Promise((r) => setTimeout(r, 950)), // Smooth 3D laser sweep duration
      ]);
      setVision(report);
    } catch {
      setVision(null);
    } finally {
      setScanning(false);
    }
  };

  const applyVisionToSigns = () => {
    if (!crop || !vision) return;
    const matches = crop.symptoms
      .filter((s) => visionMatchedIds.has(s.id))
      .slice(0, 3)
      .map((s) => s.id);
    if (matches.length) {
      setPicked((prev) => Array.from(new Set([...prev, ...matches])).slice(0, 4));
    }
    setPart("leaf");
    setStep(2);
  };

  const stepLabel = ["Choose the crop", "3D leaf scan or part", "Confirm visible signs"][step];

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
      {/* Header */}
      <div style={{ paddingTop: 4, display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={back}
          aria-label="Back"
          style={{
            width: 44,
            height: 44,
            borderRadius: 13,
            border: "1.5px solid var(--hair)",
            background: "var(--card)",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            flex: "none",
          }}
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
          <div style={{ width: 40, height: 40, borderRadius: 12, border: "1.5px solid var(--ink)", display: "grid", placeItems: "center", background: "var(--card)" }}>
            <CropArt art={crop.art} size={28} />
          </div>
        )}
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 5 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 99, background: i <= step ? "var(--ink)" : "var(--hair)", transition: "background .3s" }} />
        ))}
      </div>

      <div style={{ flex: 1, overflowY: "auto", paddingTop: 16, paddingBottom: 16, margin: "0 -18px", paddingLeft: 18, paddingRight: 18 }}>
        {step === 0 && (
          <div className="rise">
            <div className="photo-hero" style={{ marginBottom: 14, height: 108 }}>
              <img src="/images/crop-paddy-wheat.jpg" alt="Bihar crops" className="hero-bg" />
              <div className="photo-scrim" />
              <div style={{ position: "relative", zIndex: 2, padding: "14px 16px", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.12em", color: "var(--marigold)", textTransform: "uppercase" }}>
                  8 Major Crops · 32 Pathologies
                </div>
                <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 18, marginTop: 2 }}>
                  Which crop are you inspecting?
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {CROPS.map((c) => (
                <TiltCard3D
                  key={c.id}
                  asButton
                  maxTilt={6}
                  onClick={() => {
                    setCropId(c.id);
                    setPicked([]);
                    setPart(null);
                    setVision(null);
                    setLeafSrc(null);
                    setStep(1);
                  }}
                  className="card tap"
                  style={{
                    textAlign: "left",
                    padding: 13,
                    background: "var(--card)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <CropArt art={c.art} size={42} />
                    <span className="pill green" style={{ height: 20, fontSize: 9.5, padding: "0 6px" }}>
                      {c.conditions.length} issues
                    </span>
                  </div>
                  <div style={{ marginTop: 9, fontWeight: 800, fontSize: 15.5, letterSpacing: "-.01em" }}>{c.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{c.local}</div>
                </TiltCard3D>
              ))}
            </div>
          </div>
        )}

        {step === 1 && crop && (
          <div className="rise">
            {/* Offline 3D Laser Leaf Vision Card */}
            <div className="card" style={{ padding: 14, marginBottom: 14, background: "#0e261a", color: "#fdf7e7", borderColor: "var(--ink)" }}>
              <div className="between" style={{ marginBottom: 8 }}>
                <div className="row" style={{ gap: 7 }}>
                  <Icon name="sparkle" size={16} />
                  <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--marigold)" }}>
                    3D Offline Leaf Vision
                  </span>
                </div>
                <span style={{ fontSize: 10.5, opacity: 0.75, fontWeight: 700 }}>Optional · 0 KB data</span>
              </div>

              {!leafSrc ? (
                <div>
                  <p style={{ fontSize: 12.5, opacity: 0.85, margin: "0 0 10px", lineHeight: 1.45 }}>
                    Snap a close-up leaf photo to run client-side chlorophyll &amp; lesion triage, or skip straight to symptoms below.
                  </p>
                  <div className="row" style={{ gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="btn sm"
                      style={{ flex: 1, minHeight: 40, fontSize: 13 }}
                    >
                      <Icon name="camera" size={16} />
                      Upload / Snap Leaf
                    </button>
                    <button
                      type="button"
                      onClick={() => runLeafScan("/images/leaf-sample-blast.jpg")}
                      className="tap"
                      style={{
                        height: 40,
                        padding: "0 12px",
                        borderRadius: 12,
                        border: "1px solid rgba(242,183,41,0.5)",
                        background: "rgba(242,183,41,0.16)",
                        color: "#fdf7e7",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {crop.id === "paddy" ? "Try Blast Sample" : "Try Sample Leaf"}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="scanner-3d">
                    <img src={leafSrc} alt="Scanned leaf specimen" />
                    <div className="holo-grid" />
                    {scanning && <div className="laser-beam" />}
                    <span className="scanner-bracket" style={{ top: 10, left: 10, borderWidth: "2px 0 0 2px" }} />
                    <span className="scanner-bracket" style={{ top: 10, right: 10, borderWidth: "2px 2px 0 0" }} />
                    <span className="scanner-bracket" style={{ bottom: 10, left: 10, borderWidth: "0 0 2px 2px" }} />
                    <span className="scanner-bracket" style={{ bottom: 10, right: 10, borderWidth: "0 2px 2px 0" }} />
                  </div>

                  {scanning && (
                    <div style={{ marginTop: 10, fontSize: 12.5, fontWeight: 700, color: "var(--marigold)" }}>
                      Scanning HSV chlorophyll &amp; necrotic lesion clusters locally…
                    </div>
                  )}

                  {vision && !scanning && (
                    <div style={{ marginTop: 10 }}>
                      <div className="between" style={{ marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 13.5 }}>
                          Leaf Health Score: <span style={{ color: "var(--marigold)" }}>{vision.healthIndex}/100</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          style={{ background: "none", border: 0, color: "rgba(255,255,255,0.7)", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                        >
                          Retake
                        </button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 8 }}>
                        {[
                          ["Green", vision.greenPct, "#3be09a"],
                          ["Brown/Spot", vision.brownPct, "#e87e5d"],
                          ["Yellow", vision.yellowPct, "#f2b729"],
                          ["Rust", vision.rustPct, "#f09446"],
                        ].map(([lbl, val, col]) => (
                          <div key={String(lbl)} style={{ background: "rgba(255,255,255,0.07)", padding: "5px 6px", borderRadius: 8 }}>
                            <div style={{ fontSize: 9.5, opacity: 0.75 }}>{lbl}</div>
                            <div className="num" style={{ fontSize: 13, fontWeight: 800, color: String(col) }}>{val}%</div>
                          </div>
                        ))}
                      </div>
                      <p style={{ fontSize: 12, opacity: 0.88, margin: "0 0 10px", lineHeight: 1.4 }}>{vision.summary}</p>
                      <button type="button" onClick={applyVisionToSigns} className="btn wide sm" style={{ minHeight: 40, fontSize: 13 }}>
                        Highlight matching {crop.name.toLowerCase()} signs →
                      </button>
                    </div>
                  )}
                </div>
              )}

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  runLeafScan(url);
                }}
              />
            </div>

            <p className="muted" style={{ margin: "0 0 10px", fontSize: 13.5, fontWeight: 600 }}>
              Or inspect the damaged part directly (4 taps):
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
              Pick 2 to 4 signs you see on the worst plants.
            </p>

            <div className="between" style={{ marginBottom: 10 }}>
              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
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
                const aiMatch = visionMatchedIds.has(s.id);
                return (
                  <button key={s.id} className="option" data-on={on} onClick={() => toggle(s.id)}>
                    <span className="optbox" data-on={on}>
                      {on && <Icon name="check" size={14} stroke={3} />}
                    </span>
                    <span style={{ flex: 1 }}>
                      <span className="between" style={{ gap: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.3 }}>{s.label}</span>
                        {aiMatch && (
                          <span className="pill marigold" style={{ height: 19, fontSize: 9, padding: "0 6px" }}>
                            Vision match
                          </span>
                        )}
                      </span>
                      <span style={{ display: "block", color: "var(--muted)", fontSize: 12.5, marginTop: 2, lineHeight: 1.4 }}>{s.detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {live && (
              <div className="note good" style={{ marginTop: 14, display: "flex", gap: 9, alignItems: "center" }}>
                <Icon name="sparkle" size={16} />
                <span style={{ fontSize: 13.5 }}>
                  Bayesian read: <b>{live.best?.condition.name ?? "unclear"}</b>
                  {live.best ? ` · ${Math.round(live.best.confidence * 100)}% match` : ""}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          position: "sticky",
          bottom: 0,
          padding: "12px 0 calc(14px + env(safe-area-inset-bottom))",
          background: "linear-gradient(to top, var(--paper) 62%, rgba(250,244,230,.86))",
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
              <Icon name="offline" size={14} /> Runs offline in field
            </span>
            <span>{picked.length}/4 signs picked</span>
          </div>
        )}
      </div>
    </div>
  );
}
