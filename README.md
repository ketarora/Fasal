<div align="center">

<img src="public/images/fasal-logo.jpg" alt="FASAL Emblem" width="96" />

# FASAL — Offline-First 3D Crop Doctor for Bihar

**PromptWars × Quad Patna · AgriTech Bihar (`Hack2Skill | Google for Developers | Quad AI`)**  
**Crop-Cycle Focus:** *Stage 02 · Growing → Crop Health Checkups, Pest & Disease Triage, Dosage & Spray Timing*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1b6d3f?style=flat-square)](tsconfig.json)
[![React + Vite](https://img.shields.io/badge/React_18_+_Vite_6-86.2_kB_gzip-f2b729?style=flat-square)](package.json)
[![Offline PWA](https://img.shields.io/badge/PWA-100%25_Offline_Capable-0d2419?style=flat-square)](public/sw.js)
[![Bihar Districts](https://img.shields.io/badge/Coverage-12_Bihar_Districts-1b6d3f?style=flat-square)](src/lib/weather.ts)

*Built for a ₹6,000 smartphone, bright field sunlight, and zero mobile signal.*

</div>

---

## 1. The Ground Reality & Problem Wedge

Every season, a smallholder farmer in Bihar makes dozens of crop-care decisions under incomplete information. The single costliest mistake happens at the moment a crop looks sick:

1. **Wrong diagnosis → Wrong molecule:** A farmer sees yellow tips and buys a ₹450 fungicide for a bacterial or insect issue.
2. **Acre math on a bigha field:** Mixing full-acre label doses into a **15 L knapsack** on a **bigha / kattha** plot burns foliage or under-doses pests.
3. **Spraying before rain or high wind:** A 2 pm spray in 18 km/h wind drifts off target, or gets washed into the soil two hours later.
4. **Unsafe harvest timing:** Picking vegetables or grain before the molecule's **Pre-Harvest Interval (PHI)** leaves market-rejected chemical residue.

Most AI agri demos wrap an LLM chatbot around a network connection that **dies in the field**, takes 5–15 seconds per prompt, and risks hallucinating chemical dosages. **FASAL inverts the stack.**

---

## 2. How FASAL Works (Architecture)

```mermaid
flowchart LR
    A["1. Leaf Photo / 4-Tap Signs"] --> B["On-Device HSV Leaf Vision (<60 ms)"]
    A --> C["Weighted Bayesian Symptom Matcher"]
    B -->|Pre-highlights leaf lesions| C
    C --> D["Curated Bihar Agronomy KB (8 Crops · 32 Pathologies)"]
    D --> E["Patna Bigha & 15 L Knapsack Dose Engine"]
    E --> F["Dated Action Plan + PHI Harvest Lock"]
    G["Open-Meteo Hourly Forecast (Optional Online)"] --> H["Wind-Drift & Rain Spray Window"]
    F --> I["Hands-Free Web Speech Audio + <200B KVK 2G Text"]
```

### Constraint-First Design Choices
| Challenge Requirement | FASAL Implementation |
|---|---|
| **Basic Smartphones** | Total production bundle is **86.17 kB gzipped JS** + **6.30 kB CSS**; custom lightweight 3D projection canvas instead of multi-MB WebGL frameworks. |
| **Patchy Internet** | Service Worker (`fasal-v4`) precaches the app shell, agronomy KB, and progressive photos. Diagnosis, leaf HSV vision, voice readout, and tank maths run **100% offline**. |
| **English + Field Clarity** | Clear English UI built for Hack2Skill evaluation, paired with local Bihari/Hindi crop & disease names (`Dhan`, `Jhulsa`, `Kandua`, `Fudka`) and Patna land units (`bigha`, `kattha`, `decimal`). |

---

## 3. Core Innovations & Engineering Highlights

### A. 3D Spatial Field Interface (`src/components/Spatial3D.tsx`)
* **`FieldTerrain3D`**: Hardware-accelerated 3D perspective topographic canopy and atmospheric wind-drift canvas reacting in real time to Open-Meteo wind speed and spray window status.
* **`FieldDiorama3D`**: Interactive drag-to-orbit **3D Isometric Plot Twin** showing crop phenology stalks scaled by days-after-sowing alongside live temperature, humidity, and wind telemetry.
* **`TiltCard3D`**: Smooth spring-damped 3D perspective cards with cursor-reactive specular sheen.

### B. On-Device 3D Holographic Leaf Vision (`src/lib/leafVision.ts`, `src/screens/Scan.tsx`)
* Farmers can snap/upload a leaf photo—or test immediately with the built-in rice blast specimen (`leaf-sample-blast.jpg`).
* Samples the central leaf band on a `120×120` offscreen canvas in HSV color space to quantify:
  * **Healthy Chlorophyll %**, **Chlorosis (Yellow) %**, **Necrotic Brown/Grey Spots %**, and **Rust %**
  * Computes a **0–100 Leaf Health Score** in `<60 ms` offline and pre-highlights matching leaf symptoms for confirmation.

### C. Honest Weighted-Bayesian Diagnosis + Uncertainty Guardrails (`src/lib/engine.ts`, `src/data/kb.ts`)
* Covers **8 major Bihar Kharif/Rabi crops**: *Paddy, Wheat, Maize, Potato, Tomato, Mustard, Chilli, Brinjal* across **32 pests, fungal/bacterial/viral diseases, and nutrient disorders**.
* Explicit **confidence %**, **evidence breakdown** (matched vs contradicting vs unseen signs), and **runner-up differentials**.
* Active **guardrails**: flags close-calls/low-evidence inputs, displays a **"Do Not"** list per condition, and refuses to recommend chemical sprays when viral/bacterial/nutrient care is required.

### D. Patna Bigha & 15 L Knapsack Dose Calculator (`src/screens/Result.tsx`)
* Converts `bigha` (`27,220 sq ft = 0.625 acre`), `kattha`, `acre`, or `decimal` into:
  * Total water volume (`L`) and **15 L knapsack tank count**
  * **Exact per-tank dose (`g` or `ml` per 15 L)**—what farmers actually measure at the pump
  * Pack counts, indicative Patna retail cost (`₹`), **Chemical vs Low-Cost Bio** alternatives, and estimated waste prevented vs blanket spraying.

### E. Live Spray-Window Telemetry, Voice Advisory & 2G KVK Escalation
* **Open-Meteo Hourly Window (`src/lib/weather.ts`)**: Filters daylight hours (`≤ 34°C`, wind `2–14 km/h`, `< 40%` rain chance) across **12 Bihar districts** (*Patna, Nalanda, Gaya, Muzaffarpur, Bhagalpur, Darbhanga, Purnia, Saran, Begusarai, Samastipur, Ara, Saharsa*). Falls back cleanly offline.
* **Hands-Free Audio Readout (`src/lib/voice.ts`)**: 1-tap Web Speech Synthesis advisory for field use in direct sunlight.
* **`<200B` KVK 2G Vector**: Copies a compact plain-text diagnostic summary for SMS/WhatsApp escalation when photos cannot upload on 2G.

---

## 4. Project Structure

```text
├── public/
│   ├── images/               # Optimized progressive JPEG logo & Bihar field/leaf assets
│   ├── icon.svg              # Vector crest icon
│   ├── manifest.webmanifest  # Installable PWA manifest
│   └── sw.js                 # Cache-first service worker (fasal-v4)
├── src/
│   ├── components/
│   │   ├── Spatial3D.tsx     # 3D canopy terrain canvas, 3D plot diorama, 3D tilt cards
│   │   ├── SprayCard.tsx     # Hourly rain/wind spray window strip & drift risk
│   │   ├── CropArt.tsx       # Hand-drawn seed-packet SVG crop marks & Madhubani rosette
│   │   └── UI.tsx            # Stroke icon system, pills, confidence rings
│   ├── data/
│   │   └── kb.ts             # 32 Bihar crop conditions, symptom weights, label doses & PHI
│   ├── lib/
│   │   ├── engine.ts         # Bayesian scorer, Bihar area math, 15L tank calculator, planner
│   │   ├── leafVision.ts     # Client-side HSV leaf pathology analyzer
│   │   ├── weather.ts        # Open-Meteo client + spray-window grouping across 12 districts
│   │   ├── voice.ts          # Web Speech API field readout
│   │   └── store.ts          # Zero-account localStorage state
│   └── screens/
│       ├── Home.tsx          # Hero plot card, 1-tap demo loader, watch list, 3D twin toggle
│       ├── Scan.tsx          # 3-step crop scan + 3D holographic leaf photo scanner
│       ├── Result.tsx        # Diagnosis verdict, tank math, bio toggle, KVK 2G copy, audio
│       ├── Plan.tsx          # Dated treatment checklist & Pre-Harvest Interval shield
│       └── Setup.tsx         # District, bigha/kattha & sowing calibration
```

---

## 5. Run & Deploy

### Local Development
```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # TypeScript check + production build in dist/
npm run preview  # http://127.0.0.1:4173
```

### Static Deployment (Render / Netlify / Vercel)
* **Build Command:** `npm install && npm run build`
* **Publish Directory:** `dist`
* **SPA Rewrite (Render):** `/* → /index.html (Rewrite)`

---

## 6. Honest Engineering Boundaries
* **On-device HSV triage is decision support, not a CNN classifier:** It quantifies real chlorosis/necrosis color ratios to guide sign selection and reduce user effort while remaining 100% offline under `90 kB`.
* **District bigha variation:** Defaults to the Patna standard (`27,220 sq ft`), with `kattha` and `decimal` switches built in for neighboring districts.
* **Agronomic validation:** Indicative retail prices and label rates should be periodically reviewed with Bihar Agricultural University / KVK officers before large-scale field rollout.
