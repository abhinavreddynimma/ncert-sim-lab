import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ *
 * NCERT Class 9 Physics · Chapter 8 — Force and Laws of Motion
 * Five interactive, animated SVG figures based on the real chapter
 * illustrations (Fig 8.3/8.4 balanced & unbalanced forces, Fig 8.5
 * inertia / first law, the F = ma cart, Newton's third law action–
 * reaction, and conservation of momentum in a collision).
 *
 * Uses ONLY the shared classes from ncert9.css and the global CSS
 * variables (--hot --cold --muted --paper --line --green --red).
 * ------------------------------------------------------------------ */

/* prefers-reduced-motion → start paused */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

const PRIMARY = 'var(--hot)';
const SECONDARY = 'var(--cold)';
const STRUCT = 'var(--muted)';
const GREEN = 'var(--green)';
const RED = 'var(--red)';

/* a reusable cart: body on two wheels, drawn around local origin */
function Cart({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-32} y={-24} width={64} height={26} rx={4} fill={fill} opacity={0.85} />
      <rect x={-32} y={-24} width={64} height={26} rx={4} fill="none" stroke={STRUCT} strokeWidth={1.5} />
      <circle cx={-18} cy={6} r={7} fill="#111" stroke={STRUCT} strokeWidth={2} />
      <circle cx={18} cy={6} r={7} fill="#111" stroke={STRUCT} strokeWidth={2} />
      <circle cx={-18} cy={6} r={1.6} fill={STRUCT} />
      <circle cx={18} cy={6} r={1.6} fill={STRUCT} />
    </g>
  );
}

/* a horizontal force arrow; length scales with magnitude, dir = ±1 */
function ForceArrow({
  cx,
  cy,
  mag,
  dir,
  color,
}: {
  cx: number;
  cy: number;
  mag: number;
  dir: 1 | -1;
  color: string;
}) {
  if (mag <= 0) return null;
  const len = Math.min(mag * 4, 90);
  const tip = cx + dir * len;
  const head = 7;
  return (
    <g stroke={color} fill={color} strokeWidth={3.5} strokeLinecap="round">
      <line x1={cx} y1={cy} x2={tip} y2={cy} />
      <polygon
        points={`${tip},${cy} ${tip - dir * head},${cy - head} ${tip - dir * head},${cy + head}`}
        stroke="none"
      />
    </g>
  );
}

/* ============================================================== *
 * Fig 1 — Balanced vs Unbalanced forces (Fig 8.3 / 8.4)
 * ============================================================== */
function BalancedForces() {
  const reduced = usePrefersReducedMotion();
  const [fx, setFx] = useState(30); // string X, pulls right
  const [fy, setFy] = useState(30); // string Y, pulls left
  const [playing, setPlaying] = useState(!reduced);

  const boxRef = useRef<SVGGElement | null>(null);
  const posRef = useRef(0); // px offset from centre
  const velRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const net = fx - fy; // +ve → right
  const balanced = net === 0;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const accel = (fx - fy) * 1.4; // F = ma, m ~ const
      velRef.current += accel * dt;
      velRef.current *= 0.985; // mild damping so it settles
      posRef.current += velRef.current * dt;
      // keep box inside the table
      if (posRef.current > 95) {
        posRef.current = 95;
        velRef.current = 0;
      }
      if (posRef.current < -95) {
        posRef.current = -95;
        velRef.current = 0;
      }
      if (boxRef.current) {
        boxRef.current.setAttribute('transform', `translate(${190 + posRef.current} 110)`);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, fx, fy]);

  const reset = () => {
    posRef.current = 0;
    velRef.current = 0;
    if (boxRef.current) boxRef.current.setAttribute('transform', 'translate(190 110)');
  };

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 8.3 · based on NCERT</p>
      <h3 className="n9-fig-title">Balanced vs unbalanced forces</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 160" role="img" aria-label="A block pulled by two opposing forces on a table">
          {/* table top */}
          <line x1={20} y1={138} x2={360} y2={138} stroke={STRUCT} strokeWidth={2} />
          {/* string Y pulls left, string X pulls right */}
          <g ref={boxRef} transform="translate(190 110)">
            <rect x={-26} y={-22} width={52} height={44} rx={3} fill={SECONDARY} opacity={0.8} />
            <rect x={-26} y={-22} width={52} height={44} rx={3} fill="none" stroke={STRUCT} strokeWidth={1.5} />
            <text x={0} y={4} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>
              block
            </text>
            <ForceArrow cx={28} cy={-2} mag={fx} dir={1} color={PRIMARY} />
            <ForceArrow cx={-28} cy={-2} mag={fy} dir={-1} color={GREEN} />
          </g>
          <text x={30} y={24} fontSize={11} fill={GREEN} fontWeight={700}>
            Y ← {fy} N
          </text>
          <text x={350} y={24} fontSize={11} fill={PRIMARY} fontWeight={700} textAnchor="end">
            {fx} N → X
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button
          type="button"
          className="n9-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <div className="n9-field">
          <label htmlFor="bf-x">
            Force X (→) <b>{fx} N</b>
          </label>
          <input
            id="bf-x"
            type="range"
            min={0}
            max={60}
            value={fx}
            onChange={(e) => setFx(Number(e.target.value))}
          />
        </div>
        <div className="n9-field">
          <label htmlFor="bf-y">
            Force Y (←) <b>{fy} N</b>
          </label>
          <input
            id="bf-y"
            type="range"
            min={0}
            max={60}
            value={fy}
            onChange={(e) => setFy(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          Net force <b>{net === 0 ? '0' : `${Math.abs(net)} N ${net > 0 ? '→' : '←'}`}</b>
        </span>
        <span>
          State <b>{balanced ? 'balanced — at rest' : 'unbalanced — accelerates'}</b>
        </span>
      </div>
      <p className="n9-fig-note">
        Equal opposite pulls are <em>balanced</em> and the block stays put. Make the forces unequal
        and the unbalanced force moves the block toward the larger force.
      </p>
    </div>
  );
}

/* ============================================================== *
 * Fig 2 — First law / inertia (Fig 8.5: marble keeps moving)
 * ============================================================== */
function Inertia() {
  const reduced = usePrefersReducedMotion();
  const [friction, setFriction] = useState(20); // 0 = frictionless plane
  const [playing, setPlaying] = useState(!reduced);
  const [velDisplay, setVelDisplay] = useState(70);

  const ballRef = useRef<SVGCircleElement | null>(null);
  const velRef = useRef(70); // px/s, launched moving (first law)
  const posRef = useRef(40);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // friction decelerates; frictionless → constant velocity forever
      velRef.current -= (friction / 100) * 60 * dt;
      if (velRef.current < 0) velRef.current = 0;
      posRef.current += velRef.current * dt;
      if (posRef.current > 350) {
        posRef.current = 40;
        velRef.current = 70;
      }
      if (ballRef.current) ballRef.current.setAttribute('cx', String(posRef.current));
      setVelDisplay(Math.round(velRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, friction]);

  const relaunch = () => {
    posRef.current = 40;
    velRef.current = 70;
    setVelDisplay(70);
    if (ballRef.current) ballRef.current.setAttribute('cx', '40');
  };

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 8.5 · based on NCERT</p>
      <h3 className="n9-fig-title">First law — inertia of motion</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 140" role="img" aria-label="A marble rolling along a horizontal plane">
          <line x1={20} y1={110} x2={360} y2={110} stroke={STRUCT} strokeWidth={2} />
          {/* friction hatching grows with friction value */}
          {friction > 0 &&
            Array.from({ length: Math.round(friction / 4) }).map((_, i) => (
              <line
                key={i}
                x1={28 + i * 14}
                y1={110}
                x2={20 + i * 14}
                y2={118}
                stroke={RED}
                strokeWidth={1.5}
                opacity={0.7}
              />
            ))}
          <circle ref={ballRef} cx={40} cy={98} r={12} fill={PRIMARY} />
          <circle cx={36} cy={94} r={3.5} fill="#fff" opacity={0.7} />
          <text x={190} y={28} textAnchor="middle" fontSize={11} fill={STRUCT}>
            {friction === 0 ? 'frictionless — constant velocity' : 'friction slows it to rest'}
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button
          type="button"
          className="n9-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={relaunch}>
          ↺ Re-launch
        </button>
        <div className="n9-field">
          <label htmlFor="in-fr">
            Friction <b>{friction === 0 ? 'none' : friction}</b>
          </label>
          <input
            id="in-fr"
            type="range"
            min={0}
            max={40}
            value={friction}
            onChange={(e) => setFriction(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          Velocity <b>{velDisplay} px/s</b>
        </span>
        <span>
          Net force <b>{friction === 0 ? '0 — uniform motion' : 'friction only'}</b>
        </span>
      </div>
      <p className="n9-fig-note">
        With no force a moving object keeps its velocity forever. On a real surface friction is an
        unbalanced force that brings the marble to rest — set friction to zero to see Galileo's ideal
        plane.
      </p>
    </div>
  );
}

/* ============================================================== *
 * Fig 3 — Second law F = ma (the pushed cart)
 * ============================================================== */
function SecondLaw() {
  const reduced = usePrefersReducedMotion();
  const [force, setForce] = useState(20); // N
  const [mass, setMass] = useState(4); // kg
  const [playing, setPlaying] = useState(!reduced);

  const cartRef = useRef<SVGGElement | null>(null);
  const posRef = useRef(60);
  const velRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const accel = force / mass; // a = F / m

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      velRef.current += accel * 6 * dt;
      posRef.current += velRef.current * dt;
      if (posRef.current > 330) {
        posRef.current = 60;
        velRef.current = 0;
      }
      if (cartRef.current) cartRef.current.setAttribute('transform', `translate(${posRef.current} 96)`);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, accel]);

  const reset = () => {
    posRef.current = 60;
    velRef.current = 0;
    if (cartRef.current) cartRef.current.setAttribute('transform', 'translate(60 96)');
  };

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 8.6 · based on NCERT</p>
      <h3 className="n9-fig-title">Second law — F = m a</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 140" role="img" aria-label="A cart accelerated by an adjustable force">
          <line x1={20} y1={108} x2={360} y2={108} stroke={STRUCT} strokeWidth={2} />
          <g ref={cartRef} transform="translate(60 96)">
            <Cart x={0} y={0} fill={SECONDARY} />
            <text x={0} y={-6} textAnchor="middle" fontSize={10} fill="#fff" fontWeight={700}>
              {mass} kg
            </text>
            <ForceArrow cx={34} cy={-12} mag={force} dir={1} color={PRIMARY} />
          </g>
          <text x={30} y={26} fontSize={11} fill={PRIMARY} fontWeight={700}>
            F = {force} N
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button
          type="button"
          className="n9-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <div className="n9-field">
          <label htmlFor="sl-f">
            Force <b>{force} N</b>
          </label>
          <input
            id="sl-f"
            type="range"
            min={0}
            max={40}
            value={force}
            onChange={(e) => setForce(Number(e.target.value))}
          />
        </div>
        <div className="n9-field">
          <label htmlFor="sl-m">
            Mass <b>{mass} kg</b>
          </label>
          <input
            id="sl-m"
            type="range"
            min={1}
            max={10}
            value={mass}
            onChange={(e) => setMass(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          Acceleration <b>{accel.toFixed(2)} m/s²</b>
        </span>
        <span>
          a = F / m <b>{force} ÷ {mass}</b>
        </span>
      </div>
      <p className="n9-fig-note">
        The same push gives a small cart a big acceleration but barely moves a heavy one.
        Acceleration is directly proportional to force and inversely proportional to mass.
      </p>
    </div>
  );
}

/* ============================================================== *
 * Fig 4 — Third law: action–reaction (recoil)
 * ============================================================== */
function ThirdLaw() {
  const reduced = usePrefersReducedMotion();
  const [push, setPush] = useState(28); // shared push force
  const [playing, setPlaying] = useState(!reduced);

  const leftRef = useRef<SVGGElement | null>(null);
  const rightRef = useRef<SVGGElement | null>(null);
  const tRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  // skaters: left mass 2x heavier so it recoils slower (momentum)
  const mLeft = 80;
  const mRight = 50;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      tRef.current += dt;
      if (tRef.current > 3) tRef.current = 0; // loop
      const dist = (push * tRef.current) / 2;
      const lx = 140 - (dist * 60) / mLeft;
      const rx = 240 + (dist * 60) / mRight;
      if (leftRef.current) leftRef.current.setAttribute('transform', `translate(${lx} 88)`);
      if (rightRef.current) rightRef.current.setAttribute('transform', `translate(${rx} 88)`);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, push]);

  const reset = () => {
    tRef.current = 0;
    if (leftRef.current) leftRef.current.setAttribute('transform', 'translate(140 88)');
    if (rightRef.current) rightRef.current.setAttribute('transform', 'translate(240 88)');
  };

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 8.7 · based on NCERT</p>
      <h3 className="n9-fig-title">Third law — action &amp; reaction</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 140" role="img" aria-label="Two skaters pushing apart with equal opposite forces">
          <line x1={20} y1={112} x2={360} y2={112} stroke={STRUCT} strokeWidth={2} />
          <g ref={leftRef} transform="translate(140 88)">
            <circle cx={0} cy={-2} r={16} fill={SECONDARY} opacity={0.85} />
            <circle cx={0} cy={-2} r={16} fill="none" stroke={STRUCT} strokeWidth={1.5} />
            <text x={0} y={2} textAnchor="middle" fontSize={9} fill="#fff" fontWeight={700}>
              A
            </text>
            <ForceArrow cx={-18} cy={-2} mag={push} dir={-1} color={PRIMARY} />
          </g>
          <g ref={rightRef} transform="translate(240 88)">
            <circle cx={0} cy={-2} r={13} fill={GREEN} opacity={0.85} />
            <circle cx={0} cy={-2} r={13} fill="none" stroke={STRUCT} strokeWidth={1.5} />
            <text x={0} y={2} textAnchor="middle" fontSize={9} fill="#fff" fontWeight={700}>
              B
            </text>
            <ForceArrow cx={15} cy={-2} mag={push} dir={1} color={PRIMARY} />
          </g>
          <text x={190} y={26} textAnchor="middle" fontSize={11} fill={STRUCT}>
            equal &amp; opposite forces
          </text>
        </svg>
      </div>
      <div className="n9-controls">
        <button
          type="button"
          className="n9-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <div className="n9-field">
          <label htmlFor="tl-p">
            Push force <b>{push} N</b>
          </label>
          <input
            id="tl-p"
            type="range"
            min={0}
            max={50}
            value={push}
            onChange={(e) => setPush(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          On A <b>{push} N ←</b>
        </span>
        <span>
          On B <b>{push} N →</b>
        </span>
        <span>
          Lighter B recoils <b>faster</b>
        </span>
      </div>
      <p className="n9-fig-note">
        To every action there is an equal and opposite reaction. The forces are equal, but the
        lighter skater B moves away faster than the heavier skater A.
      </p>
    </div>
  );
}

/* ============================================================== *
 * Fig 5 — Conservation of momentum (collision)
 * ============================================================== */
function Momentum() {
  const reduced = usePrefersReducedMotion();
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(3);
  const [u1, setU1] = useState(40); // initial velocity ball 1 (→)
  const [u2, setU2] = useState(-20); // ball 2 (← when negative)
  const [playing, setPlaying] = useState(!reduced);

  const b1Ref = useRef<SVGGElement | null>(null);
  const b2Ref = useRef<SVGGElement | null>(null);
  const x1Ref = useRef(90);
  const x2Ref = useRef(270);
  const v1Ref = useRef(u1);
  const v2Ref = useRef(u2);
  const collidedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const r1 = 10 + m1 * 2.5;
  const r2 = 10 + m2 * 2.5;

  // 1-D elastic collision results
  const v1f = ((m1 - m2) * u1 + 2 * m2 * u2) / (m1 + m2);
  const v2f = ((m2 - m1) * u2 + 2 * m1 * u1) / (m1 + m2);
  const pBefore = m1 * u1 + m2 * u2;
  const pAfter = m1 * v1f + m2 * v2f;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      x1Ref.current += v1Ref.current * dt;
      x2Ref.current += v2Ref.current * dt;
      // collision when surfaces touch
      if (!collidedRef.current && x2Ref.current - x1Ref.current <= r1 + r2) {
        v1Ref.current = v1f;
        v2Ref.current = v2f;
        collidedRef.current = true;
      }
      // recycle off-screen
      if (x1Ref.current < -40 || x1Ref.current > 420 || x2Ref.current < -40 || x2Ref.current > 420) {
        x1Ref.current = 90;
        x2Ref.current = 270;
        v1Ref.current = u1;
        v2Ref.current = u2;
        collidedRef.current = false;
      }
      if (b1Ref.current) b1Ref.current.setAttribute('transform', `translate(${x1Ref.current} 80)`);
      if (b2Ref.current) b2Ref.current.setAttribute('transform', `translate(${x2Ref.current} 80)`);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, u1, u2, v1f, v2f, r1, r2]);

  const reset = () => {
    x1Ref.current = 90;
    x2Ref.current = 270;
    v1Ref.current = u1;
    v2Ref.current = u2;
    collidedRef.current = false;
    if (b1Ref.current) b1Ref.current.setAttribute('transform', 'translate(90 80)');
    if (b2Ref.current) b2Ref.current.setAttribute('transform', 'translate(270 80)');
  };

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 8.8 · based on NCERT</p>
      <h3 className="n9-fig-title">Conservation of momentum</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 380 130" role="img" aria-label="Two balls colliding on a frictionless track">
          <line x1={10} y1={102} x2={370} y2={102} stroke={STRUCT} strokeWidth={2} />
          <g ref={b1Ref} transform="translate(90 80)">
            <circle cx={0} cy={0} r={r1} fill={SECONDARY} opacity={0.85} />
            <circle cx={0} cy={0} r={r1} fill="none" stroke={STRUCT} strokeWidth={1.5} />
            <text x={0} y={3} textAnchor="middle" fontSize={9} fill="#fff" fontWeight={700}>
              {m1}
            </text>
          </g>
          <g ref={b2Ref} transform="translate(270 80)">
            <circle cx={0} cy={0} r={r2} fill={GREEN} opacity={0.85} />
            <circle cx={0} cy={0} r={r2} fill="none" stroke={STRUCT} strokeWidth={1.5} />
            <text x={0} y={3} textAnchor="middle" fontSize={9} fill="#fff" fontWeight={700}>
              {m2}
            </text>
          </g>
        </svg>
      </div>
      <div className="n9-controls">
        <button
          type="button"
          className="n9-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <button type="button" className="n9-btn" onClick={reset}>
          ↺ Reset
        </button>
        <div className="n9-field">
          <label htmlFor="mo-m1">
            Mass 1 <b>{m1} kg</b>
          </label>
          <input
            id="mo-m1"
            type="range"
            min={1}
            max={6}
            value={m1}
            onChange={(e) => setM1(Number(e.target.value))}
          />
        </div>
        <div className="n9-field">
          <label htmlFor="mo-m2">
            Mass 2 <b>{m2} kg</b>
          </label>
          <input
            id="mo-m2"
            type="range"
            min={1}
            max={6}
            value={m2}
            onChange={(e) => setM2(Number(e.target.value))}
          />
        </div>
        <div className="n9-field">
          <label htmlFor="mo-u1">
            u₁ <b>{u1}</b>
          </label>
          <input
            id="mo-u1"
            type="range"
            min={0}
            max={60}
            value={u1}
            onChange={(e) => setU1(Number(e.target.value))}
          />
        </div>
        <div className="n9-field">
          <label htmlFor="mo-u2">
            u₂ <b>{u2}</b>
          </label>
          <input
            id="mo-u2"
            type="range"
            min={-60}
            max={0}
            value={u2}
            onChange={(e) => setU2(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="n9-readout">
        <span>
          p before <b>{pBefore.toFixed(0)}</b>
        </span>
        <span>
          p after <b>{pAfter.toFixed(0)}</b>
        </span>
        <span>
          Total momentum <b>conserved</b>
        </span>
      </div>
      <p className="n9-fig-note">
        In an isolated collision the total momentum before equals the total momentum after
        (m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂). Change the masses and velocities — the total never changes.
      </p>
    </div>
  );
}

/* ============================================================== */
export default function Force() {
  return (
    <section id="force" className="n9-chapter">
      <div className="n9-chapter-head">
        <span className="n9-kicker">Chapter 8 · NCERT Class 9 Physics</span>
        <h2>Force and Laws of Motion</h2>
        <p>
          A force is a push, pull or hit that can change an object&apos;s state of motion. Galileo and
          Newton showed that motion needs no cause to continue — only an unbalanced force changes it.
          Explore the three laws of motion and conservation of momentum below.
        </p>
      </div>
      <div className="n9-grid">
        <BalancedForces />
        <Inertia />
        <SecondLaw />
        <ThirdLaw />
        <Momentum />
      </div>
    </section>
  );
}
