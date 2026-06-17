import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ *
 * NCERT Class 9 Physics · Chapter 10 — Work and Energy
 * Five animated, interactive SVG figures built only with the shared
 * .n9-* classes (ncert9.css) and the global CSS variables.
 *   structure -> var(--muted) · KE -> var(--hot)
 *   PE -> var(--cold) · totals/conserved -> var(--green)
 * ------------------------------------------------------------------ */

const G = 9.8; // m s^-2, as used in the NCERT chapter examples

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/* ------------------------------------------------------------------ *
 * Fig 10.1 — Work done by a constant force
 * ------------------------------------------------------------------ */
function WorkFigure() {
  const [force, setForce] = useState(7); // N
  const [disp, setDisp] = useState(6); // m
  const [perp, setPerp] = useState(false); // force perpendicular to motion

  const work = perp ? 0 : force * disp;

  // map displacement (0..10 m) to pixels along the floor
  const x0 = 60;
  const px = x0 + (disp / 10) * 300;
  const arrowLen = 24 + force * 6; // visual scale for force

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 10.1 · based on NCERT</p>
      <h3 className="n9-fig-title">Work done by a force</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 440 220" role="img" aria-label="A crate pushed across the ground by a force over a displacement">
          {/* ground */}
          <line x1="20" y1="170" x2="420" y2="170" stroke="var(--line)" strokeWidth="2" />
          {/* start marker */}
          <line x1={x0} y1="160" x2={x0} y2="180" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* displacement measure */}
          <line x1={x0} y1="190" x2={px} y2="190" stroke="var(--muted)" strokeWidth="1.5" />
          <text x={(x0 + px) / 2} y="206" fill="var(--muted)" fontSize="12" textAnchor="middle">
            s = {disp.toFixed(1)} m
          </text>

          {/* crate */}
          <g transform={`translate(${px - 30}, 0)`}>
            <rect x="0" y="124" width="60" height="46" rx="4" fill="var(--muted)" opacity="0.85" />
            <line x1="0" y1="147" x2="60" y2="147" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" />
            <text x="30" y="151" fill="#fff" fontSize="11" fontWeight="700" textAnchor="middle">crate</text>

            {/* force arrow */}
            {perp ? (
              <g stroke="var(--hot)" strokeWidth="3" fill="var(--hot)">
                <line x1="30" y1="124" x2="30" y2={124 - arrowLen} />
                <polygon points={`30,${124 - arrowLen - 8} 24,${124 - arrowLen + 2} 36,${124 - arrowLen + 2}`} />
              </g>
            ) : (
              <g stroke="var(--hot)" strokeWidth="3" fill="var(--hot)">
                <line x1="60" y1="147" x2={60 + arrowLen} y2="147" />
                <polygon points={`${60 + arrowLen + 8},147 ${60 + arrowLen - 2},141 ${60 + arrowLen - 2},153`} />
              </g>
            )}
            <text x={perp ? 44 : 60 + arrowLen / 2} y={perp ? 124 - arrowLen / 2 : 134} fill="var(--hot)" fontSize="12" fontWeight="700" textAnchor="middle">
              F = {force} N
            </text>
          </g>
        </svg>
      </div>

      <div className="n9-controls">
        <div className="n9-field">
          <label>Force <b>{force} N</b></label>
          <input type="range" min={0} max={30} step={1} value={force} onChange={(e) => setForce(Number(e.target.value))} />
        </div>
        <div className="n9-field">
          <label>Displacement <b>{disp.toFixed(1)} m</b></label>
          <input type="range" min={0} max={10} step={0.5} value={disp} onChange={(e) => setDisp(Number(e.target.value))} />
        </div>
        <button type="button" className="n9-btn" onClick={() => setPerp((p) => !p)}>
          {perp ? 'Force ∥ motion' : 'Force ⟂ motion'}
        </button>
      </div>

      <div className="n9-readout">
        <span>W = F &middot; s = <b>{work.toFixed(0)} J</b></span>
      </div>
      <p className="n9-fig-note">
        Work = force &times; displacement (W = Fs). When the force acts perpendicular to the motion there is no
        displacement along the force, so W = 0 — no work is done however hard you push.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Fig 10.x — Kinetic energy of a moving mass
 * ------------------------------------------------------------------ */
function KineticFigure() {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [mass, setMass] = useState(15); // kg
  const [speed, setSpeed] = useState(4); // m s^-1
  const ballRef = useRef<SVGGElement | null>(null);
  const speedRef = useRef(speed);

  const ke = 0.5 * mass * speed * speed;
  const maxKe = 0.5 * 50 * 12 * 12; // for bar scaling
  const barW = clamp(ke / maxKe, 0, 1) * 300;

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let x = 40;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      x += speedRef.current * 16 * dt; // px per second scaled from m/s
      if (x > 380) x = 40;
      if (ballRef.current) ballRef.current.setAttribute('transform', `translate(${x}, 0)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 10.6 · based on NCERT</p>
      <h3 className="n9-fig-title">Kinetic energy of a moving mass</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 440 220" role="img" aria-label="A mass moving along the ground with a kinetic-energy bar">
          <line x1="20" y1="150" x2="420" y2="150" stroke="var(--line)" strokeWidth="2" />
          <g ref={ballRef} transform="translate(40, 0)">
            <circle cx="20" cy="130" r="20" fill="var(--hot)" />
            <text x="20" y="134" fill="#fff" fontSize="11" fontWeight="700" textAnchor="middle">{mass}kg</text>
            <line x1="40" y1="130" x2={40 + speed * 5} y2="130" stroke="var(--hot)" strokeWidth="2.5" />
            <polygon points={`${40 + speed * 5 + 7},130 ${40 + speed * 5 - 1},126 ${40 + speed * 5 - 1},134`} fill="var(--hot)" />
          </g>
          {/* KE bar */}
          <text x="20" y="186" fill="var(--muted)" fontSize="12">KE</text>
          <rect x="20" y="192" width="300" height="12" rx="6" fill="rgba(255,255,255,0.08)" />
          <rect x="20" y="192" width={barW} height="12" rx="6" fill="var(--hot)" />
        </svg>
      </div>

      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❙❙ Pause' : '► Play'}
        </button>
        <div className="n9-field">
          <label>Mass <b>{mass} kg</b></label>
          <input type="range" min={1} max={50} step={1} value={mass} onChange={(e) => setMass(Number(e.target.value))} />
        </div>
        <div className="n9-field">
          <label>Speed <b>{speed} m/s</b></label>
          <input type="range" min={0} max={12} step={1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        </div>
      </div>

      <div className="n9-readout">
        <span>KE = &frac12; m v&sup2; = <b>{ke.toFixed(0)} J</b></span>
      </div>
      <p className="n9-fig-note">
        Kinetic energy is the energy of motion, KE = &frac12;mv&sup2;. It grows with mass, but rises with the
        <em> square</em> of speed — doubling the speed quadruples the kinetic energy.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Fig 10.x — Potential energy of a raised object
 * ------------------------------------------------------------------ */
function PotentialFigure() {
  const [mass, setMass] = useState(15); // kg
  const [height, setHeight] = useState(1.5); // m

  const pe = mass * G * height;

  // map height (0..5 m) to vertical pixels above the ground (y=180)
  const groundY = 180;
  const objY = groundY - 20 - (height / 5) * 130;

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 10.x · based on NCERT</p>
      <h3 className="n9-fig-title">Potential energy of a raised object</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 440 220" role="img" aria-label="An object raised to a height above the ground">
          <line x1="40" y1={groundY} x2="420" y2={groundY} stroke="var(--line)" strokeWidth="2" />
          {/* vertical reference */}
          <line x1="120" y1={groundY} x2="120" y2={objY + 20} stroke="var(--cold)" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="132" y={(groundY + objY) / 2} fill="var(--cold)" fontSize="12">h = {height.toFixed(1)} m</text>

          {/* raised object */}
          <g transform={`translate(100, ${objY})`}>
            <rect x="0" y="0" width="40" height="40" rx="5" fill="var(--cold)" />
            <text x="20" y="25" fill="#fff" fontSize="11" fontWeight="700" textAnchor="middle">{mass}kg</text>
          </g>

          {/* PE bar */}
          <text x="280" y="60" fill="var(--muted)" fontSize="12">PE</text>
          <rect
            x="280"
            y={groundY - clamp(pe / (50 * G * 5), 0, 1) * (groundY - 70)}
            width="22"
            height={clamp(pe / (50 * G * 5), 0, 1) * (groundY - 70)}
            rx="4"
            fill="var(--cold)"
          />
        </svg>
      </div>

      <div className="n9-controls">
        <div className="n9-field">
          <label>Mass <b>{mass} kg</b></label>
          <input type="range" min={1} max={50} step={1} value={mass} onChange={(e) => setMass(Number(e.target.value))} />
        </div>
        <div className="n9-field">
          <label>Height <b>{height.toFixed(1)} m</b></label>
          <input type="range" min={0} max={5} step={0.1} value={height} onChange={(e) => setHeight(Number(e.target.value))} />
        </div>
      </div>

      <div className="n9-readout">
        <span>PE = m g h = <b>{pe.toFixed(0)} J</b></span>
        <span>g = <b>{G} m/s&sup2;</b></span>
      </div>
      <p className="n9-fig-note">
        Lifting an object against gravity stores gravitational potential energy, PE = mgh. The higher it is raised,
        the more work it can do when it falls back down.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Fig 10.x — Energy transformation: a swinging pendulum
 * KE and PE trade off while the total stays constant.
 * ------------------------------------------------------------------ */
function PendulumFigure() {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [amplitude, setAmplitude] = useState(0.7); // max angle in radians (~40 deg)

  const bobRef = useRef<SVGCircleElement | null>(null);
  const stringRef = useRef<SVGLineElement | null>(null);
  const keBarRef = useRef<SVGRectElement | null>(null);
  const peBarRef = useRef<SVGRectElement | null>(null);
  const keTxtRef = useRef<SVGTextElement | null>(null);
  const peTxtRef = useRef<SVGTextElement | null>(null);

  const ampRef = useRef(amplitude);

  // geometry
  const pivotX = 220;
  const pivotY = 40;
  const armLen = 130;
  const barMaxH = 90;
  const barBaseY = 200;

  useEffect(() => {
    ampRef.current = amplitude;
  }, [amplitude]);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    let last = performance.now();
    const omega = 1.8; // angular frequency of the swing

    const render = (angle: number) => {
      const bx = pivotX + armLen * Math.sin(angle);
      const by = pivotY + armLen * Math.cos(angle);
      if (stringRef.current) {
        stringRef.current.setAttribute('x2', String(bx));
        stringRef.current.setAttribute('y2', String(by));
      }
      if (bobRef.current) {
        bobRef.current.setAttribute('cx', String(bx));
        bobRef.current.setAttribute('cy', String(by));
      }
      // total energy ∝ (1 - cos(amp)). PE ∝ (1 - cos(angle)); KE = total - PE.
      const amp = ampRef.current;
      const total = 1 - Math.cos(amp) || 1e-6;
      const peFrac = clamp((1 - Math.cos(angle)) / total, 0, 1);
      const keFrac = 1 - peFrac;
      if (peBarRef.current) {
        peBarRef.current.setAttribute('height', String(peFrac * barMaxH));
        peBarRef.current.setAttribute('y', String(barBaseY - peFrac * barMaxH));
      }
      if (keBarRef.current) {
        keBarRef.current.setAttribute('height', String(keFrac * barMaxH));
        keBarRef.current.setAttribute('y', String(barBaseY - keFrac * barMaxH));
      }
      if (keTxtRef.current) keTxtRef.current.textContent = `KE ${Math.round(keFrac * 100)}%`;
      if (peTxtRef.current) peTxtRef.current.textContent = `PE ${Math.round(peFrac * 100)}%`;
    };

    if (!playing) {
      render(ampRef.current); // show released-at-amplitude rest pose
      return;
    }

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      t += dt;
      const angle = ampRef.current * Math.cos(omega * t);
      render(angle);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 10.x · based on NCERT</p>
      <h3 className="n9-fig-title">Energy transformation — a pendulum</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 440 220" role="img" aria-label="A swinging pendulum with kinetic and potential energy bars">
          {/* pivot */}
          <rect x="180" y="30" width="80" height="8" rx="3" fill="var(--muted)" />
          <line ref={stringRef} x1={pivotX} y1={pivotY} x2={pivotX} y2={pivotY + armLen} stroke="var(--muted)" strokeWidth="2" />
          <circle ref={bobRef} cx={pivotX} cy={pivotY + armLen} r="16" fill="var(--green)" />

          {/* energy bars */}
          <rect x="40" y={barBaseY - barMaxH} width="22" height={barMaxH} rx="4" fill="rgba(255,255,255,0.08)" />
          <rect ref={keBarRef} x="40" y={barBaseY} width="22" height={0} rx="4" fill="var(--hot)" />
          <text ref={keTxtRef} x="51" y="214" fill="var(--hot)" fontSize="11" fontWeight="700" textAnchor="middle">KE</text>

          <rect x="78" y={barBaseY - barMaxH} width="22" height={barMaxH} rx="4" fill="rgba(255,255,255,0.08)" />
          <rect ref={peBarRef} x="78" y={barBaseY} width="22" height={0} rx="4" fill="var(--cold)" />
          <text ref={peTxtRef} x="89" y="214" fill="var(--cold)" fontSize="11" fontWeight="700" textAnchor="middle">PE</text>

          {/* total */}
          <text x="370" y="206" fill="var(--green)" fontSize="12" fontWeight="700" textAnchor="middle">KE + PE = const</text>
        </svg>
      </div>

      <div className="n9-controls">
        <button type="button" className="n9-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '❙❙ Pause' : '► Play'}
        </button>
        <div className="n9-field">
          <label>Release angle <b>{Math.round((amplitude * 180) / Math.PI)}&deg;</b></label>
          <input type="range" min={0.1} max={1.2} step={0.05} value={amplitude} onChange={(e) => setAmplitude(Number(e.target.value))} />
        </div>
      </div>

      <div className="n9-readout">
        <span>At the top: all <b style={{ color: 'var(--cold)' }}>PE</b></span>
        <span>At the bottom: all <b style={{ color: 'var(--hot)' }}>KE</b></span>
        <span>Total stays <b style={{ color: 'var(--green)' }}>constant</b></span>
      </div>
      <p className="n9-fig-note">
        As the bob swings, kinetic and potential energy continuously convert into each other, yet their sum — the
        total mechanical energy — stays constant. This is the law of conservation of energy.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Fig 10.x — Power: the same work done quickly vs slowly
 * ------------------------------------------------------------------ */
function PowerFigure() {
  const [time, setTime] = useState(5); // s
  const work = 225; // J — the porter example (Example 10.2)
  const power = work / time;
  const maxPower = work / 0.5;
  const fill = clamp(power / maxPower, 0, 1);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 10.x · based on NCERT</p>
      <h3 className="n9-fig-title">Power — work done quickly vs slowly</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 440 220" role="img" aria-label="A fixed amount of work done over an adjustable time, showing power">
          {/* worker lifting fixed work */}
          <line x1="40" y1="180" x2="420" y2="180" stroke="var(--line)" strokeWidth="2" />
          <rect x="70" y="120" width="50" height="50" rx="5" fill="var(--muted)" />
          <text x="95" y="150" fill="#fff" fontSize="11" fontWeight="700" textAnchor="middle">W</text>
          <text x="95" y="200" fill="var(--muted)" fontSize="12" textAnchor="middle">W = {work} J</text>

          {/* time bar (longer = slower) */}
          <text x="200" y="60" fill="var(--muted)" fontSize="12">time t = {time.toFixed(1)} s</text>
          <rect x="200" y="68" width="200" height="12" rx="6" fill="rgba(255,255,255,0.08)" />
          <rect x="200" y="68" width={(time / 20) * 200} height="12" rx="6" fill="var(--muted)" />

          {/* power gauge */}
          <text x="200" y="120" fill="var(--green)" fontSize="12">power P = W / t</text>
          <rect x="200" y="128" width="200" height="16" rx="8" fill="rgba(255,255,255,0.08)" />
          <rect x="200" y="128" width={fill * 200} height="16" rx="8" fill="var(--green)" />
          <text x="300" y="170" fill="var(--green)" fontSize="14" fontWeight="700" textAnchor="middle">{power.toFixed(0)} W</text>
        </svg>
      </div>

      <div className="n9-controls">
        <div className="n9-field">
          <label>Time taken <b>{time.toFixed(1)} s</b></label>
          <input type="range" min={0.5} max={20} step={0.5} value={time} onChange={(e) => setTime(Number(e.target.value))} />
        </div>
      </div>

      <div className="n9-readout">
        <span>P = W / t = <b>{power.toFixed(1)} W</b></span>
        <span>1 W = 1 J/s</span>
      </div>
      <p className="n9-fig-note">
        Power is the rate of doing work, P = W/t. The same amount of work done in less time means greater power —
        doing 225 J of work in 1 s needs far more power than spreading it over 20 s.
      </p>
    </div>
  );
}

export default function WorkEnergy() {
  return (
    <section id="work-energy" className="n9-chapter">
      <div className="n9-chapter-head">
        <span className="n9-kicker">Chapter 10 &middot; NCERT Class 9 Physics</span>
        <h2>Work and Energy</h2>
        <p>
          In science, work is done only when a force moves an object through a distance. An object that can do work
          possesses energy — and energy is never lost, only transformed from one form to another.
        </p>
      </div>
      <div className="n9-grid">
        <WorkFigure />
        <KineticFigure />
        <PotentialFigure />
        <PendulumFigure />
        <PowerFigure />
      </div>
    </section>
  );
}
