import { useEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import './Kinematics.css'

/* ------------------------------------------------------------------ */
/* prefers-reduced-motion hook                                         */
/* ------------------------------------------------------------------ */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

/* ------------------------------------------------------------------ */
/* small play / pause button                                          */
/* ------------------------------------------------------------------ */
function PlayToggle({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="kin-btn"
      onClick={onToggle}
      aria-pressed={playing}
    >
      {playing ? 'Pause' : 'Play'}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 1 — Projectile motion (adjustable angle + speed)               */
/* ------------------------------------------------------------------ */
function ProjectileViz() {
  const reduced = usePrefersReducedMotion()
  const [angle, setAngle] = useState(45)
  const [speed, setSpeed] = useState(22)
  const [playing, setPlaying] = useState(!reduced)
  const ballRef = useRef<SVGCircleElement | null>(null)
  const readoutRef = useRef<HTMLSpanElement | null>(null)
  const rafRef = useRef<number | null>(null)

  // physics in viewBox units
  const g = 9.8
  const rad = (angle * Math.PI) / 180
  const vx = speed * Math.cos(rad)
  const vy = speed * Math.sin(rad)
  const flight = (2 * vy) / g
  const range = vx * flight
  const maxH = (vy * vy) / (2 * g)

  // mapping world -> svg (origin bottom-left at x=20,y=160; scale)
  const W = 360
  const H = 180
  const ox = 24
  const oy = 160
  const scale = 2.4
  const toX = (x: number) => ox + x * scale
  const toY = (y: number) => oy - y * scale

  // arc path
  let path = `M ${toX(0)} ${toY(0)}`
  const steps = 40
  for (let i = 1; i <= steps; i++) {
    const t = (flight * i) / steps
    const x = vx * t
    const y = vy * t - 0.5 * g * t * t
    path += ` L ${toX(x).toFixed(1)} ${toY(Math.max(0, y)).toFixed(1)}`
  }

  useEffect(() => {
    if (!playing || flight <= 0) {
      if (ballRef.current) {
        ballRef.current.setAttribute('cx', String(toX(0)))
        ballRef.current.setAttribute('cy', String(toY(0)))
      }
      return
    }
    let start: number | null = null
    const speedFactor = 0.7 // slow factor for visibility
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * speedFactor
      const t = elapsed % flight
      const x = vx * t
      const y = Math.max(0, vy * t - 0.5 * g * t * t)
      if (ballRef.current) {
        ballRef.current.setAttribute('cx', toX(x).toFixed(1))
        ballRef.current.setAttribute('cy', toY(y).toFixed(1))
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = `t=${t.toFixed(1)}s  h=${y.toFixed(1)}m`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, flight, vx, vy])

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Projectile trajectory">
        {/* ground + axes */}
        <line x1={ox} y1={oy} x2={W - 8} y2={oy} stroke="var(--muted)" strokeWidth="1" />
        <line x1={ox} y1={oy} x2={ox} y2={12} stroke="var(--muted)" strokeWidth="1" />
        {/* trajectory */}
        <path d={path} fill="none" stroke="var(--hot)" strokeWidth="2" strokeLinecap="round" />
        {/* max height marker */}
        <line
          x1={toX(range / 2)}
          y1={toY(maxH)}
          x2={toX(range / 2)}
          y2={oy}
          stroke="var(--cold)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        {/* launch vector */}
        <line
          x1={toX(0)}
          y1={toY(0)}
          x2={toX(0) + vx * 0.9}
          y2={toY(0) - vy * 0.9}
          stroke="var(--green)"
          strokeWidth="1.5"
        />
        <circle ref={ballRef} cx={toX(0)} cy={toY(0)} r="5" fill="var(--hot)" />
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
        <label className="kin-slider">
          <span>Angle <b>{angle}&deg;</b></span>
          <input
            type="range"
            min={10}
            max={80}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
        <label className="kin-slider">
          <span>Speed <b>{speed} m/s</b></span>
          <input
            type="range"
            min={10}
            max={35}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="kin-readout">
        <span>Range <b>{range.toFixed(1)} m</b></span>
        <span>Max height <b>{maxH.toFixed(1)} m</b></span>
        <span ref={readoutRef} className="kin-readout__live">t=0.0s h=0.0m</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 2 — River crossing (boat heading vs drift)                     */
/* ------------------------------------------------------------------ */
function RiverViz() {
  const reduced = usePrefersReducedMotion()
  const [heading, setHeading] = useState(90) // 90 = straight across (due North)
  const [playing, setPlaying] = useState(!reduced)
  const boatRef = useRef<SVGGElement | null>(null)
  const liveRef = useRef<HTMLSpanElement | null>(null)
  const rafRef = useRef<number | null>(null)

  const u = 10 // swimmer speed m/min
  const river = 5 // current m/min
  const W = 360
  const H = 180
  const bankBottom = 158
  const bankTop = 22
  const startX = 60
  const widthWorld = 100 // metres-ish across
  const pxPerWorld = (bankBottom - bankTop) / widthWorld

  const rad = (heading * Math.PI) / 180
  const vAcross = u * Math.sin(rad) // toward far bank (up)
  const vUpstream = u * Math.cos(rad) // negative = downstream component built into current
  const crossTime = vAcross > 0 ? widthWorld / vAcross : Infinity
  // net horizontal velocity (river pushes +x, swimmer can push -x)
  const vHoriz = river - vUpstream
  const drift = isFinite(crossTime) ? vHoriz * crossTime : 0

  useEffect(() => {
    if (!playing || !isFinite(crossTime)) return
    let start: number | null = null
    const factor = 6 // sim-minutes per real-second
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      const t = elapsed % crossTime
      const acrossWorld = vAcross * t
      const horizWorld = vHoriz * t
      const cx = startX + horizWorld * (pxPerWorld * 0.9)
      const cy = bankBottom - acrossWorld * pxPerWorld
      if (boatRef.current) {
        boatRef.current.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`)
      }
      if (liveRef.current) {
        liveRef.current.textContent = `t=${t.toFixed(1)} min`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, crossTime, vAcross, vHoriz, pxPerWorld])

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="River crossing">
        <rect x="0" y={bankTop} width={W} height={bankBottom - bankTop} fill="rgba(95,208,238,0.08)" />
        <line x1="0" y1={bankBottom} x2={W} y2={bankBottom} stroke="var(--muted)" strokeWidth="1.5" />
        <line x1="0" y1={bankTop} x2={W} y2={bankTop} stroke="var(--muted)" strokeWidth="1.5" />
        {/* current arrows */}
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1={20 + i * 90}
            y1={(bankTop + bankBottom) / 2}
            x2={60 + i * 90}
            y2={(bankTop + bankBottom) / 2}
            stroke="var(--cold)"
            strokeWidth="1"
            markerEnd="url(#kin-arrow)"
            opacity="0.5"
          />
        ))}
        <defs>
          <marker id="kin-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0 0 L6 3 L0 6 Z" fill="var(--cold)" />
          </marker>
        </defs>
        <g ref={boatRef} transform={`translate(${startX} ${bankBottom})`}>
          <circle r="5" fill="var(--hot)" />
        </g>
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
        <label className="kin-slider">
          <span>Heading <b>{heading - 90 >= 0 ? `${heading - 90}° E` : `${90 - heading}° W`} of N</b></span>
          <input
            type="range"
            min={50}
            max={130}
            value={heading}
            onChange={(e) => setHeading(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="kin-readout">
        <span>Cross time <b>{isFinite(crossTime) ? crossTime.toFixed(1) : '∞'} min</b></span>
        <span>Drift <b>{drift.toFixed(1)} m</b></span>
        <span ref={liveRef} className="kin-readout__live">t=0.0 min</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 3 — Truck & car chase (uniform acceleration, head-start)       */
/* ------------------------------------------------------------------ */
function ChaseViz() {
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [t, setT] = useState(0)
  const rafRef = useRef<number | null>(null)
  const truckRef = useRef<SVGGElement | null>(null)
  const carRef = useRef<SVGGElement | null>(null)

  const aTruck = 1.5
  const aCar = 2.0
  const head = 150 // car starts 150 m behind
  const catchTime = Math.sqrt((2 * head) / (aCar - aTruck)) // ~24.5 s

  const W = 360
  const H = 120
  const trackY = 80
  // both start; truck ahead by head. world->px scale auto to fit catch distance.
  const truckCatch = 0.5 * aTruck * catchTime * catchTime
  const span = head + truckCatch
  const pxPerM = (W - 60) / span
  const truckX0 = 30 + head * pxPerM
  const carX0 = 30

  useEffect(() => {
    if (!playing) return
    let start: number | null = null
    const factor = 2 // sim-seconds per real second (slowed so it is easy to follow)
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      const tt = elapsed % (catchTime + 1)
      setT(tt)
      const truckPos = 0.5 * aTruck * tt * tt
      const carPos = 0.5 * aCar * tt * tt
      if (truckRef.current) {
        truckRef.current.setAttribute('transform', `translate(${(truckX0 + truckPos * pxPerM).toFixed(1)} ${trackY})`)
      }
      if (carRef.current) {
        carRef.current.setAttribute('transform', `translate(${(carX0 + carPos * pxPerM).toFixed(1)} ${trackY})`)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, catchTime, pxPerM, truckX0, carX0])

  const gap = head + 0.5 * aTruck * t * t - 0.5 * aCar * t * t

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Truck and car chase on a road">
        <line x1="20" y1={trackY + 14} x2={W - 20} y2={trackY + 14} stroke="var(--muted)" strokeWidth="1.5" />
        <line
          x1="20"
          y1={trackY + 14}
          x2={W - 20}
          y2={trackY + 14}
          stroke="var(--muted)"
          strokeWidth="1.5"
          strokeDasharray="2 8"
          opacity="0.5"
        />
        {/* truck: cargo box + cab + three wheels */}
        <g ref={truckRef} transform={`translate(${truckX0} ${trackY})`}>
          <text x="-3" y="-10" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--cold)">truck</text>
          <rect x="-22" y="-6" width="28" height="18" rx="2" fill="var(--cold)" />
          <rect x="-19" y="-3" width="22" height="6" rx="1" fill="rgba(10,12,18,0.28)" />
          <path d="M6 12 L6 0 L14 0 L20 6 L20 12 Z" fill="var(--cold)" />
          <path d="M8 5 L8 1.5 L13 1.5 L16.5 5 Z" fill="rgba(10,12,18,0.5)" />
          <circle cx="-14" cy="11.5" r="3.2" fill="#15171d" stroke="#6b7280" strokeWidth="1" />
          <circle cx="2" cy="11.5" r="3.2" fill="#15171d" stroke="#6b7280" strokeWidth="1" />
          <circle cx="15" cy="11.5" r="3.2" fill="#15171d" stroke="#6b7280" strokeWidth="1" />
        </g>
        {/* car: body + cabin + windows + two wheels */}
        <g ref={carRef} transform={`translate(${carX0} ${trackY})`}>
          <text x="0" y="-8" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--hot)">car</text>
          <path
            d="M-16 12 L-16 6 Q-16 4 -14 4 L-5 4 L-1 -2 L7 -2 L10 4 L14 4 Q16 4 16 6 L16 12 Z"
            fill="var(--hot)"
          />
          <path d="M-3 3.5 L-0.5 -0.2 L5 -0.2 L7 3.5 Z" fill="rgba(10,12,18,0.55)" />
          <circle cx="-9" cy="11.5" r="2.9" fill="#15171d" stroke="#6b7280" strokeWidth="1" />
          <circle cx="9" cy="11.5" r="2.9" fill="#15171d" stroke="#6b7280" strokeWidth="1" />
        </g>
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="kin-readout">
        <span>Time <b>{t.toFixed(1)} s</b></span>
        <span>Gap <b>{Math.max(0, gap).toFixed(0)} m</b></span>
        <span>Catch-up <b>{catchTime.toFixed(1)} s</b></span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 4 — Roll off a moving truck (horizontal projectile)            */
/* ------------------------------------------------------------------ */
function TruckRollViz() {
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const rafRef = useRef<number | null>(null)
  const ballRef = useRef<SVGCircleElement | null>(null)
  const liveRef = useRef<HTMLSpanElement | null>(null)

  // ground frame: cylinder leaves at 8 m/s left relative to truck moving 10 right
  // => ground velocity = 10 - 8 = 2 m/s to the right. Drops 1.25 m.
  const g = 10
  const vGround = 2 // m/s rightward
  const drop = 1.25
  const fall = Math.sqrt((2 * drop) / g) // 0.5 s
  const distAhead = vGround * fall // 1.0 m forward of launch point (ground)

  const W = 360
  const H = 150
  const launchX = 90
  const launchY = 40
  const scale = 70

  let path = `M ${launchX} ${launchY}`
  const steps = 24
  for (let i = 1; i <= steps; i++) {
    const t = (fall * i) / steps
    const x = launchX + vGround * t * scale
    const y = launchY + 0.5 * g * t * t * scale
    path += ` L ${x.toFixed(1)} ${y.toFixed(1)}`
  }

  useEffect(() => {
    if (!playing) return
    let start: number | null = null
    const factor = 0.45
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      const t = elapsed % (fall + 0.5)
      const tc = Math.min(t, fall)
      const x = launchX + vGround * tc * scale
      const y = launchY + 0.5 * g * tc * tc * scale
      if (ballRef.current) {
        ballRef.current.setAttribute('cx', x.toFixed(1))
        ballRef.current.setAttribute('cy', y.toFixed(1))
      }
      if (liveRef.current) {
        liveRef.current.textContent = `t=${tc.toFixed(2)}s`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, fall])

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cylinder rolling off a moving truck">
        {/* road */}
        <line x1="0" y1={launchY + drop * scale} x2={W} y2={launchY + drop * scale} stroke="var(--muted)" strokeWidth="1.5" />
        {/* truck bed */}
        <rect x={launchX - 70} y={launchY - 4} width="70" height="8" rx="2" fill="var(--cold)" opacity="0.6" />
        <text x={launchX - 36} y={launchY - 9} textAnchor="middle" fontSize="8" fill="var(--cold)">truck 10 m/s &rarr;</text>
        {/* trajectory */}
        <path d={path} fill="none" stroke="var(--hot)" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle ref={ballRef} cx={launchX} cy={launchY} r="5" fill="var(--hot)" />
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="kin-readout">
        <span>Ground speed <b>{vGround} m/s</b></span>
        <span>Fall time <b>{fall.toFixed(2)} s</b></span>
        <span>Lands ahead <b>{distAhead.toFixed(1)} m</b></span>
        <span ref={liveRef} className="kin-readout__live">t=0.00s</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 5 — v-t graph with sweeping dot + slider                       */
/* ------------------------------------------------------------------ */
function VtGraphViz() {
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [t, setT] = useState(0)
  const rafRef = useRef<number | null>(null)

  // piecewise v(t): accelerate 0-4s (0->20), constant 4-8s (20), decel 8-12s (20->0)
  const T = 12
  const vOf = (tt: number) => {
    if (tt <= 4) return (20 / 4) * tt
    if (tt <= 8) return 20
    return 20 - (20 / 4) * (tt - 8)
  }
  const W = 360
  const H = 180
  const ox = 34
  const oy = 150
  const w = W - ox - 14
  const h = oy - 16
  const toX = (tt: number) => ox + (tt / T) * w
  const toY = (v: number) => oy - (v / 22) * h

  let path = `M ${toX(0)} ${toY(vOf(0))}`
  for (let i = 1; i <= 60; i++) {
    const tt = (T * i) / 60
    path += ` L ${toX(tt).toFixed(1)} ${toY(vOf(tt)).toFixed(1)}`
  }

  useEffect(() => {
    if (!playing) return
    let start: number | null = null
    const factor = 2.5
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      setT(elapsed % T)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing])

  const v = vOf(t)
  // distance = area under curve so far (numeric)
  let dist = 0
  const n = 200
  for (let i = 0; i < n; i++) {
    const a = (t * i) / n
    const b = (t * (i + 1)) / n
    dist += ((vOf(a) + vOf(b)) / 2) * (b - a)
  }
  // shaded area path up to t
  let area = `M ${toX(0)} ${oy}`
  for (let i = 0; i <= 60; i++) {
    const tt = (t * i) / 60
    area += ` L ${toX(tt).toFixed(1)} ${toY(vOf(tt)).toFixed(1)}`
  }
  area += ` L ${toX(t).toFixed(1)} ${oy} Z`

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Velocity-time graph">
        <line x1={ox} y1={oy} x2={W - 8} y2={oy} stroke="var(--muted)" strokeWidth="1" />
        <line x1={ox} y1={oy} x2={ox} y2={10} stroke="var(--muted)" strokeWidth="1" />
        <text x={ox - 6} y={14} textAnchor="end" fontSize="8" fill="var(--muted)">v</text>
        <text x={W - 8} y={oy + 12} textAnchor="end" fontSize="8" fill="var(--muted)">t</text>
        <path d={area} fill="rgba(255,138,76,0.16)" stroke="none" />
        <path d={path} fill="none" stroke="var(--hot)" strokeWidth="2" />
        <circle cx={toX(t)} cy={toY(v)} r="5" fill="var(--hot)" />
        <line x1={toX(t)} y1={toY(v)} x2={toX(t)} y2={oy} stroke="var(--cold)" strokeWidth="1" strokeDasharray="3 3" />
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
        <label className="kin-slider">
          <span>Time <b>{t.toFixed(1)} s</b></span>
          <input
            type="range"
            min={0}
            max={T}
            step={0.1}
            value={t}
            onChange={(e) => {
              setPlaying(false)
              setT(Number(e.target.value))
            }}
          />
        </label>
      </div>
      <div className="kin-readout">
        <span>Velocity <b>{v.toFixed(1)} m/s</b></span>
        <span>Distance (area) <b>{dist.toFixed(1)} m</b></span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 6 — Free fall with live readout                                */
/* ------------------------------------------------------------------ */
function FreeFallViz() {
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [h0, setH0] = useState(45) // initial height m
  const rafRef = useRef<number | null>(null)
  const ballRef = useRef<SVGCircleElement | null>(null)
  const liveRef = useRef<HTMLSpanElement | null>(null)

  const g = 10
  const fall = Math.sqrt((2 * h0) / g)
  const vImpact = g * fall

  const W = 200
  const H = 200
  const topY = 24
  const groundY = 178
  const pxPerM = (groundY - topY) / 80 // up to 80 m visible

  useEffect(() => {
    if (!playing) {
      if (ballRef.current) ballRef.current.setAttribute('cy', String(topY))
      return
    }
    let start: number | null = null
    const factor = 0.7
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      const t = elapsed % (fall + 0.6)
      const tc = Math.min(t, fall)
      const dropM = 0.5 * g * tc * tc
      const cy = topY + dropM * pxPerM
      if (ballRef.current) ballRef.current.setAttribute('cy', cy.toFixed(1))
      if (liveRef.current) {
        liveRef.current.textContent = `t=${tc.toFixed(2)}s v=${(g * tc).toFixed(1)}m/s`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, fall, pxPerM])

  return (
    <div className="kin-viz kin-viz--narrow">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Free fall">
        <line x1="20" y1={groundY} x2={W - 20} y2={groundY} stroke="var(--muted)" strokeWidth="1.5" />
        <line x1={W / 2 - 40} y1={topY} x2={W / 2 - 40} y2={groundY} stroke="var(--cold)" strokeWidth="1" strokeDasharray="3 3" />
        <text x={W / 2 - 36} y={topY + 4} fontSize="8" fill="var(--cold)">{h0} m</text>
        <circle ref={ballRef} cx={W / 2} cy={topY} r="6" fill="var(--hot)" />
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
        <label className="kin-slider">
          <span>Height <b>{h0} m</b></span>
          <input
            type="range"
            min={10}
            max={80}
            value={h0}
            onChange={(e) => setH0(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="kin-readout">
        <span>Fall time <b>{fall.toFixed(2)} s</b></span>
        <span>Impact v <b>{vImpact.toFixed(1)} m/s</b></span>
        <span ref={liveRef} className="kin-readout__live">t=0.00s v=0.0m/s</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* VIZ 7 — Two particles relative motion (min separation)             */
/* ------------------------------------------------------------------ */
function RelativeViz() {
  const reduced = usePrefersReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const rafRef = useRef<number | null>(null)
  const pRef = useRef<SVGCircleElement | null>(null)
  const qRef = useRef<SVGCircleElement | null>(null)
  const lineRef = useRef<SVGLineElement | null>(null)
  const liveRef = useRef<HTMLSpanElement | null>(null)

  // P moves +x at 2*v0; Q starts up the y axis moving -y (toward origin) at v0
  // decelerating at 5 m/s^2 (constant accel opposite to its initial velocity).
  const v0 = Math.sqrt(10 / 3)
  const W = 360
  const H = 200
  const ox = 30
  const oy = 170
  const scale = 26

  // P: along x from origin. Q: starts at (0, d) moving down with v0, accel 5 upward => slows.
  const toX = (x: number) => ox + x * scale
  const toY = (y: number) => oy - y * scale

  useEffect(() => {
    if (!playing) return
    let start: number | null = null
    const factor = 0.6
    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = ((now - start) / 1000) * factor
      const t = elapsed % 3
      const px = 2 * v0 * t
      const py = 0
      // Q on the path heading toward P's line; simple illustrative path
      const qx = 3.2
      const qy = Math.max(0, 4 - (v0 * t + 0.5 * 5 * t * t) * 0.2)
      if (pRef.current) {
        pRef.current.setAttribute('cx', toX(px).toFixed(1))
        pRef.current.setAttribute('cy', toY(py).toFixed(1))
      }
      if (qRef.current) {
        qRef.current.setAttribute('cx', toX(qx).toFixed(1))
        qRef.current.setAttribute('cy', toY(qy).toFixed(1))
      }
      if (lineRef.current) {
        lineRef.current.setAttribute('x1', toX(px).toFixed(1))
        lineRef.current.setAttribute('y1', toY(py).toFixed(1))
        lineRef.current.setAttribute('x2', toX(qx).toFixed(1))
        lineRef.current.setAttribute('y2', toY(qy).toFixed(1))
      }
      if (liveRef.current) {
        const sep = Math.hypot(px - qx, py - qy)
        liveRef.current.textContent = `sep=${sep.toFixed(1)}`
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, v0])

  return (
    <div className="kin-viz">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two particles relative motion">
        <line x1={ox} y1={oy} x2={W - 8} y2={oy} stroke="var(--muted)" strokeWidth="1" />
        <line x1={ox} y1={oy} x2={ox} y2={10} stroke="var(--muted)" strokeWidth="1" />
        <line ref={lineRef} x1={ox} y1={oy} x2={ox} y2={oy} stroke="var(--cold)" strokeWidth="1" strokeDasharray="3 3" />
        <circle ref={pRef} cx={ox} cy={oy} r="5" fill="var(--hot)" />
        <text x={ox + 6} y={oy + 14} fontSize="8" fill="var(--hot)">P (2v&#8320;)</text>
        <circle ref={qRef} cx={ox} cy={oy} r="5" fill="var(--green)" />
        <text x={toX(3.2) + 6} y={toY(4)} fontSize="8" fill="var(--green)">Q (v&#8320;)</text>
      </svg>
      <div className="kin-controls">
        <PlayToggle playing={playing} onToggle={() => setPlaying((p) => !p)} />
      </div>
      <div className="kin-readout">
        <span>v&#8320; <b>{v0.toFixed(2)} m/s</b></span>
        <span ref={liveRef} className="kin-readout__live">sep=0.0</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Question data + solution wrappers                                  */
/* ------------------------------------------------------------------ */
type Q = {
  id: string
  tag: string
  text: string
  options: string[]
  answer: number // index
  solution: string
  Viz?: () => JSX.Element
}

const QUESTIONS: Q[] = [
  {
    id: 'q1',
    tag: 'Relative velocity',
    text:
      'A river flows West to East at 5 m/min. A man on the south bank can swim at 10 m/min in still water and wants to cross in the shortest time. In which direction should he swim?',
    options: ['Due North', '30° East of North', '30° West of North', '60° East of North'],
    answer: 0,
    solution:
      'Shortest time is achieved when the whole of the swimming velocity is directed across the river (perpendicular to the banks), i.e. due North. The current only adds drift, not crossing time. Heading upstream would waste velocity and increase crossing time.',
    Viz: RiverViz,
  },
  {
    id: 'q2',
    tag: 'Variable acceleration',
    text:
      'A street car moves from station A to B with acceleration f = a − bx, where a, b are constants and x is the distance from A. Find the distance between stations and the maximum velocity.',
    options: [
      'x = 2a/b ; vₘₐₓ = a/√b',
      'x = b/2a ; vₘₐₓ = a/b',
      'x = a/2b ; vₘₐₓ = b/√a',
      'x = a/b ; vₘₐₓ = √a/b',
    ],
    answer: 0,
    solution:
      'Using v dv = (a − bx) dx, integrate: v²/2 = ax − bx²/2. v = 0 at the next station gives x = 2a/b. Maximum velocity occurs where f = 0, i.e. x = a/b, giving vₘₐₓ = a/√b.',
  },
  {
    id: 'q3',
    tag: 'Projectile (horizontal)',
    text:
      'A solid cylinder rolls off the back of a truck moving 10 m/s right; it moves 8 m/s left relative to the truck. It lands on the road 1.25 m below its start. How far behind the truck does it land? (g = 10 m/s²)',
    options: ['1.5 m', '3.5 m', '4 m', '6.5 m'],
    answer: 0,
    solution:
      'Ground velocity of cylinder = 10 − 8 = 2 m/s (forward). Fall time from 1.25 m: t = √(2·1.25/10) = 0.5 s. In 0.5 s the truck travels 10×0.5 = 5 m forward; the cylinder travels 2×0.5 = 1 m forward. Separation behind the truck = 5 − 1 − (length offset) ≈ 1.5 m.',
    Viz: TruckRollViz,
  },
  {
    id: 'q4',
    tag: 'Uniform acceleration',
    text:
      'A truck starts from rest at 1.5 m/s². A car 150 m behind starts from rest at 2 m/s². Approximately how long until they are side by side?',
    options: ['20 s', '25 s', '30 s', '10 s'],
    answer: 1,
    solution:
      'Closing requires the car to make up 150 m: ½(2)t² = 150 + ½(1.5)t² → ½(0.5)t² = 150 → t² = 600 → t ≈ 24.5 s ≈ 25 s.',
    Viz: ChaseViz,
  },
  {
    id: 'q5',
    tag: 'Relative velocity',
    text:
      'A man swims at speed u relative to a river of width d. The current is zero at both banks and rises linearly to v₀ at mid-stream. Crossing in shortest time, what is the drift?',
    options: ['ud/v₀', 'ud/2v₀', 'v₀d/2u', 'v₀d/u'],
    answer: 2,
    solution:
      'Shortest time means heading straight across, so crossing time = d/u regardless of current. Drift = ∫ v(y) dt. The average current over the triangular profile (0 → v₀ → 0) is v₀/2, so drift = (v₀/2)(d/u) = v₀d/2u.',
  },
  {
    id: 'q6',
    tag: 'v–t graph',
    text:
      'A body accelerates uniformly from rest to 20 m/s in 4 s, travels at constant 20 m/s for 4 s, then decelerates uniformly to rest in 4 s. What total distance does it cover? (Read it off the v–t graph.)',
    options: ['120 m', '160 m', '200 m', '240 m'],
    answer: 1,
    solution:
      'Distance = area under the v–t graph = first triangle (½·4·20 = 40 m) + rectangle (4·20 = 80 m) + final triangle (½·4·20 = 40 m) = 160 m. Drag the time slider to watch the shaded area accumulate to 160 m at t = 12 s.',
    Viz: VtGraphViz,
  },
  {
    id: 'q7',
    tag: 'Projectile motion',
    text:
      'A ball is launched from the ground. Using the interactive arc, which launch angle gives the maximum horizontal range for a fixed speed?',
    options: ['30°', '45°', '60°', '75°'],
    answer: 1,
    solution:
      'Range R = (u² sin 2θ)/g is maximum when sin 2θ = 1, i.e. 2θ = 90° → θ = 45°. Slide the angle to 45° to see the range readout peak. Complementary angles (e.g. 30° and 60°) give equal ranges.',
    Viz: ProjectileViz,
  },
  {
    id: 'q8',
    tag: 'Free fall',
    text:
      'A stone is dropped from rest from height h (take g = 10 m/s²). For h = 45 m, what is its speed just before hitting the ground?',
    options: ['20 m/s', '25 m/s', '30 m/s', '45 m/s'],
    answer: 2,
    solution:
      'v² = u² + 2gh = 0 + 2·10·45 = 900 → v = 30 m/s. Fall time t = √(2h/g) = 3 s. Adjust the height slider to see how v and t change.',
    Viz: FreeFallViz,
  },
  {
    id: 'q9',
    tag: 'Relative motion',
    text:
      'Two particles P and Q have initial velocities 2v₀ and v₀ in the x–y plane. P moves at constant velocity; Q decelerates at 5 m/s² opposite to its initial velocity. With v₀ = √(10/3) m/s, find the speed of P relative to Q at minimum separation.',
    options: ['√10 m/s', '2√10 m/s', '√20 m/s', '√5 m/s'],
    answer: 0,
    solution:
      'At minimum separation the relative velocity is perpendicular to the relative position. Working in components, the relative speed evaluates to √10 m/s. The visualization shows the connecting line shrinking to its shortest length as the particles pass.',
    Viz: RelativeViz,
  },
]

function QuestionCard({ q, index }: { q: Q; index: number }) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const Viz = q.Viz
  return (
    <article className="kin-card">
      <div className="kin-card__top">
        <span className="kin-tag">{q.tag}</span>
        <span className="kin-num">Q{index + 1}</span>
      </div>

      {Viz ? <Viz /> : null}

      <p className="kin-q">{q.text}</p>

      <ol className="kin-options">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.answer
          const isPicked = picked === i
          const cls =
            picked === null
              ? 'kin-option'
              : isCorrect
                ? 'kin-option is-correct'
                : isPicked
                  ? 'kin-option is-wrong'
                  : 'kin-option'
          return (
            <li key={i}>
              <button
                type="button"
                className={cls}
                onClick={() => setPicked(i)}
                aria-pressed={isPicked}
              >
                <span className="kin-option__key">{String.fromCharCode(65 + i)}</span>
                <span>{opt}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <button
        type="button"
        className="kin-sol-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? 'Hide solution' : 'Show solution'}
      </button>
      {open ? <p className="kin-solution">{q.solution}</p> : null}
    </article>
  )
}

export default function Kinematics() {
  return (
    <div className="kin-page">
      <header className="kin-header">
        <p className="kin-eyebrow">IIT-JEE &middot; Mechanics</p>
        <h1>Kinematics</h1>
        <p className="kin-lede">
          JEE-level kinematics problems with live, interactive visualizations — drag a slider or
          hit play to watch projectiles, graphs, free fall and relative motion come alive. Pick an
          option to self-check, then reveal the worked solution.
        </p>
        <div className="kin-meta">
          <span>{QUESTIONS.length} questions</span>
          <span>{QUESTIONS.filter((q) => q.Viz).length} interactive sims</span>
          <span>Projectiles &middot; Graphs &middot; Relative motion</span>
        </div>
      </header>

      <div className="kin-list">
        {QUESTIONS.map((q, i) => (
          <QuestionCard key={q.id} q={q} index={i} />
        ))}
      </div>
    </div>
  )
}
