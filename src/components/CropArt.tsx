import type { CSSProperties, ReactNode } from "react";
import type { Crop } from "../data/kb";

/**
 * Hand-drawn crop marks. Deliberately printed, two-colour, and legible at
 * 36px — the same visual language as a seed packet, not a stock icon set.
 */
const ART: Record<Crop["art"], { fill: string; ink: string; body: ReactNode }> = {
  paddy: {
    fill: "#E9C46A",
    ink: "#1F6B3F",
    body: (
      <>
        <path d="M24 40V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <ellipse cx="18" cy={15 + i * 5} rx="3.4" ry="6" transform={`rotate(-28 18 ${15 + i * 5})`} fill="var(--a)" stroke="currentColor" strokeWidth="1.4" />
            <ellipse cx="30" cy={15 + i * 5} rx="3.4" ry="6" transform={`rotate(28 30 ${15 + i * 5})`} fill="var(--a)" stroke="currentColor" strokeWidth="1.4" />
          </g>
        ))}
        <ellipse cx="24" cy="13" rx="3" ry="5.4" fill="var(--a)" stroke="currentColor" strokeWidth="1.4" />
      </>
    ),
  },
  wheat: {
    fill: "#E3B04B",
    ink: "#8A5A00",
    body: (
      <>
        <path d="M24 41V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path d={`M24 ${13 + i * 5} l-6 -3.4 v6 Z`} fill="var(--a)" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d={`M24 ${13 + i * 5} l6 -3.4 v6 Z`} fill="var(--a)" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          </g>
        ))}
        <path d="M24 12l-2.6-5 2.6 1.6L26.6 7Z" fill="var(--a)" stroke="currentColor" strokeWidth="1.3" />
      </>
    ),
  },
  maize: {
    fill: "#F2C14E",
    ink: "#1F6B3F",
    body: (
      <>
        <path d="M24 6c6 5 7 12 7 17s-3 12-7 15c-4-3-7-10-7-15s1-12 7-17Z" fill="var(--a)" stroke="currentColor" strokeWidth="1.6" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M18 ${20 + i * 5}h12`} stroke="currentColor" strokeWidth="1" opacity=".55" />
        ))}
        <path d="M17 26c-4-2-6-6-6-11 4 2 6 6 6 11Z" fill="#CFE3C2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M31 30c4-2 6-6 6-11-4 2-6 6-6 11Z" fill="#CFE3C2" stroke="currentColor" strokeWidth="1.5" />
      </>
    ),
  },
  potato: {
    fill: "#D9A566",
    ink: "#7A4A22",
    body: (
      <>
        <path d="M14 26c0-7 5-11 10-11s10 4 10 11-4 10-10 10-10-3-10-10Z" fill="var(--a)" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="20" cy="24" r="1.5" fill="currentColor" />
        <circle cx="27" cy="21" r="1.2" fill="currentColor" />
        <circle cx="25" cy="30" r="1.4" fill="currentColor" />
        <circle cx="18" cy="31" r="1" fill="currentColor" opacity=".6" />
      </>
    ),
  },
  tomato: {
    fill: "#CB4B36",
    ink: "#7C2A1B",
    body: (
      <>
        <circle cx="24" cy="28" r="12" fill="var(--a)" stroke="currentColor" strokeWidth="1.7" />
        <path d="M24 16v-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 17l-6-3 1 4-4 1 5 2 4-2 4 2 5-2-4-1 1-4Z" fill="#3E7D3A" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M19 24c.6-1.6 1.8-2.4 3-2.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".7" fill="none" />
      </>
    ),
  },
  mustard: {
    fill: "#F2C230",
    ink: "#5C6B2A",
    body: (
      <>
        <path d="M24 42V20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {[0, 90, 180, 270].map((d) => (
          <circle key={d} cx={24 + 5.5 * Math.cos((d * Math.PI) / 180)} cy={16 + 5.5 * Math.sin((d * Math.PI) / 180)} r="4.6" fill="var(--a)" stroke="currentColor" strokeWidth="1.3" />
        ))}
        <circle cx="24" cy="16" r="3" fill="#E08B1E" stroke="currentColor" strokeWidth="1.2" />
        <path d="M24 26l7 6-7 3Z" fill="#A9C46C" stroke="currentColor" strokeWidth="1.3" />
      </>
    ),
  },
  chilli: {
    fill: "#C0272D",
    ink: "#6E1418",
    body: (
      <>
        <path d="M28 14c5 4 5 12-1 18-5 5-11 6-15 4-2-5 1-11 6-15 3.4-2.7 7-4.5 10-7Z" fill="var(--a)" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M28 14c1.6-2 3.6-2.6 5.4-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 15c-2-1-3.6-.6-4.6.6 1.6.8 3.4.6 4.6-.6Z" fill="#3E7D3A" stroke="currentColor" strokeWidth="1.2" />
        <path d="M22 22c-1.4 1.6-2 3.4-2 5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".6" fill="none" />
      </>
    ),
  },
  brinjal: {
    fill: "#6B4A86",
    ink: "#33203F",
    body: (
      <>
        <path d="M24 16c7 0 11 6 11 12s-4 12-11 12-11-6-11-12 4-12 11-12Z" fill="var(--a)" stroke="currentColor" strokeWidth="1.7" />
        <path d="M24 16v-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 17l-7-3 1.2 4.4L24 21l5.8-2.6L31 14Z" fill="#3E7D3A" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M19 26c.4-1.8 1.6-2.8 2.8-3" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".55" fill="none" />
      </>
    ),
  },
};

export function CropArt({ art, size = 48, muted = false }: { art: Crop["art"]; size?: number; muted?: boolean }) {
  const a = ART[art];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      style={
        {
          "--a": muted ? "#DDD5C2" : a.fill,
          color: muted ? "rgba(22,35,28,.35)" : a.ink,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {a.body}
    </svg>
  );
}

/** Thin Madhubani-style rosette used as a watermark behind dense cards. */
export function Rosette({ size = 260, className = "" }: { size?: number; className?: string }) {
  const petals = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="0.9">
        <circle cx="100" cy="100" r="96" />
        <circle cx="100" cy="100" r="74" strokeDasharray="2 4" />
        <circle cx="100" cy="100" r="34" />
        {petals.map((d) => (
          <g key={d} transform={`rotate(${d} 100 100)`}>
            <path d="M100 96c7-9 7-22 0-31-7 9-7 22 0 31Z" />
            <path d="M100 62v-4" />
            <circle cx="100" cy="94" r="1.6" />
          </g>
        ))}
        {petals.map((d) => (
          <g key={"o" + d} transform={`rotate(${d + 11} 100 100)`}>
            <path d="M100 54c4-5 4-11 0-15" />
          </g>
        ))}
      </g>
    </svg>
  );
}
