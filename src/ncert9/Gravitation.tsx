import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ *
 * NCERT Class 9 Physics · Chapter 9 — Gravitation
 * Five interactive, animated SVG figures based on the chapter:
 *   9.2  Universal law of gravitation
 *   9.x  Free fall under gravity (v = g·t)
 *   9.x  Object thrown straight up (symmetry)
 *   9.3  Thrust & pressure (P = F / A)
 *   9.x  Buoyancy / Archimedes (float vs sink)
 * Uses ONLY the shared classes from ncert9.css + global CSS variables.
 * ------------------------------------------------------------------ */

const G = 6.674e-11; // N m² kg⁻²
const GRAV = 9.8; // m s⁻²

/* Detect the user's reduced-motion preference (live). */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent): void => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

function fmt(value: number, digits = 1): string {
  return value.toFixed(digits);
}

/* ================================================================== *
 * Figure 1 — Universal law of gravitation
 * Two masses with a force arrow; F = G·m1·m2 / r²
 * ================================================================== */
function UniversalLaw(): React.JSX.Element {
  const [m1, setM1] = useState(50); // ×10²³ kg
  const [m2, setM2] = useState(30); // ×10²³ kg
  const [r, setR] = useState(40); // ×10⁷ m

  const M1 = m1 * 1e23;
  const M2 = m2 * 1e23;
  const R = r * 1e7;
  const force = (G * M1 * M2) / (R * R); // N

  // Visual radii scale with mass (cube-rootish for area feel).
  const rad1 = 10 + Math.cbrt(m1) * 7;
  const rad2 = 10 + Math.cbrt(m2) * 7;

  // Positions: centres separated proportionally to r within the canvas.
  const cx1 = 70;
  const cx2 = 70 + 50 + r * 2.6; // r: 5..70 → ~83..302
  const cy = 90;

  // Arrow length scales (log) with force for a readable indicator.
  const arrowLen = Math.max(8, Math.min(60, Math.log10(force + 1) * 12));

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 9.2 · based on NCERT</p>
      <h3 className="n9-fig-title">Universal law of gravitation</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 180" role="img" aria-label="Two masses attracting each other">
          <defs>
            <radialGradient id="ul-m1" cx="38%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#ffd2b0" />
              <stop offset="100%" stopColor="var(--hot)" />
            </radialGradient>
            <radialGradient id="ul-m2" cx="38%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#bfe2ff" />
              <stop offset="100%" stopColor="var(--cold)" />
            </radialGradient>
            <marker id="ul-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--paper)" />
            </marker>
          </defs>

          {/* line joining centres */}
          <line x1={cx1} y1={cy} x2={cx2} y2={cy} stroke="var(--line)" strokeDasharray="3 4" />

          {/* separation marker */}
          <line x1={cx1} y1={cy + 44} x2={cx2} y2={cy + 44} stroke="var(--muted)" strokeWidth="1" />
          <line x1={cx1} y1={cy + 40} x2={cx1} y2={cy + 48} stroke="var(--muted)" strokeWidth="1" />
          <line x1={cx2} y1={cy + 40} x2={cx2} y2={cy + 48} stroke="var(--muted)" strokeWidth="1" />
          <text x={(cx1 + cx2) / 2} y={cy + 60} fill="var(--muted)" fontSize="10" textAnchor="middle">
            r
          </text>

          {/* masses */}
          <circle cx={cx1} cy={cy} r={rad1} fill="url(#ul-m1)" />
          <text x={cx1} y={cy + 4} fill="#1a1a1a" fontSize="11" fontWeight="700" textAnchor="middle">
            M
          </text>
          <circle cx={cx2} cy={cy} r={rad2} fill="url(#ul-m2)" />
          <text x={cx2} y={cy + 4} fill="#1a1a1a" fontSize="11" fontWeight="700" textAnchor="middle">
            m
          </text>

          {/* force arrows pointing toward each other */}
          <line
            x1={cx1 + rad1 + 4}
            y1={cy}
            x2={cx1 + rad1 + 4 + arrowLen}
            y2={cy}
            stroke="var(--paper)"
            strokeWidth="2.5"
            markerEnd="url(#ul-arrow)"
          />
          <line
            x1={cx2 - rad2 - 4}
            y1={cy}
            x2={cx2 - rad2 - 4 - arrowLen}
            y2={cy}
            stroke="var(--paper)"
            strokeWidth="2.5"
            markerEnd="url(#ul-arrow)"
          />
          <text x={(cx1 + cx2) / 2} y={cy - 14} fill="var(--paper)" fontSize="11" textAnchor="middle" fontWeight="700">
            F
          </text>
        </svg>
      </div>

      <div className="n9-controls">
        <label className="n9-field">
          <label>
            Mass M <b>{m1}×10²³ kg</b>
          </label>
          <input type="range" min={5} max={100} step={1} value={m1} onChange={(e) => setM1(Number(e.target.value))} />
        </label>
        <label className="n9-field">
          <label>
            Mass m <b>{m2}×10²³ kg</b>
          </label>
          <input type="range" min={5} max={100} step={1} value={m2} onChange={(e) => setM2(Number(e.target.value))} />
        </label>
        <label className="n9-field">
          <label>
            Distance r <b>{r}×10⁷ m</b>
          </label>
          <input type="range" min={5} max={70} step={1} value={r} onChange={(e) => setR(Number(e.target.value))} />
        </label>
      </div>

      <div className="n9-readout">
        <span>
          F = <b>{force.toExponential(2)}</b> N
        </span>
        <span>
          F ∝ M·m / r²
        </span>
      </div>
      <p className="n9-fig-note">
        Every object attracts every other with a force proportional to the product of their masses and inversely
        proportional to the square of the distance between them: F = G·M·m / r².
      </p>
    </div>
  );
}

/* ================================================================== *
 * Figure 2 — Free fall under gravity
 * Object dropped from height H; v = g·t, fallen = ½·g·t²
 * ================================================================== */
function FreeFall(): React.JSX.Element {
  const reduced = usePrefersReducedMotion();
  const [height, setHeight] = useState(20); // m
  const [playing, setPlaying] = useState(!reduced);
  const [t, setT] = useState(0); // s

  const ballRef = useRef<SVGCircleElement | null>(null);
  const trailRef = useRef<SVGLineElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const heightRef = useRef(height);
  useEffect(() => {
    heightRef.current = height;
  }, [height]);

  // Geometry: ground at y=160, top at y=20 → 140px maps to `height` metres.
  const TOP = 20;
  const BOTTOM = 160;
  const span = BOTTOM - TOP;

  useEffect(() => {
    if (!playing) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      return;
    }
    const totalT = Math.sqrt((2 * heightRef.current) / GRAV);
    const tick = (now: number): void => {
      if (startRef.current == null) startRef.current = now;
      const elapsed = (now - startRef.current) / 1000;
      const cur = Math.min(elapsed, totalT);
      setT(cur);
      const fallen = 0.5 * GRAV * cur * cur;
      const frac = Math.min(1, fallen / heightRef.current);
      const y = TOP + frac * span;
      if (ballRef.current) ballRef.current.setAttribute('cy', String(y));
      if (trailRef.current) {
        trailRef.current.setAttribute('y1', String(Math.max(TOP, y - 18)));
        trailRef.current.setAttribute('y2', String(y));
      }
      if (cur >= totalT) {
        setPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, span]);

  const reset = (): void => {
    setPlaying(false);
    setT(0);
    startRef.current = null;
    if (ballRef.current) ballRef.current.setAttribute('cy', String(TOP));
    if (trailRef.current) {
      trailRef.current.setAttribute('y1', String(TOP));
      trailRef.current.setAttribute('y2', String(TOP));
    }
  };

  const toggle = (): void => {
    if (!playing) {
      const totalT = Math.sqrt((2 * height) / GRAV);
      if (t >= totalT) {
        setT(0);
        startRef.current = null;
      } else {
        startRef.current = null;
      }
    }
    setPlaying((p) => !p);
  };

  const velocity = GRAV * t;
  const fallen = Math.min(height, 0.5 * GRAV * t * t);
  const remaining = Math.max(0, height - fallen);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 9.3 · based on NCERT</p>
      <h3 className="n9-fig-title">Free fall under gravity</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 180" role="img" aria-label="Object falling freely toward the ground">
          {/* height scale */}
          <line x1={40} y1={TOP} x2={40} y2={BOTTOM} stroke="var(--line)" />
          <text x={30} y={TOP + 4} fill="var(--muted)" fontSize="9" textAnchor="end">
            {height} m
          </text>
          <text x={30} y={BOTTOM} fill="var(--muted)" fontSize="9" textAnchor="end">
            0
          </text>

          {/* motion-blur trail */}
          <line
            ref={trailRef}
            x1={180}
            y1={TOP}
            x2={180}
            y2={TOP}
            stroke="var(--hot)"
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.28"
          />

          {/* falling ball */}
          <circle ref={ballRef} cx={180} cy={TOP} r={10} fill="var(--hot)" />

          {/* ground */}
          <rect x={0} y={BOTTOM} width={360} height={20} fill="var(--muted)" opacity="0.35" />
          <line x1={0} y1={BOTTOM} x2={360} y2={BOTTOM} stroke="var(--muted)" strokeWidth="2" />

          {/* g arrow */}
          <line x1={300} y1={50} x2={300} y2={120} stroke="var(--cold)" strokeWidth="2" markerEnd="url(#ff-g)" />
          <defs>
            <marker id="ff-g" markerWidth="8" markerHeight="8" refX="4" refY="6" orient="auto">
              <path d="M0,0 L8,0 L4,6 Z" fill="var(--cold)" />
            </marker>
          </defs>
          <text x={310} y={88} fill="var(--cold)" fontSize="10">
            g
          </text>
        </svg>
      </div>

      <div className="n9-controls">
        <button type="button" className="n9-btn play-pause" onClick={toggle}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <label className="n9-field">
          <label>
            Drop height <b>{height} m</b>
          </label>
          <input
            type="range"
            min={5}
            max={45}
            step={1}
            value={height}
            onChange={(e) => {
              setHeight(Number(e.target.value));
              reset();
            }}
          />
        </label>
      </div>

      <div className="n9-readout">
        <span>
          t = <b>{fmt(t, 2)}</b> s
        </span>
        <span>
          v = g·t = <b>{fmt(velocity, 1)}</b> m/s
        </span>
        <span>
          height left = <b>{fmt(remaining, 1)}</b> m
        </span>
      </div>
      <p className="n9-fig-note">
        In free fall the only force is gravity, so the object speeds up uniformly at g = 9.8 m/s². Velocity grows as
        v = g·t and the distance fallen as s = ½·g·t².
      </p>
    </div>
  );
}

/* ================================================================== *
 * Figure 3 — Object thrown straight up
 * Rises, slows, stops, falls back. h(t) = u·t − ½·g·t²
 * ================================================================== */
function ThrownUp(): React.JSX.Element {
  const reduced = usePrefersReducedMotion();
  const [u, setU] = useState(20); // m/s
  const [playing, setPlaying] = useState(!reduced);
  const [t, setT] = useState(0);

  const ballRef = useRef<SVGCircleElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const uRef = useRef(u);
  useEffect(() => {
    uRef.current = u;
  }, [u]);

  const GROUND = 160;
  const TOP = 18;

  // Max height for the current u, used to scale the canvas mapping.
  const maxH = (u * u) / (2 * GRAV);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      return;
    }
    const flight = (2 * uRef.current) / GRAV; // total time of flight
    const hMax = (uRef.current * uRef.current) / (2 * GRAV);
    const tick = (now: number): void => {
      if (startRef.current == null) startRef.current = now;
      const elapsed = (now - startRef.current) / 1000;
      const cur = Math.min(elapsed, flight);
      setT(cur);
      const h = Math.max(0, uRef.current * cur - 0.5 * GRAV * cur * cur);
      const frac = hMax > 0 ? h / hMax : 0;
      const y = GROUND - frac * (GROUND - TOP);
      if (ballRef.current) ballRef.current.setAttribute('cy', String(y));
      if (cur >= flight) {
        setPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const reset = (): void => {
    setPlaying(false);
    setT(0);
    startRef.current = null;
    if (ballRef.current) ballRef.current.setAttribute('cy', String(GROUND));
  };

  const toggle = (): void => {
    if (!playing) {
      const flight = (2 * u) / GRAV;
      if (t >= flight) setT(0);
      startRef.current = null;
    }
    setPlaying((p) => !p);
  };

  const v = u - GRAV * t; // signed: + up, − down
  const h = Math.max(0, u * t - 0.5 * GRAV * t * t);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 9.x · based on NCERT</p>
      <h3 className="n9-fig-title">Object thrown straight up</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 180" role="img" aria-label="Object thrown upward rising and falling back">
          <defs>
            <marker id="up-arrow" markerWidth="8" markerHeight="8" refX="4" refY="0" orient="auto">
              <path d="M0,6 L8,6 L4,0 Z" fill="var(--cold)" />
            </marker>
          </defs>

          {/* peak indicator */}
          <line
            x1={60}
            y1={GROUND - (maxH / Math.max(maxH, 0.001)) * (GROUND - TOP)}
            x2={300}
            y2={GROUND - (maxH / Math.max(maxH, 0.001)) * (GROUND - TOP)}
            stroke="var(--line)"
            strokeDasharray="3 4"
          />
          <text x={64} y={TOP + 10} fill="var(--muted)" fontSize="9">
            peak {fmt(maxH, 1)} m
          </text>

          {/* initial velocity arrow at launch */}
          <line x1={120} y1={GROUND - 6} x2={120} y2={GROUND - 36} stroke="var(--cold)" strokeWidth="2" markerEnd="url(#up-arrow)" />
          <text x={108} y={GROUND - 20} fill="var(--cold)" fontSize="10" textAnchor="end">
            u
          </text>

          {/* ball */}
          <circle ref={ballRef} cx={180} cy={GROUND} r={10} fill="var(--hot)" />

          {/* ground */}
          <rect x={0} y={GROUND} width={360} height={20} fill="var(--muted)" opacity="0.35" />
          <line x1={0} y1={GROUND} x2={360} y2={GROUND} stroke="var(--muted)" strokeWidth="2" />
        </svg>
      </div>

      <div className="n9-controls">
        <button type="button" className="n9-btn play-pause" onClick={toggle}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <label className="n9-field">
          <label>
            Initial speed u <b>{u} m/s</b>
          </label>
          <input
            type="range"
            min={8}
            max={40}
            step={1}
            value={u}
            onChange={(e) => {
              setU(Number(e.target.value));
              reset();
            }}
          />
        </label>
      </div>

      <div className="n9-readout">
        <span>
          t = <b>{fmt(t, 2)}</b> s
        </span>
        <span>
          height = <b>{fmt(h, 1)}</b> m
        </span>
        <span>
          v = <b>{fmt(v, 1)}</b> m/s {v >= 0 ? '↑' : '↓'}
        </span>
      </div>
      <p className="n9-fig-note">
        Thrown upward, the object slows by g each second until v = 0 at the top, then falls back. The motion is
        symmetric: time up equals time down, and it returns with the same speed u.
      </p>
    </div>
  );
}

/* ================================================================== *
 * Figure 4 — Thrust & pressure
 * Same weight on large vs small contact area; P = F / A
 * Smaller area → deeper imprint in the sand.
 * ================================================================== */
function ThrustPressure(): React.JSX.Element {
  const [areaCm2, setAreaCm2] = useState(200); // contact area, cm²
  const mass = 5; // kg (NCERT block example)
  const thrust = mass * GRAV; // N
  const area = areaCm2 / 1e4; // m²
  const pressure = thrust / area; // Pa

  // Block width on screen scales with area; depth of imprint inversely.
  const blockW = 40 + (areaCm2 / 800) * 120; // 200→70, 800→160
  const blockH = 34;
  const cx = 180;
  const sandTop = 120;
  const blockBottom = sandTop;
  const blockTop = blockBottom - blockH;
  // Imprint depth grows as pressure grows (small area → deep).
  const depth = Math.min(46, 1400 / (areaCm2 + 40) + 4);
  const halfW = blockW / 2;

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 9.4 · based on NCERT</p>
      <h3 className="n9-fig-title">Thrust &amp; pressure</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 180" role="img" aria-label="A weight pressing into sand over a chosen contact area">
          <defs>
            <linearGradient id="tp-block" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffd2b0" />
              <stop offset="100%" stopColor="var(--hot)" />
            </linearGradient>
            <marker id="tp-arrow" markerWidth="8" markerHeight="8" refX="4" refY="6" orient="auto">
              <path d="M0,0 L8,0 L4,6 Z" fill="var(--paper)" />
            </marker>
          </defs>

          {/* sand body */}
          <rect x={0} y={sandTop} width={360} height={60} fill="var(--muted)" opacity="0.3" />
          {/* sand surface with imprint dip under the block */}
          <path
            d={`M0 ${sandTop}
               L${cx - halfW} ${sandTop}
               Q${cx - halfW} ${sandTop + depth} ${cx} ${sandTop + depth}
               Q${cx + halfW} ${sandTop + depth} ${cx + halfW} ${sandTop}
               L360 ${sandTop} L360 180 L0 180 Z`}
            fill="var(--muted)"
            opacity="0.5"
          />
          <line x1={0} y1={sandTop} x2={cx - halfW} y2={sandTop} stroke="var(--muted)" strokeWidth="2" />
          <line x1={cx + halfW} y1={sandTop} x2={360} y2={sandTop} stroke="var(--muted)" strokeWidth="2" />

          {/* weight arrow (thrust) */}
          <line x1={cx} y1={18} x2={cx} y2={blockTop - 4} stroke="var(--paper)" strokeWidth="2.5" markerEnd="url(#tp-arrow)" />
          <text x={cx + 8} y={26} fill="var(--paper)" fontSize="10">
            F = {fmt(thrust, 0)} N
          </text>

          {/* the block, sitting at imprint depth */}
          <rect
            x={cx - halfW}
            y={blockTop + depth}
            width={blockW}
            height={blockH}
            rx={3}
            fill="url(#tp-block)"
          />
          <text x={cx} y={blockTop + depth + blockH / 2 + 4} fill="#1a1a1a" fontSize="10" fontWeight="700" textAnchor="middle">
            {mass} kg
          </text>
        </svg>
      </div>

      <div className="n9-controls">
        <label className="n9-field">
          <label>
            Contact area <b>{areaCm2} cm²</b>
          </label>
          <input
            type="range"
            min={50}
            max={800}
            step={10}
            value={areaCm2}
            onChange={(e) => setAreaCm2(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="n9-readout">
        <span>
          thrust F = <b>{fmt(thrust, 0)}</b> N
        </span>
        <span>
          area = <b>{fmt(area, 4)}</b> m²
        </span>
        <span>
          P = F/A = <b>{fmt(pressure, 0)}</b> Pa
        </span>
      </div>
      <p className="n9-fig-note">
        The same thrust acting on a smaller area exerts a larger pressure (P = F/A), leaving a deeper imprint. This is
        why a nail has a pointed tip and buildings have wide foundations.
      </p>
    </div>
  );
}

/* ================================================================== *
 * Figure 5 — Buoyancy / Archimedes
 * Object lowered into water; displaced water shown; floats or sinks
 * depending on object density vs water (1000 kg/m³).
 * ================================================================== */
function Buoyancy(): React.JSX.Element {
  const reduced = usePrefersReducedMotion();
  const [density, setDensity] = useState(600); // kg/m³ of the object
  const [playing, setPlaying] = useState(!reduced);

  const waveRef = useRef<SVGPathElement | null>(null);
  const phaseRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const WATER_RHO = 1000;
  const floats = density < WATER_RHO;
  // Fraction submerged when floating equals density ratio; sinking → fully down.
  const submergedFrac = floats ? density / WATER_RHO : 1;

  // Geometry
  const surfaceY = 70;
  const tankBottom = 165;
  const cubeSize = 38;
  const cubeX = 161;
  // When floating: cube sits so submergedFrac of it is below the surface.
  // When sinking: cube rests near the tank bottom.
  const cubeTopFloat = surfaceY - cubeSize * (1 - submergedFrac);
  const cubeTopSink = tankBottom - cubeSize - 4;
  const cubeTop = floats ? cubeTopFloat : cubeTopSink;

  // Animated water surface (gentle waves).
  useEffect(() => {
    if (!playing) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      return;
    }
    const tick = (): void => {
      phaseRef.current += 0.05;
      const p = phaseRef.current;
      const pts: string[] = [];
      for (let x = 28; x <= 332; x += 8) {
        const y = surfaceY + Math.sin(x / 22 + p) * 2.2;
        pts.push(`${x === 28 ? 'M' : 'L'}${x} ${y.toFixed(2)}`);
      }
      const d = `${pts.join(' ')} L332 ${tankBottom} L28 ${tankBottom} Z`;
      if (waveRef.current) waveRef.current.setAttribute('d', d);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  // Buoyant force on a 1-litre (0.001 m³) cube: F = ρ_water · V_sub · g.
  const volume = 0.001; // m³
  const buoyant = WATER_RHO * volume * submergedFrac * GRAV;
  const weight = density * volume * GRAV;

  // Static initial wave path (matches generator at phase 0).
  const initialWave = (() => {
    const pts: string[] = [];
    for (let x = 28; x <= 332; x += 8) {
      const y = surfaceY + Math.sin(x / 22) * 2.2;
      pts.push(`${x === 28 ? 'M' : 'L'}${x} ${y.toFixed(2)}`);
    }
    return `${pts.join(' ')} L332 ${tankBottom} L28 ${tankBottom} Z`;
  })();

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 9.x · based on NCERT</p>
      <h3 className="n9-fig-title">Buoyancy — float or sink</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 180" role="img" aria-label="A cube in a water tank, floating or sinking by density">
          <defs>
            <linearGradient id="bu-cube" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffd2b0" />
              <stop offset="100%" stopColor="var(--hot)" />
            </linearGradient>
            <marker id="bu-up" markerWidth="8" markerHeight="8" refX="4" refY="0" orient="auto">
              <path d="M0,6 L8,6 L4,0 Z" fill="var(--cold)" />
            </marker>
          </defs>

          {/* tank walls */}
          <rect x={26} y={40} width={308} height={128} fill="none" stroke="var(--line)" strokeWidth="2" />

          {/* water body with wavy top */}
          <path ref={waveRef} d={initialWave} fill="var(--cold)" opacity="0.5" />

          {/* the object */}
          <rect x={cubeX} y={cubeTop} width={cubeSize} height={cubeSize} rx={3} fill="url(#bu-cube)" />
          <text x={cubeX + cubeSize / 2} y={cubeTop + cubeSize / 2 + 4} fill="#1a1a1a" fontSize="9" fontWeight="700" textAnchor="middle">
            {density}
          </text>

          {/* buoyant force arrow (up) */}
          <line
            x1={cubeX + cubeSize / 2}
            y1={cubeTop + cubeSize + 22}
            x2={cubeX + cubeSize / 2}
            y2={cubeTop + cubeSize + 2}
            stroke="var(--cold)"
            strokeWidth="2.5"
            markerEnd="url(#bu-up)"
          />

          {/* status label */}
          <text x={300} y={56} fill={floats ? 'var(--green)' : 'var(--red)'} fontSize="12" fontWeight="700" textAnchor="end">
            {floats ? 'FLOATS' : 'SINKS'}
          </text>
        </svg>
      </div>

      <div className="n9-controls">
        <button type="button" className="n9-btn play-pause" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <label className="n9-field">
          <label>
            Object density <b>{density} kg/m³</b>
          </label>
          <input
            type="range"
            min={200}
            max={2000}
            step={20}
            value={density}
            onChange={(e) => setDensity(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="n9-readout">
        <span>
          weight = <b>{fmt(weight, 2)}</b> N
        </span>
        <span>
          buoyant force = <b>{fmt(buoyant, 2)}</b> N
        </span>
        <span>
          water = <b>1000</b> kg/m³
        </span>
      </div>
      <p className="n9-fig-note">
        An object sinks if it is denser than the liquid and floats if it is less dense. A floating object sinks until
        the weight of displaced water (the buoyant force) balances its own weight.
      </p>
    </div>
  );
}

/* ================================================================== *
 * Chapter page
 * ================================================================== */
export default function Gravitation(): React.JSX.Element {
  return (
    <section id="gravitation" className="n9-chapter">
      <div className="n9-chapter-head">
        <span className="n9-kicker">Chapter 9 · NCERT Class 9 Physics</span>
        <h2>Gravitation</h2>
        <p>
          The same gravitational force that pulls an apple to the ground keeps the moon in orbit. Explore the universal
          law of gravitation, free fall, thrust and pressure, and why objects float or sink.
        </p>
      </div>
      <div className="n9-grid">
        <UniversalLaw />
        <FreeFall />
        <ThrownUp />
        <ThrustPressure />
        <Buoyancy />
      </div>
    </section>
  );
}
