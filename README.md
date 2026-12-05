<div align="center">

<img src="public/images/fasal-logo.jpg" alt="FASAL Emblem" width="96" />

# FASAL — Offline-First 3D Crop Doctor for Bihar

**PromptWars × Quad Patna · AgriTech Bihar (`Hack2Skill | Google for Developers | Quad AI`)**  
**Crop-Cycle Focus:** *Stage 02 · Growing → Crop Health Checkups, Pest & Disease Triage, Dosage & Spray Timing*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1b6d3f?style=flat-square)](tsconfig.json)
[![React + Vite](https://img.shields.io/badge/React_18_+_Vite_6-86.6_kB_gzip-f2b729?style=flat-square)](package.json)
[![Offline PWA](https://img.shields.io/badge/PWA-100%25_Offline_Capable-0d2419?style=flat-square)](public/sw.js)
[![Bihar Districts](https://img.shields.io/badge/Coverage-12_Bihar_Districts-1b6d3f?style=flat-square)](src/lib/weather.ts)

*Built for a ₹6,000 smartphone, bright field sunlight, and zero mobile signal.*

<br />

<img src="public/images/hero-bihar-field.jpg" alt="Bihar paddy and mustard terraces at sunrise" width="100%" />

</div>

---

## 1. Visual Showcase: Field Reality & On-Device Leaf Triage

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/crop-paddy-wheat.jpg" alt="Paddy and wheat crops in Bihar" width="100%" />
      <br />
      <strong>8 Major Bihar Kharif &amp; Rabi Crops</strong><br />
      <sub>Paddy, Wheat, Maize, Potato, Tomato, Mustard, Chilli &amp; Brinjal across 32 curated pathologies and Patna <em>bigha</em> / <em>kattha</em> units.</sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/leaf-sample-blast.jpg" alt="Rice leaf blast sample scanned by FASAL" width="100%" />
      <br />
      <strong>&lt;60 ms Offline HSV Leaf Pathology Scan</strong><br />
      <sub>Detects chlorophyll, yellow halos, brown margins, and grey blast centers locally on an offscreen canvas—no cloud upload required.</sub>
    </td>
  </tr>
</table>

---

## 2. The Ground Reality & Problem Wedge

Every season, a smallholder farmer in Bihar makes dozens of crop-care decisions under incomplete information. The single costliest mistake happens at the moment a crop looks sick:

1. **Wrong diagnosis → Wrong molecule:** A farmer sees yellow tips and buys a ₹450 fungicide for a bacterial or insect issue.
2. **Acre math on a bigha field:** Mixing full-acre label doses into a **15 L knapsack** on a **bigha / kattha** plot burns foliage or under-doses pests.
3. **Spraying before rain or high wind:** A 2 pm spray in 18 km/h wind drifts off target, or gets washed into the soil two hours later.
4. **Unsafe harvest timing:** Picking vegetables or grain before the molecule's **Pre-Harvest Interval (PHI)** leaves market-rejected chemical residue.

Most AI agri demos wrap an LLM chatbot around a network connection that **dies in the field**, takes 5–15 seconds per prompt, and risks hallucinating chemical dosages. **FASAL inverts the stack.**

---

## 3. End-to-End Farmer Decision Flowchart

```mermaid
flowchart TD
    Start(["Farmer opens FASAL on phone / desktop"]) --> Setup{"Field Configured?"}
    Setup -- "1-Tap Demo or 30s Setup" --> Field["Pin Crop, Bigha/Kattha & Bihar District"]
    Field --> Twin["3D Plot Twin + Stage Watch List"]

    Twin --> Entry["Tap 'Scan leaf or check signs'"]
    Entry --> Choice{"Input Path"}

    Choice -- "Optional Photo / Demo Specimen" --> Vision["3D Laser Sweep + HSV Pixel Triage (<60 ms)"]
    Vision -->|Pre-highlights matching leaf signs| Signs
    Choice -- "No Camera / Quick 4-Tap" --> Signs["Pick 2–4 Visible Field Signs"]

    Signs --> Bayes["Weighted Bayesian Scorer (src/lib/engine.ts)"]
    Bayes --> Guard{"Confidence & Margin Check"}
    Guard -- "Close call / <50%" --> Warn["Display Uncertainty Warning + Runner-ups"]
    Guard -- "Clear Match" --> Dose

    Warn --> Dose["Patna Bigha & 15 L Knapsack Dose Engine"]
    Dose --> BioOrChem["Chemical vs Low-Cost Bio + Waste Saved (₹)"]
    BioOrChem --> Weather{"Open-Meteo Live Signal?"}

    Weather -- "Online" --> Win["Hourly Wind-Drift & Rain Spray Window"]
    Weather -- "Offline Fallback" --> Base["Safe Baseline: 6–9 am or after 4 pm"]

    Win --> Output["Save Dated Action Plan + Voice Readout + <200B KVK 2G Text"]
    Base --> Output
```

---

## 4. Offline-First Execution Sequence (Online vs Zero Signal)

```mermaid
sequenceDiagram
    actor Farmer
    participant PWA as FASAL App + SW (fasal-v4)
    participant Vision as Offscreen Canvas HSV
    participant Engine as Bayesian KB + Math
    participant Meteo as Open-Meteo API

    Farmer->>PWA: Open app in field (0–1 bar signal)
    PWA-->>Farmer: Instant load from Cache Storage (86.6 kB JS + images)
    PWA->>Meteo: Request 48h hourly wind/rain (optional)
    alt Network available
        Meteo-->>PWA: Hourly wind & rain window for Bihar district
    else Offline / timeout
        PWA-->>Farmer: Degrades gracefully to baseline morning/evening rule
    end
    Farmer->>Vision: Snap leaf or run sample specimen
    Vision-->>Engine: Chlorophyll %, yellow halo %, brown/grey necrosis %
    Farmer->>Engine: Confirm 2–4 visible symptoms
    Engine-->>Farmer: Diagnosis, 15 L per-tank dose, ₹ cost, PHI safe harvest date
```

---

## 5. On-Device Leaf Scan Telemetry & Data Breakdown

### Empirical HSV Signal on Rice Blast Specimen (`leaf-sample-blast.jpg`)

```mermaid
pie showData
    title Central Leaf ROI Pixel Classification (Rice Blast Sample)
    "Healthy Chlorophyll (85%)" : 85
    "Chlorosis Halo / Yellow (9%)" : 9
    "Necrotic Grey Centers (4%)" : 4
    "Dark Brown Margins (2%)" : 2
```

*Resulting Leaf Health Score: **67 / 100** → Triggers `necrosis` triage (`brownPct >= 2` and `whitePct >= 2`) and automatically ranks **Spindle-shaped brown spots, grey centre** at the top of Paddy leaf signs.*

### Knowledge Base & Constraint Footprint

| Challenge Requirement | FASAL Engineering Benchmark |
|---|---|
| **Basic Smartphones** | **86.57 kB** gzipped JS + **6.35 kB** CSS; lightweight 2D-projected 3D canvas runs smoothly without multi-MB WebGL engines. |
| **Patchy Internet** | Service Worker (`fasal-v4`) precaches shell, KB, and all 4 compressed photos (`468.6 KB` total images). Zero network needed for diagnosis or dosing. |
| **English + Field Clarity** | Clean English UI for Hack2Skill evaluation paired with Bihari crop/disease names (`Dhan`, `Jhulsa`, `Kandua`, `Fudka`) and Patna land units (`bigha`, `kattha`, `decimal`). |
| **2G Escalation** | `<200B` plain-text KVK diagnostic vector copied in 1 tap for SMS/WhatsApp when photos fail to send. |

---

## 6. Core Innovations & Engineering Highlights

### A. 3D Spatial Field Interface (`src/components/Spatial3D.tsx`)
* **`FieldTerrain3D`**: Real-time 3D perspective topographic canopy and atmospheric wind-drift canvas reacting to Open-Meteo wind speed and spray window status.
* **`FieldDiorama3D`**: Interactive drag-to-orbit **3D Isometric Plot Twin** showing growth-stage stalks alongside live temperature, humidity, and wind telemetry.
* **`TiltCard3D`**: GPU-accelerated 3D perspective cards with cursor-reactive specular sheen.

### B. On-Device 3D Holographic Leaf Vision (`src/lib/leafVision.ts`, `src/screens/Scan.tsx`)
* Snap/upload any leaf photo—or test immediately with the built-in rice blast specimen.
* Animates a 3D laser wireframe sweep while sampling the central leaf region (`120×120` HSV canvas) in `<60 ms` offline.

### C. Honest Weighted-Bayesian Diagnosis + Uncertainty Guardrails (`src/lib/engine.ts`, `src/data/kb.ts`)
* Covers **8 Bihar crops** (*Paddy, Wheat, Maize, Potato, Tomato, Mustard, Chilli, Brinjal*) across **32 pests, fungal/bacterial/viral diseases, and nutrient disorders**.
* Explicit **confidence %**, **matched vs contradicting signs**, **runner-up differentials**, **"Do Not"** guardrails, and **"No chemical spray helps here"** alerts for viral/bacterial disorders.

### D. Patna Bigha & 15 L Knapsack Dose Calculator (`src/screens/Result.tsx`)
* Converts `bigha` (`27,220 sq ft = 0.625 acre`), `kattha`, `acre`, or `decimal` into exact **litres of water**, **15 L knapsack tank count**, **per-tank grams/ml**, pack counts, indicative Patna retail cost (`₹`), **Chemical vs Low-Cost Bio** toggles, and estimated waste prevented vs blanket spraying.

### E. Hybrid "Ask FASAL" AI Copilot (`src/lib/copilot.ts`, `src/components/CopilotDrawer.tsx`)
* **Engine 1 — Instant Offline Agronomy RAG:** Answers natural crop, symptom, 15 L tank-mix, bio alternative, and spray-window questions directly from the 32-pathology KB + live plot context with **zero signal** and zero hallucinations.
* **Engine 2 — Optional Live Google Gemini 3.5 Flash Lite:** Set `VITE_GEMINI_API_KEY` in Render/Netlify environment variables (or paste a personal key in browser `localStorage`) for conversational Gemini responses grounded in FASAL's verified tank maths—never committed to GitHub.
* **Hands-Free Voice Mic & Audio Readout (`src/lib/voice.ts`):** Supports Web Speech voice input + `en-IN` audio playback, plus dated PHI timelines in [`src/screens/Plan.tsx`](src/screens/Plan.tsx).

---

## 7. Project Structure

```text
├── public/
│   ├── images/               # Progressive JPEG logo & Bihar field/leaf assets
│   ├── icon.svg              # Vector crest icon
│   ├── manifest.webmanifest  # Installable PWA manifest
│   └── sw.js                 # Cache-first service worker (fasal-v4)
├── src/
│   ├── components/
│   │   ├── CopilotDrawer.tsx # Floating Ask FASAL AI drawer (chips, mic, optional Gemini key)
│   │   ├── Spatial3D.tsx     # 3D canopy terrain canvas, 3D plot diorama, 3D tilt cards
│   │   ├── SprayCard.tsx     # Hourly rain/wind spray window strip & drift risk
│   │   ├── CropArt.tsx       # Hand-drawn seed-packet SVG crop marks & Madhubani rosette
│   │   └── UI.tsx            # Stroke icon system, pills, confidence rings
│   ├── data/
│   │   └── kb.ts             # 32 Bihar crop conditions, symptom weights, label doses & PHI
│   ├── lib/
│   │   ├── copilot.ts        # Hybrid offline agronomy RAG + grounded Gemini 3.5 Flash Lite REST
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

## 8. Run & Deploy

### Local Development
```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # TypeScript check + production build in dist/
npm run preview  # http://127.0.0.1:4173
```

### Static Deployment (Render / Netlify / Vercel)
* **Service Type:** Static Site
* **Build Command:** `npm install && npm run build`
* **Publish Directory:** `dist`
* **SPA Rewrite (Render):** `/* → /index.html (Rewrite)`

---

## 9. Honest Engineering Boundaries
* **On-device HSV triage is decision support, not a CNN classifier:** It quantifies real chlorosis/necrosis color ratios to guide sign selection and reduce user effort while remaining 100% offline under `90 kB`.
* **District bigha variation:** Defaults to the Patna standard (`27,220 sq ft`), with `kattha` and `decimal` switches built in for neighboring districts.
* **Agronomic validation:** Indicative retail prices and label rates should be periodically reviewed with Bihar Agricultural University / KVK officers before large-scale field rollout.
