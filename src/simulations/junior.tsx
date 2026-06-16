/* eslint-disable react-refresh/only-export-components -- Simulation metadata is intentionally colocated with its simulator components. */
import { useState, type CSSProperties } from 'react'
import type { SimulationModule, SimulatorProps } from './types'

type CSSVars = CSSProperties & Record<`--${string}`, string | number>

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const HEAT_WATER_PARTICLES = Array.from({ length: 22 }, (_, index) => ({
  delay: `${-(index * 0.19).toFixed(2)}s`,
  duration: `${(2.6 + (index % 5) * 0.26).toFixed(2)}s`,
  left: 12 + ((index * 17) % 76),
  top: 73 + ((index * 11) % 10),
}))

const HEAT_VAPOR_PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  delay: `${-(index * 0.31).toFixed(2)}s`,
  drift: `${index % 2 === 0 ? 18 + (index % 4) * 5 : -16 - (index % 5) * 4}px`,
  duration: `${(3.4 + (index % 6) * 0.28).toFixed(2)}s`,
  left: 16 + ((index * 13) % 70),
  rise: `${68 + (index % 5) * 10}px`,
  top: 65 - ((index * 7) % 13),
}))

const CHARGE_DOTS = Array.from({ length: 12 }, (_, index) => ({
  delayOffset: index / 12,
  restingX: [132, 230, 335, 444, 530, 530, 460, 342, 226, 120, 120, 120][index],
  restingY: [88, 88, 88, 88, 112, 214, 264, 264, 264, 244, 168, 102][index],
}))

type SliderControlProps = {
  accent: string
  label: string
  max: number
  min: number
  onChange: (value: number) => void
  step?: number
  unit: string
  value: number
}

const SliderControl = ({
  accent,
  label,
  max,
  min,
  onChange,
  step = 1,
  unit,
  value,
}: SliderControlProps) => (
  <label className="junior-control" style={{ '--slider-accent': accent } as CSSVars}>
    <span>
      <span>{label}</span>
      <strong>
        {value}
        {unit}
      </strong>
    </span>
    <input
      max={max}
      min={min}
      onChange={(event) => onChange(Number(event.currentTarget.value))}
      step={step}
      type="range"
      value={value}
    />
  </label>
)

type ToggleControlProps = {
  checked: boolean
  label: string
  onChange: (checked: boolean) => void
}

const ToggleControl = ({ checked, label, onChange }: ToggleControlProps) => (
  <label className="junior-toggle">
    <input
      checked={checked}
      onChange={(event) => onChange(event.currentTarget.checked)}
      type="checkbox"
    />
    <span aria-hidden="true" />
    <strong>{label}</strong>
  </label>
)

type ReadoutProps = {
  label: string
  value: string
}

const Readout = ({ label, value }: ReadoutProps) => (
  <div className="junior-readout">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
)

const JuniorSimulatorStyles = () => (
  <style>{`
    .junior-sim {
      color: #f7eddc;
      display: grid;
      gap: 16px;
      text-align: left;
    }

    .junior-visual {
      position: relative;
      min-height: 342px;
      overflow: hidden;
      border: 1px solid rgba(244, 224, 185, 0.18);
      border-radius: 8px;
      background:
        linear-gradient(135deg, rgba(45, 35, 22, 0.38), transparent 38%),
        linear-gradient(180deg, rgba(25, 24, 25, 0.98), rgba(13, 15, 17, 0.98));
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
      contain: content;
    }

    .junior-visual svg {
      display: block;
      height: 100%;
      min-height: 342px;
      width: 100%;
    }

    .junior-control-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .junior-control,
    .junior-toggle,
    .junior-readout {
      border: 1px solid rgba(244, 224, 185, 0.16);
      border-radius: 8px;
      background: rgba(16, 17, 18, 0.76);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }

    .junior-control {
      display: grid;
      gap: 10px;
      padding: 12px;
    }

    .junior-control > span,
    .junior-readout span {
      align-items: center;
      color: rgba(247, 237, 220, 0.68);
      display: flex;
      font-size: 12px;
      justify-content: space-between;
      letter-spacing: 0;
      line-height: 1.2;
      text-transform: uppercase;
    }

    .junior-control strong,
    .junior-readout strong,
    .junior-toggle strong {
      color: #fff7e7;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0;
    }

    .junior-control input[type='range'] {
      accent-color: var(--slider-accent);
      cursor: pointer;
      width: 100%;
    }

    .junior-control input[type='range']:focus-visible,
    .junior-toggle input:focus-visible + span {
      outline: 2px solid #f6c86e;
      outline-offset: 3px;
    }

    .junior-toggle {
      align-items: center;
      cursor: pointer;
      display: flex;
      gap: 10px;
      padding: 12px;
      user-select: none;
    }

    .junior-toggle input {
      block-size: 1px;
      inline-size: 1px;
      opacity: 0;
      position: absolute;
    }

    .junior-toggle span {
      background: rgba(247, 237, 220, 0.22);
      border-radius: 999px;
      display: inline-flex;
      height: 24px;
      position: relative;
      transition: background 180ms cubic-bezier(0.22, 1, 0.36, 1);
      width: 44px;
    }

    .junior-toggle span::after {
      background: #e6dcc8;
      border-radius: 50%;
      content: '';
      height: 18px;
      left: 3px;
      position: absolute;
      top: 3px;
      transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
      width: 18px;
    }

    .junior-toggle input:checked + span {
      background: #e7a93c;
    }

    .junior-toggle input:checked + span::after {
      transform: translateX(20px);
    }

    .junior-readouts {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }

    .junior-readout {
      display: grid;
      gap: 5px;
      padding: 10px 12px;
    }

    .junior-readout strong {
      font-size: 18px;
    }

    .junior-motion-paused .junior-animated {
      animation-play-state: paused !important;
    }

    .junior-reduced-motion .junior-animated {
      animation: none !important;
      transition-duration: 0.01ms !important;
    }

    .junior-reduced-motion .compass-needle,
    .junior-reduced-motion .junior-toggle span,
    .junior-reduced-motion .junior-toggle span::after {
      transition-duration: 0.01ms !important;
    }

    .heat-sun-core {
      filter: drop-shadow(0 0 var(--sun-glow) rgba(245, 174, 58, 0.85));
      opacity: calc(0.48 + var(--heat-level) * 0.52);
    }

    .heat-ray {
      animation: junior-ray-flow 2.9s linear infinite;
      opacity: calc(0.14 + var(--heat-level) * 0.68);
      stroke-dasharray: 18 12;
    }

    .heat-basin {
      fill: var(--water-fill);
    }

    .heat-surface {
      animation: junior-water-shimmer 2.8s linear infinite;
      stroke: var(--surface-stroke);
      stroke-dasharray: 16 9;
    }

    .heat-particle-layer {
      inset: 0;
      pointer-events: none;
      position: absolute;
    }

    .heat-water-particle,
    .heat-vapor-particle {
      border-radius: 999px;
      display: block;
      position: absolute;
    }

    .heat-water-particle {
      animation: junior-water-jostle var(--particle-duration) cubic-bezier(0.25, 1, 0.5, 1) infinite;
      background: var(--water-particle);
      box-shadow: 0 0 10px rgba(112, 226, 235, 0.28);
      height: 6px;
      opacity: 0.66;
      width: 6px;
    }

    .heat-vapor-particle {
      animation: junior-vapor-rise var(--particle-duration) cubic-bezier(0.25, 1, 0.5, 1) infinite;
      background: rgba(232, 251, 249, 0.82);
      box-shadow: 0 0 14px rgba(255, 246, 215, 0.28);
      height: 7px;
      opacity: calc(0.08 + var(--evaporation-level) * 0.76);
      width: 7px;
    }

    .heat-flow-cell {
      animation: junior-flow-dash var(--flow-duration) linear infinite;
      filter: drop-shadow(0 0 8px rgba(239, 190, 112, 0.42));
      opacity: var(--cell-opacity);
      stroke-dasharray: 13 12;
    }

    .heat-mist {
      opacity: calc(var(--humidity-level) * 0.55);
    }

    .circuit-wire {
      fill: none;
      stroke: #d6be8b;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 10;
    }

    .circuit-wire-flow {
      animation: junior-circuit-dash var(--charge-duration) linear infinite;
      fill: none;
      opacity: calc(0.22 + var(--current-strength) * 0.68);
      stroke: #69e6ff;
      stroke-dasharray: 12 20;
      stroke-linecap: round;
      stroke-width: 3;
    }

    .circuit-coil {
      fill: none;
      filter: drop-shadow(0 0 var(--coil-glow-radius) rgba(255, 116, 57, 0.86));
      opacity: calc(0.58 + var(--coil-glow) * 0.42);
      stroke: var(--coil-color);
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 13;
    }

    .circuit-coil-core {
      fill: none;
      opacity: calc(0.16 + var(--coil-glow) * 0.72);
      stroke: #fff0b8;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 3;
    }

    .circuit-field-ring {
      animation: junior-field-dash var(--field-duration) linear infinite;
      fill: none;
      opacity: var(--field-opacity);
      stroke: #75e0d4;
      stroke-dasharray: 8 12;
      stroke-width: 2;
      transform-origin: 320px 240px;
    }

    .circuit-charge {
      filter: drop-shadow(0 0 8px rgba(100, 228, 255, 0.86));
      opacity: calc(0.32 + var(--current-strength) * 0.68);
    }

    .compass-needle {
      transform: rotate(var(--needle-angle));
      transform-box: view-box;
      transform-origin: 505px 155px;
      transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
    }

    @keyframes junior-ray-flow {
      to {
        stroke-dashoffset: -30;
      }
    }

    @keyframes junior-water-shimmer {
      to {
        stroke-dashoffset: -25;
      }
    }

    @keyframes junior-water-jostle {
      0%,
      100% {
        transform: translate3d(-2px, 0, 0) scale(0.9);
      }
      50% {
        transform: translate3d(3px, -7px, 0) scale(1.16);
      }
    }

    @keyframes junior-vapor-rise {
      0% {
        transform: translate3d(0, 0, 0) scale(0.72);
      }
      72% {
        opacity: calc(0.1 + var(--evaporation-level) * 0.82);
      }
      100% {
        opacity: 0;
        transform: translate3d(var(--drift), calc(-1 * var(--rise)), 0) scale(1.42);
      }
    }

    @keyframes junior-flow-dash {
      to {
        stroke-dashoffset: -50;
      }
    }

    @keyframes junior-circuit-dash {
      to {
        stroke-dashoffset: -64;
      }
    }

    @keyframes junior-field-dash {
      to {
        stroke-dashoffset: -80;
      }
    }

    @media (max-width: 760px) {
      .junior-control-grid,
      .junior-readouts {
        grid-template-columns: 1fr;
      }

      .junior-visual,
      .junior-visual svg {
        min-height: 300px;
      }
    }
  `}</style>
)

const HeatTransferSimulator = ({ playing, reducedMotion }: SimulatorProps) => {
  const [sunHeat, setSunHeat] = useState(68)
  const [humidity, setHumidity] = useState(34)
  const [airFlow, setAirFlow] = useState(56)
  const [showCells, setShowCells] = useState(true)
  const animated = playing && !reducedMotion

  const evaporation = clamp((sunHeat * 0.86 + (100 - humidity) * 0.74) / 148, 0.08, 1)
  const cellOpacity = showCells ? clamp(0.16 + evaporation * 0.76, 0.2, 0.92) : 0.04
  const flowDuration = `${clamp(7.2 - airFlow / 22 - sunHeat / 48, 2.2, 7.2).toFixed(2)}s`
  const heatLevel = sunHeat / 100
  const waterTemperature = Math.round(24 + sunHeat * 0.56)
  const escapeRate = Math.round(evaporation * 100)

  const style = {
    '--cell-opacity': cellOpacity,
    '--evaporation-level': evaporation,
    '--flow-duration': flowDuration,
    '--heat-level': heatLevel,
    '--humidity-level': humidity / 100,
    '--sun-glow': `${9 + heatLevel * 18}px`,
    '--surface-stroke': `hsl(${188 - heatLevel * 10} 74% ${72 - humidity * 0.12}%)`,
    '--water-fill': `hsl(${194 - heatLevel * 24} 48% ${34 + heatLevel * 10}%)`,
    '--water-particle': `hsl(${186 - heatLevel * 28} 78% ${68 + heatLevel * 5}%)`,
  } as CSSVars

  return (
    <div
      className={`junior-sim heat-sim ${animated ? '' : 'junior-motion-paused'} ${
        reducedMotion ? 'junior-reduced-motion' : ''
      }`}
      style={style}
    >
      <JuniorSimulatorStyles />
      <div
        aria-label="Evaporation chamber with heated water particles, rising vapour, sunlight, and convection cells"
        className="junior-visual"
        role="img"
      >
        <svg aria-hidden="true" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="heat-water-gradient" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#2b8291" />
              <stop offset="100%" stopColor="#b86c3c" stopOpacity="0.9" />
            </linearGradient>
            <marker
              id="heat-arrow"
              markerHeight="8"
              markerWidth="8"
              orient="auto"
              refX="7"
              refY="4"
              viewBox="0 0 8 8"
            >
              <path d="M0 0 L8 4 L0 8 Z" fill="#f2be68" />
            </marker>
          </defs>

          <rect
            fill="rgba(255, 246, 220, 0.03)"
            height="286"
            rx="22"
            stroke="rgba(247, 237, 220, 0.16)"
            width="526"
            x="57"
            y="40"
          />
          <path
            d="M72 236 C158 222 222 254 314 237 C421 218 478 256 568 230 L568 316 L72 316 Z"
            className="heat-basin"
          />
          <path
            className="heat-surface junior-animated"
            d="M76 235 C158 221 222 253 314 236 C421 217 478 255 565 230"
            fill="none"
            strokeLinecap="round"
            strokeWidth="5"
          />
          <g transform="translate(112 88)">
            <circle className="heat-sun-core" cx="0" cy="0" fill="#ffc65a" r="31" />
            {Array.from({ length: 9 }, (_, index) => {
              const angle = (index * Math.PI * 2) / 9
              const x1 = Math.cos(angle) * 45
              const y1 = Math.sin(angle) * 45
              const x2 = Math.cos(angle) * 92
              const y2 = Math.sin(angle) * 92

              return (
                <line
                  className="heat-ray junior-animated"
                  key={index}
                  stroke="#ffcd6d"
                  strokeLinecap="round"
                  strokeWidth="4"
                  x1={x1}
                  x2={x2}
                  y1={y1}
                  y2={y2}
                />
              )
            })}
          </g>

          <g className="heat-mist">
            <path
              d="M160 116 C238 91 316 125 394 103 C464 84 520 104 564 128"
              fill="none"
              stroke="#d8fff6"
              strokeLinecap="round"
              strokeWidth="18"
            />
            <path
              d="M118 164 C208 140 270 174 352 154 C434 133 495 151 552 175"
              fill="none"
              stroke="#d8fff6"
              strokeLinecap="round"
              strokeWidth="15"
            />
          </g>

          <g fill="none" markerEnd="url(#heat-arrow)">
            <path
              className="heat-flow-cell junior-animated"
              d="M215 248 C150 208 153 117 232 93 C306 70 358 137 316 192 C296 219 264 232 215 248"
              stroke="#f2be68"
              strokeLinecap="round"
              strokeWidth="4"
            />
            <path
              className="heat-flow-cell junior-animated"
              d="M404 248 C468 205 463 118 388 94 C315 71 265 138 307 192 C327 219 356 232 404 248"
              stroke="#8ee5d2"
              strokeLinecap="round"
              strokeWidth="4"
            />
          </g>

          <g fill="#f6c86e" opacity="0.68">
            <circle cx="248" cy="292" r="3" />
            <circle cx="322" cy="282" r="4" />
            <circle cx="395" cy="299" r="3" />
            <circle cx="456" cy="278" r="3" />
          </g>
        </svg>

        <div className="heat-particle-layer" aria-hidden="true">
          {HEAT_WATER_PARTICLES.map((particle, index) => (
            <span
              className="heat-water-particle junior-animated"
              key={`water-${index}`}
              style={
                {
                  '--particle-duration': particle.duration,
                  animationDelay: particle.delay,
                  left: `${particle.left}%`,
                  top: `${particle.top}%`,
                } as CSSVars
              }
            />
          ))}
          {HEAT_VAPOR_PARTICLES.map((particle, index) => (
            <span
              className="heat-vapor-particle junior-animated"
              key={`vapor-${index}`}
              style={
                {
                  '--drift': particle.drift,
                  '--particle-duration': particle.duration,
                  '--rise': particle.rise,
                  animationDelay: particle.delay,
                  left: `${particle.left}%`,
                  top: `${particle.top}%`,
                } as CSSVars
              }
            />
          ))}
        </div>
      </div>

      <div className="junior-control-grid" aria-label="Evaporation and convection controls">
        <SliderControl
          accent="#f2b454"
          label="Sun heat"
          max={100}
          min={0}
          onChange={setSunHeat}
          unit="%"
          value={sunHeat}
        />
        <SliderControl
          accent="#95d9e8"
          label="Humidity"
          max={100}
          min={0}
          onChange={setHumidity}
          unit="%"
          value={humidity}
        />
        <SliderControl
          accent="#8ee5d2"
          label="Air flow"
          max={100}
          min={0}
          onChange={setAirFlow}
          unit="%"
          value={airFlow}
        />
        <ToggleControl checked={showCells} label="Convection cells" onChange={setShowCells} />
      </div>

      <div className="junior-readouts" aria-label="Heat transfer readouts">
        <Readout label="Water" value={`${waterTemperature} C`} />
        <Readout label="Escape" value={`${escapeRate}%`} />
        <Readout label="Air loop" value={showCells ? `${airFlow}%` : 'hidden'} />
      </div>
    </div>
  )
}

const ElectricitySimulator = ({ playing, reducedMotion }: SimulatorProps) => {
  const [voltage, setVoltage] = useState(7)
  const [resistance, setResistance] = useState(4)
  const [compass, setCompass] = useState(true)
  const animated = playing && !reducedMotion

  const current = voltage / resistance
  const power = (voltage * voltage) / resistance
  const currentStrength = clamp(current / 4.8, 0.04, 1)
  const coilGlow = clamp(power / 54, 0.08, 1)
  const chargeDuration = `${clamp(6 - currentStrength * 4.7, 1.2, 6).toFixed(2)}s`
  const fieldDuration = `${clamp(7 - currentStrength * 4.6, 1.4, 7).toFixed(2)}s`
  const fieldOpacity = compass ? clamp(0.12 + currentStrength * 0.72, 0.14, 0.86) : 0.05
  const needleAngle = `${Math.round(-34 + currentStrength * 108)}deg`
  const chargePath = 'M 120 88 H 530 V 264 H 120 V 88'

  const style = {
    '--charge-duration': chargeDuration,
    '--coil-glow': coilGlow,
    '--coil-glow-radius': `${4 + coilGlow * 18}px`,
    '--coil-color': `hsl(${28 - coilGlow * 12} 88% ${38 + coilGlow * 22}%)`,
    '--current-strength': currentStrength,
    '--field-duration': fieldDuration,
    '--field-opacity': fieldOpacity,
    '--needle-angle': needleAngle,
  } as CSSVars

  return (
    <div
      className={`junior-sim circuit-sim ${animated ? '' : 'junior-motion-paused'} ${
        reducedMotion ? 'junior-reduced-motion' : ''
      }`}
      style={style}
    >
      <JuniorSimulatorStyles />
      <div
        aria-label="Closed circuit with moving charges, heated coil, magnetic field rings, and compass needle"
        className="junior-visual"
        role="img"
      >
        <svg aria-hidden="true" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="coil-heat-gradient" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#8d5334" />
              <stop offset="50%" stopColor="#ffbf54" />
              <stop offset="100%" stopColor="#ff7948" />
            </linearGradient>
          </defs>

          <rect
            fill="rgba(255, 246, 220, 0.03)"
            height="286"
            rx="22"
            stroke="rgba(247, 237, 220, 0.16)"
            width="526"
            x="57"
            y="40"
          />

          <g opacity={compass ? 1 : 0.28}>
            <ellipse className="circuit-field-ring junior-animated" cx="320" cy="238" rx="74" ry="34" />
            <ellipse className="circuit-field-ring junior-animated" cx="320" cy="238" rx="116" ry="54" />
            <ellipse className="circuit-field-ring junior-animated" cx="320" cy="238" rx="156" ry="74" />
          </g>

          <path className="circuit-wire" d="M120 88 H530 V264 H120 V88" />
          <path className="circuit-wire-flow junior-animated" d="M120 88 H530 V264 H120 V88" />

          <g>
            <line stroke="#e7d8b2" strokeLinecap="round" strokeWidth="8" x1="98" x2="142" y1="138" y2="138" />
            <line stroke="#e7d8b2" strokeLinecap="round" strokeWidth="4" x1="109" x2="131" y1="160" y2="160" />
            <text fill="#f8edd8" fontSize="20" fontWeight="700" x="91" y="122">
              +
            </text>
            <text fill="#f8edd8" fontSize="20" fontWeight="700" x="91" y="181">
              -
            </text>
          </g>

          <path
            className="circuit-coil"
            d="M234 264 C245 219 269 219 280 264 C291 309 315 309 326 264 C337 219 361 219 372 264 C383 309 407 309 418 264"
          />
          <path
            className="circuit-coil-core"
            d="M234 264 C245 219 269 219 280 264 C291 309 315 309 326 264 C337 219 361 219 372 264 C383 309 407 309 418 264"
          />

          <g fill="#69e6ff">
            {CHARGE_DOTS.map((dot, index) => (
              <circle
                className="circuit-charge"
                cx={animated ? undefined : dot.restingX}
                cy={animated ? undefined : dot.restingY}
                key={`charge-${index}`}
                r={4.8 + currentStrength * 1.8}
              >
                {animated ? (
                  <animateMotion
                    begin={`${-(dot.delayOffset * Number.parseFloat(chargeDuration)).toFixed(2)}s`}
                    dur={chargeDuration}
                    path={chargePath}
                    repeatCount="indefinite"
                  />
                ) : null}
              </circle>
            ))}
          </g>

          <g opacity={compass ? 1 : 0.24}>
            <circle cx="505" cy="155" fill="rgba(11, 18, 20, 0.88)" r="44" stroke="#e5d1a1" strokeWidth="3" />
            <circle cx="505" cy="155" fill="none" r="32" stroke="rgba(245, 237, 214, 0.28)" strokeWidth="1.5" />
            <path className="compass-needle" d="M505 112 L516 155 L505 198 L494 155 Z" fill="#ef604a" />
            <circle cx="505" cy="155" fill="#f9edd3" r="5" />
            <text fill="#f8edd8" fontSize="12" fontWeight="700" x="500" y="104">
              N
            </text>
          </g>

          <text fill="rgba(248, 237, 216, 0.74)" fontSize="13" fontWeight="700" x="235" y="49">
            charge flow
          </text>
          <text fill="rgba(248, 237, 216, 0.74)" fontSize="13" fontWeight="700" x="270" y="329">
            heating coil
          </text>
        </svg>
      </div>

      <div className="junior-control-grid" aria-label="Electricity controls">
        <SliderControl
          accent="#69e6ff"
          label="Voltage"
          max={12}
          min={1}
          onChange={setVoltage}
          unit=" V"
          value={voltage}
        />
        <SliderControl
          accent="#ffbf54"
          label="Resistance"
          max={10}
          min={1}
          onChange={setResistance}
          unit=" ohm"
          value={resistance}
        />
        <ToggleControl checked={compass} label="Compass" onChange={setCompass} />
      </div>

      <div className="junior-readouts" aria-label="Circuit readouts">
        <Readout label="Current" value={`${current.toFixed(2)} A`} />
        <Readout label="Power" value={`${power.toFixed(1)} W`} />
        <Readout label="Coil glow" value={`${Math.round(coilGlow * 100)}%`} />
      </div>
    </div>
  )
}

export const juniorModules: SimulationModule[] = [
  {
    id: 'class-7-heat-transfer',
    classLevel: 7,
    subject: 'Physics',
    chapter: 'Heat Transfer in Nature',
    title: 'Evaporation and Convection Chamber',
    prompt: 'Tune sunlight and humidity to see molecules escape and convection cells form.',
    why: 'Students often memorise heat transfer words. Moving particles and flow loops make the mechanism visible.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/gecu107.pdf',
    controls: ['Sun heat', 'Humidity', 'Air flow'],
    Simulator: HeatTransferSimulator,
  },
  {
    id: 'class-8-electricity',
    classLevel: 8,
    subject: 'Physics',
    chapter: 'Electricity: Magnetic and Heating Effects',
    title: 'Live Circuit, Coil Heat, and Magnetic Field',
    prompt: 'Change voltage and resistance while charge flow, heat glow, and field rings respond.',
    why: 'It joins current, heating effect, and magnetic effect in one cause-and-effect scene.',
    ncertUrl: 'https://ncert.nic.in/textbook/pdf/hecu104.pdf',
    controls: ['Voltage', 'Resistance', 'Compass'],
    Simulator: ElectricitySimulator,
  },
]
