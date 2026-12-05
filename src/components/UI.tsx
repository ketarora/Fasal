import type { CSSProperties, ReactNode } from "react";
import type { IconName } from "../data/kb";

/* ------------------------------------------------------------------ */
/*  Icons — one stroke system, 1.7 weight, drawn on a 24 grid          */
/* ------------------------------------------------------------------ */
const PATHS: Record<IconName, ReactNode> = {
  leaf: (
    <>
      <path d="M4 20c0-8 5-14 16-15 1 10-4 16-11 16-2.5 0-5-1-5-1Z" />
      <path d="M4 20c3-5 7-8 12-10" />
    </>
  ),
  spot: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 3.8v2M12 18.2v2M3.8 12h2M18.2 12h2" />
    </>
  ),
  streak: (
    <>
      <path d="M5 19c3-1 4-4 5-7s2-6 5-8" />
      <path d="M9 20c2.5-1.5 3.4-4 4.2-6.6" />
      <path d="M14 20c1.6-1.2 2.2-2.8 2.6-4.6" />
      <path d="M3.5 15c1.6-.4 2.6-1.4 3.2-2.8" />
    </>
  ),
  wilt: (
    <>
      <path d="M12 21V9" />
      <path d="M12 13c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
      <path d="M12 11c3 0 5-2 5-5-3 0-5 2-5 5Z" />
      <path d="M8 21h8" />
    </>
  ),
  bug: (
    <>
      <ellipse cx="12" cy="13" rx="4.5" ry="6" />
      <path d="M12 7V5M9.6 6.4 8.4 4.8M14.4 6.4l1.2-1.6" />
      <path d="M7.5 10 4 8.5M16.5 10 20 8.5M7.5 13H4M16.5 13H20M7.8 16 4.6 18M16.2 16l3.2 2" />
    </>
  ),
  stem: (
    <>
      <path d="M12 21V4" />
      <path d="M12 8c-2.5-2-5-2-7 0 2 2 4.5 2 7 0Z" />
      <path d="M12 12c2.5-2 5-2 7 0-2 2-4.5 2-7 0Z" />
    </>
  ),
  ear: (
    <>
      <path d="M12 21V6" />
      <path d="M12 9c-2-1.6-3.4-1.6-4.6-.2 1.4 1.6 3 2 4.6.2ZM12 9c2-1.6 3.4-1.6 4.6-.2-1.4 1.6-3 2-4.6.2Z" />
      <path d="M12 13.5c-2-1.6-3.4-1.6-4.6-.2 1.4 1.6 3 2 4.6.2ZM12 13.5c2-1.6 3.4-1.6 4.6-.2-1.4 1.6-3 2-4.6.2Z" />
      <path d="M12 18c-2-1.6-3.4-1.6-4.6-.2 1.4 1.6 3 2 4.6.2ZM12 18c2-1.6 3.4-1.6 4.6-.2-1.4 1.6-3 2-4.6.2Z" />
    </>
  ),
  fruit: (
    <>
      <circle cx="12" cy="14" r="6.5" />
      <path d="M12 7.5V5" />
      <path d="M12 5c2-1.4 3.8-1.2 5 .4-1.6 1.2-3.4 1.2-5-.4Z" />
    </>
  ),
  root: (
    <>
      <path d="M12 3v7" />
      <path d="M12 10c-3 0-5 2-5 5s2 6 5 6 5-3 5-6-2-5-5-5Z" />
      <path d="M9.5 12.5 8 11M14.5 12.5 16 11M9.5 17 8 18.5M14.5 17l1.5 1.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
    </>
  ),
  rain: (
    <>
      <path d="M7 15a4 4 0 0 1 .6-8 5.2 5.2 0 0 1 9.8 1.3A3.6 3.6 0 0 1 17 15H7Z" />
      <path d="M8.5 18.5 7.5 21M12 18.5 11 21M15.5 18.5 14.5 21" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h10.5a3 3 0 1 0-3-3" />
      <path d="M3 13h14a3 3 0 1 1-3 3" />
      <path d="M3 18h7.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.2 2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  rupee: (
    <>
      <path d="M7 4h10M7 8.5h10M7 4c4 0 6 1.6 6 4.5S11 13 7 13h1.5" />
      <path d="M9 13l6 7" />
    </>
  ),
  offline: (
    <>
      <path d="M3 9c3-3 5.6-4.2 9-4.2S18 6 21 9" />
      <path d="M6.5 12.5c1.5-1.5 3.3-2.2 5.5-2.2 1 0 1.9.2 2.7.5" />
      <path d="M10 16a3.4 3.4 0 0 1 4 0" />
      <circle cx="12" cy="19" r=".6" fill="currentColor" />
      <path d="M3.5 3.5 20.5 20.5" />
    </>
  ),
  camera: (
    <>
      <path d="M3.5 8.5h3l1.5-2h6l1.5 2h3v10h-16v-10Z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </>
  ),
  check: <path d="m4.5 12.5 5 5L20 7" />,
  alert: (
    <>
      <path d="M12 3.8 21 20H3l9-16.2Z" />
      <path d="M12 9.5v4M12 16.6v.4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.5 13.6 9 19 10.6 13.6 12.2 12 17.7 10.4 12.2 5 10.6 10.4 9 12 3.5Z" />
      <path d="M18 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </>
  ),
  tank: (
    <>
      <path d="M8 4h8v2.5l1.5 2V20H6.5V8.5L8 6.5V4Z" />
      <path d="M6.5 12h11" />
      <path d="M14 4V2" />
    </>
  ),
  drop: <path d="M12 3c3.2 3.6 5 6.4 5 9a5 5 0 0 1-10 0c0-2.6 1.8-5.4 5-9Z" />,
  flask: (
    <>
      <path d="M9.5 3h5v4.5l4 10.5a2 2 0 0 1-1.9 2.8H7.4A2 2 0 0 1 5.5 18L9.5 7.5V3Z" />
      <path d="M7 14.5h10" />
    </>
  ),
  hand: (
    <>
      <path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M11 12V5.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M14 12V7.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5.2-3L3 15.5a1.6 1.6 0 0 1 2.6-1.8L8 16" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  className = "",
  stroke = 1.7,
}: {
  name: IconName;
  size?: number;
  className?: string;
  stroke?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Primitives                                                         */
/* ------------------------------------------------------------------ */
export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`label ${className}`}>{children}</div>;
}

export function Pill({
  children,
  tone = "green",
  icon,
}: {
  children: ReactNode;
  tone?: "green" | "marigold" | "chilli" | "indigo";
  icon?: IconName;
}) {
  return (
    <span className={`pill ${tone}`}>
      {icon && <Icon name={icon} size={12} stroke={2.1} />}
      {children}
    </span>
  );
}

export function Sym({ icon, tone = "paper" }: { icon: IconName; tone?: "paper" | "green" | "marigold" | "chilli" | "indigo" }) {
  const bg =
    tone === "green"
      ? "var(--green-soft)"
      : tone === "marigold"
        ? "var(--marigold-soft)"
        : tone === "chilli"
          ? "var(--chilli-soft)"
          : tone === "indigo"
            ? "var(--indigo-soft)"
            : "var(--paper-2)";
  return (
    <span className="sym" style={{ width: 44, height: 44, background: bg }}>
      <Icon name={icon} size={22} />
    </span>
  );
}

export function Ring({ value, size = 76, label }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, value)));
  const tone = value >= 0.7 ? "var(--green)" : value >= 0.5 ? "var(--marigold)" : "var(--chilli)";
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(22,35,28,.12)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          style={{ transition: "stroke-dashoffset .8s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          lineHeight: 1,
        }}
      >
        <div>
          <div className="num" style={{ fontFamily: "var(--display)", fontWeight: 900, fontSize: size * 0.3 }}>
            {Math.round(value * 100)}
            <span style={{ fontSize: size * 0.15 }}>%</span>
          </div>
          {label && <div style={{ fontSize: 9, letterSpacing: ".1em", fontWeight: 800, opacity: 0.55, textTransform: "uppercase" }}>{label}</div>}
        </div>
      </div>
    </div>
  );
}
