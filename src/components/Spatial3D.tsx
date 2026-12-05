import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* ------------------------------------------------------------------ */
/*  1. Live 3D Topographic Bihar Crop Canopy & Wind-Drift Canvas       */
/* ------------------------------------------------------------------ */
export function FieldTerrain3D({
  windKmh = 7,
  tone = "good",
  className = "",
  style,
}: {
  windKmh?: number;
  tone?: "good" | "warn" | "bad";
  className?: string;
  style?: CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const onPointer = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerRef.current.tx = nx;
      pointerRef.current.ty = ny;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const cols = 20;
    const rows = 14;
    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 73) % 100) / 100 - 0.5,
      y: ((i * 41) % 100) / 100,
      z: ((i * 29) % 100) / 100,
      size: 1.2 + (i % 3) * 0.8,
      speed: 0.25 + (i % 5) * 0.14,
    }));

    const start = performance.now();

    const frame = (now: number) => {
      const t = reduceMotion ? 0 : (now - start) * 0.001;
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;

      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric sun glow
      const glow = ctx.createRadialGradient(w * 0.72, h * 0.22, 10, w * 0.72, h * 0.22, Math.max(w, h) * 0.62);
      glow.addColorStop(0, tone === "bad" ? "rgba(218, 92, 68, 0.22)" : "rgba(242, 183, 41, 0.22)");
      glow.addColorStop(0.5, "rgba(31, 107, 63, 0.10)");
      glow.addColorStop(1, "rgba(9, 24, 17, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const yaw = p.x * 0.24 + Math.sin(t * 0.28) * 0.09;
      const pitch = 0.52 + p.y * 0.08;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const project = (vx: number, vy: number, vz: number) => {
        const rx = vx * cosY - vz * sinY;
        const rz1 = vx * sinY + vz * cosY;
        const ry = vy * cosP - rz1 * sinP;
        const rz = vy * sinP + rz1 * cosP + 4.3;
        const fov = Math.min(w, h) * 0.92;
        const scale = fov / Math.max(1.2, rz);
        return {
          sx: w * 0.5 + rx * scale,
          sy: h * 0.62 - ry * scale,
          scale,
          depth: rz,
        };
      };

      const windFactor = Math.max(0.4, Math.min(2.6, windKmh / 8));
      const grid: { sx: number; sy: number; scale: number; hVal: number }[][] = [];

      for (let r = 0; r < rows; r++) {
        const rowPts: { sx: number; sy: number; scale: number; hVal: number }[] = [];
        const z = (r / (rows - 1) - 0.5) * 4.4;
        for (let c = 0; c < cols; c++) {
          const x = (c / (cols - 1) - 0.5) * 5.6;
          const wave =
            Math.sin(x * 1.45 + t * 0.9 * windFactor) * 0.14 +
            Math.cos(z * 1.8 - t * 0.7) * 0.11 +
            Math.sin((x + z) * 2.1 + t * 1.1) * 0.06;
          const pt = project(x, wave - 0.55, z);
          rowPts.push({ ...pt, hVal: wave });
        }
        grid.push(rowPts);
      }

      // Draw contour rows & ridges in depth order
      for (let r = 0; r < rows; r++) {
        const alpha = 0.08 + (r / rows) * 0.28;
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const pt = grid[r][c];
          if (c === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle =
          tone === "bad"
            ? `rgba(236, 128, 102, ${alpha})`
            : r % 3 === 0
              ? `rgba(242, 183, 41, ${alpha * 1.15})`
              : `rgba(143, 191, 106, ${alpha})`;
        ctx.lineWidth = r % 3 === 0 ? 1.25 : 0.85;
        ctx.stroke();

        // Draw swaying 3D paddy/wheat stalks on alternating ridges
        if (r > 1 && r % 2 === 0) {
          for (let c = 1; c < cols - 1; c += 2) {
            const pt = grid[r][c];
            const sway = Math.sin(t * 2.1 * windFactor + c * 0.6 + r * 0.4) * (4 + windFactor * 2.4);
            const stalkH = Math.max(7, pt.scale * 0.13);
            ctx.beginPath();
            ctx.moveTo(pt.sx, pt.sy);
            ctx.quadraticCurveTo(pt.sx + sway * 0.5, pt.sy - stalkH * 0.6, pt.sx + sway, pt.sy - stalkH);
            ctx.strokeStyle = `rgba(176, 224, 134, ${0.14 + (r / rows) * 0.25})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Golden grain tip
            ctx.beginPath();
            ctx.arc(pt.sx + sway, pt.sy - stalkH, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(242, 183, 41, ${0.28 + (r / rows) * 0.35})`;
            ctx.fill();
          }
        }
      }

      // Draw longitudinal crop furrow lines
      for (let c = 0; c < cols; c += 2) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const pt = grid[r][c];
          if (r === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = "rgba(143, 191, 106, 0.1)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Floating 3D pollen / wind-drift telemetry particles
      for (const pt3 of particles) {
        const px = ((pt3.x + t * 0.04 * pt3.speed * windFactor + 1.5) % 1) - 0.5;
        const pz = (pt3.z - 0.5) * 4.0;
        const py = Math.sin(t * 1.4 + pt3.x * 8) * 0.28 + pt3.y * 0.8 - 0.15;
        const scr = project(px * 5.2, py, pz);

        ctx.beginPath();
        ctx.arc(scr.sx, scr.sy, pt3.size * Math.min(1.6, scr.scale / 220), 0, Math.PI * 2);
        ctx.fillStyle =
          tone === "bad" ? "rgba(236, 128, 102, 0.52)" : "rgba(242, 183, 41, 0.58)";
        ctx.fill();
      }

      if (!reduceMotion) raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [windKmh, tone]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  2. GPU-Accelerated 3D Tilt Spatial Card with Specular Sheen        */
/* ------------------------------------------------------------------ */
export function TiltCard3D({
  children,
  className = "",
  style,
  maxTilt = 7,
  onClick,
  asButton = false,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  maxTilt?: number;
  onClick?: () => void;
  asButton?: boolean;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    const y = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - y) * maxTilt * 2,
      ry: (x - 0.5) * maxTilt * 2,
      mx: Math.round(x * 100),
      my: Math.round(y * 100),
      active: true,
    });
  };

  const reset = () => setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const sharedStyle: CSSProperties = {
    transform: `perspective(920px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(0)`,
    transition: tilt.active ? "transform 90ms ease-out" : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
    transformStyle: "preserve-3d",
    position: "relative",
    ...style,
  };

  const sheen = (
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        pointerEvents: "none",
        opacity: tilt.active ? 1 : 0,
        transition: "opacity 240ms ease",
        background: `radial-gradient(240px circle at ${tilt.mx}% ${tilt.my}%, rgba(255, 250, 224, 0.16), transparent 65%)`,
        zIndex: 2,
      }}
    />
  );

  if (asButton || onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onPointerMove={handleMove}
        onPointerLeave={reset}
        className={`tilt-3d ${className}`}
        style={sharedStyle}
      >
        {sheen}
        {children}
      </button>
    );
  }

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={`tilt-3d ${className}`}
      style={sharedStyle}
    >
      {sheen}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  3. Interactive 3D Isometric Field Twin Diorama                     */
/* ------------------------------------------------------------------ */
export function FieldDiorama3D({
  cropName,
  stage,
  progressPct,
  windKmh,
  humidity,
  temp,
}: {
  cropName: string;
  stage: string;
  progressPct: number;
  windKmh: number;
  humidity: number;
  temp: number;
}) {
  const [rot, setRot] = useState({ x: 54, z: -28 });
  const dragRef = useRef<{ down: boolean; sx: number; sy: number; ox: number; oz: number }>({
    down: false,
    sx: 0,
    sy: 0,
    ox: 54,
    oz: -28,
  });

  return (
    <div
      className="diorama-wrap"
      onPointerDown={(e) => {
        dragRef.current = { down: true, sx: e.clientX, sy: e.clientY, ox: rot.x, oz: rot.z };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.down) return;
        const dx = e.clientX - dragRef.current.sx;
        const dy = e.clientY - dragRef.current.sy;
        setRot({
          x: Math.max(36, Math.min(68, dragRef.current.ox - dy * 0.25)),
          z: dragRef.current.oz + dx * 0.35,
        });
      }}
      onPointerUp={() => {
        dragRef.current.down = false;
      }}
      onPointerLeave={() => {
        dragRef.current.down = false;
      }}
      title="Drag to rotate 3D field plot"
    >
      <div className="diorama-hud">
        <span className="diorama-chip">3D FIELD TWIN · DRAG TO ORBIT</span>
        <span className="diorama-chip gold">{stage.toUpperCase()}</span>
      </div>

      <div className="diorama-stage">
        <div
          className="diorama-slab"
          style={{
            transform: `rotateX(${rot.x}deg) rotateZ(${rot.z}deg)`,
          }}
        >
          {/* Soil base rim */}
          <div className="slab-soil" />
          {/* 3D Crop furrows & stalks */}
          <div className="slab-rows">
            {Array.from({ length: 6 }).map((_, r) => (
              <div key={r} className="slab-furrow">
                {Array.from({ length: 7 }).map((__, c) => {
                  const h = 14 + Math.round((progressPct / 100) * 18) + ((r + c) % 3) * 4;
                  return (
                    <span
                      key={c}
                      className="slab-stalk"
                      style={{
                        height: h,
                        animationDuration: `${Math.max(1.2, 3.6 - windKmh * 0.14).toFixed(2)}s`,
                        animationDelay: `${(r * 0.12 + c * 0.08).toFixed(2)}s`,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          {/* Floating 3D telemetry pin */}
          <div className="slab-pin" style={{ transform: `rotateZ(${-rot.z}deg) rotateX(${-rot.x}deg)` }}>
            <b>{cropName}</b>
            <span>{temp}°C · {humidity}% RH · {windKmh} km/h</span>
          </div>
        </div>
      </div>
    </div>
  );
}

