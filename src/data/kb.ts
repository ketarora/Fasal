/**
 * FASAL — curated crop-health knowledge base for Bihar.
 *
 * Everything here is written to be usable by a farmer standing in a field:
 * what it looks like, what it costs to ignore, and exactly how much to mix
 * in a knapsack. Doses follow standard Indian label rates for the active
 * ingredient; retail prices are indicative (Nov 2026, Patna). The UI always
 * tells the farmer to confirm the printed label dose and waiting period.
 */

export type Part = "leaf" | "stem" | "ear" | "fruit" | "plant";
export type IconName =
  | "leaf"
  | "spot"
  | "streak"
  | "wilt"
  | "bug"
  | "stem"
  | "ear"
  | "fruit"
  | "root"
  | "sun"
  | "rain"
  | "wind"
  | "clock"
  | "shield"
  | "rupee"
  | "offline"
  | "camera"
  | "check"
  | "alert"
  | "sparkle"
  | "tank"
  | "drop"
  | "flask"
  | "hand";

export type Symptom = {
  id: string;
  part: Part;
  label: string;
  detail: string;
  icon: IconName;
};

export type Product = {
  name: string;
  /** e.g. "Mancozeb 75% WP" */
  active: string;
  kind: "chemical" | "bio";
  /** grams or millilitres of formulated product per litre of water */
  dosePerLitre: number;
  unit: "g" | "ml";
  packSize: number;
  packPrice: number;
  /** pre-harvest interval in days; null = not applicable */
  phiDays: number | null;
  note: string;
};

export type Condition = {
  id: string;
  name: string;
  local: string;
  cause: "Fungal" | "Bacterial" | "Viral" | "Insect" | "Nutrient" | "Disorder";
  urgency: "today" | "this-week" | "watch";
  loss: string;
  spread: string;
  /** symptomId -> weight. Higher weight = stronger evidence. */
  signs: Record<string, number>;
  actions: string[];
  avoid: string[];
  products: Product[];
  bio: Product[];
  escalate?: string;
};

export type Crop = {
  id: string;
  name: string;
  local: string;
  art: "paddy" | "wheat" | "maize" | "potato" | "tomato" | "mustard" | "chilli" | "brinjal";
  /** litres of spray mix needed for one acre at full canopy */
  sprayLitresPerAcre: number;
  daysToHarvest: number;
  stages: { name: string; at: number }[];
  symptoms: Symptom[];
  conditions: Condition[];
};

const P = (
  name: string,
  active: string,
  kind: "chemical" | "bio",
  dosePerLitre: number,
  unit: "g" | "ml",
  packSize: number,
  packPrice: number,
  phiDays: number | null,
  note: string,
): Product => ({ name, active, kind, dosePerLitre, unit, packSize, packPrice, phiDays, note });

/* ------------------------------------------------------------------ */
/* 1. PADDY                                                            */
/* ------------------------------------------------------------------ */
const paddy: Crop = {
  id: "paddy",
  name: "Paddy",
  local: "Dhan",
  art: "paddy",
  sprayLitresPerAcre: 200,
  daysToHarvest: 120,
  stages: [
    { name: "Nursery", at: 0 },
    { name: "Transplanting", at: 21 },
    { name: "Tillering", at: 35 },
    { name: "Panicle", at: 65 },
    { name: "Grain filling", at: 90 },
  ],
  symptoms: [
    { id: "p-yellow-tips", part: "leaf", label: "Leaf tips and edges drying yellow", detail: "Starts at the tip, runs down the edge. Looks burnt even though water is fine.", icon: "leaf" },
    { id: "p-streaks", part: "leaf", label: "Water-soaked streaks turning straw-white", detail: "Long pale streaks along the leaf blade, often from the tip inwards.", icon: "streak" },
    { id: "p-spindle", part: "leaf", label: "Spindle-shaped brown spots, grey centre", detail: "Shaped like a grain of rice with a grey middle and brown rim.", icon: "spot" },
    { id: "p-sheath", part: "stem", label: "Oval patches on the sheath near the water line", detail: "Greenish-grey blotches with a darker edge, on the stem just above water.", icon: "stem" },
    { id: "p-deadheart", part: "stem", label: "Central shoot dries — dead heart", detail: "Middle tiller turns brown and pulls out easily; others still green.", icon: "wilt" },
    { id: "p-hopperburn", part: "plant", label: "Round patches of drying plants", detail: "Plants collapse in a circle, brown and dry, like a burn patch.", icon: "sun" },
    { id: "p-white-ear", part: "ear", label: "Empty white earheads, whole plant pulls out", detail: "Grain head stays empty and pale; gives no grain.", icon: "ear" },
    { id: "p-black-grains", part: "ear", label: "A few grains turned black and velvety", detail: "Individual grains swell into dark green-black balls on the earhead.", icon: "spot" },
    { id: "p-insects-base", part: "stem", label: "Small insects clustered at the stem base", detail: "Brown, winged insects at the waterline. Disturb them and they hop.", icon: "bug" },
  ],
  conditions: [
    {
      id: "paddy-blb",
      name: "Bacterial leaf blight",
      local: "Jhulsa",
      cause: "Bacterial",
      urgency: "today",
      loss: "20–40% of the crop. Worst when the field stays flooded after wind-driven rain.",
      spread: "Splashes plant-to-plant in standing water; enters through leaf wounds and the tip.",
      signs: { "p-streaks": 4, "p-yellow-tips": 3, "p-white-ear": 1 },
      actions: [
        "Drain the field for 2–3 days. Standing water is what is carrying this.",
        "Stop all nitrogen top-dressing until new leaves come out clean.",
        "Spray in the evening — copper + streptocycline only, there is no chemical that cures it.",
        "Mark and remove the worst plants so the bacteria load drops.",
      ],
      avoid: ["Do not spray urea to 'revive' the plant — it makes it softer and worse.", "Do not walk through the field when leaves are wet."],
      products: [
        P("Streptocycline + copper", "Streptomycin sulphate 90% + Tetracycline 10%", "chemical", 0.1, "g", 10, 130, 21, "Mix with copper oxychloride — alone it is not enough."),
        P("Blitox / Fytolan", "Copper oxychloride 50% WP", "chemical", 3, "g", 500, 340, 21, "Add 3 g per litre along with streptocycline."),
      ],
      bio: [P("Pseudomonas flush", "Pseudomonas fluorescens 1% WP", "bio", 5, "g", 250, 210, null, "Seedling-root dip at transplant gave the best results in trials.")],
      escalate: "If more than 1 in 5 tillers are wilting and the field is near flowering, call your KVK the same day — a variety change next season is the real fix.",
    },
    {
      id: "paddy-blast",
      name: "Rice blast",
      local: "Blast / Kandua",
      cause: "Fungal",
      urgency: "today",
      loss: "Up to 30% in susceptible varieties; neck blast can empty the entire earhead.",
      spread: "Airborne spores. Spreads fast in cool nights with heavy dew and high nitrogen.",
      signs: { "p-spindle": 4, "p-white-ear": 2, "p-yellow-tips": 1, "p-sheath": 1 },
      actions: [
        "Spray immediately — blast moves in days, not weeks.",
        "Apply at the leaf stage and repeat once at boot leaf (10–12 days).",
        "Keep the field moist but not continuously deep-flooded.",
        "Split nitrogen doses instead of one heavy application.",
      ],
      avoid: ["Do not apply excess urea at panicle — neck blast hits hardest then."],
      products: [
        P("Baan / Beam", "Tricyclazole 75% WP", "chemical", 0.6, "g", 100, 210, 21, "The standard blast fungicide. Add a sticker if it may rain."),
        P("Amistar", "Azoxystrobin 23% SC", "chemical", 1, "ml", 100, 480, 21, "Alternate with tricyclazole so resistance does not build."),
      ],
      bio: [P("Trichoderma viride", "Trichoderma viride 1% WP", "bio", 5, "g", 250, 180, null, "Preventive only — use it in the next season's nursery.")],
    },
    {
      id: "paddy-bph",
      name: "Brown plant hopper",
      local: "Fudka",
      cause: "Insect",
      urgency: "today",
      loss: "A hopper burn patch can go from a metre across to the whole field in 10 days.",
      spread: "Builds up at the stem base. Continuous flooding and heavy nitrogen help it explode.",
      signs: { "p-hopperburn": 4, "p-insects-base": 4, "p-yellow-tips": 1 },
      actions: [
        "Part the plants and look at the waterline — count the insects before spraying.",
        "Drain the field and let it dry for 3–4 days; this alone stops the build-up.",
        "Spray low, aimed at the stem base, in the evening.",
        "Repeat after 10 days only if insects are still above 5–10 per hill.",
      ],
      avoid: ["Do not use pyrethroids or repeated imidacloprid — it kills the predators that keep hoppers down.", "Never mix two insecticides 'just to be sure'."],
      products: [
        P("Chess", "Pymetrozine 50% WG", "chemical", 0.3, "g", 100, 430, 14, "Soft on natural enemies — the right first choice."),
        P("Confidor", "Imidacloprid 17.8% SL", "chemical", 0.3, "ml", 100, 260, 14, "Use once only per season."),
      ],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 3, "ml", 500, 320, null, "Nymphs only; spray in the evening to avoid sun burn.")],
    },
    {
      id: "paddy-borer",
      name: "Yellow stem borer",
      local: "Tana borer",
      cause: "Insect",
      urgency: "this-week",
      loss: "Dead hearts at tillering, white ears at flowering — 10–20% yield loss is common.",
      spread: "Moths lay on leaves; larvae bore into the stem. Two to three generations per crop.",
      signs: { "p-deadheart": 4, "p-white-ear": 4, "p-yellow-tips": 1 },
      actions: [
        "Install 4–5 pheromone traps per acre to see when moths are flying.",
        "Clip and destroy the white earheads — each one holds a larva that will start the next round.",
        "Spray at the base of the plant, not the top of the canopy.",
      ],
      avoid: ["Do not spray after the grains have filled — the larva is already inside the stem."],
      products: [
        P("Coragen", "Chlorantraniliprole 18.5% SC", "chemical", 0.3, "ml", 60, 560, 20, "Very effective, but rotate with another group next season."),
        P("Padan", "Cartap hydrochloride 50% SP", "chemical", 2, "g", 500, 340, 20, "Older but still works; keep away from fish ponds."),
      ],
      bio: [P("Trichogramma cards", "Trichogramma japonicum", "bio", 0, "g", 1, 120, null, "Release 5 cards per acre at egg-laying; zero residue.")],
    },
    {
      id: "paddy-falsesmut",
      name: "False smut",
      local: "Kandua",
      cause: "Fungal",
      urgency: "watch",
      loss: "Usually 1–5% of grains — ugly at market, but rarely a big yield hit.",
      spread: "Spores infect at flowering in humid weather. Heavy nitrogen makes it worse.",
      signs: { "p-black-grains": 5, "p-white-ear": 1 },
      actions: [
        "Cut out the affected earheads and bury them away from the field.",
        "Skip the last nitrogen dose if it is already showing.",
        "A copper spray at boot leaf gives partial protection.",
      ],
      avoid: ["Do not panic-spray twice; the loss is mostly cosmetic."],
      products: [P("Blitox / Fytolan", "Copper oxychloride 50% WP", "chemical", 3, "g", 500, 340, 21, "Spray at boot leaf, before the ear emerges.")],
      bio: [P("Trichoderma viride", "Trichoderma viride 1% WP", "bio", 5, "g", 250, 180, null, "Spray at boot leaf in the evening.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 2. WHEAT                                                            */
/* ------------------------------------------------------------------ */
const wheat: Crop = {
  id: "wheat",
  name: "Wheat",
  local: "Gehun",
  art: "wheat",
  sprayLitresPerAcre: 180,
  daysToHarvest: 115,
  stages: [
    { name: "Crown root", at: 0 },
    { name: "Tillering", at: 25 },
    { name: "Jointing", at: 50 },
    { name: "Booting", at: 70 },
    { name: "Grain filling", at: 90 },
  ],
  symptoms: [
    { id: "w-yellow-stripe", part: "leaf", label: "Bright yellow powder in stripes", detail: "Rub a leaf and your fingers turn yellow. Stripes run between the veins.", icon: "streak" },
    { id: "w-brown-pustules", part: "leaf", label: "Small orange-brown pustules scattered", detail: "Pimples that burst into brown dust when squeezed.", icon: "spot" },
    { id: "w-black-pustules", part: "stem", label: "Black powdery pustules on stem", detail: "Dark lumps on the stem and leaf sheath that rub off black.", icon: "stem" },
    { id: "w-blotch", part: "leaf", label: "Grey-white oval blotches with dark centre", detail: "Dead oval patches; small black dots sit inside them.", icon: "spot" },
    { id: "w-white-ear", part: "ear", label: "White earheads, black powder at grain base", detail: "Whole head is pale and empty, black dust where the grain should be.", icon: "ear" },
    { id: "w-aphids", part: "ear", label: "Tiny insects crowding the earhead", detail: "Green-black insects in clusters on the spikes, leaves sticky.", icon: "bug" },
    { id: "w-yellow-patches", part: "plant", label: "Pale yellow patches, roots stunted", detail: "Uneven growth in patches, usually a soil or drainage problem.", icon: "wilt" },
  ],
  conditions: [
    {
      id: "wheat-yellow-rust",
      name: "Yellow (stripe) rust",
      local: "Peela ratua",
      cause: "Fungal",
      urgency: "today",
      loss: "40–70% if it hits before flowering. It is the single costliest wheat disease in Bihar.",
      spread: "Wind carries spores for kilometres. Cool, moist, dewy February is perfect for it.",
      signs: { "w-yellow-stripe": 5, "w-yellow-patches": 1 },
      actions: [
        "Spray the same day you see stripes — every week of delay costs real yield.",
        "Cover the whole field; the spray has to reach the leaves you cannot see.",
        "Repeat after 15 days if the stripes are still producing powder.",
        "Tell neighbouring farmers — it is already in the air over their fields too.",
      ],
      avoid: ["Do not top-dress urea on a rusted crop.", "Do not spray in the afternoon heat — the leaf burns."],
      products: [
        P("Tilt", "Propiconazole 25% EC", "chemical", 1, "ml", 250, 440, 35, "Standard for all three rusts. Observe the long waiting period."),
        P("Folicur", "Tebuconazole 25.9% EC", "chemical", 1, "ml", 250, 520, 35, "Use if propiconazole has been used twice this season."),
      ],
      bio: [P("Sulphur 80 WDG", "Sulphur 80% WDG", "bio", 2, "g", 500, 240, null, "Partly suppressive, safe for organic; do not use above 32°C.")],
      escalate: "If it appears before the boot stage across a whole block, report it — the district runs a rust alert system and advisories help everyone.",
    },
    {
      id: "wheat-brown-rust",
      name: "Brown (leaf) rust",
      local: "Bhura ratua",
      cause: "Fungal",
      urgency: "today",
      loss: "20–30% typical. It starts later than yellow rust, so damage is usually lower.",
      spread: "Airborne. Warmer than yellow rust — thrives around 20–28°C.",
      signs: { "w-brown-pustules": 5, "w-yellow-stripe": 1 },
      actions: [
        "Spray a triazole the day you confirm pustules.",
        "Repeat once after 15 days if new pustules keep forming.",
      ],
      avoid: ["Do not use a spray that only contains mancozeb — it will not stop rust."],
      products: [P("Tilt", "Propiconazole 25% EC", "chemical", 1, "ml", 250, 440, 35, "One spray usually holds it.")],
      bio: [P("Sulphur 80 WDG", "Sulphur 80% WDG", "bio", 2, "g", 500, 240, null, "Partial control only.")],
    },
    {
      id: "wheat-black-rust",
      name: "Black (stem) rust",
      local: "Kala ratua",
      cause: "Fungal",
      urgency: "today",
      loss: "Can destroy 60%+ of the crop; the most aggressive of the three rusts.",
      spread: "Wind-borne over long distances. Warm, dry days with dew at night favour it.",
      signs: { "w-black-pustules": 5, "w-brown-pustules": 2 },
      actions: [
        "Spray immediately and treat the whole field as infected.",
        "Repeat after 12–15 days — a single spray is not enough for stem rust.",
        "Note the variety; if it is highly susceptible, plan a resistant one next season.",
      ],
      avoid: ["Do not delay for a second opinion — stem rust outruns advice."],
      products: [
        P("Folicur", "Tebuconazole 25.9% EC", "chemical", 1, "ml", 250, 520, 35, "Stronger of the two on stem rust."),
        P("Tilt", "Propiconazole 25% EC", "chemical", 1, "ml", 250, 440, 35, "Effective and cheaper."),
      ],
      bio: [P("Sulphur 80 WDG", "Sulphur 80% WDG", "bio", 2, "g", 500, 240, null, "Only a holding measure.")],
      escalate: "Report this to your KVK — stem rust outbreaks are tracked district-wide.",
    },
    {
      id: "wheat-blight",
      name: "Alternaria leaf blight",
      local: "Patti jhulsa",
      cause: "Fungal",
      urgency: "this-week",
      loss: "10–20%. Matters most when it reaches the flag leaf.",
      spread: "Seed and stubble carry it; splashing rain and dense canopy spread it.",
      signs: { "w-blotch": 5, "w-brown-pustules": 1 },
      actions: [
        "Spray mancozeb now; follow with a triazole if it keeps spreading.",
        "Open the canopy — thin the dense patches if growth is very heavy.",
      ],
      avoid: ["Do not irrigate in the evening and leave the leaves wet overnight."],
      products: [
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 30, "Cheap and reliable for blight."),
        P("Tilt", "Propiconazole 25% EC", "chemical", 1, "ml", 250, 440, 35, "Step up to this if mancozeb fails."),
      ],
      bio: [P("Trichoderma harzianum", "Trichoderma harzianum 1% WP", "bio", 5, "g", 250, 190, null, "Preventive; also treat seed next season.")],
    },
    {
      id: "wheat-smut",
      name: "Loose smut",
      local: "Kandua",
      cause: "Fungal",
      urgency: "watch",
      loss: "Only the affected heads are lost — but each one is seed for next year's infection.",
      spread: "Infected seed carries the fungus inside. It shows only at heading.",
      signs: { "w-white-ear": 5 },
      actions: [
        "Pull out and burn the black heads before they blow away — do it early morning while dew holds the spores.",
        "Keep this field's grain out of next year's seed. This is the whole battle.",
        "Next season, treat seed with carboxin + thiram before sowing.",
      ],
      avoid: ["There is no spray that fixes an infected plant now."],
      products: [],
      bio: [P("Trichoderma viride seed treatment", "Trichoderma viride 1% WP", "bio", 10, "g", 250, 180, null, "Treat seed at 10 g per kg before sowing next season.")],
    },
    {
      id: "wheat-aphid",
      name: "Aphid",
      local: "Mahoo",
      cause: "Insect",
      urgency: "this-week",
      loss: "5–15% by sap loss, more if honeydew brings sooty mould.",
      spread: "Colonies build on earheads in warm weather; winged aphids move between fields.",
      signs: { "w-aphids": 5 },
      actions: [
        "Check for ladybird beetles first — if many are present, hold off a few days.",
        "Spray only if aphids are on more than half the earheads.",
        "Spray in the evening to protect bees and the predators.",
      ],
      avoid: ["Do not use a broad-spectrum spray at flowering unless the threshold is crossed."],
      products: [P("Actara", "Thiamethoxam 25% WG", "chemical", 0.2, "g", 100, 320, 21, "Do not spray twice in a season.")],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 3, "ml", 500, 320, null, "Works on young colonies; needs repeat after 7 days.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 3. MAIZE                                                            */
/* ------------------------------------------------------------------ */
const maize: Crop = {
  id: "maize",
  name: "Maize",
  local: "Makka",
  art: "maize",
  sprayLitresPerAcre: 180,
  daysToHarvest: 100,
  stages: [
    { name: "Emergence", at: 0 },
    { name: "Knee-high", at: 25 },
    { name: "Tasseling", at: 55 },
    { name: "Cob filling", at: 75 },
  ],
  symptoms: [
    { id: "m-ragged", part: "leaf", label: "Ragged holes in the whorl, sawdust-like waste", detail: "Fresh moist sawdust in the funnel of the plant is the giveaway.", icon: "bug" },
    { id: "m-cigar", part: "leaf", label: "Long cigar-shaped grey-green lesions", detail: "Lesions run along the leaf, 5–15 cm long, turning tan.", icon: "streak" },
    { id: "m-whorl-dead", part: "stem", label: "Dead central whorl, stem tunnel", detail: "The growing point is cut; plant stops and side shoots appear.", icon: "wilt" },
    { id: "m-cob-damage", part: "fruit", label: "Caterpillars inside the cob tip", detail: "Frass and broken kernels at the tip of the cob.", icon: "fruit" },
    { id: "m-purple", part: "leaf", label: "Purple-red leaf edges, stunted", detail: "Uniformly poor plants, purple margins, older leaves first.", icon: "leaf" },
    { id: "m-yellow-stripe", part: "leaf", label: "Pale yellow stripes between veins", detail: "New leaves come out striped and short.", icon: "streak" },
  ],
  conditions: [
    {
      id: "maize-faw",
      name: "Fall armyworm",
      local: "Sena ki sundi",
      cause: "Insect",
      urgency: "today",
      loss: "20–50% in whorl stage; it can flatten a young crop in a week.",
      spread: "Moths fly hundreds of kilometres at night and lay on the underside of leaves.",
      signs: { "m-ragged": 5, "m-whorl-dead": 2, "m-cob-damage": 3 },
      actions: [
        "Spray straight into the whorl with a narrow nozzle, in the evening.",
        "For small plots, drop a pinch of dry sand + lime into the whorl — it works.",
        "Set 5 pheromone traps per acre to catch the next moth flight early.",
        "Repeat after 10 days if fresh sawdust appears.",
      ],
      avoid: ["Do not spray a blanket mist over the top — the larva is hiding inside the funnel.", "Do not use the same molecule twice in a season."],
      products: [
        P("Proclaim", "Emamectin benzoate 5% SG", "chemical", 0.4, "g", 100, 400, 7, "Excellent whorl spray for young larvae."),
        P("Coragen", "Chlorantraniliprole 18.5% SC", "chemical", 0.4, "ml", 60, 560, 14, "Longer residual; use when larvae are bigger."),
      ],
      bio: [
        P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 5, "ml", 500, 320, null, "Good at egg-hatch stage, repeat every 5 days."),
        P("NPV bio-insecticide", "Spodoptera NPV", "bio", 2, "ml", 100, 260, null, "Targeted virus; works best on early-stage larvae."),
      ],
    },
    {
      id: "maize-tlb",
      name: "Turcicum leaf blight",
      local: "Patti jhulsa",
      cause: "Fungal",
      urgency: "this-week",
      loss: "15–30% when it reaches the upper leaves before tasseling.",
      spread: "Wind and rain-splash from crop residue. Continuous maize keeps it alive.",
      signs: { "m-cigar": 5, "m-yellow-stripe": 1 },
      actions: [
        "Spray a protectant now and a systemic if it is spreading up the plant.",
        "Remove the previous crop's stubble after harvest — that is the source.",
      ],
      avoid: ["Do not leave infected residue in the field before the next sowing."],
      products: [
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 25, "Protectant; cover new leaves too."),
        P("Amistar", "Azoxystrobin 23% SC", "chemical", 1, "ml", 100, 480, 21, "Use if lesions are already numerous."),
      ],
      bio: [P("Trichoderma harzianum", "Trichoderma harzianum 1% WP", "bio", 5, "g", 250, 190, null, "Spray on residue after harvest to cut next season's load.")],
    },
    {
      id: "maize-purple",
      name: "Phosphorus deficiency",
      local: "Khad ki kami",
      cause: "Nutrient",
      urgency: "watch",
      loss: "Stunted plants that never fill the cob properly — 10–25% quietly.",
      spread: "Not infectious. Cold soil, low organic matter and no basal DAP cause it.",
      signs: { "m-purple": 5, "m-yellow-stripe": 1 },
      actions: [
        "This is not a disease — do not spray a fungicide.",
        "Apply a DAP or NPK foliar spray as a rescue, and correct basal dose next sowing.",
        "Check soil pH once; acidic soil locks up phosphorus.",
      ],
      avoid: ["Do not treat this with an insecticide or fungicide; it will waste money and do nothing."],
      products: [P("NPK 19:19:19 foliar", "Water-soluble NPK 19:19:19", "chemical", 5, "g", 1000, 350, null, "Spray 5 g per litre, twice, 10 days apart.")],
      bio: [P("Vermicompost + PSB", "Phosphate solubilising bacteria", "bio", 5, "g", 500, 220, null, "Mix with compost at next sowing.")],
    },
    {
      id: "maize-borer",
      name: "Maize stem borer",
      local: "Tana borer",
      cause: "Insect",
      urgency: "this-week",
      loss: "10–20%; dead hearts in young plants, broken stems later.",
      spread: "Larvae overwinter in stubble and move into the new crop.",
      signs: { "m-whorl-dead": 5, "m-ragged": 1 },
      actions: [
        "Spray into the whorl with a directed nozzle.",
        "Destroy stubble after harvest — it is where they survive.",
      ],
      avoid: ["Do not spray the tassel; the larva is in the stem below."],
      products: [P("Coragen", "Chlorantraniliprole 18.5% SC", "chemical", 0.3, "ml", 60, 560, 14, "Directed whorl spray.")],
      bio: [P("Trichogramma cards", "Trichogramma chilonis", "bio", 0, "g", 1, 120, null, "Release at egg mass stage.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 4. POTATO                                                           */
/* ------------------------------------------------------------------ */
const potato: Crop = {
  id: "potato",
  name: "Potato",
  local: "Aloo",
  art: "potato",
  sprayLitresPerAcre: 160,
  daysToHarvest: 90,
  stages: [
    { name: "Sprouting", at: 0 },
    { name: "Vegetative", at: 20 },
    { name: "Tuber initiation", at: 40 },
    { name: "Bulking", at: 60 },
  ],
  symptoms: [
    { id: "po-dark-patches", part: "leaf", label: "Dark water-soaked patches, white fuzz underneath", detail: "Looks wet and greasy, spreads overnight; white growth on the underside in the morning.", icon: "drop" },
    { id: "po-target-spots", part: "leaf", label: "Brown spots with rings, older leaves first", detail: "Concentric rings like a target, surrounded by a yellow halo.", icon: "spot" },
    { id: "po-curl", part: "leaf", label: "Leaves roll upward, stiff and leathery", detail: "Upper leaves roll, plant looks upright and hard, often purple.", icon: "leaf" },
    { id: "po-mosaic", part: "leaf", label: "Light and dark green mosaic patches", detail: "Mottled, crinkled leaves; plant slightly stunted.", icon: "streak" },
    { id: "po-black-stem", part: "stem", label: "Black slimy stem base, plant wilting", detail: "Stem rots from the soil line up; a bad smell when pulled.", icon: "wilt" },
    { id: "po-holes", part: "leaf", label: "Leaves eaten into lace, grubs on underside", detail: "Holes between the veins, dark green grubs hiding underneath.", icon: "bug" },
  ],
  conditions: [
    {
      id: "potato-late-blight",
      name: "Late blight",
      local: "Jhulsa",
      cause: "Fungal",
      urgency: "today",
      loss: "The most destructive potato disease — a whole crop can be lost in 7–10 days.",
      spread: "Spores travel on wind and rain splash. Cool (15–20°C), cloudy, wet weather triggers it.",
      signs: { "po-dark-patches": 5, "po-black-stem": 1 },
      actions: [
        "Spray today, do not wait for tomorrow's field visit.",
        "Use a curative mix, not just mancozeb, once patches are visible.",
        "Spray the underside of the leaves — that is where the infection starts.",
        "If more than a third of the foliage is gone, cut the haulm and save the tubers.",
      ],
      avoid: ["Do not irrigate during a cloudy spell.", "Do not spray in bright midday sun — the mix burns the leaf."],
      products: [
        P("Curzate M8", "Cymoxanil 8% + Mancozeb 64% WP", "chemical", 2, "g", 500, 560, 7, "Curative plus protectant — the right choice once visible."),
        P("Ridomil Gold", "Metalaxyl-M 4% + Mancozeb 64% WP", "chemical", 2, "g", 500, 610, 7, "Alternate with the cymoxanil mix."),
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 7, "Preventive: spray before the weather turns."),
      ],
      bio: [P("Bacillus subtilis", "Bacillus subtilis 1% WP", "bio", 5, "g", 250, 260, null, "Preventive in low-pressure weather only.")],
      escalate: "If the weather forecast shows 3+ cloudy humid days, spray preventively even with no symptoms — that is how this disease is actually beaten.",
    },
    {
      id: "potato-early-blight",
      name: "Early blight",
      local: "Agetha jhulsa",
      cause: "Fungal",
      urgency: "this-week",
      loss: "10–30%. Defoliates the plant late, so tubers stay small.",
      spread: "Soil and residue borne; splashes up in rain or overhead irrigation.",
      signs: { "po-target-spots": 5, "po-holes": 1 },
      actions: [
        "Spray mancozeb now; repeat after 10 days.",
        "Water at the base, not over the canopy.",
      ],
      avoid: ["Do not confuse with late blight — early blight has rings and no white fuzz underneath."],
      products: [
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 7, "Add a sticker for rainy spells."),
        P("Amistar", "Azoxystrobin 23% SC", "chemical", 1, "ml", 100, 480, 7, "Use if mancozeb alone is not holding."),
      ],
      bio: [P("Trichoderma viride", "Trichoderma viride 1% WP", "bio", 5, "g", 250, 180, null, "Soil drench plus foliar at 10-day intervals.")],
    },
    {
      id: "potato-leafroll",
      name: "Potato leaf roll virus",
      local: "Patta muri",
      cause: "Viral",
      urgency: "this-week",
      loss: "20–50% — infected plants make few, small tubers.",
      spread: "Spread by aphids, and carried in infected seed tubers. Not spread by touch.",
      signs: { "po-curl": 5, "po-mosaic": 1 },
      actions: [
        "Rogue out the rolled plants and take them far from the field.",
        "Control aphids now — they are the delivery system for this virus.",
        "Never keep seed tubers from an infected field.",
      ],
      avoid: ["No spray cures a virus. Money spent on a 'virus medicine' is wasted."],
      products: [P("Confidor", "Imidacloprid 17.8% SL", "chemical", 0.3, "ml", 100, 260, 14, "For the aphid vector, not the virus.")],
      bio: [P("Yellow sticky traps", "Yellow sticky trap", "bio", 0, "g", 10, 150, null, "10 traps per acre to monitor winged aphids.")],
      escalate: "Ask your KVK for certified seed next season — seed-borne virus is the real root cause.",
    },
    {
      id: "potato-blackleg",
      name: "Blackleg",
      local: "Kala tana",
      cause: "Bacterial",
      urgency: "today",
      loss: "5–20%; worse in waterlogged patches, and it rots tubers in store.",
      spread: "Seed-tuber borne and spread by splash in wet, compacted soil.",
      signs: { "po-black-stem": 5, "po-dark-patches": 1 },
      actions: [
        "Pull and remove affected plants with the tuber.",
        "Improve drainage immediately — stop standing water in the low patches.",
        "Do not store tubers from this field with healthy ones.",
      ],
      avoid: ["Do not irrigate a waterlogged patch 'to help it recover'."],
      products: [P("Blitox / Fytolan", "Copper oxychloride 50% WP", "chemical", 3, "g", 500, 340, 7, "Drench the base; limited effect, mainly protective.")],
      bio: [P("Pseudomonas fluorescens", "Pseudomonas fluorescens 1% WP", "bio", 5, "g", 250, 210, null, "Seed-tuber dip before planting next season.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 5. TOMATO                                                           */
/* ------------------------------------------------------------------ */
const tomato: Crop = {
  id: "tomato",
  name: "Tomato",
  local: "Tamatar",
  art: "tomato",
  sprayLitresPerAcre: 150,
  daysToHarvest: 75,
  stages: [
    { name: "Transplant", at: 0 },
    { name: "Flowering", at: 30 },
    { name: "Fruiting", at: 45 },
    { name: "Harvest", at: 60 },
  ],
  symptoms: [
    { id: "t-lower-spots", part: "leaf", label: "Brown ring spots on lower leaves", detail: "Target-like rings with a yellow halo; lower leaves go first.", icon: "spot" },
    { id: "t-greasy", part: "leaf", label: "Large greasy dark patches, white mould", detail: "Spreads up the plant in cool wet weather; fruit gets hard brown patches.", icon: "drop" },
    { id: "t-curl", part: "leaf", label: "Leaves cupped upward, plant stunted", detail: "New leaves are small and curled, plant is short, whiteflies around.", icon: "leaf" },
    { id: "t-fruit-holes", part: "fruit", label: "Round holes in fruit with black waste", detail: "Caterpillar enters at the stem end or shoulder.", icon: "bug" },
    { id: "t-ber", part: "fruit", label: "Sunken black patch at the bottom of fruit", detail: "Dark leathery spot on the blossom end; fruit ripens early.", icon: "fruit" },
    { id: "t-wilt", part: "plant", label: "Wilts in the day, recovers at night", detail: "One side yellows first; cutting the stem shows brown streaks.", icon: "wilt" },
    { id: "t-mosaic", part: "leaf", label: "Mottled, distorted new growth", detail: "Light and dark patches, leaves narrow and fern-like.", icon: "streak" },
  ],
  conditions: [
    {
      id: "tomato-early-blight",
      name: "Early blight",
      local: "Agetha jhulsa",
      cause: "Fungal",
      urgency: "this-week",
      loss: "20–40%; defoliation exposes fruit to sunscald and shrinks size.",
      spread: "Soil splash and wind. Alternating wet-dry weather drives it.",
      signs: { "t-lower-spots": 5, "t-greasy": 1 },
      actions: [
        "Remove the lowest infected leaves and take them out of the plot.",
        "Spray mancozeb and repeat every 10 days in humid weather.",
        "Mulch or stake so leaves are not touching wet soil.",
      ],
      avoid: ["Do not overhead-irrigate in the evening."],
      products: [
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 7, "Alternate with a systemic to avoid resistance."),
        P("Amistar", "Azoxystrobin 23% SC", "chemical", 1, "ml", 100, 480, 3, "Short waiting period, good for fruiting stage."),
      ],
      bio: [P("Trichoderma harzianum", "Trichoderma harzianum 1% WP", "bio", 5, "g", 250, 190, null, "Soil drench at transplant; foliar at 10-day gaps.")],
    },
    {
      id: "tomato-late-blight",
      name: "Late blight",
      local: "Jhulsa",
      cause: "Fungal",
      urgency: "today",
      loss: "Can take 80% of a crop in under two weeks in cool wet weather.",
      spread: "Wind-borne spores; cool, cloudy, humid nights with dew.",
      signs: { "t-greasy": 5, "t-lower-spots": 1 },
      actions: [
        "Spray a curative mix today.",
        "Remove and bury badly infected plants — do not compost them.",
        "Stop overhead irrigation until the weather clears.",
      ],
      avoid: ["Do not wait for fruit symptoms; by then the field is already lost."],
      products: [
        P("Curzate M8", "Cymoxanil 8% + Mancozeb 64% WP", "chemical", 2, "g", 500, 560, 7, "Best value curative."),
        P("Ridomil Gold", "Metalaxyl-M 4% + Mancozeb 64% WP", "chemical", 2, "g", 500, 610, 7, "Alternate with the above."),
      ],
      bio: [P("Bacillus subtilis", "Bacillus subtilis 1% WP", "bio", 5, "g", 250, 260, null, "Preventive only.")],
    },
    {
      id: "tomato-tylcv",
      name: "Tomato leaf curl virus",
      local: "Patta muri",
      cause: "Viral",
      urgency: "today",
      loss: "Total loss in affected plants. It spreads plant to plant within weeks.",
      spread: "Whitefly carries it. One whitefly can infect a plant in minutes.",
      signs: { "t-curl": 5, "t-mosaic": 3, "t-wilt": 1 },
      actions: [
        "Uproot and destroy every curled plant today — there is no cure, only containment.",
        "Spray for whiteflies on the remaining plants, undersides of leaves.",
        "Hang 10 yellow sticky traps per acre to monitor and reduce numbers.",
        "Use a 40-mesh nursery net next season and a tolerant hybrid.",
      ],
      avoid: ["Do not buy 'leaf curl medicine' — no chemical cures a virus.", "Do not keep seedlings from an infected nursery."],
      products: [P("Confidor", "Imidacloprid 17.8% SL", "chemical", 0.3, "ml", 100, 260, 7, "Whitefly control only; rotate with another group.")],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 5, "ml", 500, 320, null, "Repels whitefly; spray undersides in the evening.")],
      escalate: "If more than 10% of plants are curled, the economics of this crop are gone — talk to your KVK about replanting with a tolerant variety.",
    },
    {
      id: "tomato-borer",
      name: "Fruit borer",
      local: "Fal sundi",
      cause: "Insect",
      urgency: "this-week",
      loss: "20–50% of marketable fruit; damaged fruit also rots.",
      spread: "Moths lay on flowering shoots; larvae bore into fruit at the calyx.",
      signs: { "t-fruit-holes": 5 },
      actions: [
        "Install pheromone traps (5 per acre) to time the spray.",
        "Hand-pick and destroy damaged fruit twice a week.",
        "Spray in the evening, covering fruit and the growing tips.",
      ],
      avoid: ["Do not spray only the top of the canopy — fruit sits lower."],
      products: [
        P("Proclaim", "Emamectin benzoate 5% SG", "chemical", 0.4, "g", 100, 400, 3, "Short PHI, safe near harvest."),
        P("Coragen", "Chlorantraniliprole 18.5% SC", "chemical", 0.3, "ml", 60, 560, 3, "Rotate with emamectin."),
      ],
      bio: [P("NPV bio-insecticide", "Helicoverpa NPV", "bio", 2, "ml", 100, 260, null, "Highly targeted; spray late evening.")],
    },
    {
      id: "tomato-ber",
      name: "Blossom-end rot",
      local: "Fal ka kala hissa",
      cause: "Disorder",
      urgency: "watch",
      loss: "10–30% of fruit becomes unsellable — but the plant is not diseased.",
      spread: "Not infectious. Calcium does not reach the fruit when watering is uneven.",
      signs: { "t-ber": 5 },
      actions: [
        "This is not a disease — do not spray a fungicide.",
        "Water evenly; sudden dry-then-flood cycles cause it.",
        "Foliar calcium nitrate 5 g per litre, twice, 7 days apart.",
        "Add gypsum to the bed before the next crop.",
      ],
      avoid: ["Do not apply more nitrogen hoping the fruit will grow out of it."],
      products: [P("Calcium nitrate", "Calcium nitrate 15.5-0-0", "chemical", 5, "g", 1000, 320, null, "Foliar spray; also improves fruit firmness.")],
      bio: [P("Gypsum + compost", "Agricultural gypsum", "bio", 0, "g", 1000, 120, null, "Broadcast 100 kg per acre before next sowing.")],
    },
    {
      id: "tomato-bacterial-wilt",
      name: "Bacterial wilt",
      local: "Murjha",
      cause: "Bacterial",
      urgency: "today",
      loss: "Plant by plant loss, 10–60% in patches; the field stays infected for years.",
      spread: "Soil and water. Enters through roots, blocks the plant's water pipes.",
      signs: { "t-wilt": 5, "t-lower-spots": 1 },
      actions: [
        "Pull the wilting plants with roots and remove them.",
        "Do not move soil or water from the affected patch to healthy beds.",
        "Raise beds and rotate away from tomato, brinjal, chilli and potato for 3 years.",
        "For the next crop, use grafted seedlings on a resistant rootstock.",
      ],
      avoid: ["No spray reaches a bacterium sitting in the root system."],
      products: [],
      bio: [P("Pseudomonas + Trichoderma drench", "Pseudomonas fluorescens 1% WP", "bio", 5, "g", 250, 210, null, "Drench around the base of healthy plants as a buffer.")],
      escalate: "Ask your KVK for grafted seedlings — it is the only reliable answer once wilt is in the field.",
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 6. MUSTARD                                                          */
/* ------------------------------------------------------------------ */
const mustard: Crop = {
  id: "mustard",
  name: "Mustard",
  local: "Sarson",
  art: "mustard",
  sprayLitresPerAcre: 150,
  daysToHarvest: 110,
  stages: [
    { name: "Vegetative", at: 0 },
    { name: "Bolting", at: 30 },
    { name: "Flowering", at: 50 },
    { name: "Pod filling", at: 75 },
  ],
  symptoms: [
    { id: "mu-aphids", part: "stem", label: "Clusters of tiny grey-green insects", detail: "Crowd the shoot tips and pods; leaves feel sticky.", icon: "bug" },
    { id: "mu-ring-spots", part: "leaf", label: "Dark brown spots with rings", detail: "Spots spread to pods; pods crack and seed shrivels.", icon: "spot" },
    { id: "mu-white-pustules", part: "leaf", label: "White raised pustules underneath leaves", detail: "Chalky white blisters on the lower surface, yellow patch above.", icon: "drop" },
    { id: "mu-wilt", part: "stem", label: "Plants dry from one side, white growth at base", detail: "Stem bleaches white, plant collapses; hard black bodies inside.", icon: "wilt" },
    { id: "mu-powder", part: "leaf", label: "White powder on the leaf surface", detail: "Dusts off on your hand; leaves yellow and dry at the edges.", icon: "sun" },
  ],
  conditions: [
    {
      id: "mustard-aphid",
      name: "Mustard aphid",
      local: "Mahoo",
      cause: "Insect",
      urgency: "today",
      loss: "30–70%. It is the number one yield thief in Bihar mustard.",
      spread: "Colonies explode in cool cloudy weather; winged forms move field to field.",
      signs: { "mu-aphids": 5, "mu-wilt": 1 },
      actions: [
        "Spray as soon as you see colonies on the shoot tips or pods.",
        "Spray after 4 pm — flowering mustard is full of bees and they must survive.",
        "Repeat after 10 days only if colonies return.",
        "Cut and remove the worst infested shoots before spraying.",
      ],
      avoid: ["Do not spray between 9 am and 3 pm during flowering — you will kill the pollinators that make the yield.", "Do not use a pyrethroid; aphids bounce back and bees die."],
      products: [
        P("Actara", "Thiamethoxam 25% WG", "chemical", 0.2, "g", 100, 320, 21, "Evening spray; one application is usually enough."),
        P("Rogor", "Dimethoate 30% EC", "chemical", 1.7, "ml", 250, 190, 21, "Older chemistry; effective and cheap."),
      ],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 3, "ml", 500, 320, null, "Evening spray, repeat every 7 days in cool weather.")],
    },
    {
      id: "mustard-alternaria",
      name: "Alternaria blight",
      local: "Chhata rog",
      cause: "Fungal",
      urgency: "this-week",
      loss: "20–40%; shrivelled seed also loses oil content, so price drops.",
      spread: "Seed and residue borne, spread by rain splash and wind.",
      signs: { "mu-ring-spots": 5, "mu-powder": 1 },
      actions: [
        "Spray mancozeb + carbendazim at first spots.",
        "Repeat after 12 days, especially if it has reached the pods.",
      ],
      avoid: ["Do not save seed from an infected crop."],
      products: [
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2, "g", 500, 300, 30, "Mix with carbendazim for a stronger hit."),
        P("Bavistin", "Carbendazim 50% WP", "chemical", 1, "g", 250, 260, 30, "Use in combination, not alone."),
      ],
      bio: [P("Trichoderma viride", "Trichoderma viride 1% WP", "bio", 5, "g", 250, 180, null, "Seed treatment next season at 10 g per kg.")],
    },
    {
      id: "mustard-white-rust",
      name: "White rust",
      local: "Safed ratua",
      cause: "Fungal",
      urgency: "this-week",
      loss: "15–30%; it deforms flowers into a white 'staghead' that sets no pod.",
      spread: "Soil-borne resting spores and wind. Cool, moist weather after sowing.",
      signs: { "mu-white-pustules": 5, "mu-powder": 1 },
      actions: [
        "Spray metalaxyl + mancozeb at first pustules.",
        "Remove stagheads before they burst and spread spores.",
      ],
      avoid: ["Do not grow mustard on the same plot two seasons in a row."],
      products: [P("Ridomil MZ", "Metalaxyl 8% + Mancozeb 64% WP", "chemical", 2, "g", 500, 520, 30, "The specific choice for white rust.")],
      bio: [P("Trichoderma harzianum", "Trichoderma harzianum 1% WP", "bio", 5, "g", 250, 190, null, "Soil application at sowing.")],
    },
    {
      id: "mustard-sclerotinia",
      name: "Sclerotinia stem rot",
      local: "Tana galan",
      cause: "Fungal",
      urgency: "today",
      loss: "10–30% in patches; plants collapse at pod filling.",
      spread: "Survives years in soil as hard black bodies; favoured by dense crop and wet weather.",
      signs: { "mu-wilt": 5 },
      actions: [
        "Pull and remove collapsed plants along with the white fungus at the base.",
        "Spray a carbendazim-based mix on the surrounding plants.",
        "Widen spacing next season — a dense canopy is what this disease wants.",
      ],
      avoid: ["Do not plough the infected residue back in — the hard bodies survive."],
      products: [P("Bavistin", "Carbendazim 50% WP", "chemical", 1, "g", 250, 260, 30, "Spray the base zone, not just the leaves.")],
      bio: [P("Trichoderma harzianum", "Trichoderma harzianum 1% WP", "bio", 10, "g", 250, 190, null, "Soil drench; strong competitor against Sclerotinia.")],
    },
    {
      id: "mustard-powdery",
      name: "Powdery mildew",
      local: "Safed bukhar",
      cause: "Fungal",
      urgency: "this-week",
      loss: "10–20%; reduces oil content more than it reduces seed weight.",
      spread: "Wind-borne; dry days with cool nights.",
      signs: { "mu-powder": 5, "mu-white-pustules": 1 },
      actions: ["Spray wettable sulphur, two rounds 10 days apart."],
      avoid: ["Do not use sulphur when the temperature is above 32°C — it burns the leaf."],
      products: [P("Sulfex", "Sulphur 80% WDG", "chemical", 2, "g", 500, 240, 15, "Also controls some mites.")],
      bio: [P("Milk spray 1:9", "Milk + water", "bio", 0, "g", 1, 20, null, "A traditional suppressant; 1 part milk to 9 parts water.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 7. CHILLI                                                           */
/* ------------------------------------------------------------------ */
const chilli: Crop = {
  id: "chilli",
  name: "Chilli",
  local: "Mircha",
  art: "chilli",
  sprayLitresPerAcre: 150,
  daysToHarvest: 90,
  stages: [
    { name: "Transplant", at: 0 },
    { name: "Vegetative", at: 25 },
    { name: "Flowering", at: 45 },
    { name: "Fruiting", at: 65 },
  ],
  symptoms: [
    { id: "c-curl", part: "leaf", label: "Leaves curled upward, small and stiff", detail: "Boat-shaped leaves, stunted plant, silvery patches on the underside.", icon: "leaf" },
    { id: "c-thrips", part: "leaf", label: "Silvery streaks and black specks", detail: "Tiny insects inside flowers and on young leaves; buds drop.", icon: "bug" },
    { id: "c-fruit-rot", part: "fruit", label: "Sunken circular rot on fruit", detail: "Dark rings of black pinheads on the chilli; fruit dries on the plant.", icon: "fruit" },
    { id: "c-mites", part: "leaf", label: "Bronze, downward-cupped leaves with webbing", detail: "Fine dust-like webbing under the leaf; leaves feel rough.", icon: "sun" },
    { id: "c-wilt", part: "plant", label: "Sudden wilting with browning stem", detail: "Plant dies in a day; stem near soil has a brown band.", icon: "wilt" },
  ],
  conditions: [
    {
      id: "chilli-thrips",
      name: "Thrips and leaf curl",
      local: "Murda",
      cause: "Insect",
      urgency: "today",
      loss: "30–70%. The curl itself is a virus the thrips delivers.",
      spread: "Thrips migrate on wind in huge numbers; dry warm weather multiplies them.",
      signs: { "c-thrips": 5, "c-curl": 4 },
      actions: [
        "Spray the underside of leaves and inside flowers, in the evening.",
        "Use blue sticky traps (10 per acre) to see the pressure.",
        "Repeat after 7 days — thrips hide in the flowers where sprays miss.",
        "Remove badly curled plants to cut the virus source.",
      ],
      avoid: ["Do not spray only the top of the leaf; thrips live underneath.", "Do not repeat the same molecule — thrips resist fast."],
      products: [
        P("Regent", "Fipronil 5% SC", "chemical", 2, "ml", 250, 420, 15, "Strong on thrips; rotate with spiromesifen."),
        P("Oberon", "Spiromesifen 22.9% SC", "chemical", 1, "ml", 100, 620, 7, "Also knocks down mites."),
      ],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 5, "ml", 500, 320, null, "Repeat every 5 days; good early-season choice.")],
    },
    {
      id: "chilli-anthracnose",
      name: "Anthracnose (fruit rot)",
      local: "Fal galan",
      cause: "Fungal",
      urgency: "this-week",
      loss: "20–50% of the ripening fruit, and it spreads in the harvest basket too.",
      spread: "Seed-borne and rain-splash; worst in humid weather at ripening.",
      signs: { "c-fruit-rot": 5, "c-wilt": 1 },
      actions: [
        "Spray azoxystrobin or a mancozeb + carbendazim mix at first lesions.",
        "Pick and destroy infected fruit — do not drop them in the field.",
        "Do not harvest wet fruit; it rots in the bag.",
      ],
      avoid: ["Do not mix harvested healthy fruit with fruit from an affected patch."],
      products: [
        P("Amistar", "Azoxystrobin 23% SC", "chemical", 1, "ml", 100, 480, 7, "Best option at fruiting."),
        P("Indofil M-45", "Mancozeb 75% WP", "chemical", 2.5, "g", 500, 300, 7, "Add carbendazim 1 g/L for a stronger mix."),
      ],
      bio: [P("Bacillus subtilis", "Bacillus subtilis 1% WP", "bio", 5, "g", 250, 260, null, "Preventive; spray before the humid spell.")],
    },
    {
      id: "chilli-mites",
      name: "Mites",
      local: "Makdi",
      cause: "Insect",
      urgency: "this-week",
      loss: "15–30%; leaves bronze and drop, fruit gets sunburnt.",
      spread: "Wind and contact; hot dry weather is ideal for them.",
      signs: { "c-mites": 5, "c-curl": 2 },
      actions: ["Spray spiromesifen or wettable sulphur, undersides first.", "Repeat after 7 days; mite eggs survive the first spray."],
      avoid: ["Do not use a pyrethroid — it kills the predatory mites that control this."],
      products: [
        P("Oberon", "Spiromesifen 22.9% SC", "chemical", 1, "ml", 100, 620, 7, "Ovicide plus adulticide."),
        P("Sulfex", "Sulphur 80% WDG", "chemical", 2, "g", 500, 240, 7, "Cheap, works well in dry weather."),
      ],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 5, "ml", 500, 320, null, "Repeat at 5-day intervals.")],
    },
    {
      id: "chilli-wilt",
      name: "Wilt and root rot",
      local: "Murjha",
      cause: "Fungal",
      urgency: "today",
      loss: "Plant-by-plant loss; 10–40% of a plot over a season.",
      spread: "Soil-borne; spread by water movement and infected soil on tools.",
      signs: { "c-wilt": 5 },
      actions: [
        "Remove wilted plants with the root ball.",
        "Drench the surrounding soil with a fungicide; do not flood the bed.",
        "Rotate away from chilli, tomato and brinjal for 3 years.",
      ],
      avoid: ["Do not irrigate heavily after seeing wilt — it spreads the fungus further."],
      products: [P("Bavistin", "Carbendazim 50% WP", "chemical", 1, "g", 250, 260, 15, "Soil drench around the base.")],
      bio: [P("Trichoderma + Pseudomonas", "Trichoderma viride 1% WP", "bio", 10, "g", 250, 180, null, "Drench at transplant and 30 days after.")],
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 8. BRINJAL                                                          */
/* ------------------------------------------------------------------ */
const brinjal: Crop = {
  id: "brinjal",
  name: "Brinjal",
  local: "Baingan",
  art: "brinjal",
  sprayLitresPerAcre: 150,
  daysToHarvest: 80,
  stages: [
    { name: "Transplant", at: 0 },
    { name: "Vegetative", at: 25 },
    { name: "Flowering", at: 40 },
    { name: "Fruiting", at: 55 },
  ],
  symptoms: [
    { id: "b-shoot-dead", part: "stem", label: "Shoot tips wilt and drop, hole in stem", detail: "The top droops first, then the whole branch; frass at the entry hole.", icon: "wilt" },
    { id: "b-fruit-hole", part: "fruit", label: "Round exit holes in fruit", detail: "Fruit rots from inside, falls early.", icon: "fruit" },
    { id: "b-little-leaf", part: "leaf", label: "Tiny narrow leaves, bushy yellow plant", detail: "Leaves shrink and cluster; plant looks like a little broom.", icon: "leaf" },
    { id: "b-lace", part: "leaf", label: "Leaves skeletonised, red mites", detail: "Tiny red dots under the leaf; the tissue dries to a net.", icon: "bug" },
    { id: "b-wilt", part: "plant", label: "Whole plant wilts, stem brown inside", detail: "No recovery at night; brown ring when the stem is cut.", icon: "wilt" },
  ],
  conditions: [
    {
      id: "brinjal-borer",
      name: "Shoot and fruit borer",
      local: "Tana-fal borer",
      cause: "Insect",
      urgency: "today",
      loss: "30–60% of fruit. The single biggest brinjal problem in Bihar.",
      spread: "Female moth lays on shoot tips and flower buds; larvae tunnel downward.",
      signs: { "b-shoot-dead": 5, "b-fruit-hole": 5 },
      actions: [
        "Clip and destroy wilted shoots — do it weekly, it is more effective than any spray.",
        "Spray in the evening, covering shoot tips and fruit.",
        "Install 5 pheromone traps per acre to time sprays.",
      ],
      avoid: ["Do not spray a broad-spectrum insecticide every week; it flares up secondary pests."],
      products: [
        P("Proclaim", "Emamectin benzoate 5% SG", "chemical", 0.4, "g", 100, 400, 3, "Short PHI; safe near picking."),
        P("Coragen", "Chlorantraniliprole 18.5% SC", "chemical", 0.3, "ml", 60, 560, 3, "Rotate with emamectin."),
      ],
      bio: [P("NPV bio-insecticide", "Helicoverpa NPV", "bio", 2, "ml", 100, 260, null, "Spray at egg hatch in the evening.")],
    },
    {
      id: "brinjal-little-leaf",
      name: "Little leaf (phytoplasma)",
      local: "Chhota patta",
      cause: "Viral",
      urgency: "today",
      loss: "Affected plants give no usable fruit; spreads within a season.",
      spread: "Leafhopper transmits it. Infected plants are the reservoir.",
      signs: { "b-little-leaf": 5 },
      actions: [
        "Uproot and destroy affected plants immediately.",
        "Control leafhoppers on the remaining crop.",
        "Use a tolerant variety and nursery net next season.",
      ],
      avoid: ["No spray cures phytoplasma."],
      products: [P("Confidor", "Imidacloprid 17.8% SL", "chemical", 0.3, "ml", 100, 260, 7, "Vector control only.")],
      bio: [P("Yellow sticky traps", "Yellow sticky trap", "bio", 0, "g", 10, 150, null, "Monitor leafhopper movement.")],
    },
    {
      id: "brinjal-mites",
      name: "Red spider mite",
      local: "Lal makdi",
      cause: "Insect",
      urgency: "this-week",
      loss: "15–30% in dry weather; leaves dry and fruit gets sunburnt.",
      spread: "Wind and contact; hot dry spells drive it.",
      signs: { "b-lace": 5 },
      actions: ["Spray sulphur or spiromesifen, undersides first.", "Repeat after 7 days."],
      avoid: ["Avoid pyrethroids — they kill the predators."],
      products: [P("Sulfex", "Sulphur 80% WDG", "chemical", 2, "g", 500, 240, 7, "Cheap and effective in dry weather.")],
      bio: [P("Neem oil 1500 ppm", "Azadirachtin 0.15% EC", "bio", 5, "ml", 500, 320, null, "Every 5 days until webbing stops.")],
    },
    {
      id: "brinjal-wilt",
      name: "Bacterial wilt",
      local: "Murjha",
      cause: "Bacterial",
      urgency: "today",
      loss: "10–50% in patches; the patch stays infected for years.",
      spread: "Soil and irrigation water; enters through roots.",
      signs: { "b-wilt": 5, "b-shoot-dead": 1 },
      actions: [
        "Remove the plant with its roots.",
        "Raise beds and do not move water from the patch to healthy beds.",
        "Graft next season on a resistant rootstock.",
      ],
      avoid: ["Fungicide sprays do nothing against a root bacterium."],
      products: [],
      bio: [P("Pseudomonas drench", "Pseudomonas fluorescens 1% WP", "bio", 5, "g", 250, 210, null, "Drench healthy plants as a buffer.")],
      escalate: "Ask your KVK for grafted brinjal seedlings — it is the proven fix.",
    },
  ],
};

export const CROPS: Crop[] = [paddy, wheat, maize, potato, tomato, mustard, chilli, brinjal];

export const cropById = (id: string): Crop | undefined => CROPS.find((c) => c.id === id);

export const stageFor = (crop: Crop, das: number): string => {
  let name = crop.stages[0].name;
  for (const s of crop.stages) if (das >= s.at) name = s.name;
  return name;
};
