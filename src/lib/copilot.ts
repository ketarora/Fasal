import { CROPS, cropById, stageFor, type Condition, type Crop } from "../data/kb";
import { addDays, daysSince, money, qty, sprayMath, type AreaUnit } from "./engine";
import type { State } from "./store";
import type { SprayWindow, Weather } from "./weather";

export type CopilotReply = {
  text: string;
  source: "offline-rag" | "gemini";
  matchedTopic?: string;
};

export type CopilotContext = {
  crop?: Crop;
  area: number;
  unit: AreaUnit;
  district: string;
  das?: number;
  stage?: string;
  condition?: Condition;
  weather: Weather | null;
  window: SprayWindow | null;
};

export function buildCopilotContext(
  state: State,
  weather: Weather | null,
  window: SprayWindow | null,
): CopilotContext {
  const field = state.field;
  const latest = state.checks[0];
  const cropId = latest?.cropId ?? field?.cropId;
  const crop = cropId ? cropById(cropId) : undefined;
  const area = latest?.area ?? field?.area ?? 1;
  const unit = (latest?.unit ?? field?.unit ?? "bigha") as AreaUnit;
  const district = field?.district ?? state.district ?? "Patna";
  const das = field && field.cropId === crop?.id ? daysSince(field.sowing) : undefined;
  const stage = crop && das !== undefined ? stageFor(crop, das) : undefined;
  const condition = latest && crop ? crop.conditions.find((c) => c.id === latest.conditionId) : undefined;

  return { crop, area, unit, district, das, stage, condition, weather, window };
}

export function getSmartChips(ctx: CopilotContext): string[] {
  if (ctx.condition && ctx.crop) {
    return [
      `Step-by-step 15L tank mix for ${ctx.condition.name.split(" ")[0]}`,
      `Why avoid mistakes on ${ctx.crop.name.toLowerCase()}?`,
      "Low-cost bio alternative?",
      "Is it safe to spray right now?",
    ];
  }
  if (ctx.crop) {
    return [
      `Common issues at ${ctx.stage ?? "this"} stage in ${ctx.crop.name}?`,
      `Can I spray in ${ctx.district.split(" ")[0]} right now?`,
      "How does 15L tank math work for bigha?",
    ];
  }
  return [
    "Can I spray in Patna right now?",
    "Brown grey spots on paddy leaf",
    "Yellow rust dust on wheat",
    "Mustard aphids dose for 2 bigha",
  ];
}

function findBestConditionInKB(q: string, defaultCrop?: Crop): { crop: Crop; cond: Condition } | null {
  const tokens = q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  let bestScore = 0;
  let bestPair: { crop: Crop; cond: Condition } | null = null;

  for (const crop of CROPS) {
    const cropHit =
      tokens.some((t) => crop.name.toLowerCase().includes(t) || crop.local.toLowerCase().includes(t)) ? 4 : 0;

    for (const cond of crop.conditions) {
      const hay = [
        cond.name,
        cond.local,
        cond.cause,
        ...cond.actions,
        ...crop.symptoms.filter((s) => cond.signs[s.id]).map((s) => `${s.label} ${s.detail}`),
      ]
        .join(" ")
        .toLowerCase();

      let score = cropHit + (defaultCrop?.id === crop.id && cropHit === 0 ? 1 : 0);
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        bestPair = { crop, cond };
      }
    }
  }
  return bestScore >= 4 ? bestPair : null;
}

export function askCopilotOffline(question: string, ctx: CopilotContext): CopilotReply {
  const q = question.toLowerCase().trim();

  // 1. Spray timing / weather intent
  if (/(spray\s*(now|today|time|window)|weather|rain|wind|morning|evening)/.test(q)) {
    if (ctx.weather && ctx.window) {
      return {
        source: "offline-rag",
        matchedTopic: `Spray window · ${ctx.weather.place.split(" ")[0]}`,
        text: `${ctx.window.label}. ${ctx.window.reason} Currently ${ctx.weather.now.temp}°C, ${ctx.weather.now.humidity}% humidity, ${ctx.weather.now.wind} km/h wind. ${ctx.window.detail}`,
      };
    }
    return {
      source: "offline-rag",
      matchedTopic: "Offline spray timing",
      text: `Offline forecast fallback for ${ctx.district}: spray between 6–9 am or after 4 pm when winds stay under 14 km/h and no rain is visible within 3 hours.`,
    };
  }

  // 2. Bio / organic alternative for active or queried disease
  const matchedPair = findBestConditionInKB(q, ctx.crop);
  const targetCrop = matchedPair?.crop ?? ctx.crop;
  const targetCond = matchedPair?.cond ?? ctx.condition;

  if (/(bio|organic|neem|trichoderma|cheap|natural)/.test(q) && targetCrop && targetCond) {
    const bio = targetCond.bio[0];
    if (bio) {
      const math = sprayMath({
        area: ctx.area,
        unit: ctx.unit,
        waterPerAcre: targetCrop.sprayLitresPerAcre,
        product: bio,
      });
      return {
        source: "offline-rag",
        matchedTopic: `Bio option · ${targetCond.name}`,
        text:
          bio.dosePerLitre > 0
            ? `Bio choice for ${targetCond.name}: ${bio.name} (${bio.active}). Mix ${qty(math.perTank, bio.unit)} per 15 L tank across ${math.tanks} tanks for ${ctx.area} ${ctx.unit} (approx. ${money(math.cost)}). ${bio.note}`
            : `Bio choice for ${targetCond.name}: ${bio.name}. ${bio.note} Approx. cost: ${money(bio.packPrice)}.`,
      };
    }
  }

  // 3. Avoid / mistakes / urea / PHI / harvest
  if (/(avoid|mistake|urea|wrong|harvest|safe|phi|wait|residue)/.test(q) && targetCond) {
    const firstProd = targetCond.products[0];
    const phiLine =
      firstProd?.phiDays != null
        ? `Harvest safety (PHI): wait ${firstProd.phiDays} days after spraying (safe from ${addDays(firstProd.phiDays)}).`
        : "No chemical residue wait period applies unless a labelled chemical is used.";
    return {
      source: "offline-rag",
      matchedTopic: `Guardrails · ${targetCond.name}`,
      text: `${targetCond.avoid.join(" ")} ${phiLine}`,
    };
  }

  // 4. Tank mix / dose / cost / disease Q&A
  if (targetCrop && targetCond) {
    const prod = targetCond.products[0];
    if (prod) {
      const math = sprayMath({
        area: ctx.area,
        unit: ctx.unit,
        waterPerAcre: targetCrop.sprayLitresPerAcre,
        product: prod,
      });
      return {
        source: "offline-rag",
        matchedTopic: `${targetCrop.name} · ${targetCond.name}`,
        text: `${targetCond.name} (${targetCond.local}, ${targetCond.cause}): ${targetCond.actions[0]} For ${ctx.area} ${ctx.unit}, prepare ${math.litres} L water (${math.tanks} × 15 L tanks) and mix ${qty(math.perTank, prod.unit)} of ${prod.name} per tank. Buy ${math.packs} × ${qty(prod.packSize, prod.unit)} (~${money(math.cost)}).`,
      };
    }
    return {
      source: "offline-rag",
      matchedTopic: `${targetCrop.name} · ${targetCond.name}`,
      text: `${targetCond.name} (${targetCond.local}) cannot be cured by chemical sprays. Do this instead: ${targetCond.actions.slice(0, 2).join(" ")}`,
    };
  }

  // 5. Stage overview for farmer's active crop
  if (ctx.crop) {
    const topIssues = ctx.crop.conditions.slice(0, 3).map((c) => `${c.name} (${c.local})`).join(", ");
    return {
      source: "offline-rag",
      matchedTopic: `${ctx.crop.name} overview`,
      text: `For ${ctx.crop.name} (${ctx.area} ${ctx.unit} in ${ctx.district.split(" ")[0]}), watch out for: ${topIssues}. Tap Scan with a leaf photo or 2–4 signs for exact 15 L knapsack dosing.`,
    };
  }

  return {
    source: "offline-rag",
    matchedTopic: "FASAL Agronomy KB",
    text: "Tell me your crop and visible signs (e.g. 'spindle spots on paddy' or 'mustard aphids in 2 bigha'), or ask about today's spray window.",
  };
}

export async function askCopilot(
  question: string,
  ctx: CopilotContext,
  geminiKey?: string,
): Promise<CopilotReply> {
  const key = geminiKey?.trim();
  const offlineBackup = askCopilotOffline(question, ctx);

  if (!key || !navigator.onLine) {
    return offlineBackup;
  }

  const systemContext = [
    "You are FASAL Copilot, a concise agronomy assistant for smallholder farmers in Bihar, India.",
    "Always prioritize safe, non-hallucinated dosing grounded in the provided FASAL verified data below.",
    "Keep answers crisp (3-5 short sentences), practical, in clear English with local Hindi crop names if helpful.",
    `Plot: ${ctx.crop ? `${ctx.crop.name} (${ctx.crop.local}), ${ctx.area} ${ctx.unit}, ${ctx.district}` : `District ${ctx.district}`}${ctx.stage ? `, stage ${ctx.stage} (D${ctx.das})` : ""}.`,
    ctx.window ? `Weather & Spray Window: ${ctx.window.label} (${ctx.window.reason}).` : "Weather: offline fallback.",
    ctx.condition
      ? `Active diagnosis: ${ctx.condition.name} (${ctx.condition.local}). Verified reference output: ${offlineBackup.text}`
      : `KB lookup reference: ${offlineBackup.text}`,
  ].join("\n");

  try {
    const models = ["gemini-3.5-flash-lite", "gemini-flash-latest"];
    for (const model of models) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemContext}\n\nFarmer question: ${question}` }],
              },
            ],
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 450,
            },
          }),
        },
      );
      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts as Array<{ text?: string; thought?: boolean }> | undefined;
      const reply = parts
        ?.filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("\n")
        .trim();
      if (reply) {
        return {
          text: reply,
          source: "gemini",
          matchedTopic: offlineBackup.matchedTopic,
        };
      }
    }
    return offlineBackup;
  } catch {
    return offlineBackup;
  }
}

