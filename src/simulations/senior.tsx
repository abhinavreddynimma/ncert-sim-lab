/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ChangeEvent, type CSSProperties } from 'react'
import type { SimulationModule, SimulatorProps } from './types'

type SliderControlProps = {
  display: string
  id: string
  label: string
  max: number
  min: number
  onChange: (value: number) => void
  step?: number
  value: number
}

type Direction = 'rightward' | 'leftward'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const sliderChange =
  (onChange: (value: number) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(event.currentTarget.value))
  }

function SliderControl({
  display,
  id,
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: SliderControlProps) {
  return (
    <label className="senior-control" htmlFor={id}>
      <span>
        {label}
        <strong>{display}</strong>
      </span>
      <input
        id={id}
        max={max}
        min={min}
        onChange={sliderChange(onChange)}
        step={step}
        type="range"
        value={value}
      />
    </label>
  )
}

function DirectionToggle({
  direction,
  onChange,
}: {
  direction: Direction
  onChange: (direction: Direction) => void
}) {
  return (
    <div className="senior-control senior-toggle">
      <span>
        Direction
        <strong>{direction === 'rightward' ? 'left to right' : 'right to left'}</strong>
      </span>
      <div className="toggle-row" role="group" aria-label="Magnet direction">
        <button
          aria-pressed={direction === 'rightward'}
          onClick={() => onChange('rightward')}
          type="button"
        >
          L {'->'} R
        </button>
        <button
          aria-pressed={direction === 'leftward'}
          onClick={() => onChange('leftward')}
          type="button"
        >
          R {'->'} L
        </button>
      </div>
    </div>
  )
}

const seniorSimStyles = `
.senior-sim {
  --bench: #15140f;
  --bench-soft: #211f17;
  --ink: #f7ead2;
  --muted: #b9a98c;
  --brass: #e5b45b;
  --paper: #f2dfb7;
  --electric: #69d2c4;
  --danger: #f06f61;
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  border-radius: 8px;
  padding: clamp(14px, 2.2vw, 22px);
  color: var(--ink);
  text-align: left;
  background:
    linear-gradient(135deg, rgba(242, 223, 183, 0.08), transparent 38%),
    radial-gradient(circle at 18% 12%, rgba(229, 180, 91, 0.16), transparent 26%),
    radial-gradient(circle at 84% 8%, rgba(105, 210, 196, 0.15), transparent 28%),
    linear-gradient(180deg, #181710 0%, #10100c 100%);
  border: 1px solid rgba(242, 223, 183, 0.16);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), 0 22px 60px rgba(0,0,0,0.28);
  overflow: hidden;
}

.senior-sim,
.senior-sim * {
  box-sizing: border-box;
}

.senior-stage {
  position: relative;
  border-radius: 7px;
  padding: clamp(8px, 1.4vw, 14px);
  background:
    linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px),
    linear-gradient(180deg, rgba(255,255,255,0.035) 1px, transparent 1px),
    linear-gradient(180deg, rgba(246, 229, 190, 0.08), rgba(10, 10, 8, 0.2));
  background-size: 34px 34px, 34px 34px, 100% 100%;
  border: 1px solid rgba(242, 223, 183, 0.16);
}

.senior-stage svg {
  display: block;
  width: 100%;
  height: auto;
  min-height: 330px;
}

.senior-label {
  fill: rgba(247, 234, 210, 0.84);
  font-size: 14px;
  font-weight: 650;
  letter-spacing: 0;
}

.senior-small-label {
  fill: rgba(247, 234, 210, 0.7);
  font-size: 11px;
  letter-spacing: 0;
}

.senior-axis {
  stroke: rgba(247, 234, 210, 0.2);
  stroke-width: 1;
}

.senior-control-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.senior-control {
  display: grid;
  align-content: start;
  gap: 8px;
  min-width: 0;
  padding: 10px 11px 11px;
  border: 1px solid rgba(242, 223, 183, 0.16);
  border-radius: 7px;
  background: rgba(9, 9, 7, 0.42);
}

.senior-control span {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: rgba(247, 234, 210, 0.72);
  font-size: 12px;
  line-height: 1.2;
}

.senior-control strong {
  color: var(--paper);
  font-size: 12px;
  font-weight: 750;
  white-space: nowrap;
}

.senior-control input[type='range'] {
  width: 100%;
  margin: 0;
  accent-color: var(--brass);
}

.toggle-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}

.toggle-row button {
  min-height: 34px;
  border: 1px solid rgba(242, 223, 183, 0.18);
  border-radius: 6px;
  color: rgba(247, 234, 210, 0.76);
  background: rgba(255,255,255,0.05);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
}

.toggle-row button[aria-pressed='true'] {
  color: #1c170d;
  background: linear-gradient(180deg, #f1ca77, #d99f43);
  border-color: rgba(255, 224, 143, 0.84);
}

.toggle-row button:focus-visible,
.senior-control input:focus-visible {
  outline: 2px solid var(--electric);
  outline-offset: 2px;
}

.senior-readouts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.senior-readouts span {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid rgba(242, 223, 183, 0.14);
  border-radius: 6px;
  color: rgba(247, 234, 210, 0.66);
  background: rgba(255,255,255,0.035);
  font-size: 11px;
  line-height: 1.25;
}

.senior-readouts strong {
  display: block;
  margin-top: 2px;
  color: var(--ink);
  font-size: 13px;
  font-weight: 750;
}

.scattered-path {
  fill: none;
  stroke: #edc56b;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-dasharray: 5 9;
}

.scattered-path.backscatter {
  stroke: #f48162;
}

.alpha-dot {
  filter: drop-shadow(0 0 7px rgba(239, 197, 107, 0.8));
}

.field-ring {
  fill: none;
  stroke: rgba(244, 129, 98, 0.22);
  stroke-width: 1.4;
  stroke-dasharray: 4 8;
}

.bohr-orbit {
  fill: none;
  stroke: rgba(105, 210, 196, 0.34);
  stroke-width: 1.4;
}

.bohr-orbit.active {
  stroke: rgba(241, 202, 119, 0.9);
  stroke-width: 2.4;
}

.bohr-electron.is-orbiting {
  animation: senior-electron-orbit var(--electron-duration) linear infinite;
  transform-box: view-box;
}

.spectrum-line {
  filter: drop-shadow(0 0 8px currentColor);
}

.photon-pulse {
  filter: drop-shadow(0 0 8px rgba(105, 210, 196, 0.95));
}

.senior-motion .photon-pulse {
  opacity: 0.95;
}

.senior-reduced .photon-pulse,
.senior-reduced .alpha-dot,
.senior-reduced .current-charge {
  opacity: 0.62;
}

.coil-loop {
  fill: none;
  stroke: #d79b42;
  stroke-width: 3.2;
  stroke-linecap: round;
}

.coil-core {
  fill: rgba(105, 210, 196, 0.07);
  stroke: rgba(105, 210, 196, 0.22);
  stroke-width: 1.2;
}

.field-line {
  fill: none;
  stroke: rgba(105, 210, 196, 0.48);
  stroke-linecap: round;
}

.current-charge {
  filter: drop-shadow(0 0 7px rgba(241, 202, 119, 0.92));
}

.graph-path {
  fill: none;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.graph-path.flux {
  stroke: rgba(105, 210, 196, 0.88);
}

.graph-path.current {
  stroke: rgba(240, 111, 97, 0.92);
}

.graph-cursor.moving {
  animation: senior-graph-scan var(--cycle-duration) linear infinite;
  transform-box: fill-box;
}

@keyframes senior-electron-orbit {
  to {
    transform: rotate(360deg);
  }
}

@keyframes senior-graph-scan {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(260px);
  }
}

@media (max-width: 760px) {
  .senior-sim {
    padding: 12px;
  }

  .senior-stage svg {
    min-height: 270px;
  }

  .senior-control-grid,
  .senior-readouts {
    grid-template-columns: 1fr;
  }
}
`

function SeniorStyles() {
  return <style>{seniorSimStyles}</style>
}

function AtomSimulator({ playing, reducedMotion }: SimulatorProps) {
  const [particleEnergy, setParticleEnergy] = useState(5)
  const [nuclearCharge, setNuclearCharge] = useState(4)
  const [energyJump, setEnergyJump] = useState(4)
  const motionActive = playing && !reducedMotion
  const particleDuration = Math.max(1.45, 4.4 - particleEnergy * 0.25)
  const deflectionIndex = nuclearCharge / particleEnergy
  const bohrCx = 642
  const bohrCy = 179
  const compression = clamp(1.04 - nuclearCharge * 0.038, 0.72, 1)
  const selectedRadius = (25 + energyJump * 16) * compression
  const targetRadius = (25 + 2 * 16) * compression
  const transitionEnergy = 13.6 * nuclearCharge * nuclearCharge * (1 / 4 - 1 / (energyJump * energyJump))
  const wavelength = 1240 / transitionEnergy
  const visibleWavelength = clamp(wavelength, 380, 700)
  const spectrumX = 516 + ((700 - visibleWavelength) / 320) * 262
  const spectrumRegion = wavelength < 380 ? 'UV' : wavelength > 700 ? 'IR' : 'visible'
  const electronDuration = `${Math.max(2.2, 8.2 - energyJump * 0.7)}s`

  const scatterPaths = useMemo(() => {
    const centerX = 235
    const centerY = 206
    const offsets = [-118, -76, -38, -9, 32, 73, 116]

    return offsets.map((offset, index) => {
      const y = centerY + offset
      const absImpact = Math.abs(offset)
      const signed = offset === 0 ? 1 : Math.sign(offset)
      const deflection = clamp((nuclearCharge * 50) / (particleEnergy * (absImpact / 32 + 0.72)), 8, 134)
      const endY = clamp(y + signed * deflection, 36, 378)
      const backscatter = absImpact < 15 && deflectionIndex > 0.62
      const d = backscatter
        ? `M 36 ${y} C 120 ${y} 175 ${centerY - 4} ${centerX - 21} ${centerY - 3} C 172 ${centerY - 62} 96 ${centerY - 78} 38 ${centerY - 52}`
        : `M 36 ${y} C 132 ${y} 174 ${y} ${centerX - 24} ${y} C ${centerX + 10} ${y} 312 ${endY} 436 ${endY}`
      const staticX = backscatter ? 124 : 284
      const staticY = backscatter ? centerY - 48 : y + (endY - y) * 0.45

      return {
        backscatter,
        d,
        id: `scatter-${index}`,
        opacity: clamp(1 - absImpact / 190, 0.42, 0.92),
        staticX,
        staticY,
      }
    })
  }, [deflectionIndex, nuclearCharge, particleEnergy])

  const protonDots = useMemo(
    () =>
      Array.from({ length: nuclearCharge }, (_, index) => {
        const angle = (index / nuclearCharge) * Math.PI * 2
        const radius = 5 + (index % 3) * 4.6
        return {
          x: 235 + Math.cos(angle) * radius,
          y: 206 + Math.sin(angle) * radius,
        }
      }),
    [nuclearCharge],
  )

  const energyLevels = useMemo(
    () =>
      [2, 3, 4, 5, 6].map((level) => ({
        level,
        radius: (25 + level * 16) * compression,
      })),
    [compression],
  )

  const rootStyle = {
    '--electron-duration': electronDuration,
  } as CSSProperties

  return (
    <div
      className={`senior-sim atom-sim ${motionActive ? 'senior-motion' : 'senior-still'} ${
        reducedMotion ? 'senior-reduced' : ''
      }`}
      style={rootStyle}
    >
      <SeniorStyles />
      <div className="senior-stage">
        <svg viewBox="0 0 840 430" role="img" aria-label="Rutherford scattering and Bohr spectrum simulator">
          <defs>
            <radialGradient id="atom-core" cx="45%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#ffe8a6" />
              <stop offset="52%" stopColor="#f48162" />
              <stop offset="100%" stopColor="#8f2d24" />
            </radialGradient>
            <linearGradient id="spectrum-gradient" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#7b55ff" />
              <stop offset="18%" stopColor="#3c88ff" />
              <stop offset="38%" stopColor="#4fd3c4" />
              <stop offset="56%" stopColor="#9ee368" />
              <stop offset="74%" stopColor="#f4cf55" />
              <stop offset="100%" stopColor="#ef5a45" />
            </linearGradient>
            <marker id="atom-arrow" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4">
              <path d="M 0 0 L 8 4 L 0 8 Z" fill="#69d2c4" />
            </marker>
          </defs>

          <rect x="12" y="16" width="454" height="388" rx="16" fill="rgba(7,7,5,0.52)" />
          <rect x="490" y="16" width="338" height="388" rx="16" fill="rgba(7,7,5,0.42)" />

          <g aria-hidden="true">
            <text x="32" y="45" className="senior-label">
              Rutherford scattering
            </text>
            <text x="510" y="45" className="senior-label">
              Bohr levels and spectrum
            </text>
            <line x1="36" x2="438" y1="206" y2="206" className="senior-axis" />
            <line x1="235" x2="235" y1="54" y2="360" className="senior-axis" />
          </g>

          <g>
            <circle cx="235" cy="206" r={44 + nuclearCharge * 3} className="field-ring" />
            <circle cx="235" cy="206" r={75 + nuclearCharge * 4} className="field-ring" opacity="0.55" />
            <circle cx="235" cy="206" r={108 + nuclearCharge * 3} className="field-ring" opacity="0.35" />

            {scatterPaths.map((path) => (
              <path
                className={path.backscatter ? 'scattered-path backscatter' : 'scattered-path'}
                d={path.d}
                key={path.id}
                style={{ opacity: path.opacity }}
              />
            ))}

            {scatterPaths.map((path, index) =>
              motionActive ? (
                <circle className="alpha-dot" fill="#f1ca77" key={`${path.id}-particle`} r="4.8">
                  <animateMotion
                    begin={`${index * 0.23}s`}
                    dur={`${particleDuration}s`}
                    path={path.d}
                    repeatCount="indefinite"
                  />
                </circle>
              ) : (
                <circle
                  className="alpha-dot"
                  cx={path.staticX}
                  cy={path.staticY}
                  fill="#f1ca77"
                  key={`${path.id}-particle`}
                  r="4.8"
                />
              ),
            )}

            <circle cx="235" cy="206" fill="url(#atom-core)" r={15 + nuclearCharge * 1.45} />
            {protonDots.map((dot, index) => (
              <circle cx={dot.x} cy={dot.y} fill="#ffe4aa" key={`proton-${index}`} r="2.4" />
            ))}
            <text x="224" y="209" className="senior-small-label">
              Z={nuclearCharge}
            </text>
            <text x="37" y="382" className="senior-small-label">
              alpha beam: {particleEnergy.toFixed(1)} MeV
            </text>
          </g>

          <g>
            <circle cx={bohrCx} cy={bohrCy} fill="rgba(244,129,98,0.9)" r={10 + nuclearCharge * 0.9} />
            {energyLevels.map((level) => (
              <g key={level.level}>
                <circle
                  className={level.level === energyJump ? 'bohr-orbit active' : 'bohr-orbit'}
                  cx={bohrCx}
                  cy={bohrCy}
                  r={level.radius}
                />
                <text
                  className="senior-small-label"
                  x={bohrCx + level.radius + 5}
                  y={bohrCy + 3}
                >
                  n={level.level}
                </text>
              </g>
            ))}

            <g
              className={motionActive ? 'bohr-electron is-orbiting' : 'bohr-electron'}
              style={{ transformOrigin: `${bohrCx}px ${bohrCy}px` }}
            >
              <circle cx={bohrCx + selectedRadius} cy={bohrCy} fill="#69d2c4" r="6.4" />
              <circle cx={bohrCx + selectedRadius} cy={bohrCy} fill="rgba(105,210,196,0.3)" r="12" />
            </g>

            <line
              markerEnd="url(#atom-arrow)"
              stroke="#69d2c4"
              strokeWidth="2.2"
              x1={bohrCx - selectedRadius * 0.62}
              x2={bohrCx - targetRadius * 0.62}
              y1={bohrCy - selectedRadius * 0.62}
              y2={bohrCy - targetRadius * 0.62}
            />
            <text x="512" y="304" className="senior-small-label">
              n={energyJump} {'->'} n=2 emission
            </text>

            <path
              d={`M ${bohrCx - targetRadius * 0.64} ${bohrCy - targetRadius * 0.64} C 567 255 548 289 ${spectrumX} 327`}
              fill="none"
              stroke="rgba(105,210,196,0.46)"
              strokeDasharray="5 7"
              strokeWidth="1.6"
            />
            {motionActive ? (
              <circle className="photon-pulse" fill="#69d2c4" r="4.6">
                <animateMotion
                  dur={`${Math.max(1.3, 3.4 - particleEnergy * 0.12)}s`}
                  path={`M ${bohrCx - targetRadius * 0.64} ${bohrCy - targetRadius * 0.64} C 567 255 548 289 ${spectrumX} 327`}
                  repeatCount="indefinite"
                />
              </circle>
            ) : (
              <circle className="photon-pulse" cx={spectrumX} cy="327" fill="#69d2c4" r="4.6" />
            )}

            <rect x="516" y="329" width="262" height="27" rx="5" fill="url(#spectrum-gradient)" opacity="0.86" />
            <line
              className="spectrum-line"
              stroke={spectrumRegion === 'visible' ? '#fff4c4' : '#69d2c4'}
              strokeWidth="3.6"
              x1={spectrumX}
              x2={spectrumX}
              y1="324"
              y2="361"
            />
            <text x="516" y="382" className="senior-small-label">
              {transitionEnergy.toFixed(1)} eV, {Math.round(wavelength)} nm {spectrumRegion}
            </text>
          </g>
        </svg>
      </div>

      <div className="senior-control-grid">
        <SliderControl
          display={`${particleEnergy.toFixed(1)} MeV`}
          id="atom-particle-energy"
          label="Particle energy"
          max={10}
          min={1}
          onChange={setParticleEnergy}
          step={0.5}
          value={particleEnergy}
        />
        <SliderControl
          display={`Z = ${nuclearCharge}`}
          id="atom-nuclear-charge"
          label="Nuclear charge"
          max={8}
          min={1}
          onChange={setNuclearCharge}
          value={nuclearCharge}
        />
        <SliderControl
          display={`n=${energyJump} -> 2`}
          id="atom-energy-jump"
          label="Energy jump"
          max={6}
          min={3}
          onChange={setEnergyJump}
          value={energyJump}
        />
      </div>

      <div className="senior-readouts" aria-label="Atomic simulator readouts">
        <span>
          Deflection index
          <strong>{deflectionIndex.toFixed(2)}</strong>
        </span>
        <span>
          Orbit compression
          <strong>{Math.round(compression * 100)}%</strong>
        </span>
        <span>
          Emission band
          <strong>{spectrumRegion}</strong>
        </span>
      </div>
    </div>
  )
}

function graphPath(kind: 'flux' | 'current', amplitude: number, directionSign: number) {
  const points = Array.from({ length: 72 }, (_, index) => {
    const progress = index / 71
    const t = -2.65 + progress * 5.3
    const gaussian = Math.exp(-t * t)
    const signal =
      kind === 'flux'
        ? directionSign * gaussian
        : directionSign * -2 * t * gaussian
    return {
      x: progress * 260,
      y: 62 - signal * amplitude,
    }
  })

  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
}

function InductionSimulator({ playing, reducedMotion }: SimulatorProps) {
  const [speed, setSpeed] = useState(4)
  const [turns, setTurns] = useState(6)
  const [direction, setDirection] = useState<Direction>('rightward')
  const motionActive = playing && !reducedMotion
  const directionSign = direction === 'rightward' ? 1 : -1
  const cycleDuration = Math.max(2.35, 8.8 - speed * 0.9)
  const currentDuration = Math.max(1.1, 5.2 - speed * 0.55)
  const inducedStrength = turns * speed
  const graphAmplitude = clamp(9 + inducedStrength * 0.9, 14, 44)
  const leftPolarity = direction === 'rightward' ? '+' : '-'
  const rightPolarity = direction === 'rightward' ? '-' : '+'
  const magnetValues =
    direction === 'rightward' ? '-210 0; 0 0; 210 0' : '210 0; 0 0; -210 0'
  const staticMagnetOffset = reducedMotion ? (direction === 'rightward' ? -95 : 95) : 0
  const currentMotionPath =
    direction === 'rightward'
      ? 'M 350 168 C 350 104 496 104 496 168 C 496 232 350 232 350 168'
      : 'M 350 168 C 350 232 496 232 496 168 C 496 104 350 104 350 168'
  const chargeCount = Math.min(9, turns + 2)

  const loops = useMemo(() => {
    const firstX = 370
    const span = 108
    const spacing = turns === 1 ? 0 : span / (turns - 1)

    return Array.from({ length: turns }, (_, index) => ({
      x: firstX + spacing * index,
      opacity: 0.44 + index / (turns * 1.55),
    }))
  }, [turns])

  const staticCharges = useMemo(
    () =>
      Array.from({ length: chargeCount }, (_, index) => {
        const angle =
          (index / chargeCount) * Math.PI * 2 * directionSign + (direction === 'rightward' ? 0.35 : -0.35)
        return {
          x: 423 + Math.cos(angle) * 73,
          y: 168 + Math.sin(angle) * 64,
        }
      }),
    [chargeCount, direction, directionSign],
  )

  const fluxD = useMemo(
    () => graphPath('flux', graphAmplitude * 0.72, directionSign),
    [directionSign, graphAmplitude],
  )
  const currentD = useMemo(
    () => graphPath('current', graphAmplitude, directionSign),
    [directionSign, graphAmplitude],
  )

  const rootStyle = {
    '--cycle-duration': `${cycleDuration}s`,
  } as CSSProperties

  return (
    <div
      className={`senior-sim induction-sim ${motionActive ? 'senior-motion' : 'senior-still'} ${
        reducedMotion ? 'senior-reduced' : ''
      }`}
      style={rootStyle}
    >
      <SeniorStyles />
      <div className="senior-stage">
        <svg viewBox="0 0 840 430" role="img" aria-label="Electromagnetic induction simulator">
          <defs>
            <marker id="field-arrow" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4">
              <path d="M 0 0 L 8 4 L 0 8 Z" fill="#69d2c4" />
            </marker>
            <linearGradient id="magnet-north" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#ffb39e" />
              <stop offset="100%" stopColor="#d94b41" />
            </linearGradient>
            <linearGradient id="magnet-south" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#71d7ff" />
              <stop offset="100%" stopColor="#2f6fc5" />
            </linearGradient>
          </defs>

          <rect x="14" y="18" width="498" height="388" rx="16" fill="rgba(7,7,5,0.48)" />
          <rect x="530" y="18" width="292" height="388" rx="16" fill="rgba(7,7,5,0.42)" />
          <text x="35" y="48" className="senior-label">
            Magnet through coil
          </text>
          <text x="552" y="48" className="senior-label">
            Flux and induced current
          </text>

          <g aria-hidden="true">
            <line x1="48" x2="487" y1="168" y2="168" className="senior-axis" />
            {[112, 140, 168, 196, 224].map((y, index) => (
              <path
                className="field-line"
                d={`M 96 ${y} C 214 ${y - 14} 318 ${y + 14} 506 ${y - 2}`}
                key={`field-${y}`}
                markerEnd="url(#field-arrow)"
                opacity={0.25 + index * 0.11}
                strokeWidth={1.3 + speed * 0.1}
              />
            ))}
          </g>

          <g>
            <ellipse className="coil-core" cx="424" cy="168" rx="88" ry="96" />
            {loops.map((loop, index) => (
              <ellipse
                className="coil-loop"
                cx={loop.x}
                cy="168"
                key={`coil-${index}`}
                opacity={loop.opacity}
                rx="28"
                ry="85"
              />
            ))}
            <line stroke="#d79b42" strokeWidth="4" x1="334" x2="334" y1="88" y2="248" />
            <line stroke="#d79b42" strokeWidth="4" x1="514" x2="514" y1="88" y2="248" />
            <circle cx="322" cy="92" fill="#16140f" r="13" stroke="#e5b45b" strokeWidth="2" />
            <circle cx="526" cy="92" fill="#16140f" r="13" stroke="#e5b45b" strokeWidth="2" />
            <text x="317" y="97" className="senior-label">
              {leftPolarity}
            </text>
            <text x="521" y="97" className="senior-label">
              {rightPolarity}
            </text>

            {motionActive
              ? Array.from({ length: chargeCount }, (_, index) => (
                  <circle className="current-charge" fill="#f1ca77" key={`charge-${index}`} r="4.4">
                    <animateMotion
                      begin={`${(index * currentDuration) / chargeCount}s`}
                      dur={`${currentDuration}s`}
                      path={currentMotionPath}
                      repeatCount="indefinite"
                    />
                  </circle>
                ))
              : staticCharges.map((charge, index) => (
                  <circle
                    className="current-charge"
                    cx={charge.x}
                    cy={charge.y}
                    fill="#f1ca77"
                    key={`charge-${index}`}
                    r="4.4"
                  />
                ))}
          </g>

          <g transform={!motionActive ? `translate(${staticMagnetOffset} 0)` : undefined}>
            {motionActive ? (
              <animateTransform
                attributeName="transform"
                dur={`${cycleDuration}s`}
                repeatCount="indefinite"
                type="translate"
                values={magnetValues}
              />
            ) : null}
            <g transform="translate(188 168)">
              <rect fill="rgba(0,0,0,0.24)" height="70" rx="12" width="176" x="-88" y="-35" />
              <rect fill="url(#magnet-north)" height="58" rx="9" width="88" x="-82" y="-29" />
              <rect fill="url(#magnet-south)" height="58" rx="9" width="88" x="0" y="-29" />
              <line stroke="rgba(255,255,255,0.28)" strokeWidth="2" x1="0" x2="0" y1="-29" y2="29" />
              <text fill="#3b140f" fontSize="22" fontWeight="800" x="-53" y="8">
                N
              </text>
              <text fill="#061a39" fontSize="22" fontWeight="800" x="31" y="8">
                S
              </text>
            </g>
          </g>

          <g transform="translate(548 82)">
            <line x1="0" x2="260" y1="62" y2="62" className="senior-axis" />
            <line x1="0" x2="0" y1="10" y2="116" className="senior-axis" />
            <path className="graph-path flux" d={fluxD} />
            <path className="graph-path current" d={currentD} />
            <g className={motionActive ? 'graph-cursor moving' : 'graph-cursor'}>
              <line stroke="rgba(247,234,210,0.56)" strokeWidth="1.4" x1="0" x2="0" y1="8" y2="116" />
              <circle cx="0" cy="62" fill="#f1ca77" r="3.6" />
            </g>
            <text x="0" y="140" className="senior-small-label">
              teal flux, red induced current
            </text>
          </g>

          <g transform="translate(552 270)">
            <rect x="0" y="0" width="248" height="86" rx="12" fill="rgba(255,255,255,0.045)" />
            <text x="18" y="29" className="senior-small-label">
              coil turns
            </text>
            <text fill="#f7ead2" fontSize="24" fontWeight="750" x="18" y="58">
              {turns}
            </text>
            <text x="98" y="29" className="senior-small-label">
              relative emf
            </text>
            <text fill="#f7ead2" fontSize="24" fontWeight="750" x="98" y="58">
              {inducedStrength.toFixed(0)}
            </text>
          </g>
        </svg>
      </div>

      <div className="senior-control-grid">
        <SliderControl
          display={`${speed.toFixed(1)}x`}
          id="induction-speed"
          label="Magnet speed"
          max={7}
          min={1}
          onChange={setSpeed}
          step={0.5}
          value={speed}
        />
        <SliderControl
          display={`${turns} loops`}
          id="induction-turns"
          label="Coil turns"
          max={9}
          min={3}
          onChange={setTurns}
          value={turns}
        />
        <DirectionToggle direction={direction} onChange={setDirection} />
      </div>

      <div className="senior-readouts" aria-label="Induction simulator readouts">
        <span>
          Flux change
          <strong>{(speed * directionSign).toFixed(1)}</strong>
        </span>
        <span>
          Faraday factor
          <strong>{inducedStrength.toFixed(0)}</strong>
        </span>
        <span>
          Polarity
          <strong>
            {leftPolarity} / {rightPolarity}
          </strong>
        </span>
      </div>
    </div>
  )
}

export const seniorModules: SimulationModule[] = [
  {
    id: 'class-11-atomic-structure',
    classLevel: 11,
    subject: 'Chemistry',
    chapter: 'Structure of Atom',
    title: 'Rutherford Scattering and Bohr Spectrum',
    prompt: 'Fire alpha particles, reveal the nucleus, then jump electrons between energy levels.',
    why: 'It connects experimental scattering evidence to discrete atomic energy levels.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/kech102.pdf',
    controls: ['Particle energy', 'Nucleus charge', 'Energy jump'],
    Simulator: AtomSimulator,
  },
  {
    id: 'class-12-induction',
    classLevel: 12,
    subject: 'Physics',
    chapter: 'Electromagnetic Induction',
    title: 'Faraday Flux Engine',
    prompt: 'Move a magnet through a coil and watch flux, induced current, and polarity change.',
    why: 'Students can see that changing magnetic flux, not magnetism alone, drives induced current.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/leph106.pdf',
    controls: ['Magnet speed', 'Coil turns', 'Direction'],
    Simulator: InductionSimulator,
  },
]
