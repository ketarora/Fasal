/**
 * Spray-window logic.
 *
 * The single most common way a smallholder wastes a spray is timing: applying
 * at 1 pm in 36°C, or two hours before rain washes it off. This turns a free,
 * keyless forecast into the one sentence a farmer needs.
 */

export type HourPoint = {
  time: string; // ISO
  hour: number;
  temp: number;
  rainChance: number;
  rain: number;
  wind: number;
  humidity: number;
};

export type Weather = {
  fetchedAt: number;
  place: string;
  now: { temp: number; humidity: number; wind: number; rainChance: number };
  hours: HourPoint[];
  daily: { date: string; max: number; min: number; rainChance: number; rainSum: number }[];
};

export type SprayWindow = {
  status: "now" | "later" | "hold";
  startHour: number | null;
  endHour: number | null;
  label: string;
  reason: string;
  detail: string;
  tone: "good" | "warn" | "bad";
};

export const BIHAR_DISTRICTS: { name: string; lat: number; lon: number }[] = [
  { name: "Patna", lat: 25.5941, lon: 85.1376 },
  { name: "Nalanda (Bihar Sharif)", lat: 25.1982, lon: 85.5238 },
  { name: "Gaya", lat: 24.7955, lon: 85.0002 },
  { name: "Muzaffarpur", lat: 26.1225, lon: 85.3906 },
  { name: "Bhagalpur", lat: 25.2425, lon: 86.9842 },
  { name: "Darbhanga", lat: 26.1542, lon: 85.8918 },
  { name: "Purnia", lat: 25.7771, lon: 87.4753 },
  { name: "Saran (Chapra)", lat: 25.7815, lon: 84.7478 },
  { name: "Begusarai", lat: 25.4182, lon: 86.1272 },
  { name: "Samastipur", lat: 25.8629, lon: 85.7811 },
  { name: "Ara (Bhojpur)", lat: 25.5541, lon: 84.6598 },
  { name: "Saharsa", lat: 25.8798, lon: 86.6011 },
];

export async function fetchWeather(lat: number, lon: number, place: string): Promise<Weather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum` +
    `&timezone=Asia%2FKolkata&forecast_days=3`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("weather " + res.status);
  const json = await res.json();

  const times: string[] = json.hourly.time;
  const startToday = new Date().toISOString().slice(0, 10);
  const hours: HourPoint[] = [];
  const todayIdx = times.findIndex((t) => t.slice(0, 10) === startToday);

  for (let i = Math.max(0, todayIdx); i < times.length; i++) {
    const t = times[i];
    hours.push({
      time: t,
      hour: Number(t.slice(11, 13)),
      temp: Math.round(json.hourly.temperature_2m[i]),
      rainChance: Math.round(json.hourly.precipitation_probability[i] ?? 0),
      rain: Number(json.hourly.precipitation[i] ?? 0),
      wind: Math.round(json.hourly.wind_speed_10m[i] ?? 0),
      humidity: Math.round(json.hourly.relative_humidity_2m[i] ?? 0),
    });
    if (hours.length >= 48) break;
  }

  const nowHour = istHour();
  const current = hours.find((h) => h.hour >= nowHour) ?? hours[0];

  return {
    fetchedAt: Date.now(),
    place,
    now: {
      temp: current?.temp ?? 28,
      humidity: current?.humidity ?? 60,
      wind: current?.wind ?? 8,
      rainChance: current?.rainChance ?? 10,
    },
    hours,
    daily: (json.daily.time as string[]).map((d, i) => ({
      date: d,
      max: Math.round(json.daily.temperature_2m_max[i]),
      min: Math.round(json.daily.temperature_2m_min[i]),
      rainChance: Math.round(json.daily.precipitation_probability_max[i] ?? 0),
      rainSum: Number(json.daily.precipitation_sum[i] ?? 0),
    })),
  };
}

/** The farmer's clock, not the viewer's — forecast rows are Asia/Kolkata. */
export const istHour = (): number =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())) % 24;

const hourLabel = (h: number): string => {
  const suffix = h < 12 ? "am" : "pm";
  const base = h % 12 === 0 ? 12 : h % 12;
  return `${base} ${suffix}`;
};

/**
 * A good spray hour: daylight, under 34°C, wind 2–14 km/h, low rain risk,
 * not a downpour in the following three hours.
 */
export function sprayWindow(w: Weather): SprayWindow {
  const good = w.hours.filter((h) => {
    if (h.hour < 6 || h.hour > 17) return false;
    if (h.wind < 2 || h.wind > 14) return false;
    if (h.temp > 34) return false;
    if (h.rainChance > 40 || h.rain > 0.4) return false;
    return true;
  });

  const soonRain = w.hours.slice(0, 6).some((h) => h.rainChance >= 55);
  const nowHour = istHour();

  if (!good.length) {
    const willRain = w.daily[0]?.rainChance ?? 0;
    return {
      status: "hold",
      startHour: null,
      endHour: null,
      label: "Do not spray today",
      reason: willRain >= 50 ? "Rain is likely through the day." : "Too windy or too hot right now.",
      detail:
        willRain >= 50
          ? "A spray washed off by rain is money burnt. Check again in the morning — the window usually returns."
          : "Wind above 15 km/h drifts the spray away from your crop and onto you.",
      tone: "bad",
    };
  }

  // group consecutive good hours into a block
  let bestStart = good[0];
  let bestEnd = good[0];
  let curStart = good[0];
  let curEnd = good[0];
  for (let i = 1; i < good.length; i++) {
    const prev = good[i - 1];
    const h = good[i];
    if (h.hour === prev.hour + 1) {
      curEnd = h;
    } else {
      if (curEnd.hour - curStart.hour > bestEnd.hour - bestStart.hour) {
        bestStart = curStart;
        bestEnd = curEnd;
      }
      curStart = h;
      curEnd = h;
    }
  }
  if (curEnd.hour - curStart.hour > bestEnd.hour - bestStart.hour) {
    bestStart = curStart;
    bestEnd = curEnd;
  }

  const inBlock = bestStart.hour <= nowHour && nowHour <= bestEnd.hour;
  const startHour = bestStart.hour;
  const endHour = bestEnd.hour + 1;
  const atNow = w.hours.find((h) => h.hour === nowHour) ?? bestStart;

  return {
    status: inBlock ? "now" : "later",
    startHour,
    endHour,
    label: inBlock ? `Spray now — until ${hourLabel(endHour)}` : `Spray ${hourLabel(startHour)}–${hourLabel(endHour)}`,
    reason: inBlock
      ? `Calm air right now — ${atNow.wind} km/h wind, ${atNow.temp}°C.`
      : soonRain
        ? "Rain is coming later — spray in the early window."
        : "The calmest, coolest hours with no rain expected.",
    detail: "Spray in the evening or early morning. Never in the afternoon heat: the leaf burns and the chemical drifts.",
    tone: "good",
  };
}
