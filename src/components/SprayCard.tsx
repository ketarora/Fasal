import { Icon } from "./UI";
import { TiltCard3D } from "./Spatial3D";
import type { SprayWindow, Weather } from "../lib/weather";

const hourLabel = (h: number) => (h % 12 === 0 ? 12 : h % 12) + (h < 12 ? "a" : "p");

export function HourStrip({ weather, window }: { weather: Weather; window: SprayWindow }) {
  const hours = weather.hours.filter((h) => h.hour >= 6 && h.hour <= 18).slice(0, 13);
  if (!hours.length) return null;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 54 }}>
        {hours.map((h) => {
          const inWindow =
            window.startHour !== null && window.endHour !== null && h.hour >= window.startHour && h.hour < window.endHour;
          const hgt = Math.max(8, Math.min(48, 8 + (h.rainChance / 100) * 40));
          return (
            <div key={h.time} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
              <div
                title={`${hourLabel(h.hour)} · ${h.rainChance}% rain · ${h.wind} km/h wind · ${h.temp}°C`}
                style={{
                  height: hgt,
                  borderRadius: 5,
                  background: inWindow
                    ? "linear-gradient(180deg, #33a364 0%, #1b6d3f 100%)"
                    : h.rainChance > 55
                      ? "var(--chilli)"
                      : "var(--paper-2)",
                  border: "1px solid " + (inWindow ? "var(--green-deep)" : "var(--hair)"),
                  transition: "height .4s ease",
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
        {hours.map((h) => (
          <div
            key={h.time}
            className="num"
            style={{ flex: 1, textAlign: "center", fontSize: 9.5, color: "var(--muted)", fontWeight: 700 }}
          >
            {h.hour % 3 === 0 ? hourLabel(h.hour) : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SprayCard({
  weather,
  window,
  compact = false,
}: {
  weather: Weather | null;
  window: SprayWindow | null;
  compact?: boolean;
}) {
  if (!weather || !window) {
    return (
      <div className="card" style={{ padding: 16 }}>
        <div className="row" style={{ gap: 10 }}>
          <Icon name="clock" size={18} />
          <div style={{ fontWeight: 800, fontSize: 15 }}>Offline spray baseline</div>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: "8px 0 0", lineHeight: 1.45 }}>
          No live forecast signal right now. Standard safe rule: spray between <b>6–9 am</b> or after <b>4 pm</b> when
          leaves hold moisture and wind drift is low.
        </p>
      </div>
    );
  }

  const tone = window.tone === "good" ? "var(--green)" : window.tone === "warn" ? "var(--marigold)" : "var(--chilli)";
  const driftRisk = weather.now.wind > 14 ? "High drift" : weather.now.wind >= 9 ? "Moderate wind" : "Calm drift";

  return (
    <TiltCard3D className="card" maxTilt={4} style={{ padding: compact ? 15 : 16 }}>
      <div className="between" style={{ marginBottom: 10 }}>
        <div className="label">Spray window · {weather.place.split(" ")[0]}</div>
        <div className="row" style={{ gap: 6, fontSize: 11.5, fontWeight: 800, color: "var(--muted)" }}>
          <span
            className="pulse"
            style={{ width: 7, height: 7, borderRadius: 99, background: tone, display: "inline-block", animation: "pulseDot 2.4s infinite" }}
          />
          {weather.now.temp}°C · {weather.now.humidity}% RH · {weather.now.wind} km/h
        </div>
      </div>

      <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
        <div style={{ color: tone, marginTop: 2 }}>
          <Icon name={window.status === "hold" ? "alert" : "clock"} size={22} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="between" style={{ gap: 8 }}>
            <div style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: 21, letterSpacing: "-.02em", lineHeight: 1.1 }}>
              {window.label}
            </div>
            <span className="pill green" style={{ fontSize: 9.5, height: 21 }}>
              {driftRisk}
            </span>
          </div>
          <div style={{ fontSize: 13.5, color: "var(--ink-2)", marginTop: 4 }}>{window.reason}</div>
        </div>
      </div>

      {!compact && (
        <div style={{ marginTop: 14 }}>
          <HourStrip weather={weather} window={window} />
          <p className="muted" style={{ fontSize: 12, margin: "10px 0 0", lineHeight: 1.45 }}>
            Green bars = low wind &amp; dry leaves. Red bars = rain risk where spray washes off into soil.
          </p>
        </div>
      )}
    </TiltCard3D>
  );
}
