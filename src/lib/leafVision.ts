/**
 * Offline client-side leaf visual triage engine.
 *
 * Samples the central leaf region on an offscreen 120x120 canvas in HSV color
 * space to detect chlorophyll density, chlorosis halos (yellow), necrotic
 * lesions (dark brown borders + grey-white centers), and rust pustules.
 * Runs in <60 ms locally with zero network calls.
 */

export type LeafVisionReport = {
  greenPct: number;
  yellowPct: number;
  brownPct: number;
  rustPct: number;
  whitePct: number;
  healthIndex: number; // 0..100
  dominantSignal: "healthy" | "chlorosis" | "necrosis" | "rust" | "powdery";
  summary: string;
  suggestedKeywords: string[];
};

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

export async function analyzeLeafImage(src: string): Promise<LeafVisionReport> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode leaf photo"));
    el.src = src;
  });

  const size = 120;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D unavailable");

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let leafPixels = 0;
  let green = 0;
  let yellow = 0;
  let brown = 0;
  let rust = 0;
  let greyWhite = 0;

  // Focus strongly on the central leaf band (y: 25%..75%, x: 10%..90%)
  const yMin = Math.round(size * 0.25);
  const yMax = Math.round(size * 0.75);
  const xMin = Math.round(size * 0.1);
  const xMax = Math.round(size * 0.9);

  for (let y = yMin; y < yMax; y++) {
    for (let x = xMin; x < xMax; x++) {
      const idx = (y * size + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 128) continue;

      const [h, s, v] = rgbToHsv(r, g, b);
      if (v < 0.08) continue;

      if (s < 0.22 && v >= 0.34) {
        greyWhite += 1;
        leafPixels += 1;
      } else if ((h < 38 || h >= 330) && s >= 0.16 && v < 0.68) {
        brown += 1;
        leafPixels += 1;
      } else if (h >= 18 && h < 42 && s >= 0.38 && v >= 0.35) {
        rust += 1;
        leafPixels += 1;
      } else if (h >= 42 && h < 68 && s >= 0.22 && v >= 0.22) {
        yellow += 1;
        leafPixels += 1;
      } else if (h >= 68 && h <= 165 && s >= 0.18 && v >= 0.14) {
        green += 1;
        leafPixels += 1;
      }
    }
  }

  const denom = Math.max(leafPixels, 1);
  const greenPct = Math.round((green / denom) * 100);
  const yellowPct = Math.round((yellow / denom) * 100);
  const brownPct = Math.round((brown / denom) * 100);
  const rustPct = Math.round((rust / denom) * 100);
  const whitePct = Math.round((greyWhite / denom) * 100);

  const necroticTotal = brownPct + whitePct;
  const stressPenalty = necroticTotal * 3.4 + rustPct * 2.5 + yellowPct * 1.4;
  const healthIndex = Math.max(15, Math.min(98, Math.round(100 - stressPenalty)));

  let dominantSignal: LeafVisionReport["dominantSignal"] = "healthy";
  let summary = "Strong green chlorophyll across the leaf blade. Check undersides manually for early insects.";
  let suggestedKeywords: string[] = ["green", "curl", "hole"];

  if (brownPct >= 2 && whitePct >= 2) {
    dominantSignal = "necrosis";
    summary = "Grey-center lesions with brown borders detected — strong visual signature of rice blast or fungal blight.";
    suggestedKeywords = ["spindle", "grey", "brown", "spot", "blast", "blight", "lesion", "ring", "rot"];
  } else if (necroticTotal >= 5) {
    dominantSignal = "necrosis";
    summary = "Dark necrotic spots and dead tissue patches detected — check for blight, leaf spot, or blast.";
    suggestedKeywords = ["spot", "brown", "grey", "blight", "lesion", "ring", "dark", "rot"];
  } else if (rustPct >= 5) {
    dominantSignal = "rust";
    summary = "Amber-orange rust pustules detected — rub the leaf to check for powdery yellow/rust dust.";
    suggestedKeywords = ["rust", "orange", "yellow", "stripe", "streak", "dust"];
  } else if (yellowPct >= 10) {
    dominantSignal = "chlorosis";
    summary = "Chlorosis (leaf yellowing) detected along tips or margins — check bacterial blight, nitrogen, or hoppers.";
    suggestedKeywords = ["yellow", "tip", "pale", "streak", "mosaic", "curl", "wilt"];
  } else if (whitePct >= 10) {
    dominantSignal = "powdery";
    summary = "Pale powdery patches detected — inspect for white mildew or silvering on upper leaf surfaces.";
    suggestedKeywords = ["white", "powder", "ash", "mildew", "pale"];
  }

  return {
    greenPct,
    yellowPct,
    brownPct,
    rustPct,
    whitePct,
    healthIndex,
    dominantSignal,
    summary,
    suggestedKeywords,
  };
}
