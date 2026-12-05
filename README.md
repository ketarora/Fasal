# FASAL — Offline-First 3D Crop Doctor for Bihar

**PromptWars × Quad Patna · AgriTech Bihar**  
Stage focus: **Growing → Crop care, health checkups, pests & disease, and spray-window timing**

FASAL pairs a **3D spatial field interface** and **client-side HSV leaf vision** with a curated Bihar agronomy knowledge base, weighted-Bayesian symptom matching, exact **bigha / kattha / 15 L knapsack** spray maths, and Open-Meteo hourly spray-window telemetry — running in **86.16 kB gzipped JS** with full offline PWA caching.

---

## Why FASAL Solves the Real Problem

A farmer standing in a field with ₹6,000 Android hardware and intermittent 2G signal doesn't need an LLM chatbot that takes 10 seconds and hallucinates pesticide ratios. Wrong sprays cost ₹400–₹950 per bigha and leave unsafe harvest residues.

| Dimension | Generic AI Chat App | FASAL |
|---|---|---|
| **Signal needed** | Every query | **Once** (PWA caches shell, KB & photos) |
| **Leaf Photo Triage** | Cloud upload (fails on 2G) | **On-device `<60 ms` HSV chlorophyll & lesion scan** |
| **Diagnosis Safety** | Unbounded text generation | **Weighted symptom matcher + uncertainty guard + KVK escalation** |
| **Dosage Accuracy** | Generic per-acre text | **Measured per 15 L knapsack tank, Patna bigha/kattha & ₹ cost** |
| **Spray Timing** | Ignored | **Live wind/rain/temp spray window + drift alert** |

---

## Key Features Built

1. **3D Spatial Field Interface (`src/components/Spatial3D.tsx`)**
   - **Live 3D Topographic Crop Canopy & Wind-Drift Canvas (`FieldTerrain3D`)** responding in real time to Open-Meteo district wind speed and spray status.
   - **Interactive 3D Isometric Plot Twin (`FieldDiorama3D`)** — drag to orbit your field plot, inspect growth stage stalks, and view live telemetry.
   - **GPU-Accelerated 3D Tilt Cards (`TiltCard3D`)** with specular highlights and layered depth.
   - Bespoke **FASAL Crest Emblem** and progressive Bihar crop photography stored locally (`public/images/`).

2. **3D Holographic Leaf Photo Scanner + 4-Tap Triage (`src/lib/leafVision.ts`, `src/screens/Scan.tsx`)**
   - Upload/snap any leaf photo (or test with the built-in paddy blast specimen) for a **3D laser wireframe scan** that computes chlorophyll density, chlorosis yellowing, necrotic spots, and rust tones locally on an offscreen canvas.
   - Pre-highlights matching signs across **8 Bihar crops** (*Paddy, Wheat, Maize, Potato, Tomato, Mustard, Chilli, Brinjal*) and **32 pests, diseases & disorders**.

3. **Precision Bigha & 15 L Knapsack Dose Calculator (`src/lib/engine.ts`, `src/screens/Result.tsx`)**
   - Converts Patna **bigha** (`27,220 sq ft = 0.625 acre`), **kattha**, **acre**, or **decimal** into exact water volume, 15 L pump count, per-tank product grams/ml, retail packs to buy, and indicative Patna ₹ cost.
   - **Low-Cost Bio vs Chemical** toggle, plus **"No spray will fix this"** guardrails for viral/bacterial/nutrient cases.

4. **Hands-Free Voice Advisory & 2G KVK Summary (`src/lib/voice.ts`, `src/screens/Result.tsx`)**
   - **1-tap Audio Readout** via Web Speech API for hands-free listening in bright sunlight.
   - **Copy `<200B` KVK 2G Diagnostic Vector** for instant SMS/WhatsApp escalation without sending multi-megabyte images.

5. **Dated Action Plan & Pre-Harvest Interval Lock (`src/screens/Plan.tsx`)**
   - Converts the diagnosis and product PHI into a checkable, dated schedule with safe harvest date protection.

---

## Run Locally

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # TypeScript check + production build in dist/
npm run preview  # http://127.0.0.1:4173
```
