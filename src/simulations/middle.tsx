/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState } from 'react'
import type { SimulationModule, SimulatorProps } from './types'

type Point = {
  x: number
  y: number
}

type Segment = [Point, Point]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const mapRange = (
  value: number,
  inputMin: number,
  inputMax: number,
  outputMin: number,
  outputMax: number,
) => {
  if (inputMax === inputMin) {
    return (outputMin + outputMax) / 2
  }

  return outputMin + ((value - inputMin) / (inputMax - inputMin)) * (outputMax - outputMin)
}

const formatSigned = (value: number, digits = 1) =>
  `${value > 0 ? '+' : ''}${value.toFixed(digits)}`

const projectLineToX = (from: Point, through: Point, targetX: number): Point => {
  const dx = through.x - from.x

  if (Math.abs(dx) < 0.01) {
    return { x: targetX, y: from.y }
  }

  const slope = (through.y - from.y) / dx

  return { x: targetX, y: from.y + slope * (targetX - from.x) }
}

const pointAlongSegments = (segments: Segment[], progress: number): Point => {
  const lengths = segments.map(([start, end]) => Math.hypot(end.x - start.x, end.y - start.y))
  const totalLength = lengths.reduce((total, length) => total + length, 0)
  let distance = ((progress % 1) + 1) % 1
  distance *= totalLength

  for (let index = 0; index < segments.length; index += 1) {
    const length = lengths[index]
    const [start, end] = segments[index]

    if (distance <= length || index === segments.length - 1) {
      const t = length === 0 ? 0 : distance / length
      return {
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      }
    }

    distance -= length
  }

  return segments[0][0]
}

const useLoopTime = (
  playing: boolean,
  reducedMotion: boolean,
  durationSeconds: number,
  speed = 1,
) => {
  const [time, setTime] = useState(durationSeconds * 0.42)

  useEffect(() => {
    if (reducedMotion || !playing) {
      return undefined
    }

    let frame = 0
    let last = performance.now()

    const tick = (now: number) => {
      const delta = ((now - last) / 1000) * speed
      last = now
      setTime((current) => (current + delta) % durationSeconds)
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)

    return () => window.cancelAnimationFrame(frame)
  }, [durationSeconds, playing, reducedMotion, speed])

  return reducedMotion ? durationSeconds * 0.58 : time
}

const simulationStyles = `
.lab-sim {
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  display: grid;
  gap: 14px;
  color: #f4ead8;
  text-align: left;
}

.lab-sim *,
.lab-sim *::before,
.lab-sim *::after {
  box-sizing: border-box;
}

.sim-visual {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
  border-radius: 8px;
  background:
    radial-gradient(circle at 18% 12%, rgba(240, 179, 91, 0.18), transparent 28%),
    linear-gradient(135deg, #171d20 0%, #101315 54%, #211b17 100%);
  border: 1px solid rgba(244, 234, 216, 0.16);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.sim-controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.sim-control,
.sim-toggle {
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid rgba(244, 234, 216, 0.14);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.055);
}

.sim-control span,
.sim-toggle span {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  color: rgba(244, 234, 216, 0.72);
  font-size: 0.72rem;
  line-height: 1.2;
}

.sim-control strong,
.sim-toggle strong {
  color: #f0b35b;
  font-size: 0.76rem;
  font-weight: 650;
  white-space: nowrap;
}

.sim-control input[type='range'] {
  width: 100%;
  margin: 8px 0 0;
  accent-color: #f0b35b;
}

.sim-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sim-toggle input {
  width: 42px;
  height: 22px;
  flex: 0 0 auto;
  appearance: none;
  border-radius: 999px;
  border: 1px solid rgba(244, 234, 216, 0.22);
  background: rgba(4, 7, 8, 0.7);
  position: relative;
  cursor: pointer;
  transition: background 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sim-toggle input::before {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  left: 2px;
  top: 2px;
  border-radius: 50%;
  background: #9ca3a0;
  transition:
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
    background 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sim-toggle input:checked {
  background: rgba(53, 185, 171, 0.35);
}

.sim-toggle input:checked::before {
  transform: translateX(19px);
  background: #35b9ab;
}

.sim-control input:focus-visible,
.sim-toggle input:focus-visible {
  outline: 2px solid #35b9ab;
  outline-offset: 3px;
}

.sim-readouts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sim-readouts span {
  border-radius: 999px;
  border: 1px solid rgba(244, 234, 216, 0.15);
  background: rgba(4, 7, 8, 0.36);
  color: rgba(244, 234, 216, 0.8);
  font-size: 0.72rem;
  line-height: 1;
  padding: 7px 9px;
}

.sim-readouts strong {
  color: #f4ead8;
  font-weight: 680;
}

.motion-vehicle {
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.ray-line {
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ray-photon {
  filter: drop-shadow(0 0 5px rgba(240, 179, 91, 0.72));
}

.bench-image.virtual {
  opacity: 0.72;
}

.bench-image.real {
  opacity: 1;
}

.lab-sim[data-reduced='true'] .motion-vehicle,
.lab-sim[data-reduced='true'] .sim-toggle input,
.lab-sim[data-reduced='true'] .sim-toggle input::before {
  transition-duration: 1ms;
}

@media (max-width: 760px) {
  .sim-controls {
    grid-template-columns: 1fr;
  }

  .sim-readouts span {
    flex: 1 1 calc(50% - 8px);
  }
}
`

const SharedSimulationStyles = () => <style>{simulationStyles}</style>

const MotionGraphsSimulator = ({ playing, reducedMotion }: SimulatorProps) => {
  const [initialVelocity, setInitialVelocity] = useState(6)
  const [acceleration, setAcceleration] = useState(0.8)
  const [showTrace, setShowTrace] = useState(true)
  const duration = 6
  const time = useLoopTime(playing, reducedMotion, duration, 0.9)

  const samples = useMemo(
    () =>
      Array.from({ length: 73 }, (_, index) => {
        const t = (index / 72) * duration
        return {
          t,
          position: initialVelocity * t + 0.5 * acceleration * t * t,
          velocity: initialVelocity + acceleration * t,
        }
      }),
    [acceleration, initialVelocity],
  )

  const currentPosition = initialVelocity * time + 0.5 * acceleration * time * time
  const currentVelocity = initialVelocity + acceleration * time
  const positions = samples.map((sample) => sample.position)
  const velocities = samples.map((sample) => sample.velocity)
  const trackMin = Math.min(0, ...positions)
  const trackMax = Math.max(48, ...positions)
  const positionMin = Math.min(0, ...positions)
  const positionMax = Math.max(36, ...positions)
  const velocityMin = Math.min(-6, 0, ...velocities)
  const velocityMax = Math.max(10, 0, ...velocities)
  const vehicleX = mapRange(currentPosition, trackMin, trackMax, 112, 848)
  const graphLeft = 64
  const graphTop = 278
  const graphWidth = 360
  const graphHeight = 154
  const velocityGraphLeft = 528
  const graphX = (sampleTime: number, left = graphLeft) =>
    left + (sampleTime / duration) * graphWidth
  const positionY = (position: number) =>
    mapRange(position, positionMin, positionMax, graphTop + graphHeight, graphTop)
  const velocityY = (velocity: number) =>
    mapRange(velocity, velocityMin, velocityMax, graphTop + graphHeight, graphTop)
  const positionPoints = samples
    .map((sample) => `${graphX(sample.t).toFixed(1)},${positionY(sample.position).toFixed(1)}`)
    .join(' ')
  const velocityPoints = samples
    .map(
      (sample) =>
        `${graphX(sample.t, velocityGraphLeft).toFixed(1)},${velocityY(sample.velocity).toFixed(1)}`,
    )
    .join(' ')
  const currentGraphX = graphX(time)
  const currentVelocityGraphX = graphX(time, velocityGraphLeft)
  const traceSamples = showTrace
    ? samples.filter((sample, index) => sample.t <= time && index % 5 === 0)
    : []
  const velocityArrow = clamp(currentVelocity * 7, -70, 86)

  return (
    <div
      className="lab-sim motion-sim"
      data-playing={playing && !reducedMotion ? 'true' : 'false'}
      data-reduced={reducedMotion ? 'true' : 'false'}
    >
      <SharedSimulationStyles />
      <svg
        className="sim-visual"
        viewBox="0 0 960 480"
        role="img"
        aria-label="Moving object on a track with live position-time and velocity-time graphs"
      >
        <defs>
          <linearGradient id="motion-track" x1="0%" x2="100%" y1="0%" y2="0%">
            <stop offset="0%" stopColor="#69563f" />
            <stop offset="48%" stopColor="#f0b35b" />
            <stop offset="100%" stopColor="#35b9ab" />
          </linearGradient>
          <linearGradient id="motion-body" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#f9d989" />
            <stop offset="100%" stopColor="#d85f45" />
          </linearGradient>
          <marker
            id="velocity-arrow"
            markerHeight="8"
            markerWidth="8"
            orient="auto"
            refX="7"
            refY="4"
            viewBox="0 0 8 8"
          >
            <path d="M0 0 L8 4 L0 8 Z" fill="#35b9ab" />
          </marker>
        </defs>

        <rect x="30" y="26" width="900" height="422" rx="8" fill="rgba(5, 8, 9, 0.36)" />
        <text x="60" y="66" fill="#f4ead8" fontSize="20" fontWeight="680">
          Describing Motion Around Us
        </text>
        <text x="60" y="91" fill="rgba(244, 234, 216, 0.62)" fontSize="13">
          Displacement, velocity, slope, and acceleration stay linked as the object moves.
        </text>

        <line x1="110" x2="850" y1="176" y2="176" stroke="url(#motion-track)" strokeWidth="8" />
        <line
          x1="110"
          x2="850"
          y1="194"
          y2="194"
          stroke="rgba(244, 234, 216, 0.18)"
          strokeWidth="2"
        />
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const x = 110 + ratio * 740
          const label = trackMin + ratio * (trackMax - trackMin)

          return (
            <g key={ratio}>
              <line x1={x} x2={x} y1="166" y2="206" stroke="rgba(244, 234, 216, 0.2)" />
              <text
                x={x}
                y="226"
                textAnchor="middle"
                fill="rgba(244, 234, 216, 0.58)"
                fontSize="11"
              >
                {label.toFixed(0)} m
              </text>
            </g>
          )
        })}

        {traceSamples.map((sample) => (
          <circle
            key={sample.t}
            cx={mapRange(sample.position, trackMin, trackMax, 112, 848)}
            cy="176"
            r="4"
            fill="#f0b35b"
            opacity={0.16 + (sample.t / Math.max(time, 0.1)) * 0.3}
          />
        ))}

        <g className="motion-vehicle" transform={`translate(${vehicleX.toFixed(1)} 176)`}>
          <line
            x1="0"
            x2={velocityArrow}
            y1="-44"
            y2="-44"
            stroke="#35b9ab"
            strokeWidth="4"
            markerEnd="url(#velocity-arrow)"
            opacity={Math.abs(currentVelocity) > 0.12 ? 1 : 0.2}
          />
          <text
            x={velocityArrow >= 0 ? velocityArrow + 9 : velocityArrow - 9}
            y="-50"
            textAnchor={velocityArrow >= 0 ? 'start' : 'end'}
            fill="#35b9ab"
            fontSize="12"
            fontWeight="650"
          >
            v
          </text>
          <ellipse cx="0" cy="17" rx="42" ry="8" fill="rgba(0, 0, 0, 0.34)" />
          <rect x="-30" y="-28" width="60" height="31" rx="8" fill="url(#motion-body)" />
          <path d="M-18 -28 L-4 -48 L20 -48 L32 -28 Z" fill="#f4ead8" opacity="0.9" />
          <circle cx="-19" cy="9" r="10" fill="#111719" stroke="#f4ead8" strokeWidth="3" />
          <circle cx="21" cy="9" r="10" fill="#111719" stroke="#f4ead8" strokeWidth="3" />
        </g>

        <g>
          <rect
            x={graphLeft}
            y={graphTop}
            width={graphWidth}
            height={graphHeight}
            rx="8"
            fill="rgba(255, 255, 255, 0.045)"
            stroke="rgba(244, 234, 216, 0.12)"
          />
          <text x={graphLeft} y={graphTop - 16} fill="#f4ead8" fontSize="14" fontWeight="680">
            Position-time
          </text>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <line
              key={ratio}
              x1={graphLeft}
              x2={graphLeft + graphWidth}
              y1={graphTop + ratio * graphHeight}
              y2={graphTop + ratio * graphHeight}
              stroke="rgba(244, 234, 216, 0.09)"
            />
          ))}
          <polyline points={positionPoints} fill="none" stroke="#f0b35b" strokeWidth="4" />
          <line
            x1={currentGraphX}
            x2={currentGraphX}
            y1={graphTop}
            y2={graphTop + graphHeight}
            stroke="#f4ead8"
            strokeDasharray="4 6"
            opacity="0.5"
          />
          <circle
            cx={currentGraphX}
            cy={positionY(currentPosition)}
            r="6"
            fill="#f0b35b"
            stroke="#1a130d"
            strokeWidth="2"
          />
          <text
            x={graphLeft + 12}
            y={graphTop + graphHeight - 12}
            fill="rgba(244, 234, 216, 0.55)"
            fontSize="11"
          >
            slope = velocity
          </text>
        </g>

        <g>
          <rect
            x={velocityGraphLeft}
            y={graphTop}
            width={graphWidth}
            height={graphHeight}
            rx="8"
            fill="rgba(255, 255, 255, 0.045)"
            stroke="rgba(244, 234, 216, 0.12)"
          />
          <text
            x={velocityGraphLeft}
            y={graphTop - 16}
            fill="#f4ead8"
            fontSize="14"
            fontWeight="680"
          >
            Velocity-time
          </text>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
            <line
              key={ratio}
              x1={velocityGraphLeft}
              x2={velocityGraphLeft + graphWidth}
              y1={graphTop + ratio * graphHeight}
              y2={graphTop + ratio * graphHeight}
              stroke="rgba(244, 234, 216, 0.09)"
            />
          ))}
          <line
            x1={velocityGraphLeft}
            x2={velocityGraphLeft + graphWidth}
            y1={velocityY(0)}
            y2={velocityY(0)}
            stroke="rgba(244, 234, 216, 0.28)"
          />
          <polyline points={velocityPoints} fill="none" stroke="#35b9ab" strokeWidth="4" />
          <line
            x1={currentVelocityGraphX}
            x2={currentVelocityGraphX}
            y1={graphTop}
            y2={graphTop + graphHeight}
            stroke="#f4ead8"
            strokeDasharray="4 6"
            opacity="0.5"
          />
          <circle
            cx={currentVelocityGraphX}
            cy={velocityY(currentVelocity)}
            r="6"
            fill="#35b9ab"
            stroke="#071819"
            strokeWidth="2"
          />
          <text
            x={velocityGraphLeft + 12}
            y={graphTop + graphHeight - 12}
            fill="rgba(244, 234, 216, 0.55)"
            fontSize="11"
          >
            slope = acceleration
          </text>
        </g>
      </svg>

      <div className="sim-controls" aria-label="Motion controls">
        <label className="sim-control">
          <span>
            Initial velocity <strong>{initialVelocity.toFixed(1)} m/s</strong>
          </span>
          <input
            type="range"
            min="0"
            max="12"
            step="0.2"
            value={initialVelocity}
            onChange={(event) => setInitialVelocity(Number(event.target.value))}
          />
        </label>
        <label className="sim-control">
          <span>
            Acceleration <strong>{formatSigned(acceleration)} m/s²</strong>
          </span>
          <input
            type="range"
            min="-2"
            max="3"
            step="0.1"
            value={acceleration}
            onChange={(event) => setAcceleration(Number(event.target.value))}
          />
        </label>
        <label className="sim-toggle">
          <span>
            Trace <strong>{showTrace ? 'on' : 'off'}</strong>
          </span>
          <input
            type="checkbox"
            checked={showTrace}
            onChange={(event) => setShowTrace(event.target.checked)}
          />
        </label>
      </div>

      <div className="sim-readouts" aria-live="polite">
        <span>
          t <strong>{time.toFixed(1)} s</strong>
        </span>
        <span>
          s <strong>{currentPosition.toFixed(1)} m</strong>
        </span>
        <span>
          v <strong>{formatSigned(currentVelocity)} m/s</strong>
        </span>
        <span>
          a <strong>{formatSigned(acceleration)} m/s²</strong>
        </span>
      </div>
    </div>
  )
}

const OpticsBenchSimulator = ({ playing, reducedMotion }: SimulatorProps) => {
  const [mode, setMode] = useState<'lens' | 'mirror'>('lens')
  const [objectDistance, setObjectDistance] = useState(36)
  const [focalLength, setFocalLength] = useState(16)
  const rayTime = useLoopTime(playing, reducedMotion, 3.8, 1)
  const isLens = mode === 'lens'
  const centerX = 500
  const axisY = 246
  const scale = 5
  const objectHeight = 82
  const denominator = objectDistance - focalLength
  const nearFocus = Math.abs(denominator) < 0.75
  const rawImageDistance = nearFocus
    ? denominator >= 0
      ? 240
      : -240
    : (focalLength * objectDistance) / denominator
  const virtualImage = rawImageDistance < 0
  const realImage = !virtualImage
  const imageDistance = clamp(rawImageDistance, -76, 76)
  const rawMagnification = -rawImageDistance / objectDistance
  const imageVector = clamp(objectHeight * rawMagnification, -148, 148)
  const objectX = centerX - objectDistance * scale
  const imageX = isLens ? centerX + imageDistance * scale : centerX - imageDistance * scale
  const objectTip: Point = { x: objectX, y: axisY - objectHeight }
  const imageTip: Point = { x: imageX, y: axisY - imageVector }
  const parallelHit: Point = { x: centerX, y: objectTip.y }
  const centerHit: Point = { x: centerX, y: axisY }
  const rayExitX = isLens ? 896 : 86
  const parallelExit = projectLineToX(parallelHit, imageTip, rayExitX)
  const centerExit = projectLineToX(centerHit, imageTip, rayExitX)
  const rayOneSegments: Segment[] = realImage
    ? [
        [objectTip, parallelHit],
        [parallelHit, imageTip],
      ]
    : [
        [objectTip, parallelHit],
        [parallelHit, parallelExit],
      ]
  const rayTwoSegments: Segment[] = realImage
    ? [
        [objectTip, centerHit],
        [centerHit, imageTip],
      ]
    : [
        [objectTip, centerHit],
        [centerHit, centerExit],
      ]
  const focusFrontX = centerX - focalLength * scale
  const focusBackX = centerX + focalLength * scale
  const centerOfCurvatureX = centerX - focalLength * scale * 2
  const imageLabel = nearFocus
    ? 'image tends to infinity'
    : `${virtualImage ? 'virtual, upright' : 'real, inverted'} image`
  const imageDistanceLabel = nearFocus ? '∞' : `${Math.abs(rawImageDistance).toFixed(1)} cm`
  const magnificationLabel = nearFocus ? 'large' : `${Math.abs(rawMagnification).toFixed(2)}×`

  return (
    <div
      className="lab-sim optics-sim"
      data-playing={playing && !reducedMotion ? 'true' : 'false'}
      data-reduced={reducedMotion ? 'true' : 'false'}
    >
      <SharedSimulationStyles />
      <svg
        className="sim-visual"
        viewBox="0 0 960 480"
        role="img"
        aria-label="Optics bench showing object, principal rays, and image formation"
      >
        <defs>
          <linearGradient id="lens-glass" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#c7f7ec" stopOpacity="0.88" />
            <stop offset="48%" stopColor="#35b9ab" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#f4ead8" stopOpacity="0.7" />
          </linearGradient>
          <marker
            id="object-arrow"
            markerHeight="10"
            markerWidth="10"
            orient="auto"
            refX="5"
            refY="5"
            viewBox="0 0 10 10"
          >
            <path d="M0 10 L5 0 L10 10 Z" fill="#f0b35b" />
          </marker>
          <marker
            id="image-arrow"
            markerHeight="10"
            markerWidth="10"
            orient="auto"
            refX="5"
            refY="5"
            viewBox="0 0 10 10"
          >
            <path d="M0 10 L5 0 L10 10 Z" fill="#d85f45" />
          </marker>
        </defs>

        <rect x="30" y="26" width="900" height="422" rx="8" fill="rgba(5, 8, 9, 0.36)" />
        <text x="60" y="66" fill="#f4ead8" fontSize="20" fontWeight="680">
          Light - Reflection and Refraction
        </text>
        <text x="60" y="91" fill="rgba(244, 234, 216, 0.62)" fontSize="13">
          Principal rays update from the lens or mirror equation as the bench changes.
        </text>

        <line x1="80" x2="900" y1={axisY} y2={axisY} stroke="#8b7b63" strokeWidth="3" />
        <line
          x1="80"
          x2="900"
          y1={axisY + 36}
          y2={axisY + 36}
          stroke="rgba(244, 234, 216, 0.12)"
          strokeWidth="8"
        />
        {[80, 160, 240, 320, 400, 500, 600, 700, 800, 900].map((x) => (
          <line
            key={x}
            x1={x}
            x2={x}
            y1={axisY + 25}
            y2={axisY + 47}
            stroke="rgba(244, 234, 216, 0.18)"
          />
        ))}

        <g>
          <line
            x1={objectX}
            x2={objectX}
            y1={axisY}
            y2={objectTip.y}
            stroke="#f0b35b"
            strokeWidth="5"
            markerEnd="url(#object-arrow)"
          />
          <rect x={objectX - 18} y={axisY + 6} width="36" height="13" rx="4" fill="#69563f" />
          <text
            x={objectX}
            y={objectTip.y - 16}
            textAnchor="middle"
            fill="#f0b35b"
            fontSize="12"
            fontWeight="650"
          >
            object
          </text>
        </g>

        {isLens ? (
          <g>
            <path
              d={`M${centerX - 22} 112 C${centerX + 22} 166 ${centerX + 22} 326 ${
                centerX - 22
              } 380 C${centerX - 6} 318 ${centerX - 6} 174 ${centerX - 22} 112 Z`}
              fill="url(#lens-glass)"
              stroke="#c7f7ec"
              strokeWidth="2"
            />
            <line
              x1={centerX}
              x2={centerX}
              y1="112"
              y2="380"
              stroke="rgba(199, 247, 236, 0.34)"
              strokeWidth="2"
            />
          </g>
        ) : (
          <g>
            <path
              d={`M${centerX + 14} 116 C${centerX - 28} 168 ${centerX - 28} 324 ${
                centerX + 14
              } 376`}
              fill="none"
              stroke="#c7f7ec"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d={`M${centerX + 20} 122 C${centerX - 14} 176 ${centerX - 14} 316 ${
                centerX + 20
              } 370`}
              fill="none"
              stroke="rgba(240, 179, 91, 0.55)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        <g fill="rgba(244, 234, 216, 0.66)" fontSize="11" textAnchor="middle">
          <line x1={focusFrontX} x2={focusFrontX} y1={axisY - 9} y2={axisY + 9} stroke="#f0b35b" />
          <text x={focusFrontX} y={axisY + 25}>
            F
          </text>
          {isLens ? (
            <>
              <line
                x1={focusBackX}
                x2={focusBackX}
                y1={axisY - 9}
                y2={axisY + 9}
                stroke="#f0b35b"
              />
              <text x={focusBackX} y={axisY + 25}>
                F
              </text>
            </>
          ) : (
            <>
              <line
                x1={centerOfCurvatureX}
                x2={centerOfCurvatureX}
                y1={axisY - 9}
                y2={axisY + 9}
                stroke="#35b9ab"
              />
              <text x={centerOfCurvatureX} y={axisY + 25}>
                C
              </text>
            </>
          )}
        </g>

        <g>
          <polyline
            points={rayOneSegments.flat().map((point) => `${point.x},${point.y}`).join(' ')}
            fill="none"
            stroke="#f0b35b"
            strokeWidth="3"
            className="ray-line"
          />
          <polyline
            points={rayTwoSegments.flat().map((point) => `${point.x},${point.y}`).join(' ')}
            fill="none"
            stroke="#35b9ab"
            strokeWidth="3"
            className="ray-line"
          />
          {virtualImage ? (
            <>
              <line
                x1={parallelHit.x}
                x2={imageTip.x}
                y1={parallelHit.y}
                y2={imageTip.y}
                stroke="#f0b35b"
                strokeWidth="2"
                strokeDasharray="7 7"
                opacity="0.62"
              />
              <line
                x1={centerHit.x}
                x2={imageTip.x}
                y1={centerHit.y}
                y2={imageTip.y}
                stroke="#35b9ab"
                strokeWidth="2"
                strokeDasharray="7 7"
                opacity="0.62"
              />
            </>
          ) : null}
          {[0, 0.36, 0.72].map((offset) => {
            const point = pointAlongSegments(rayOneSegments, rayTime / 3.8 + offset)
            return <circle key={`ray-one-${offset}`} cx={point.x} cy={point.y} r="4" fill="#f0b35b" className="ray-photon" />
          })}
          {[0.18, 0.54, 0.9].map((offset) => {
            const point = pointAlongSegments(rayTwoSegments, rayTime / 3.8 + offset)
            return <circle key={`ray-two-${offset}`} cx={point.x} cy={point.y} r="4" fill="#35b9ab" className="ray-photon" />
          })}
        </g>

        <g className={`bench-image ${virtualImage ? 'virtual' : 'real'}`}>
          <line
            x1={imageX}
            x2={imageX}
            y1={axisY}
            y2={imageTip.y}
            stroke="#d85f45"
            strokeWidth="5"
            strokeDasharray={virtualImage ? '8 6' : undefined}
            markerEnd="url(#image-arrow)"
          />
          <rect
            x={imageX - 16}
            y={axisY + 7}
            width="32"
            height="11"
            rx="4"
            fill="#d85f45"
            opacity={virtualImage ? 0.48 : 0.82}
          />
          <text
            x={imageX}
            y={imageTip.y + (imageVector < 0 ? 24 : -16)}
            textAnchor="middle"
            fill="#d85f45"
            fontSize="12"
            fontWeight="650"
          >
            image
          </text>
        </g>

        <g>
          <rect x="60" y="352" width="322" height="62" rx="8" fill="rgba(4, 7, 8, 0.45)" />
          <text x="78" y="376" fill="#f4ead8" fontSize="14" fontWeight="680">
            {imageLabel}
          </text>
          <text x="78" y="399" fill="rgba(244, 234, 216, 0.65)" fontSize="12">
            image distance {imageDistanceLabel} · magnification {magnificationLabel}
          </text>
        </g>
      </svg>

      <div className="sim-controls" aria-label="Optics controls">
        <label className="sim-toggle">
          <span>
            {isLens ? 'Lens' : 'Mirror'} <strong>{isLens ? 'refraction' : 'reflection'}</strong>
          </span>
          <input
            type="checkbox"
            checked={!isLens}
            onChange={(event) => setMode(event.target.checked ? 'mirror' : 'lens')}
            aria-label="Toggle between lens and mirror mode"
          />
        </label>
        <label className="sim-control">
          <span>
            Object distance <strong>{objectDistance.toFixed(0)} cm</strong>
          </span>
          <input
            type="range"
            min="18"
            max="70"
            step="1"
            value={objectDistance}
            onChange={(event) => setObjectDistance(Number(event.target.value))}
          />
        </label>
        <label className="sim-control">
          <span>
            Focal length <strong>{focalLength.toFixed(0)} cm</strong>
          </span>
          <input
            type="range"
            min="8"
            max="30"
            step="1"
            value={focalLength}
            onChange={(event) => setFocalLength(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="sim-readouts" aria-live="polite">
        <span>
          mode <strong>{isLens ? 'convex lens' : 'concave mirror'}</strong>
        </span>
        <span>
          u <strong>{objectDistance.toFixed(0)} cm</strong>
        </span>
        <span>
          f <strong>{focalLength.toFixed(0)} cm</strong>
        </span>
        <span>
          image <strong>{virtualImage ? 'virtual' : 'real'}</strong>
        </span>
      </div>
    </div>
  )
}

export const middleModules: SimulationModule[] = [
  {
    id: 'class-9-motion-graphs',
    classLevel: 9,
    subject: 'Mathematics',
    chapter: 'Describing Motion Around Us',
    title: 'Motion Track With Position-Time Graphs',
    prompt: 'Set acceleration and initial velocity, then watch the runner and graph agree.',
    why: 'The same animation links displacement, velocity, slope, and area under a graph.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/iesc104.pdf',
    controls: ['Initial velocity', 'Acceleration', 'Trace'],
    Simulator: MotionGraphsSimulator,
  },
  {
    id: 'class-10-ray-optics',
    classLevel: 10,
    subject: 'Physics',
    chapter: 'Light - Reflection and Refraction',
    title: 'Ray Optics Bench',
    prompt: 'Drag the object and focal length to see real, virtual, enlarged, and inverted images.',
    why: 'Ray diagrams become intuitive when image formation updates continuously.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/jesc109.pdf',
    controls: ['Object distance', 'Focal length', 'Lens or mirror'],
    Simulator: OpticsBenchSimulator,
  },
]
