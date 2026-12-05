import type { Condition, Crop, Product, Symptom } from "../data/kb";

/* ------------------------------------------------------------------ */
/* Diagnosis                                                           */
/* ------------------------------------------------------------------ */

export type Match = { symptom: Symptom; weight: number };

export type Diagnosis = {
  condition: Condition;
  score: number;
  /** 0–1. Blended coverage of that condition's signs and its share of total evidence. */
  confidence: number;
  matched: Match[];
  missing: Symptom[];
  totalSigns: number;
};

export type DiagnosisResult = {
  best: Diagnosis | null;
  differentials: Diagnosis[];
  /** true when the answers are too thin or too ambiguous to act on */
  uncertain: boolean;
  reason: "ok" | "few-answers" | "close-call" | "no-match";
};

const build = (crop: Crop, condition: Condition, selected: Set<string>, scoreTotal: number): Diagnosis => {
  const matched: Match[] = [];
  const missing: Symptom[] = [];
  let score = 0;
  let possible = 0;

  for (const symptom of crop.symptoms) {
    const weight = condition.signs[symptom.id] ?? 0;
    if (weight <= 0) continue;
    possible += weight;
    if (selected.has(symptom.id)) {
      score += weight;
      matched.push({ symptom, weight });
    } else {
      missing.push(symptom);
    }
  }

  const coverage = possible > 0 ? score / possible : 0;
  const share = score / (scoreTotal || 1);
  const confidence = Math.max(0, Math.min(0.97, 0.55 * coverage + 0.45 * share));

  return {
    condition,
    score,
    confidence,
    matched,
    missing,
    totalSigns: possible,
  };
};

export function diagnose(crop: Crop, selectedIds: string[]): DiagnosisResult {
  const selected = new Set(selectedIds);
  const scores = crop.conditions.map((c) =>
    Object.entries(c.signs).reduce((sum, [id, w]) => sum + (selected.has(id) ? w : 0), 0),
  );
  const scoreTotal = scores.reduce((a, b) => a + b, 0);
  const scored = crop.conditions
    .map((c) => build(crop, c, selected, scoreTotal))
    .sort((a, b) => b.score - a.score || b.confidence - a.confidence);

  const best = scored[0] ?? null;
  const second = scored[1] ?? null;

  let reason: DiagnosisResult["reason"] = "ok";
  if (selected.size < 2) reason = "few-answers";
  else if (!best || best.score === 0 || best.matched.length === 0) reason = "no-match";
  else if (second && second.matched.length > 0 && best.score - second.score <= 1) reason = "close-call";

  const uncertain = reason !== "ok" || (best ? best.confidence < 0.5 : true);

  return {
    best,
    differentials: scored.slice(1, 4).filter((d) => d.score > 0),
    uncertain,
    reason,
  };
}

/* ------------------------------------------------------------------ */
/* Units, water and product maths                                      */
/* ------------------------------------------------------------------ */

export type AreaUnit = "bigha" | "kattha" | "acre" | "decimal";

export const AREA_UNITS: { id: AreaUnit; label: string; short: string; acres: number; sqft: number }[] = [
  { id: "bigha", label: "Bigha (Patna)", short: "bigha", acres: 0.625, sqft: 27220 },
  { id: "kattha", label: "Kattha", short: "kattha", acres: 0.03125, sqft: 1361 },
  { id: "acre", label: "Acre", short: "acre", acres: 1, sqft: 43560 },
  { id: "decimal", label: "Decimal", short: "decimal", acres: 0.01, sqft: 435.6 },
];

export const TANK_LITRES = 15;

export const toAcres = (area: number, unit: AreaUnit): number => {
  const u = AREA_UNITS.find((x) => x.id === unit) ?? AREA_UNITS[0];
  return Math.max(0, area) * u.acres;
};

export const fromAcres = (acres: number, unit: AreaUnit): number => {
  const u = AREA_UNITS.find((x) => x.id === unit) ?? AREA_UNITS[0];
  return acres / u.acres;
};

export type SprayMath = {
  acres: number;
  litres: number;
  tanks: number;
  quantity: number;
  unit: "g" | "ml";
  packs: number;
  cost: number;
  perTank: number;
};

export function sprayMath(args: {
  area: number;
  unit: AreaUnit;
  waterPerAcre: number;
  product: Product;
}): SprayMath {
  const acres = toAcres(args.area, args.unit);
  const litres = acres * args.waterPerAcre;
  const tanks = Math.max(1, Math.ceil(litres / TANK_LITRES));
  const quantity = litres * args.product.dosePerLitre;
  const packs = args.product.packSize > 0 ? Math.max(1, Math.ceil(quantity / args.product.packSize)) : 0;
  return {
    acres,
    litres: Math.round(litres),
    tanks,
    quantity,
    unit: args.product.unit,
    packs,
    cost: packs * args.product.packPrice,
    perTank: args.product.dosePerLitre * TANK_LITRES,
  };
}

export const money = (n: number): string =>
  "₹" + Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const qty = (n: number, unit: string): string => {
  if (unit === "g" && n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 2)} kg`;
  if (unit === "ml" && n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 2)} L`;
  return `${Math.round(n * 10) / 10} ${unit}`;
};

/* ------------------------------------------------------------------ */
/* Action plan                                                         */
/* ------------------------------------------------------------------ */

export type PlanItem = {
  id: string;
  day: number;
  title: string;
  detail: string;
  kind: "spray" | "check" | "field" | "safe";
};

export function buildPlan(args: {
  crop: Crop;
  condition: Condition;
  phiDays: number | null;
  daysToHarvest: number;
  das: number;
}): PlanItem[] {
  const { condition, phiDays, crop, das } = args;
  const items: PlanItem[] = [];
  const push = (day: number, title: string, detail: string, kind: PlanItem["kind"]) =>
    items.push({ id: `${condition.id}-${day}-${items.length}`, day, title, detail, kind });

  const first = condition.products[0];
  const sprayToday = condition.urgency === "today";

  if (sprayToday) {
    push(
      0,
      first ? `Spray ${first.name}` : "Remove infected plants today",
      first
        ? `${qty(0, first.unit).replace("0 " + first.unit, "")}${first.dosePerLitre} ${first.unit} per litre of water. Use the spray window below.`
        : "There is no effective spray for this — removal is the action that matters today.",
      first ? "spray" : "field",
    );
  } else {
    push(0, "Confirm before you spend", "Check 10 plants in 3 corners of the field. If signs are on most plants, spray tomorrow morning.", "check");
  }

  push(2, "Walk the field, count again", "Look at the same 10 plants. New spots spreading means the spray did not hold — do not wait for day 7.", "check");

  if (first) {
    push(10, `Second spray if needed — ${first.active.split(" ")[0]}`, "Only if fresh signs appeared after the first spray. Never spray the same molecule three times.", "spray");
  }

  push(7, "Feed and water carefully", "No heavy urea while the crop is fighting an infection. Keep moisture even, avoid evening irrigation.", "field");

  if (phiDays !== null) {
    push(phiDays, `Safe to harvest — ${phiDays} days after spraying`, "This is the waiting period on the label. Picking earlier leaves residue that buyers and labs can detect.", "safe");
  }

  const harvestDay = Math.max(phiDays ?? 0, Math.round(crop.daysToHarvest - das));
  if (harvestDay > (phiDays ?? 0)) {
    push(harvestDay, `Expected harvest window for ${crop.name.toLowerCase()}`, "Stop all sprays well before this date so the last pick is clean.", "safe");
  }

  return items.sort((a, b) => a.day - b.day);
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

export const daysSince = (iso: string): number => {
  const then = new Date(iso + "T00:00:00").getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((today - then) / 86_400_000));
};

export const addDays = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const todayLabel = (): string =>
  new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

export const uid = (): string => Math.random().toString(36).slice(2, 10);
