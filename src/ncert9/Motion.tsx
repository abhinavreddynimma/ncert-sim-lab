import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

/* ------------------------------------------------------------------ *
 * NCERT Class 9 Physics · Chapter 7 "Motion"
 * Four interactive, animated SVG renders of the chapter's key figures:
 *   1. Distance-time graph for uniform velocity        (Fig. 7.3 style)
 *   2. Velocity-time graph for uniform acceleration     (Fig. 7.5 style)
 *   3. Uniform circular motion w/ tangential velocity   (Fig. 7.9 style)
 *   4. Distance vs displacement along a path            (Fig. 7.1 style)
 *
 * Styling uses ONLY the shared classes from ncert9.css and the global
 * CSS variables (--hot --cold --muted --paper --line --green --red).
 * ------------------------------------------------------------------ */

/* Read the user's motion preference once on mount. */
function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
}

const AXIS = 'var(--muted)';
const PLOT = 'var(--hot)';
const SECOND = 'var(--cold)';
const FILL = 'var(--green)';

/* SVG plotting area for the two graph cards. */
const GX0 = 56; // left axis x
const GY0 = 176; // baseline y (t = 0)
const GW = 300; // plot width
const GH = 148; // plot height

// velocity at plot-time t = 10 s, for acceleration a, in svg px (module-level so it is dep-stable)
const vEndPx = (a: number) => Math.min(GH, (a / 6) * GH);

/* Circular-motion geometry (module-level so the animation loop has stable deps). */
const CIRC_CX = 190;
const CIRC_CY = 130;
const CIRC_R = 86;
const CIRC_VLEN = 46; // velocity vector length

function placeOnCircle(
  theta: number,
  obj: SVGCircleElement | null,
  vec: SVGLineElement | null,
  head: SVGPolygonElement | null,
  ang: HTMLElement | null,
): void {
  const x = CIRC_CX + CIRC_R * Math.cos(theta);
  const y = CIRC_CY + CIRC_R * Math.sin(theta);
  obj?.setAttribute('cx', String(x));
  obj?.setAttribute('cy', String(y));
  // tangent direction (perpendicular to radius), counter-clockwise travel
  const tx = -Math.sin(theta);
  const ty = Math.cos(theta);
  const ex = x + tx * CIRC_VLEN;
  const ey = y + ty * CIRC_VLEN;
  vec?.setAttribute('x1', String(x));
  vec?.setAttribute('y1', String(y));
  vec?.setAttribute('x2', String(ex));
  vec?.setAttribute('y2', String(ey));
  const ax = Math.atan2(ty, tx);
  const h1x = ex - 8 * Math.cos(ax - 0.4);
  const h1y = ey - 8 * Math.sin(ax - 0.4);
  const h2x = ex - 8 * Math.cos(ax + 0.4);
  const h2y = ey - 8 * Math.sin(ax + 0.4);
  head?.setAttribute('points', `${ex},${ey} ${h1x},${h1y} ${h2x},${h2y}`);
  if (ang) {
    const deg = ((theta * 180) / Math.PI) % 360;
    ang.textContent = ((deg + 360) % 360).toFixed(0);
  }
}

/* Distance-vs-displacement: O -> A -> B -> C segmented path (like Fig 7.1). */
const DD_PATH: ReadonlyArray<readonly [number, number]> = [
  [60, 210],
  [60, 90],
  [200, 90],
  [320, 200],
];
const DD_START = DD_PATH[0];
const DD_PX_TO_M = 0.4; // 1 svg px = 0.4 m
const ddSegLen = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.hypot(b[0] - a[0], b[1] - a[1]);
const DD_TOTAL_LEN = DD_PATH.slice(1).reduce((acc, p, i) => acc + ddSegLen(DD_PATH[i], p), 0);

/* ================================================================== *
 * 1 · Distance-time graph for uniform velocity
 * ================================================================== */
function DistanceTimeFig() {
  const reduce = usePrefersReducedMotion();
  const [playing, setPlaying] = useState(!reduce);
  const [speed, setSpeed] = useState(18); // m/s slope

  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const dotRef = useRef<SVGCircleElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const objRef = useRef<SVGRectElement>(null);
  const tRef = useRef<HTMLElement>(null);
  const dRef = useRef<HTMLElement>(null);

  // Slope of the d-t line in svg px per "second" of plot time.
  // Map the speed (4..40 m/s) so the line fills the plot nicely.
  const lineGeom = (v: number) => {
    const pxPerSec = (v / 40) * (GH / 10); // 10 plot-seconds across
    const endT = 10;
    const endX = GX0 + (endT / 10) * GW;
    const endY = GY0 - Math.min(GH, pxPerSec * endT);
    return { endX, endY };
  };

  useEffect(() => {
    const g = lineGeom(speed);
    lineRef.current?.setAttribute('x2', String(g.endX));
    lineRef.current?.setAttribute('y2', String(g.endY));
  }, [speed]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prog = 0; // 0..1 along the visible line
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      prog += dt * 0.18;
      if (prog > 1) prog = 0;
      const g = lineGeom(speedRef.current);
      const x = GX0 + (g.endX - GX0) * prog;
      const y = GY0 + (g.endY - GY0) * prog;
      dotRef.current?.setAttribute('cx', String(x));
      dotRef.current?.setAttribute('cy', String(y));
      // object on the track below mirrors the distance covered
      const trackX = 60 + (g.endX - GX0 === 0 ? 0 : (x - GX0) / GW) * 260;
      objRef.current?.setAttribute('x', String(trackX));
      if (tRef.current) tRef.current.textContent = (prog * 10).toFixed(1);
      const dist = speedRef.current * (prog * 10);
      if (dRef.current) dRef.current.textContent = dist.toFixed(0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 7.3 · based on NCERT</p>
      <h3 className="n9-fig-title">Distance-time graph for uniform velocity</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 280" role="img" aria-label="Distance-time graph for uniform velocity">
          {/* axes */}
          <line x1={GX0} y1={GY0} x2={GX0} y2={GY0 - GH - 6} stroke={AXIS} strokeWidth={1.5} />
          <line x1={GX0} y1={GY0} x2={GX0 + GW + 6} y2={GY0} stroke={AXIS} strokeWidth={1.5} />
          <text x={GX0 + GW / 2} y={GY0 + 20} fill={AXIS} fontSize={11} textAnchor="middle">
            Time (s) &#8594;
          </text>
          <text
            x={20}
            y={GY0 - GH / 2}
            fill={AXIS}
            fontSize={11}
            textAnchor="middle"
            transform={`rotate(-90 20 ${GY0 - GH / 2})`}
          >
            Distance (m) &#8594;
          </text>
          {/* plotted straight line: constant slope = uniform velocity */}
          <line ref={lineRef} x1={GX0} y1={GY0} x2={GX0 + GW} y2={GY0 - GH} stroke={PLOT} strokeWidth={2.5} />
          {/* moving dot tracing the line */}
          <circle ref={dotRef} cx={GX0} cy={GY0} r={5} fill={PLOT} />
          {/* track + object below */}
          <line x1={56} y1={252} x2={336} y2={252} stroke={AXIS} strokeWidth={1.5} />
          <rect ref={objRef} x={60} y={240} width={16} height={11} rx={2} fill={SECOND} />
          <text x={196} y={270} fill={AXIS} fontSize={10} textAnchor="middle">
            object on track
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label>
            Speed <b>{speed} m/s</b>
          </label>
          <input
            type="range"
            min={4}
            max={40}
            step={1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          t = <b ref={tRef}>0.0</b> s
        </span>
        <span>
          d = <b ref={dRef}>0</b> m
        </span>
      </div>
      <p className="n9-fig-note">
        A straight sloped line means equal distances in equal times: the slope is the (constant) speed.
      </p>
    </div>
  );
}

/* ================================================================== *
 * 2 · Velocity-time graph for uniform acceleration (area = distance)
 * ================================================================== */
function VelocityTimeFig() {
  const reduce = usePrefersReducedMotion();
  const [playing, setPlaying] = useState(!reduce);
  const [accel, setAccel] = useState(3); // m/s^2 slope

  const accelRef = useRef(accel);
  useEffect(() => {
    accelRef.current = accel;
  }, [accel]);

  const lineRef = useRef<SVGLineElement>(null);
  const areaRef = useRef<SVGPolygonElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const tRef = useRef<HTMLElement>(null);
  const vRef = useRef<HTMLElement>(null);
  const sRef = useRef<HTMLElement>(null);

  useEffect(() => {
    lineRef.current?.setAttribute('x2', String(GX0 + GW));
    lineRef.current?.setAttribute('y2', String(GY0 - vEndPx(accel)));
  }, [accel]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prog = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      prog += dt * 0.16;
      if (prog > 1) prog = 0;
      const a = accelRef.current;
      const sweepX = GX0 + GW * prog;
      const yAt = GY0 - vEndPx(a) * prog;
      // shaded triangle area under the line up to sweepX
      areaRef.current?.setAttribute('points', `${GX0},${GY0} ${sweepX},${GY0} ${sweepX},${yAt}`);
      dotRef.current?.setAttribute('cx', String(sweepX));
      dotRef.current?.setAttribute('cy', String(yAt));
      const tSec = prog * 10;
      const vNow = a * tSec; // m/s
      const sNow = 0.5 * a * tSec * tSec; // area under v-t = distance
      if (tRef.current) tRef.current.textContent = tSec.toFixed(1);
      if (vRef.current) vRef.current.textContent = vNow.toFixed(1);
      if (sRef.current) sRef.current.textContent = sNow.toFixed(0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 7.5 · based on NCERT</p>
      <h3 className="n9-fig-title">Velocity-time graph for uniform acceleration</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 280" role="img" aria-label="Velocity-time graph; area under the line is distance">
          <line x1={GX0} y1={GY0} x2={GX0} y2={GY0 - GH - 6} stroke={AXIS} strokeWidth={1.5} />
          <line x1={GX0} y1={GY0} x2={GX0 + GW + 6} y2={GY0} stroke={AXIS} strokeWidth={1.5} />
          <text x={GX0 + GW / 2} y={GY0 + 20} fill={AXIS} fontSize={11} textAnchor="middle">
            Time (s) &#8594;
          </text>
          <text
            x={20}
            y={GY0 - GH / 2}
            fill={AXIS}
            fontSize={11}
            textAnchor="middle"
            transform={`rotate(-90 20 ${GY0 - GH / 2})`}
          >
            Velocity (m/s) &#8594;
          </text>
          {/* shaded area = distance travelled */}
          <polygon ref={areaRef} points={`${GX0},${GY0} ${GX0},${GY0} ${GX0},${GY0}`} fill={FILL} fillOpacity={0.28} />
          {/* the v-t line (slope = acceleration) */}
          <line ref={lineRef} x1={GX0} y1={GY0} x2={GX0 + GW} y2={GY0 - GH} stroke={PLOT} strokeWidth={2.5} />
          <circle ref={dotRef} cx={GX0} cy={GY0} r={5} fill={PLOT} />
        </svg>
      </div>
      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label>
            Acceleration <b>{accel} m/s&sup2;</b>
          </label>
          <input
            type="range"
            min={1}
            max={6}
            step={0.5}
            value={accel}
            onChange={(e) => setAccel(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          t = <b ref={tRef}>0.0</b> s
        </span>
        <span>
          v = <b ref={vRef}>0.0</b> m/s
        </span>
        <span>
          distance (area) = <b ref={sRef}>0</b> m
        </span>
      </div>
      <p className="n9-fig-note">
        Uniform acceleration gives a sloped v-t line; the shaded area under it equals the distance travelled.
      </p>
    </div>
  );
}

/* ================================================================== *
 * 3 · Uniform circular motion with tangential velocity vector
 * ================================================================== */
function CircularMotionFig() {
  const reduce = usePrefersReducedMotion();
  const [playing, setPlaying] = useState(!reduce);
  const [speed, setSpeed] = useState(1.2); // angular rate factor

  const speedRef = useRef(speed);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const objRef = useRef<SVGCircleElement>(null);
  const vecRef = useRef<SVGLineElement>(null);
  const headRef = useRef<SVGPolygonElement>(null);
  const angRef = useRef<HTMLElement>(null);

  // keep the object placed when paused / speed changes
  const thetaRef = useRef(0);
  useEffect(() => {
    placeOnCircle(thetaRef.current, objRef.current, vecRef.current, headRef.current, angRef.current);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      thetaRef.current += dt * speedRef.current;
      placeOnCircle(thetaRef.current, objRef.current, vecRef.current, headRef.current, angRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 7.9 · based on NCERT</p>
      <h3 className="n9-fig-title">Uniform circular motion</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 280" role="img" aria-label="Object moving in a circle with a tangential velocity vector">
          {/* circular path */}
          <circle cx={CIRC_CX} cy={CIRC_CY} r={CIRC_R} fill="none" stroke={AXIS} strokeWidth={1.5} strokeDasharray="4 4" />
          <circle cx={CIRC_CX} cy={CIRC_CY} r={2.5} fill={AXIS} />
          {/* radius hint */}
          <line x1={CIRC_CX} y1={CIRC_CY} x2={CIRC_CX + CIRC_R} y2={CIRC_CY} stroke={AXIS} strokeWidth={1} strokeOpacity={0.5} />
          <text x={CIRC_CX + CIRC_R / 2} y={CIRC_CY - 6} fill={AXIS} fontSize={10} textAnchor="middle">
            r
          </text>
          {/* velocity vector (tangent) */}
          <line ref={vecRef} x1={CIRC_CX + CIRC_R} y1={CIRC_CY} x2={CIRC_CX + CIRC_R} y2={CIRC_CY - CIRC_VLEN} stroke={FILL} strokeWidth={2.5} />
          <polygon ref={headRef} points="" fill={FILL} />
          {/* moving object */}
          <circle ref={objRef} cx={CIRC_CX + CIRC_R} cy={CIRC_CY} r={7} fill={PLOT} />
          <text x={CIRC_CX} y={262} fill={AXIS} fontSize={10} textAnchor="middle">
            v always tangent &rarr; direction keeps changing &rarr; accelerated motion
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label>
            Speed <b>{speed.toFixed(1)}&times;</b>
          </label>
          <input
            type="range"
            min={0.3}
            max={3}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          angle &theta; = <b ref={angRef}>0</b>&deg;
        </span>
        <span>
          speed constant, velocity <b>changing</b>
        </span>
      </div>
      <p className="n9-fig-note">
        Even at constant speed, the velocity direction changes continuously, so circular motion is accelerated.
      </p>
    </div>
  );
}

/* ================================================================== *
 * 4 · Distance vs displacement along a segmented path
 * ================================================================== */
function DistanceDisplacementFig() {
  const reduce = usePrefersReducedMotion();
  const [playing, setPlaying] = useState(!reduce);
  const [pace, setPace] = useState(1);

  const paceRef = useRef(pace);
  useEffect(() => {
    paceRef.current = pace;
  }, [pace]);

  const objRef = useRef<SVGCircleElement>(null);
  const dispRef = useRef<SVGLineElement>(null);
  const dispHeadRef = useRef<SVGPolygonElement>(null);
  const trailRef = useRef<SVGPolylineElement>(null);
  const distRef = useRef<HTMLElement>(null);
  const dispValRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prog = 0; // 0..1 along whole path
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      prog += dt * 0.12 * paceRef.current;
      if (prog > 1) prog = 0;

      // walk the path to find current point and distance so far
      let target = prog * DD_TOTAL_LEN;
      let cx = DD_START[0];
      let cy = DD_START[1];
      const trail: string[] = [`${DD_START[0]},${DD_START[1]}`];
      for (let i = 1; i < DD_PATH.length; i++) {
        const a = DD_PATH[i - 1];
        const b = DD_PATH[i];
        const L = ddSegLen(a, b);
        if (target <= L) {
          const f = L === 0 ? 0 : target / L;
          cx = a[0] + (b[0] - a[0]) * f;
          cy = a[1] + (b[1] - a[1]) * f;
          trail.push(`${cx},${cy}`);
          break;
        }
        target -= L;
        trail.push(`${b[0]},${b[1]}`);
      }

      const distM = prog * DD_TOTAL_LEN * DD_PX_TO_M;
      const dispPx = Math.hypot(cx - DD_START[0], cy - DD_START[1]);

      objRef.current?.setAttribute('cx', String(cx));
      objRef.current?.setAttribute('cy', String(cy));
      trailRef.current?.setAttribute('points', trail.join(' '));

      // displacement arrow: straight from start to current point
      dispRef.current?.setAttribute('x2', String(cx));
      dispRef.current?.setAttribute('y2', String(cy));
      const ang = Math.atan2(cy - DD_START[1], cx - DD_START[0]);
      const h1x = cx - 9 * Math.cos(ang - 0.4);
      const h1y = cy - 9 * Math.sin(ang - 0.4);
      const h2x = cx - 9 * Math.cos(ang + 0.4);
      const h2y = cy - 9 * Math.sin(ang + 0.4);
      if (dispPx > 4) {
        dispHeadRef.current?.setAttribute('points', `${cx},${cy} ${h1x},${h1y} ${h2x},${h2y}`);
      } else {
        dispHeadRef.current?.setAttribute('points', '');
      }

      if (distRef.current) distRef.current.textContent = distM.toFixed(1);
      if (dispValRef.current) dispValRef.current.textContent = (dispPx * DD_PX_TO_M).toFixed(1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const pathPoints = DD_PATH.map((p) => `${p[0]},${p[1]}`).join(' ');

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 7.1 · based on NCERT</p>
      <h3 className="n9-fig-title">Distance vs displacement</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 260" role="img" aria-label="Object travelling a path while a straight displacement arrow updates">
          {/* full path (faint) */}
          <polyline points={pathPoints} fill="none" stroke={AXIS} strokeWidth={1.5} strokeDasharray="3 4" />
          {/* trail actually covered */}
          <polyline ref={trailRef} points={`${DD_START[0]},${DD_START[1]}`} fill="none" stroke={PLOT} strokeWidth={2.5} />
          {/* displacement arrow (start -> current) */}
          <line ref={dispRef} x1={DD_START[0]} y1={DD_START[1]} x2={DD_START[0]} y2={DD_START[1]} stroke={SECOND} strokeWidth={2.5} strokeDasharray="6 3" />
          <polygon ref={dispHeadRef} points="" fill={SECOND} />
          {/* start marker O + moving object */}
          <circle cx={DD_START[0]} cy={DD_START[1]} r={3.5} fill={AXIS} />
          <text x={DD_START[0] - 10} y={DD_START[1] + 4} fill={AXIS} fontSize={11} textAnchor="middle">
            O
          </text>
          <circle ref={objRef} cx={DD_START[0]} cy={DD_START[1]} r={7} fill={PLOT} />
          <text x={300} y={30} fill={PLOT} fontSize={10} textAnchor="end">
            &mdash; path (distance)
          </text>
          <text x={300} y={46} fill={SECOND} fontSize={10} textAnchor="end">
            &middot;&middot; displacement
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label>
            Pace <b>{pace.toFixed(1)}&times;</b>
          </label>
          <input
            type="range"
            min={0.4}
            max={2.5}
            step={0.1}
            value={pace}
            onChange={(e) => setPace(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          distance (path) = <b ref={distRef}>0.0</b> m
        </span>
        <span>
          displacement (straight) = <b ref={dispValRef}>0.0</b> m
        </span>
      </div>
      <p className="n9-fig-note">
        Distance is the whole path length; displacement is the shortest straight line from start to finish.
      </p>
    </div>
  );
}

/* ================================================================== */
export default function Motion() {
  const headNote: CSSProperties = { margin: 0 };
  return (
    <section id="motion" className="n9-chapter">
      <div className="n9-chapter-head">
        <span className="n9-kicker">Chapter 7 &middot; NCERT Class 9 Physics</span>
        <h2>Motion</h2>
        <p style={headNote}>
          We perceive an object to be in motion when its position changes with time. This chapter describes motion
          along a straight line and in a circle using distance, displacement, speed, velocity, and acceleration, and
          expresses these through simple equations and graphs.
        </p>
      </div>
      <div className="n9-grid">
        <DistanceTimeFig />
        <VelocityTimeFig />
        <CircularMotionFig />
        <DistanceDisplacementFig />
      </div>
    </section>
  );
}
