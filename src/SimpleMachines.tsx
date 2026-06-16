import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './SimpleMachines.css'

/* ------------------------------------------------------------------ *
 * Simple Machines — six animated, interactive SVG visualizations.
 *
 * Educational content is standard physics (definitions, the six
 * classical simple machines, and their mechanical-advantage relations).
 * Each machine has its own requestAnimationFrame-driven SVG and at
 * least one slider and/or a play/pause control. prefers-reduced-motion
 * is respected: autoplay is off when reduce is requested, and a CSS
 * media query disables transitions.
 * ------------------------------------------------------------------ */

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/* A small rAF loop. `tick` receives elapsed seconds since start.
 * Runs only while `playing` is true; always cancels on cleanup. */
function useRaf(playing: boolean, tick: (t: number) => void) {
  const tickRef = useRef(tick)
  useEffect(() => {
    tickRef.current = tick
  })

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let start = 0
    const loop = (now: number) => {
      if (!start) start = now
      tickRef.current((now - start) / 1000)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing])
}

/* ---- shared little UI pieces ---- */

function PlayButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="sm-play"
      data-playing={playing}
      onClick={onToggle}
      aria-pressed={playing}
    >
      <span className="sm-play__dot" aria-hidden="true" />
      {playing ? 'Pause' : 'Play'}
    </button>
  )
}

type SliderProps = {
  id: string
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}

function Slider({ id, label, value, display, min, max, step, onChange }: SliderProps) {
  return (
    <div className="sm-control">
      <label className="sm-control__label" htmlFor={id}>
        <span>{label}</span>
        <b>{display}</b>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

type ReadoutProps = { label: string; value: string; tone?: 'hot' | 'cold' | 'green' }
function Readout({ label, value, tone }: ReadoutProps) {
  return (
    <div className="sm-readout">
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
    </div>
  )
}

type CardProps = {
  num: number
  title: string
  tag: string
  viz: ReactNode
  readouts: ReadoutProps[]
  formula: string
  formulaNote: string
  examples: string[]
  children: ReactNode
}

function MachineCard({ num, title, tag, viz, readouts, formula, formulaNote, examples, children }: CardProps) {
  return (
    <section className="sm-card">
      <div className="sm-card__head">
        <span className="sm-card__num">0{num}</span>
        <h2>{title}</h2>
      </div>
      <p className="sm-card__tag">{tag}</p>
      <div className="sm-viz">{viz}</div>
      <div className="sm-readouts">
        {readouts.map((r) => (
          <Readout key={r.label} {...r} />
        ))}
      </div>
      {children}
      <div className="sm-formula">
        <code>{formula}</code>
        <small>{formulaNote}</small>
      </div>
      <div className="sm-examples">
        <h3>Everyday examples</h3>
        <ul>
          {examples.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const COL = {
  hot: '#ff8a4c',
  cold: '#5fd0ee',
  green: '#7fe0a6',
  muted: '#8b93a7',
  red: '#ff6a58',
}

/* ================================================================== *
 * 1. LEVER
 * ================================================================== */
function LeverViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [effortArm, setEffortArm] = useState(160) // px from fulcrum
  const loadArm = 90 // fixed
  const ma = effortArm / loadArm

  const beamRef = useRef<SVGGElement>(null)
  const effortRef = useRef<SVGGElement>(null)

  useRaf(playing, (t) => {
    // gentle balancing oscillation that settles toward level as MA rises
    const amp = 7 / Math.max(1, ma)
    const ang = Math.sin(t * 1.6) * amp
    if (beamRef.current) beamRef.current.setAttribute('transform', `rotate(${ang} 240 110)`)
    if (effortRef.current) {
      // effort hand bobs in sync (pressing down on the long arm)
      const dy = Math.sin(t * 1.6) * 6
      effortRef.current.setAttribute('transform', `translate(0 ${dy})`)
    }
  })

  const ex = 240 + effortArm
  const lx = 240 - loadArm

  return (
    <>
      <svg viewBox="0 0 480 200" role="img" aria-label="Lever balancing a load on an effort arm">
        {/* ground */}
        <line x1="20" y1="178" x2="460" y2="178" stroke={COL.muted} strokeWidth="2" />
        {/* fulcrum triangle */}
        <path d="M240 178 L222 178 L240 118 L258 178 Z" fill={COL.muted} opacity="0.55" />
        <g ref={beamRef}>
          {/* beam */}
          <rect x="60" y="104" width="360" height="12" rx="6" fill={COL.hot} />
          {/* load (crate) on short arm */}
          <g>
            <rect x={lx - 26} y="58" width="52" height="46" rx="4" fill="none" stroke={COL.green} strokeWidth="3" />
            <line x1={lx - 26} y1="70" x2={lx + 26} y2="70" stroke={COL.green} strokeWidth="2" opacity="0.6" />
            <line x1={lx} y1="58" x2={lx} y2="104" stroke={COL.green} strokeWidth="2" opacity="0.4" />
          </g>
          {/* effort: downward arrow + hand band on long arm */}
          <g ref={effortRef}>
            <line x1={ex} y1="48" x2={ex} y2="96" stroke={COL.cold} strokeWidth="4" />
            <path d={`M${ex - 8} 86 L${ex} 100 L${ex + 8} 86 Z`} fill={COL.cold} />
            <circle cx={ex} cy="42" r="9" fill="none" stroke={COL.cold} strokeWidth="3" />
          </g>
          {/* arm braces */}
          <circle cx="240" cy="110" r="6" fill={COL.muted} />
        </g>
        {/* labels */}
        <text x={lx} y="190" fill={COL.green} fontSize="11" textAnchor="middle">load arm</text>
        <text x={ex} y="190" fill={COL.cold} fontSize="11" textAnchor="middle">effort arm</text>
      </svg>
      <div className="sm-controls">
        <Slider
          id="lever-arm"
          label="Effort-arm length"
          value={effortArm}
          display={`${effortArm} px`}
          min={90}
          max={210}
          step={1}
          onChange={setEffortArm}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma.toFixed(2)}×`} tone="hot" />
        <Readout label="Effort needed" value={`${(100 / ma).toFixed(0)} % of load`} tone="cold" />
      </div>
    </>
  )
}

/* ================================================================== *
 * 2. WHEEL AND AXLE
 * ================================================================== */
function WheelAxleViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [ratio, setRatio] = useState(4) // wheel : axle radius

  const wheelR = 70
  const axleR = wheelR / ratio
  const ma = ratio

  const spinRef = useRef<SVGGElement>(null)
  const loadRef = useRef<SVGGElement>(null)
  const angle = useRef(0)
  const lift = useRef(0)

  useRaf(playing, () => {
    angle.current = (angle.current + 1.4) % 360
    if (spinRef.current) spinRef.current.setAttribute('transform', `rotate(${angle.current} 150 100)`)
    // load rises as axle winds rope; loop within range
    lift.current = (lift.current + 0.4) % 60
    if (loadRef.current) loadRef.current.setAttribute('transform', `translate(0 ${-lift.current})`)
  })

  // spokes
  const spokes = [0, 45, 90, 135].map((a) => {
    const rad = (a * Math.PI) / 180
    return (
      <line
        key={a}
        x1={150 + Math.cos(rad) * (wheelR - 6)}
        y1={100 + Math.sin(rad) * (wheelR - 6)}
        x2={150 - Math.cos(rad) * (wheelR - 6)}
        y2={100 - Math.sin(rad) * (wheelR - 6)}
        stroke={COL.muted}
        strokeWidth="3"
      />
    )
  })

  return (
    <>
      <svg viewBox="0 0 480 200" role="img" aria-label="A large wheel turning a small axle to lift a load">
        {/* support post */}
        <rect x="146" y="100" width="8" height="86" fill={COL.muted} opacity="0.4" />
        <g ref={spinRef}>
          {/* big wheel */}
          <circle cx="150" cy="100" r={wheelR} fill="none" stroke={COL.hot} strokeWidth="6" />
          <circle cx="150" cy="100" r={wheelR - 10} fill="none" stroke={COL.hot} strokeWidth="2" opacity="0.4" />
          {spokes}
          {/* small axle */}
          <circle cx="150" cy="100" r={axleR} fill="none" stroke={COL.cold} strokeWidth="4" />
          {/* handle peg on wheel rim */}
          <circle cx={150 + wheelR} cy="100" r="7" fill={COL.cold} />
        </g>
        {/* rope from axle down to load */}
        <line x1={150 + axleR} y1="100" x2={150 + axleR} y2="170" stroke={COL.green} strokeWidth="2" />
        <g ref={loadRef}>
          <rect x={150 + axleR - 18} y="170" width="36" height="22" rx="3" fill="none" stroke={COL.green} strokeWidth="3" />
        </g>
        {/* effort arrow tangent to wheel */}
        <line x1={150 + wheelR + 26} y1="80" x2={150 + wheelR + 26} y2="120" stroke={COL.cold} strokeWidth="3" />
        <path d={`M${150 + wheelR + 18} 110 L${150 + wheelR + 26} 124 L${150 + wheelR + 34} 110 Z`} fill={COL.cold} />
        <text x={150 + wheelR + 26} y="70" fill={COL.cold} fontSize="11" textAnchor="middle">effort</text>
        <text x="320" y="100" fill={COL.muted} fontSize="12">R / r = {ratio}</text>
      </svg>
      <div className="sm-controls">
        <Slider
          id="wa-ratio"
          label="Wheel : axle radius"
          value={ratio}
          display={`${ratio} : 1`}
          min={2}
          max={8}
          step={1}
          onChange={setRatio}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma}×`} tone="hot" />
        <Readout label="Effort needed" value={`${(100 / ma).toFixed(0)} % of load`} tone="cold" />
      </div>
    </>
  )
}

/* ================================================================== *
 * 3. PULLEY  (block-and-tackle: N supporting segments)
 * ================================================================== */
function PulleyViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [segments, setSegments] = useState(2) // supporting rope segments = MA
  const ma = segments

  const loadRef = useRef<SVGGElement>(null)
  const pullRef = useRef<SVGGElement>(null)
  const phase = useRef(0)

  useRaf(playing, (t) => {
    phase.current = (Math.sin(t * 1.2) + 1) / 2 // 0..1
    const rise = phase.current * 36
    if (loadRef.current) loadRef.current.setAttribute('transform', `translate(0 ${-rise})`)
    // free end is pulled down N× as far as the load rises
    if (pullRef.current) pullRef.current.setAttribute('transform', `translate(0 ${rise * ma})`)
  })

  // draw N rope segments between a top fixed block and a bottom movable block
  const topY = 50
  const movY = 120
  const cx = 200
  const spread = 14
  const ropes: ReactNode[] = []
  for (let i = 0; i < segments; i++) {
    const x = cx - ((segments - 1) * spread) / 2 + i * spread
    ropes.push(
      <line key={i} x1={x} y1={topY + 12} x2={x} y2={movY - 12} stroke={COL.green} strokeWidth="2.5" />,
    )
  }

  return (
    <>
      <svg viewBox="0 0 480 220" role="img" aria-label="Block and tackle pulley lifting a load">
        {/* ceiling */}
        <line x1="60" y1="38" x2="340" y2="38" stroke={COL.muted} strokeWidth="3" />
        <rect x="170" y="38" width="60" height="6" fill={COL.muted} opacity="0.5" />
        {/* top fixed block (sheaves) */}
        <g>
          {Array.from({ length: Math.ceil(segments / 2) }).map((_, i) => (
            <circle key={i} cx={cx - 8 + i * 16} cy={topY} r="11" fill="none" stroke={COL.hot} strokeWidth="4" />
          ))}
          <rect x={cx - 26} y={topY - 16} width="52" height="32" rx="8" fill="none" stroke={COL.muted} strokeWidth="2" />
        </g>
        {/* rope segments */}
        {ropes}
        {/* movable block + load */}
        <g ref={loadRef}>
          {Array.from({ length: Math.floor(segments / 2) }).map((_, i) => (
            <circle key={i} cx={cx - 8 + i * 16} cy={movY} r="10" fill="none" stroke={COL.cold} strokeWidth="4" />
          ))}
          <rect x={cx - 24} y={movY - 14} width="48" height="28" rx="8" fill="none" stroke={COL.muted} strokeWidth="2" />
          <line x1={cx} y1={movY + 14} x2={cx} y2={movY + 30} stroke={COL.muted} strokeWidth="2" />
          <rect x={cx - 26} y={movY + 30} width="52" height="40" rx="4" fill="none" stroke={COL.green} strokeWidth="3" />
          <text x={cx} y={movY + 55} fill={COL.green} fontSize="12" textAnchor="middle">load</text>
        </g>
        {/* free end being pulled */}
        <g ref={pullRef}>
          <line
            x1={cx + ((segments - 1) * spread) / 2}
            y1={topY + 12}
            x2={cx + ((segments - 1) * spread) / 2 + 90}
            y2={topY + 12}
            stroke={COL.green}
            strokeWidth="2.5"
          />
          <line
            x1={cx + ((segments - 1) * spread) / 2 + 90}
            y1={topY + 12}
            x2={cx + ((segments - 1) * spread) / 2 + 90}
            y2={topY + 60}
            stroke={COL.green}
            strokeWidth="2.5"
          />
          <path
            d={`M${cx + ((segments - 1) * spread) / 2 + 82} ${topY + 50} L${cx + ((segments - 1) * spread) / 2 + 90} ${topY + 64} L${cx + ((segments - 1) * spread) / 2 + 98} ${topY + 50} Z`}
            fill={COL.cold}
          />
          <text x={cx + ((segments - 1) * spread) / 2 + 90} y={topY + 80} fill={COL.cold} fontSize="11" textAnchor="middle">
            effort
          </text>
        </g>
      </svg>
      <div className="sm-controls">
        <Slider
          id="pulley-seg"
          label="Supporting rope segments"
          value={segments}
          display={`${segments}`}
          min={1}
          max={5}
          step={1}
          onChange={setSegments}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma}×`} tone="hot" />
        <Readout label="Rope pulled per 1 m lift" value={`${ma} m`} tone="cold" />
      </div>
    </>
  )
}

/* ================================================================== *
 * 4. INCLINED PLANE
 * ================================================================== */
function InclineViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [angleDeg, setAngleDeg] = useState(25)

  const baseX = 60
  const baseY = 170
  const ramplen = 320 // px hypotenuse
  const rad = (angleDeg * Math.PI) / 180
  const topX = baseX + ramplen * Math.cos(rad)
  const topY = baseY - ramplen * Math.sin(rad)
  const heightPx = baseY - topY
  const ma = ramplen / Math.max(1, heightPx) // length / height

  const crateRef = useRef<SVGGElement>(null)
  const prog = useRef(0)

  useRaf(playing, (t) => {
    prog.current = (Math.sin(t * 0.9) + 1) / 2 // 0..1 up and down
    const x = baseX + (topX - baseX) * prog.current
    const y = baseY + (topY - baseY) * prog.current
    if (crateRef.current) crateRef.current.setAttribute('transform', `translate(${x - baseX} ${y - baseY}) rotate(${-angleDeg} ${baseX} ${baseY})`)
  })

  return (
    <>
      <svg viewBox="0 0 480 200" role="img" aria-label="A crate pushed up an inclined plane">
        <line x1="20" y1={baseY} x2="460" y2={baseY} stroke={COL.muted} strokeWidth="2" />
        {/* ramp solid */}
        <path d={`M${baseX} ${baseY} L${topX} ${topY} L${topX} ${baseY} Z`} fill={COL.muted} opacity="0.12" />
        <line x1={baseX} y1={baseY} x2={topX} y2={topY} stroke={COL.hot} strokeWidth="4" />
        <line x1={topX} y1={topY} x2={topX} y2={baseY} stroke={COL.green} strokeWidth="2" strokeDasharray="5 5" />
        {/* crate riding the ramp (rotated into the slope) */}
        <g ref={crateRef}>
          <rect x={baseX + 6} y={baseY - 40} width="40" height="34" rx="3" fill="none" stroke={COL.cold} strokeWidth="3" />
          <line x1={baseX + 6} y1={baseY - 28} x2={baseX + 46} y2={baseY - 28} stroke={COL.cold} strokeWidth="1.5" opacity="0.6" />
          {/* effort arrow along slope */}
          <line x1={baseX - 16} y1={baseY - 23} x2={baseX + 4} y2={baseY - 23} stroke={COL.cold} strokeWidth="3" />
          <path d={`M${baseX - 6} ${baseY - 30} L${baseX + 8} ${baseY - 23} L${baseX - 6} ${baseY - 16} Z`} fill={COL.cold} />
        </g>
        <text x={(baseX + topX) / 2} y={(baseY + topY) / 2 - 8} fill={COL.hot} fontSize="11">length</text>
        <text x={topX + 8} y={(topY + baseY) / 2} fill={COL.green} fontSize="11">height</text>
        <text x={baseX + 30} y={baseY + 16} fill={COL.muted} fontSize="11">{angleDeg}°</text>
      </svg>
      <div className="sm-controls">
        <Slider
          id="incline-angle"
          label="Ramp angle"
          value={angleDeg}
          display={`${angleDeg}°`}
          min={10}
          max={45}
          step={1}
          onChange={setAngleDeg}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma.toFixed(2)}×`} tone="hot" />
        <Readout label="Effort vs weight" value={`${(Math.sin(rad) * 100).toFixed(0)} %`} tone="cold" />
      </div>
    </>
  )
}

/* ================================================================== *
 * 5. WEDGE
 * ================================================================== */
function WedgeViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [angleDeg, setAngleDeg] = useState(12) // wedge half-angle
  const length = 120 // wedge length px
  const halfTip = length * Math.tan((angleDeg * Math.PI) / 180)
  const width = halfTip * 2
  const ma = length / Math.max(1, width) // length / thickness

  const wedgeRef = useRef<SVGGElement>(null)
  const leftRef = useRef<SVGGElement>(null)
  const rightRef = useRef<SVGGElement>(null)
  const drive = useRef(0)

  useRaf(playing, (t) => {
    drive.current = (Math.sin(t * 1.1) + 1) / 2 // 0..1 driving in
    const dx = drive.current * 70
    if (wedgeRef.current) wedgeRef.current.setAttribute('transform', `translate(0 ${dx})`)
    // log splits apart proportional to drive and to wedge width (thicker wedge => more push)
    const split = drive.current * (width * 0.5 + 4)
    if (leftRef.current) leftRef.current.setAttribute('transform', `translate(${-split} 0)`)
    if (rightRef.current) rightRef.current.setAttribute('transform', `translate(${split} 0)`)
  })

  const cx = 240
  return (
    <>
      <svg viewBox="0 0 480 220" role="img" aria-label="A wedge driven into a log, splitting it apart">
        {/* the two log halves */}
        <g ref={leftRef}>
          <path d={`M${cx - 70} 120 Q ${cx - 95} 165 ${cx - 70} 210 L${cx - 4} 210 L${cx - 4} 120 Z`} fill="none" stroke={COL.green} strokeWidth="3" />
          <line x1={cx - 50} y1="140" x2={cx - 50} y2="200" stroke={COL.green} strokeWidth="1.5" opacity="0.4" />
        </g>
        <g ref={rightRef}>
          <path d={`M${cx + 70} 120 Q ${cx + 95} 165 ${cx + 70} 210 L${cx + 4} 210 L${cx + 4} 120 Z`} fill="none" stroke={COL.green} strokeWidth="3" />
          <line x1={cx + 50} y1="140" x2={cx + 50} y2="200" stroke={COL.green} strokeWidth="1.5" opacity="0.4" />
        </g>
        {/* the wedge (triangle) starting above, driven down */}
        <g ref={wedgeRef}>
          <path
            d={`M${cx - halfTip} 40 L${cx + halfTip} 40 L${cx} ${40 + length} Z`}
            fill="none"
            stroke={COL.hot}
            strokeWidth="4"
          />
          {/* hammer-strike arrow on top */}
          <line x1={cx} y1="14" x2={cx} y2="36" stroke={COL.cold} strokeWidth="4" />
          <path d={`M${cx - 8} 28 L${cx} 40 L${cx + 8} 28 Z`} fill={COL.cold} />
        </g>
        <text x={cx + halfTip + 10} y="44" fill={COL.hot} fontSize="11">thin = strong</text>
        <text x={cx} y="206" fill={COL.muted} fontSize="11" textAnchor="middle">{(angleDeg * 2).toFixed(0)}°</text>
      </svg>
      <div className="sm-controls">
        <Slider
          id="wedge-angle"
          label="Wedge angle"
          value={angleDeg}
          display={`${(angleDeg * 2).toFixed(0)}°`}
          min={4}
          max={30}
          step={1}
          onChange={setAngleDeg}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma.toFixed(2)}×`} tone="hot" />
        <Readout label="Splitting force" value={`${ma.toFixed(1)}× drive`} tone="cold" />
      </div>
    </>
  )
}

/* ================================================================== *
 * 6. SCREW
 * ================================================================== */
function ScrewViz() {
  const reduce = prefersReducedMotion()
  const [playing, setPlaying] = useState(!reduce)
  const [pitch, setPitch] = useState(16) // thread spacing px
  const advancePerTurn = pitch
  const ma = (2 * Math.PI * 40) / Math.max(1, pitch) // circumference / pitch (lever radius 40)

  const screwRef = useRef<SVGGElement>(null)
  const turns = useRef(0)
  const [advance, setAdvance] = useState(0)

  useRaf(playing, () => {
    turns.current += 0.012 // turns per frame
    const depth = (turns.current * pitch) % 70
    if (screwRef.current) screwRef.current.setAttribute('transform', `translate(0 ${depth})`)
    setAdvance(depth)
  })

  // build thread as a stack of slanted lines (inclined plane wrapped on a cylinder)
  const cx = 240
  const shaftW = 30
  const threads: ReactNode[] = []
  const top = 36
  const bottom = 150
  for (let y = top; y < bottom; y += pitch) {
    threads.push(
      <path
        key={y}
        d={`M${cx - shaftW} ${y} L${cx + shaftW} ${y - pitch * 0.45}`}
        stroke={COL.hot}
        strokeWidth="2.5"
        fill="none"
      />,
    )
  }

  return (
    <>
      <svg viewBox="0 0 480 220" role="img" aria-label="A screw, an inclined plane wrapped around a cylinder, driving into material">
        {/* material the screw enters */}
        <rect x={cx - 80} y="150" width="160" height="56" rx="4" fill={COL.muted} opacity="0.12" />
        <rect x={cx - 80} y="150" width="160" height="56" rx="4" fill="none" stroke={COL.muted} strokeWidth="2" />
        <g ref={screwRef}>
          {/* head */}
          <rect x={cx - 44} y="14" width="88" height="16" rx="4" fill="none" stroke={COL.cold} strokeWidth="3" />
          <line x1={cx - 18} y1="22" x2={cx + 18} y2="22" stroke={COL.cold} strokeWidth="3" />
          {/* shaft */}
          <line x1={cx - shaftW} y1="30" x2={cx - shaftW} y2="150" stroke={COL.muted} strokeWidth="2" />
          <line x1={cx + shaftW} y1="30" x2={cx + shaftW} y2="150" stroke={COL.muted} strokeWidth="2" />
          {/* tip */}
          <path d={`M${cx - shaftW} 150 L${cx} 174 L${cx + shaftW} 150 Z`} fill="none" stroke={COL.muted} strokeWidth="2" />
          {threads}
        </g>
        {/* rotation arrow */}
        <path d={`M${cx + 60} 22 a 18 18 0 1 1 -6 -13`} fill="none" stroke={COL.green} strokeWidth="3" />
        <path d={`M${cx + 54} 5 L${cx + 56} 18 L${cx + 44} 12 Z`} fill={COL.green} />
        <text x={cx + 86} y="26" fill={COL.green} fontSize="11">turn</text>
      </svg>
      <div className="sm-controls">
        <Slider
          id="screw-pitch"
          label="Thread pitch"
          value={pitch}
          display={`${pitch} px`}
          min={6}
          max={28}
          step={1}
          onChange={setPitch}
        />
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="sm-readouts" style={{ marginTop: 14, marginBottom: 0 }}>
        <Readout label="Mechanical advantage" value={`${ma.toFixed(1)}×`} tone="hot" />
        <Readout label="Advance per turn" value={`${advancePerTurn} px`} tone="cold" />
        <Readout label="Driven depth" value={`${advance.toFixed(0)} px`} tone="green" />
      </div>
    </>
  )
}

/* ================================================================== *
 * PAGE
 * ================================================================== */
export default function SimpleMachines() {
  return (
    <div className="sm-page">
      <header className="sm-header">
        <p className="sm-eyebrow">Mechanics · NCERT Sim Lab</p>
        <h1>Simple Machines</h1>
        <p className="sm-lead">
          A simple machine is a mechanical device that changes the direction or the magnitude of a
          force. With very few — or no — moving parts, it lets us trade distance for force (or force
          for distance) so that a small effort can move a large load. The six classical simple
          machines are the building blocks from which every more complicated (compound) machine is
          assembled.
        </p>
      </header>

      <section className="sm-overview">
        <h2>What is mechanical advantage?</h2>
        <p>
          A simple machine never gives something for nothing. What it gives is leverage:
          its <em>mechanical advantage</em> (MA) is the ratio of the output (load) force to the input
          (effort) force, MA = load / effort. An ideal machine that doubles your force also makes you
          move the effort twice as far — energy in equals energy out. Real machines lose a little to
          friction, so their actual MA is slightly below the ideal value.
        </p>
        <p>
          The six classical simple machines fall into two families: the lever family (lever, wheel
          and axle, pulley) and the inclined-plane family (inclined plane, wedge, screw).
        </p>
        <ul className="sm-six">
          <li>
            <strong>Lever</strong>
            <span>A rigid beam pivoting on a fulcrum.</span>
          </li>
          <li>
            <strong>Wheel &amp; axle</strong>
            <span>A wheel rigidly fixed to a smaller axle.</span>
          </li>
          <li>
            <strong>Pulley</strong>
            <span>A grooved wheel that redirects a rope.</span>
          </li>
          <li>
            <strong>Inclined plane</strong>
            <span>A sloping surface that raises a load.</span>
          </li>
          <li>
            <strong>Wedge</strong>
            <span>Two inclined planes back to back.</span>
          </li>
          <li>
            <strong>Screw</strong>
            <span>An inclined plane wrapped on a cylinder.</span>
          </li>
        </ul>
      </section>

      <MachineCard
        num={1}
        title="Lever"
        tag="Lever family · beam on a fulcrum"
        viz={<LeverViz />}
        readouts={[]}
        formula="MA = effort arm ÷ load arm"
        formulaNote="A lever is a rigid bar that turns about a fixed pivot called the fulcrum. The farther the effort is applied from the fulcrum compared with the load, the greater the force multiplication. Drag the slider to lengthen the effort arm and watch the beam settle closer to balance — more advantage, less effort."
        examples={['Seesaw', 'Crowbar', 'Scissors', 'Bottle opener', 'Wheelbarrow', 'Human forearm']}
      >
        <p>
          Levers are grouped into three classes by where the fulcrum, load and effort sit. In a
          first-class lever (a seesaw or crowbar) the fulcrum is between the two; in a second-class
          lever (a wheelbarrow) the load is in the middle; in a third-class lever (your forearm) the
          effort is in the middle and you trade force for speed and range of motion.
        </p>
      </MachineCard>

      <MachineCard
        num={2}
        title="Wheel and Axle"
        tag="Lever family · rotating pair"
        viz={<WheelAxleViz />}
        readouts={[]}
        formula="MA = wheel radius (R) ÷ axle radius (r)"
        formulaNote="A large wheel is rigidly attached to a smaller axle so they turn together. A small effort applied around the big wheel produces a large force at the axle, winding up a rope to lift the load. The bigger the radius ratio, the greater the advantage."
        examples={['Doorknob', 'Screwdriver', 'Steering wheel', 'Windlass / well', 'Ferris wheel', 'Bicycle gears']}
      >
        <p>
          The wheel and axle is really a rotating lever: the centre of the axle is the fulcrum, and
          the wheel rim and axle surface are the two arms. Because the wheel rotates instead of just
          tipping, the same advantage can be applied turn after turn — which is why it is so good at
          jobs like raising water from a well or steering a car.
        </p>
      </MachineCard>

      <MachineCard
        num={3}
        title="Pulley"
        tag="Lever family · rope and sheave"
        viz={<PulleyViz />}
        readouts={[]}
        formula="MA = number of rope segments supporting the load"
        formulaNote="A single fixed pulley just changes the direction of your pull (MA = 1) — handy but no force saving. A movable pulley, or a block-and-tackle that combines several, shares the load's weight across several rope segments. Each supporting segment adds one unit of advantage, but you must pull that many metres of rope for every metre the load rises."
        examples={['Flagpole', 'Window blinds', 'Crane hoist', 'Sailboat rigging', 'Elevator', 'Gym cable machine']}
      >
        <p>
          A pulley is a wheel with a grooved rim that carries a rope or cable. Fixed pulleys are
          anchored and only redirect force; movable pulleys travel with the load and multiply force.
          Combining fixed and movable sheaves into a block-and-tackle lets a person lift many times
          their own strength.
        </p>
      </MachineCard>

      <MachineCard
        num={4}
        title="Inclined Plane"
        tag="Inclined-plane family · the ramp"
        viz={<InclineViz />}
        readouts={[]}
        formula="MA = ramp length ÷ vertical height"
        formulaNote="A ramp lets you raise a heavy load by pushing it a longer distance with a smaller force instead of lifting it straight up. The gentler the slope, the longer the ramp and the smaller the effort — but the greater the distance you must travel. Lower the angle to see the effort needed drop toward a fraction of the weight."
        examples={['Loading ramp', 'Wheelchair ramp', 'Staircase', 'Mountain switchback road', 'Slide', 'Conveyor incline']}
      >
        <p>
          The inclined plane has no moving parts at all, yet it is one of the most important
          machines ever discovered. By spreading the work of lifting over a longer path, it reduces
          the force needed to a fraction of the load's weight — the force along a frictionless ramp
          is the weight times the sine of the slope angle.
        </p>
      </MachineCard>

      <MachineCard
        num={5}
        title="Wedge"
        tag="Inclined-plane family · moving ramp"
        viz={<WedgeViz />}
        readouts={[]}
        formula="MA = wedge length ÷ wedge thickness"
        formulaNote="A wedge is a moving inclined plane (in fact two, back to back). A force driven into the thick end is converted into a much larger sideways force that pushes the material apart. The longer and thinner the wedge, the greater the force it multiplies — which is why a thin axe splits wood a blunt one cannot."
        examples={['Axe', 'Knife', 'Chisel', 'Nail', 'Doorstop', 'Plough / front teeth']}
      >
        <p>
          Whereas an ordinary inclined plane stays still while a load slides over it, a wedge does
          the opposite: it moves while the material stays put, splitting or separating it. Driving
          the wedge a long way in produces only a small advance sideways, and that trade is exactly
          where the force multiplication comes from.
        </p>
      </MachineCard>

      <MachineCard
        num={6}
        title="Screw"
        tag="Inclined-plane family · wrapped ramp"
        viz={<ScrewViz />}
        readouts={[]}
        formula="MA = 2π × lever radius ÷ pitch"
        formulaNote="A screw is an inclined plane wound around a cylinder; its threads are the ramp. One full turn drives the screw forward by one pitch (the distance between adjacent threads). A fine thread — small pitch — means many turns for a small advance, giving a very large force, which is how a screw jack lifts a car."
        examples={['Wood screw', 'Bottle cap', 'Jar lid', 'Car jack', 'Vice / clamp', "Archimedes' water screw"]}
      >
        <p>
          Imagine cutting a long, thin triangle from paper — an inclined plane — and wrapping it
          around a pencil; the hypotenuse traces out the spiral thread of a screw. Turning the screw
          makes a point on the thread travel the whole long slope, while the screw itself advances
          only the short pitch distance, so a modest twisting effort becomes a huge clamping or
          lifting force.
        </p>
      </MachineCard>

      <section className="sm-faq">
        <h2>Frequently asked questions</h2>
        <details>
          <summary>What are the six simple machines?</summary>
          <p>
            The lever, the wheel and axle, the pulley, the inclined plane, the wedge and the screw.
            Every more complex (compound) machine — such as a bicycle, a can opener or a wheelbarrow
            — is built by combining two or more of these.
          </p>
        </details>
        <details>
          <summary>What type of simple machine is a bottle cap?</summary>
          <p>A bottle cap (or jar lid) is a screw: its threads are an inclined plane wrapped around the neck of the bottle.</p>
        </details>
        <details>
          <summary>What kind of simple machine is a broom?</summary>
          <p>A broom acts as a lever — your upper hand is the fulcrum and your lower hand supplies the effort that sweeps the load.</p>
        </details>
        <details>
          <summary>Which simple machine is a doorknob?</summary>
          <p>A doorknob is a wheel and axle: the large knob is the wheel and the spindle it turns is the axle.</p>
        </details>
        <details>
          <summary>What is a compound machine?</summary>
          <p>
            A compound machine combines two or more simple machines working together. A wheelbarrow,
            for example, pairs a lever with a wheel and axle; a can opener combines a lever, a wheel
            and axle, and a wedge.
          </p>
        </details>
        <details>
          <summary>Do simple machines reduce the total work needed?</summary>
          <p>
            No. Ignoring friction, the work you put in equals the work you get out. A simple machine
            lets you apply a smaller force, but over a correspondingly longer distance — it changes
            how the work is done, not how much.
          </p>
        </details>
      </section>
    </div>
  )
}
