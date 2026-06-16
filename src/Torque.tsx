import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import './Torque.css'

/* ------------------------------------------------------------------ *
 * Torque on a nut:  tau = force x lever-arm.
 *
 * A hex nut is threaded on a stud through a steel plate. A box-spanner
 * grips the nut; a hand grips the handle at an adjustable distance from
 * the nut axis (= the lever arm). A downward force at the grip produces
 * a torque about the nut axis.  If tau >= the nut's break-loose
 * threshold (set by tightness) the nut + wrench spin loose; otherwise
 * the handle just flexes elastically and holds.
 *
 * WORLD SCALE:  1 world unit = 0.1 m  (so 10 world units = 1 metre).
 * The wrench head is centred on the nut's rotation axis, so the grip's
 * world distance from the head x metre-scale is the lever arm in metres.
 * ------------------------------------------------------------------ */

const UNIT_TO_M = 0.1 // 1 world unit = 0.1 m
const MAX_THRESHOLD = 40 // N·m at 100% tightness
const NUT_X = -2.6 // world x of the nut / wrench-head (rotation axis)
const HANDLE_MAX = 5.2 // max handle length in world units (from head)

export default function Torque() {
  const mountRef = useRef<HTMLDivElement>(null)

  const [tightness, setTightness] = useState(55) // %
  const [length, setLength] = useState(4.0) // handle length, world units
  const [grip, setGrip] = useState(3.0) // grip distance from nut, world units
  const [force, setForce] = useState(120) // N

  const live = useRef({ tightness: 55, length: 4.0, grip: 3.0, force: 120 })
  useEffect(() => {
    live.current = { tightness, length, grip, force }
  }, [tightness, length, grip, force])

  const torqueRef = useRef<HTMLSpanElement>(null)
  const threshRef = useRef<HTMLSpanElement>(null)
  const armRef = useRef<HTMLSpanElement>(null)
  const stateRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const mount = mountRef.current!

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#070809')

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(1.2, 5.4, 8.6)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const orbit = new OrbitControls(camera, renderer.domElement)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.06
    orbit.enablePan = false
    orbit.minDistance = 5
    orbit.maxDistance = 16
    orbit.maxPolarAngle = Math.PI * 0.49
    orbit.target.set(-0.4, 0.6, 0)

    scene.add(new THREE.AmbientLight(0xffffff, 0.22))
    const key = new THREE.DirectionalLight(0xffffff, 1.7)
    key.position.set(4, 7, 5)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x88aaff, 0.6)
    rim.position.set(-5, 3, -4)
    scene.add(rim)

    const disposables: Array<{ dispose: () => void }> = [envTex]
    const keep = <T extends { dispose: () => void }>(o: T) => {
      disposables.push(o)
      return o
    }

    // ---- materials ----
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: '#1a1d24',
      metalness: 0.85,
      roughness: 0.42,
      clearcoat: 0.4,
      clearcoatRoughness: 0.5,
    })
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0c0e12', metalness: 0.6, roughness: 0.5 })
    const steel = new THREE.MeshStandardMaterial({ color: '#c7ccd6', metalness: 1, roughness: 0.26 })
    const darkSteel = new THREE.MeshStandardMaterial({ color: '#8a909c', metalness: 1, roughness: 0.34 })
    const brass = new THREE.MeshStandardMaterial({ color: '#cda23f', metalness: 1, roughness: 0.32 })
    const studMat = new THREE.MeshStandardMaterial({ color: '#9aa0ac', metalness: 1, roughness: 0.4 })
    const handMat = new THREE.MeshStandardMaterial({
      color: '#4fc3e8',
      metalness: 0.4,
      roughness: 0.32,
      emissive: '#1c6e86',
      emissiveIntensity: 0.55,
    })
    const arrowMat = new THREE.MeshStandardMaterial({
      color: '#ff7a3c',
      metalness: 0.4,
      roughness: 0.35,
      emissive: '#7a2c0c',
      emissiveIntensity: 0.6,
    })

    // ---- floor ----
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, 60)), floorMat)
    floor.rotation.x = -Math.PI / 2
    scene.add(floor)

    // ---- mounting plate ----
    const plate = new THREE.Mesh(keep(new THREE.BoxGeometry(10, 0.35, 4.5)), plateMat)
    plate.position.set(0, 0.175, 0)
    scene.add(plate)
    // a couple of bolt heads on the plate for context
    const boltGeo = keep(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 6))
    ;[
      [3.6, 1.6],
      [3.6, -1.6],
      [-3.9, 1.6],
    ].forEach(([bx, bz]) => {
      const b = new THREE.Mesh(boltGeo, darkSteel)
      b.position.set(bx, 0.44, bz)
      scene.add(b)
    })

    // ---- stud the nut is threaded on ----
    const stud = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.34, 0.34, 1.4, 24)), studMat)
    stud.position.set(NUT_X, 0.75, 0)
    scene.add(stud)

    // ---- nut + wrench assembly, rotating together about the stud axis (Y) ----
    const spin = new THREE.Group()
    spin.position.set(NUT_X, 0.55, 0)
    scene.add(spin)

    // hex nut (cylinder, 6 radial segments)
    const nutGeo = keep(new THREE.CylinderGeometry(0.62, 0.62, 0.46, 6))
    const nut = new THREE.Mesh(nutGeo, brass)
    nut.rotation.y = Math.PI / 6
    nut.position.y = 0.05
    spin.add(nut)

    // ---- wrench (box spanner): head ring + jaws + handle ----
    // flex group so the handle can elastically bend when holding
    const flex = new THREE.Group()
    flex.position.y = 0.1
    spin.add(flex)

    // box-ring head around the nut
    const ringGeo = keep(new THREE.TorusGeometry(0.82, 0.16, 8, 6))
    const ring = new THREE.Mesh(ringGeo, steel)
    ring.rotation.x = Math.PI / 2
    flex.add(ring)
    // a thin disc to give the head body
    const headBody = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.98, 0.98, 0.22, 6)), darkSteel)
    headBody.rotation.y = Math.PI / 6
    headBody.position.y = -0.02
    flex.add(headBody)

    // handle: grows along +X from the head. Pivoted at the head so we
    // can scale its length, and bend it about Z for elastic flex.
    const handlePivot = new THREE.Group()
    flex.add(handlePivot)

    const HANDLE_BASE = 1.0 // box geometry base length (unit), scaled to set length
    const handle = new THREE.Mesh(keep(new THREE.BoxGeometry(HANDLE_BASE, 0.22, 0.42)), steel)
    handle.geometry.translate(0.5, 0, 0) // origin at head end
    handlePivot.add(handle)
    // rounded handle tip
    const tip = new THREE.Mesh(keep(new THREE.SphereGeometry(0.22, 16, 12)), darkSteel)
    handlePivot.add(tip)

    // ---- hand grip indicator on the handle ----
    const gripGroup = new THREE.Group()
    handlePivot.add(gripGroup)
    const gripBand = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 18)), handMat)
    gripBand.rotation.x = Math.PI / 2
    gripGroup.add(gripBand)

    // ---- downward force arrow at the grip ----
    const arrow = new THREE.Group()
    const aShaft = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.07, 0.07, 1, 14)), arrowMat)
    aShaft.position.y = 0.7
    arrow.add(aShaft)
    const aHead = new THREE.Mesh(keep(new THREE.ConeGeometry(0.18, 0.34, 18)), arrowMat)
    aHead.position.y = 0.12
    aHead.rotation.z = Math.PI // point downward
    arrow.add(aHead)
    gripGroup.add(arrow)

    // ---- animation state ----
    const clock = new THREE.Clock()
    let angle = 0 // accumulated spin of nut+wrench (rad)
    let angVel = 0 // rad/s
    let raf = 0
    let acc = 0

    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const animate = () => {
      raf = requestAnimationFrame(animate)
      const dt = Math.min(0.05, clock.getDelta())
      const { tightness: tg, length: L, grip: g, force: F } = live.current

      // clamp grip to within the handle length
      const gripDist = Math.min(g, L) // world units from axis
      const arm = gripDist * UNIT_TO_M // metres
      const torque = F * arm // N·m
      const threshold = (tg / 100) * MAX_THRESHOLD // N·m
      const turning = torque >= threshold && threshold >= 0

      // layout: handle length
      handle.scale.x = L
      tip.position.x = L
      gripGroup.position.x = gripDist
      // arrow scales a little with force for feedback
      const fScale = 0.7 + (F / 250) * 1.1
      arrow.scale.set(1, fScale, 1)
      arrow.position.y = 0.55 + fScale * 0.45

      if (turning) {
        // overcome: accelerate, proportional to the torque surplus
        const surplus = torque - threshold
        angVel += surplus * 0.02 * dt
        angVel = Math.min(angVel, 5.5)
        // mild drag so it settles to a steady loosening speed
        angVel *= 1 - Math.min(1, dt * 0.6)
        angle += angVel * dt
        // relax any flex
        flex.rotation.z += (0 - flex.rotation.z) * Math.min(1, dt * 8)
      } else {
        // holds: bleed off any residual spin, show elastic flex of the handle
        angVel *= 1 - Math.min(1, dt * 6)
        angle += angVel * dt
        // flex proportional to how close we are to breaking loose
        const ratio = threshold > 0 ? Math.min(1, torque / threshold) : 0
        const targetFlex = -ratio * 0.09 // bend down under load
        flex.rotation.z += (targetFlex - flex.rotation.z) * Math.min(1, dt * 8)
      }
      spin.rotation.y = angle

      orbit.update()
      renderer.render(scene, camera)

      acc += dt
      if (acc > 0.1) {
        acc = 0
        if (torqueRef.current) torqueRef.current.textContent = `${torque.toFixed(1)} N·m`
        if (threshRef.current) threshRef.current.textContent = `${threshold.toFixed(1)} N·m`
        if (armRef.current) armRef.current.textContent = `${(arm * 100).toFixed(0)} cm`
        if (stateRef.current) {
          stateRef.current.textContent = turning ? 'Turning' : 'Holds'
          stateRef.current.dataset.state = turning ? 'down' : 'ok'
        }
      }
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      orbit.dispose()
      disposables.forEach((d) => d.dispose())
      ;[plateMat, floorMat, steel, darkSteel, brass, studMat, handMat, arrowMat].forEach((m) => m.dispose())
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div className="torque-stage">
      <div className="torque-canvas" ref={mountRef} />

      <div className="torque-panel">
        <header className="glass-head">
          <span className="panel-dot" aria-hidden="true" />
          <div>
            <h1>Torque</h1>
            <p>Force × lever arm on a nut</p>
          </div>
        </header>

        <div className="readout-grid">
          <div className="readout">
            <span className="readout__label">Applied torque</span>
            <strong className="hot">
              <span ref={torqueRef}>36.0 N·m</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Break-loose torque</span>
            <strong>
              <span ref={threshRef}>22.0 N·m</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Lever arm</span>
            <strong className="cold">
              <span ref={armRef}>30 cm</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">State</span>
            <strong>
              <span className="lever-state" ref={stateRef} data-state="down">
                Turning
              </span>
            </strong>
          </div>
        </div>

        <div className="control-row">
          <label htmlFor="tightness">Nut tightness</label>
          <span className="control-row__value">{tightness}%</span>
          <input
            id="tightness"
            type="range"
            min={0}
            max={100}
            value={tightness}
            onChange={(e) => setTightness(Number(e.target.value))}
          />
        </div>

        <div className="control-row">
          <label htmlFor="length">Wrench length</label>
          <span className="control-row__value">{(length * 0.1).toFixed(2)} m</span>
          <input
            id="length"
            type="range"
            min={1.5}
            max={HANDLE_MAX}
            step={0.1}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </div>

        <div className="control-row">
          <label htmlFor="grip">Grip position</label>
          <span className="control-row__value cool-val">{(Math.min(grip, length) * 0.1 * 100).toFixed(0)} cm</span>
          <input
            id="grip"
            type="range"
            min={0.5}
            max={HANDLE_MAX}
            step={0.1}
            value={grip}
            onChange={(e) => setGrip(Number(e.target.value))}
          />
        </div>

        <div className="control-row">
          <label htmlFor="force">Applied force</label>
          <span className="control-row__value hot-val">{force} N</span>
          <input
            id="force"
            type="range"
            min={0}
            max={250}
            value={force}
            onChange={(e) => setForce(Number(e.target.value))}
          />
        </div>

        <ul className="legend">
          <li>
            <span className="panel-dot dot-load" /> Nut + wrench
          </li>
          <li>
            <span className="panel-dot dot-effort" /> Hand grip
          </li>
        </ul>

        <p className="engine-hint">Drag to orbit · scroll to zoom</p>
      </div>
    </div>
  )
}
