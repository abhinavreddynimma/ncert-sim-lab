import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ *
 * NCERT Class 9 Physics · Chapter 12 — Sound
 * Five animated, interactive SVG figures built from the real chapter:
 *  1. Longitudinal wave in a slinky (Fig 12.7)
 *  2. Sound waveform — amplitude & frequency (Fig 12.8 / 12.9 / 12.10)
 *  3. Reflection of sound / echo (Fig 12.11, §12.3.1)
 *  4. SONAR ultrasound depth sounding (Fig 12.17, §12.5.1)
 *  5. Vibrating tuning fork emitting wavefronts (Fig 12.1)
 * Uses ONLY the shared classes in ncert9.css + global CSS variables.
 * ------------------------------------------------------------------ */

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

const HOT = 'var(--hot)';
const COLD = 'var(--cold)';
const MUTED = 'var(--muted)';

/* ============================================================= *
 * Fig 12.7 — Longitudinal wave in a slinky
 * ============================================================= */
function LongitudinalWave() {
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState<boolean>(!reduced);
  const [freq, setFreq] = useState<number>(2);
  const dotsRef = useRef<(SVGCircleElement | null)[]>([]);
  const phaseRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);
  const freqRef = useRef<number>(freq);

  useEffect(() => {
    freqRef.current = freq;
  }, [freq]);

  const N = 46;
  const W = 360;
  const spacing = W / (N + 1);
  const amp = 9;

  useEffect(() => {
    if (!playing) return;
    const tick = (t: number) => {
      if (lastRef.current === 0) lastRef.current = t;
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      phaseRef.current += dt * freqRef.current * 1.6;
      const k = freqRef.current * 0.55;
      for (let i = 0; i < N; i++) {
        const dot = dotsRef.current[i];
        if (!dot) continue;
        const x0 = spacing * (i + 1);
        const offset = amp * Math.sin(i * k - phaseRef.current * Math.PI);
        dot.setAttribute('cx', String(x0 + offset));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [playing, spacing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 12.7 · based on NCERT</p>
      <h3 className="n9-fig-title">Longitudinal wave in a slinky</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 120" role="img" aria-label="Particles bunching into compressions and spreading into rarefactions, travelling left to right">
          <text x="14" y="20" fill={HOT} fontSize="11" fontWeight="700">C</text>
          <text x="44" y="20" fill={COLD} fontSize="11" fontWeight="700">R</text>
          <line x1="0" y1="60" x2={W} y2="60" stroke={MUTED} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.4" />
          {Array.from({ length: N }).map((_, i) => (
            <circle
              key={i}
              ref={(el) => { dotsRef.current[i] = el; }}
              cx={spacing * (i + 1)}
              cy="60"
              r="3.4"
              fill={i % 2 === 0 ? HOT : COLD}
            />
          ))}
          <path d="M 12 96 L 70 96" stroke={MUTED} strokeWidth="1" markerEnd="url(#lwArrow)" />
          <defs>
            <marker id="lwArrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill={MUTED} />
            </marker>
          </defs>
          <text x="76" y="100" fill={MUTED} fontSize="9">direction of propagation</text>
        </svg>
      </div>
      <div className="n9-controls">
        <button className="n9-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label htmlFor="lw-freq">Frequency <b>{freq.toFixed(1)} Hz·rel</b></label>
          <input id="lw-freq" type="range" min="0.5" max="5" step="0.1" value={freq} onChange={(e) => setFreq(Number(e.target.value))} />
        </div>
      </div>
      <p className="n9-fig-note">
        Each coil only oscillates back and forth about its rest position parallel to the wave — the
        disturbance travels, not the particles. Crowded coils are <b>compressions (C)</b>, spread-out
        coils are <b>rarefactions (R)</b>.
      </p>
    </div>
  );
}

/* ============================================================= *
 * Fig 12.8 / 12.10 — Sound waveform: amplitude & frequency
 * ============================================================= */
function Waveform() {
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState<boolean>(!reduced);
  const [amplitude, setAmplitude] = useState<number>(28);
  const [frequency, setFrequency] = useState<number>(3);
  const pathRef = useRef<SVGPathElement | null>(null);
  const phaseRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);
  const W = 360;
  const H = 120;
  const midY = H / 2;

  const buildPath = (phase: number, A: number, cycles: number): string => {
    let d = '';
    for (let x = 0; x <= W; x += 3) {
      const y = midY - A * Math.sin((x / W) * cycles * 2 * Math.PI - phase);
      d += (x === 0 ? 'M' : 'L') + x + ' ' + y.toFixed(2) + ' ';
    }
    return d.trim();
  };

  useEffect(() => {
    if (!playing) {
      if (pathRef.current) pathRef.current.setAttribute('d', buildPath(phaseRef.current, amplitude, frequency));
      return;
    }
    const tick = (t: number) => {
      if (lastRef.current === 0) lastRef.current = t;
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      phaseRef.current += dt * 2.2;
      if (pathRef.current) pathRef.current.setAttribute('d', buildPath(phaseRef.current, amplitude, frequency));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, amplitude, frequency]);

  const wavelength = (W / frequency).toFixed(0);
  const initialPath = buildPath(0, amplitude, frequency);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 12.8 · based on NCERT</p>
      <h3 className="n9-fig-title">Sound waveform — pitch &amp; loudness</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 120" role="img" aria-label="A sine wave whose amplitude sets loudness and frequency sets pitch">
          <line x1="0" y1={midY} x2={W} y2={midY} stroke={MUTED} strokeWidth="0.5" strokeDasharray="3 3" opacity="0.5" />
          <line x1="6" y1={midY - amplitude} x2="6" y2={midY + amplitude} stroke={COLD} strokeWidth="1" />
          <text x="10" y={midY - amplitude + 4} fill={COLD} fontSize="9">A</text>
          <path ref={pathRef} d={initialPath} fill="none" stroke={HOT} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="n9-controls">
        <button className="n9-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label htmlFor="wf-amp">Amplitude (loudness) <b>{amplitude}</b></label>
          <input id="wf-amp" type="range" min="6" max="48" step="1" value={amplitude} onChange={(e) => setAmplitude(Number(e.target.value))} />
        </div>
        <div className="n9-field">
          <label htmlFor="wf-freq">Frequency (pitch) <b>{frequency} Hz·rel</b></label>
          <input id="wf-freq" type="range" min="1" max="8" step="0.5" value={frequency} onChange={(e) => setFrequency(Number(e.target.value))} />
        </div>
      </div>
      <div className="n9-readout">
        <span>Wavelength λ ≈ <b>{wavelength} px</b></span>
        <span>Period T = 1/ν ≈ <b>{(1 / frequency).toFixed(2)} s·rel</b></span>
      </div>
      <p className="n9-fig-note">
        Larger <b>amplitude</b> → louder sound; higher <b>frequency</b> → more compressions per second
        → higher pitch. Wavelength λ is the distance between two consecutive compressions.
      </p>
    </div>
  );
}

/* ============================================================= *
 * Fig 12.11 — Reflection of sound / echo
 * ============================================================= */
function Echo() {
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState<boolean>(!reduced);
  const [distance, setDistance] = useState<number>(40);
  const pulseRef = useRef<SVGCircleElement | null>(null);
  const progRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);

  const srcX = 36;
  const wallX = 320;
  const y = 64;

  useEffect(() => {
    if (!playing) return;
    const tick = (t: number) => {
      if (lastRef.current === 0) lastRef.current = t;
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      progRef.current = (progRef.current + dt * 0.5) % 1;
      const span = wallX - srcX;
      // 0..0.5 outbound, 0.5..1 return
      const p = progRef.current;
      const x = p < 0.5 ? srcX + span * (p / 0.5) : wallX - span * ((p - 0.5) / 0.5);
      if (pulseRef.current) {
        pulseRef.current.setAttribute('cx', String(x));
        pulseRef.current.setAttribute('fill', p < 0.5 ? HOT : COLD);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [playing]);

  const v = 344;
  const echoTime = (2 * distance) / v;
  const distinct = distance >= 17.2;

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 12.11 · based on NCERT</p>
      <h3 className="n9-fig-title">Reflection of sound — echo</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 120" role="img" aria-label="A sound pulse travels from a listener to a wall and reflects back">
          {/* listener */}
          <circle cx={srcX} cy={y} r="7" fill="none" stroke={MUTED} strokeWidth="1.5" />
          <circle cx={srcX} cy={y - 12} r="5" fill="none" stroke={MUTED} strokeWidth="1.5" />
          <text x={srcX} y={y + 24} fill={MUTED} fontSize="9" textAnchor="middle">listener</text>
          {/* wall */}
          <rect x={wallX} y="18" width="14" height="92" fill={MUTED} opacity="0.35" />
          <line x1={wallX} y1="18" x2={wallX} y2="110" stroke={MUTED} strokeWidth="2" />
          <text x={wallX + 7} y="14" fill={MUTED} fontSize="9" textAnchor="middle">wall</text>
          {/* path */}
          <line x1={srcX} y1={y} x2={wallX} y2={y} stroke={MUTED} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.4" />
          {/* travelling pulse */}
          <circle ref={pulseRef} cx={srcX} cy={y} r="5" fill={HOT} />
          <text x={(srcX + wallX) / 2} y={y - 18} fill={MUTED} fontSize="9" textAnchor="middle">distance d</text>
        </svg>
      </div>
      <div className="n9-controls">
        <button className="n9-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label htmlFor="echo-d">Distance d <b>{distance} m</b></label>
          <input id="echo-d" type="range" min="5" max="120" step="1" value={distance} onChange={(e) => setDistance(Number(e.target.value))} />
        </div>
      </div>
      <div className="n9-readout">
        <span>Speed v ≈ <b>344 m/s</b></span>
        <span>Echo time t = 2d/v ≈ <b>{echoTime.toFixed(2)} s</b></span>
        <span>{distinct ? <b>distinct echo (≥ 0.1 s)</b> : 'too close — no distinct echo'}</span>
      </div>
      <p className="n9-fig-note">
        The sound travels to the wall and back, a total of 2d. A distinct echo needs t ≥ 0.1 s, so the
        wall must be at least <b>17.2 m</b> away at 344 m/s.
      </p>
    </div>
  );
}

/* ============================================================= *
 * Fig 12.17 — SONAR depth sounding
 * ============================================================= */
function Sonar() {
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState<boolean>(!reduced);
  const [depth, setDepth] = useState<number>(2000);
  const pulseRef = useRef<SVGCircleElement | null>(null);
  const progRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);

  const boatX = 90;
  const surfaceY = 28;
  const bedY = 104;

  useEffect(() => {
    if (!playing) return;
    const tick = (t: number) => {
      if (lastRef.current === 0) lastRef.current = t;
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      progRef.current = (progRef.current + dt * 0.45) % 1;
      const p = progRef.current;
      const span = bedY - surfaceY;
      const yy = p < 0.5 ? surfaceY + span * (p / 0.5) : bedY - span * ((p - 0.5) / 0.5);
      if (pulseRef.current) {
        pulseRef.current.setAttribute('cy', String(yy));
        pulseRef.current.setAttribute('fill', p < 0.5 ? HOT : COLD);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [playing]);

  const v = 1500;
  const time = (2 * depth) / v;
  const computed = (v * time) / 2;

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 12.17 · based on NCERT</p>
      <h3 className="n9-fig-title">SONAR — measuring sea depth</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 360 120" role="img" aria-label="A boat sends an ultrasound pulse to the seabed which reflects back to the detector">
          {/* sky / water */}
          <rect x="0" y={surfaceY} width="360" height={bedY - surfaceY} fill={COLD} opacity="0.08" />
          <line x1="0" y1={surfaceY} x2="360" y2={surfaceY} stroke={COLD} strokeWidth="1" opacity="0.5" />
          {/* boat */}
          <path d={`M ${boatX - 22} ${surfaceY} L ${boatX + 22} ${surfaceY} L ${boatX + 14} ${surfaceY + 10} L ${boatX - 14} ${surfaceY + 10} Z`} fill={MUTED} opacity="0.6" />
          <line x1={boatX} y1={surfaceY - 14} x2={boatX} y2={surfaceY} stroke={MUTED} strokeWidth="1.5" />
          <text x={boatX} y={surfaceY - 18} fill={MUTED} fontSize="9" textAnchor="middle">boat</text>
          {/* seabed */}
          <path d={`M 0 ${bedY} Q 90 ${bedY - 8} 180 ${bedY} T 360 ${bedY} L 360 120 L 0 120 Z`} fill={MUTED} opacity="0.4" />
          <text x="300" y={bedY - 6} fill={MUTED} fontSize="9" textAnchor="middle">seabed</text>
          {/* path + pulse */}
          <line x1={boatX} y1={surfaceY} x2={boatX} y2={bedY} stroke={MUTED} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.5" />
          <circle ref={pulseRef} cx={boatX} cy={surfaceY} r="5" fill={HOT} />
          <text x={boatX + 10} y={(surfaceY + bedY) / 2} fill={MUTED} fontSize="9">depth d</text>
        </svg>
      </div>
      <div className="n9-controls">
        <button className="n9-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        <div className="n9-field">
          <label htmlFor="sonar-d">Depth d <b>{depth} m</b></label>
          <input id="sonar-d" type="range" min="200" max="6000" step="50" value={depth} onChange={(e) => setDepth(Number(e.target.value))} />
        </div>
      </div>
      <div className="n9-readout">
        <span>Speed in water v ≈ <b>1500 m/s</b></span>
        <span>Echo time t = 2d/v ≈ <b>{time.toFixed(2)} s</b></span>
        <span>Computed depth d = v·t/2 ≈ <b>{computed.toFixed(0)} m</b></span>
      </div>
      <p className="n9-fig-note">
        The transmitter sends ultrasound down; the detector senses the pulse reflected off the seabed.
        Knowing the time t and speed v, the depth is d = v·t / 2.
      </p>
    </div>
  );
}

/* ============================================================= *
 * Fig 12.1 — Vibrating tuning fork emitting wavefronts
 * ============================================================= */
function TuningFork() {
  const reduced = usePrefersReducedMotion();
  const [playing, setPlaying] = useState<boolean>(!reduced);
  const leftRef = useRef<SVGPathElement | null>(null);
  const rightRef = useRef<SVGPathElement | null>(null);
  const waveRefs = useRef<(SVGCircleElement | null)[]>([]);
  const tRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lastRef = useRef<number>(0);

  const cx = 96;
  const topY = 24;
  const baseY = 66;
  const tineGap = 11;

  const NW = 4;
  const emitX = 150;
  const emitY = baseY - 18;

  useEffect(() => {
    if (!playing) return;
    const tick = (t: number) => {
      if (lastRef.current === 0) lastRef.current = t;
      const dt = (t - lastRef.current) / 1000;
      lastRef.current = t;
      tRef.current += dt;
      const sway = Math.sin(tRef.current * 22) * 2.4;
      if (leftRef.current) {
        leftRef.current.setAttribute('d', `M ${cx - tineGap} ${baseY} L ${cx - tineGap - sway} ${topY}`);
      }
      if (rightRef.current) {
        rightRef.current.setAttribute('d', `M ${cx + tineGap} ${baseY} L ${cx + tineGap + sway} ${topY}`);
      }
      for (let i = 0; i < NW; i++) {
        const c = waveRefs.current[i];
        if (!c) continue;
        const r = ((tRef.current * 60 + i * (95 / NW)) % 95) + 4;
        c.setAttribute('r', String(r));
        c.setAttribute('opacity', String(Math.max(0, 0.5 - r / 200)));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [playing]);

  return (
    <div className="n9-fig">
      <p className="n9-fig-cap">Fig 12.1 · based on NCERT</p>
      <h3 className="n9-fig-title">Vibrating tuning fork</h3>
      <div className="n9-fig-viz">
        <svg viewBox="0 0 240 120" role="img" aria-label="A tuning fork with vibrating prongs emitting circular sound wavefronts">
          {/* wavefronts */}
          {Array.from({ length: NW }).map((_, i) => (
            <circle
              key={i}
              ref={(el) => { waveRefs.current[i] = el; }}
              cx={emitX}
              cy={emitY}
              r="4"
              fill="none"
              stroke={HOT}
              strokeWidth="1.4"
              opacity="0.4"
            />
          ))}
          {/* fork stem & handle */}
          <line x1={cx} y1={baseY} x2={cx} y2="104" stroke={MUTED} strokeWidth="4" strokeLinecap="round" />
          <line x1={cx - tineGap} y1={baseY} x2={cx + tineGap} y2={baseY} stroke={MUTED} strokeWidth="4" strokeLinecap="round" />
          {/* prongs */}
          <path ref={leftRef} d={`M ${cx - tineGap} ${baseY} L ${cx - tineGap} ${topY}`} stroke={COLD} strokeWidth="4" strokeLinecap="round" fill="none" />
          <path ref={rightRef} d={`M ${cx + tineGap} ${baseY} L ${cx + tineGap} ${topY}`} stroke={COLD} strokeWidth="4" strokeLinecap="round" fill="none" />
          <text x={emitX} y="112" fill={MUTED} fontSize="9" textAnchor="middle">sound spreads outward</text>
        </svg>
      </div>
      <div className="n9-controls">
        <button className="n9-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
      </div>
      <p className="n9-fig-note">
        Struck on a rubber pad, the prongs vibrate to and fro, pushing the air into compressions and
        rarefactions that spread outward as a sound wave.
      </p>
    </div>
  );
}

export default function Sound() {
  return (
    <section id="sound" className="n9-chapter">
      <div className="n9-chapter-head">
        <span className="n9-kicker">Chapter 12 · NCERT Class 9 Physics</span>
        <h2>Sound</h2>
        <p>
          Sound is a form of energy produced by vibrating objects and carried as a longitudinal
          mechanical wave through a medium — compressions and rarefactions travel to our ears while the
          particles only oscillate in place.
        </p>
      </div>
      <div className="n9-grid">
        <LongitudinalWave />
        <Waveform />
        <Echo />
        <Sonar />
        <TuningFork />
      </div>
    </section>
  );
}
