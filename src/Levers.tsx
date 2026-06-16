import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* ------------------------------------------------------------------ *
 * Three classes of lever, defined by the order of fulcrum / load /
 * effort along the beam. Effort is always drawn so it lifts the load,
 * so torque balance is universal:  tau = E*armE - W*armL.
 *  - Class 1: effort | FULCRUM | load   (MA can be >1 or <1)
 *  - Class 2: FULCRUM | load | effort   (MA always > 1)
 *  - Class 3: FULCRUM | effort | load   (MA always < 1)
 * ------------------------------------------------------------------ */

type LeverClass = 1 | 2 | 3
type Config = { name: string; example: string; beamOffset: number; xE: number; xL: number }

const CONFIG: Record<LeverClass, Config> = {
  1: { name: 'Class 1', example: 'Fulcrum between · seesaw, scissors, crowbar', beamOffset: 0, xE: -2.0, xL: 1.0 },
  2: { name: 'Class 2', example: 'Load between · wheelbarrow, bottle opener, nutcracker', beamOffset: 2.2, xE: 2.4, xL: 1.0 },
  3: { name: 'Class 3', example: 'Effort between · stapler, forceps, fishing rod', beamOffset: 2.2, xE: 1.0, xL: 2.4 },
}

const PIVOT_Y = 0.95

export default function Levers() {
  const mountRef = useRef<HTMLDivElement>(null)

  const [klass, setKlass] = useState<LeverClass>(1)
  const [load, setLoad] = useState(60)
  const [effort, setEffort] = useState(60)

  const live = useRef({ klass: 1 as LeverClass, load: 60, effort: 60 })
  useEffect(() => {
    live.current = { klass, load, effort }
  }, [klass, load, effort])

  const maRef = useRef<HTMLSpanElement>(null)
  const armRef = useRef<HTMLSpanElement>(null)
  const balRef = useRef<HTMLSpanElement>(null)
  const stateRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const mount = mountRef.current!

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.32
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#070809')
    scene.fog = new THREE.Fog('#070809', 8, 22)

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0.4, 1.5, 8.6)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const orbit = new OrbitControls(camera, renderer.domElement)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.06
    orbit.enablePan = false
    orbit.minDistance = 5
    orbit.maxDistance = 14
    orbit.maxPolarAngle = Math.PI * 0.6
    orbit.target.set(0.3, 0.85, 0)

    scene.add(new THREE.AmbientLight(0xffffff, 0.42))
    const key = new THREE.DirectionalLight(0xffffff, 2.3)
    key.position.set(3, 6, 5)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xfff0dd, 1.0)
    fill.position.set(-2, 3, 6)
    scene.add(fill)
    const rim = new THREE.DirectionalLight(0x9fc4ff, 1.0)
    rim.position.set(-5, 2, -4)
    scene.add(rim)

    const disposables: Array<{ dispose: () => void }> = [envTex]
    const keep = <T extends { dispose: () => void }>(o: T) => {
      disposables.push(o)
      return o
    }

    // materials
    const wood = new THREE.MeshStandardMaterial({ color: '#c98a47', metalness: 0.1, roughness: 0.5, envMapIntensity: 1.3 })
    const steel = new THREE.MeshStandardMaterial({ color: '#dde2ea', metalness: 1, roughness: 0.2, envMapIntensity: 1.6 })
    const loadMat = new THREE.MeshStandardMaterial({ color: '#ec5c52', metalness: 0.6, roughness: 0.3, envMapIntensity: 1.3 })
    const effortMat = new THREE.MeshStandardMaterial({
      color: '#5fd0ee',
      metalness: 0.5,
      roughness: 0.25,
      emissive: '#2a93b4',
      emissiveIntensity: 0.7,
      envMapIntensity: 1.4,
    })
    const floorMat = new THREE.MeshStandardMaterial({ color: '#090b0e', metalness: 0.55, roughness: 0.42, envMapIntensity: 1.2 })

    // floor
    const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(40, 40)), floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0
    scene.add(floor)

    // fulcrum wedge (triangular prism) sitting on the floor, apex at the pivot
    const tri = new THREE.Shape()
    tri.moveTo(-0.55, 0)
    tri.lineTo(0.55, 0)
    tri.lineTo(0, PIVOT_Y - 0.06)
    tri.closePath()
    const wedgeGeo = keep(new THREE.ExtrudeGeometry(tri, { depth: 0.5, bevelEnabled: false }))
    wedgeGeo.translate(0, 0, -0.25)
    const wedge = new THREE.Mesh(wedgeGeo, steel)
    scene.add(wedge)

    // the beam pivots about the fulcrum apex
    const beamPivot = new THREE.Group()
    beamPivot.position.set(0, PIVOT_Y, 0)
    scene.add(beamPivot)

    const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(5.1, 0.17, 0.55)), wood)
    beamPivot.add(beam)

    const pin = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 20)), steel)
    pin.rotation.x = Math.PI / 2
    beamPivot.add(pin)

    // a marker that sits on the beam at a given arm, kept upright as the beam tilts
    function marker(): { root: THREE.Group; upright: THREE.Group } {
      const root = new THREE.Group()
      const upright = new THREE.Group()
      root.add(upright)
      beamPivot.add(root)
      return { root, upright }
    }

    // load: a weight hanging under the beam on a short rod
    const loadM = marker()
    const loadRod = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12)), steel)
    loadRod.position.y = -0.33
    loadM.upright.add(loadRod)
    const weight = new THREE.Mesh(keep(new THREE.BoxGeometry(0.5, 0.5, 0.5)), loadMat)
    weight.position.y = -0.72
    loadM.upright.add(weight)

    // effort: an arrow (shaft + head) showing the applied force
    const effortM = marker()
    const arrow = new THREE.Group()
    const shaft = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 16)), effortMat)
    shaft.position.y = 0.6
    arrow.add(shaft)
    const head = new THREE.Mesh(keep(new THREE.ConeGeometry(0.19, 0.42, 22)), effortMat)
    head.position.y = 1.36
    arrow.add(head)
    effortM.upright.add(arrow)

    // animation
    const clock = new THREE.Clock()
    let angle = 0
    let vel = 0
    let raf = 0
    let acc = 0
    let lastKlass: LeverClass | 0 = 0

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
      const { klass: k, load: W, effort: E } = live.current
      const cfg = CONFIG[k]
      const armE = Math.abs(cfg.xE)
      const armL = Math.abs(cfg.xL)

      // re-layout when the class changes
      if (k !== lastKlass) {
        lastKlass = k
        beam.position.x = cfg.beamOffset
        loadM.root.position.x = cfg.xL
        effortM.root.position.x = cfg.xE
        // effort points down if it is on the far side of the fulcrum, else up
        arrow.rotation.z = cfg.xE < 0 ? Math.PI : 0
        arrow.position.y = cfg.xE < 0 ? -0.15 : 0.15
      }

      // scale the force glyphs with the slider values
      const wScale = 0.6 + (W / 100) * 0.9
      weight.scale.setScalar(wScale)
      weight.position.y = -0.45 - wScale * 0.27
      loadRod.position.y = -0.2 - wScale * 0.06
      const eScale = 0.5 + (E / 150) * 1.2
      arrow.scale.y = eScale

      // torque balance, with flywheel-free damped rotation, clamped to a rest
      const tau = E * armE - W * armL
      vel += tau * 0.004 * dt
      vel *= 1 - Math.min(1, dt * 3.5)
      angle += vel * dt
      const limit = 0.3
      if (angle > limit) {
        angle = limit
        vel = 0
      } else if (angle < -limit) {
        angle = -limit
        vel = 0
      }
      beamPivot.rotation.z = angle
      // keep the hanging weight and the force arrow upright
      loadM.upright.rotation.z = -angle
      effortM.upright.rotation.z = -angle

      orbit.update()
      renderer.render(scene, camera)

      acc += dt
      if (acc > 0.12) {
        acc = 0
        const ma = armE / armL
        const balance = (W * armL) / armE
        if (maRef.current) maRef.current.textContent = `${ma.toFixed(2)}×`
        if (armRef.current) armRef.current.textContent = `${armE.toFixed(1)} : ${armL.toFixed(1)}`
        if (balRef.current) balRef.current.textContent = `${Math.round(balance)} N`
        if (stateRef.current) {
          stateRef.current.textContent =
            Math.abs(tau) < 6 ? 'Balanced' : tau > 0 ? 'Load rising' : 'Load dropping'
          stateRef.current.dataset.state = Math.abs(tau) < 6 ? 'ok' : tau > 0 ? 'up' : 'down'
        }
      }
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      orbit.dispose()
      disposables.forEach((d) => d.dispose())
      ;[wood, steel, loadMat, effortMat, floorMat].forEach((m) => m.dispose())
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  const cfg = CONFIG[klass]

  return (
    <div className="lever-stage">
      <div className="lever-canvas" ref={mountRef} />

      <div className="lever-panel">
        <header className="glass-head">
          <span className="panel-dot dot-fulcrum" aria-hidden="true" />
          <div>
            <h1>Levers</h1>
            <p>Three classes of simple machine</p>
          </div>
        </header>

        <div className="seg" role="group" aria-label="Lever class">
          {([1, 2, 3] as LeverClass[]).map((n) => (
            <button
              key={n}
              type="button"
              className={n === klass ? 'seg__btn on' : 'seg__btn'}
              onClick={() => setKlass(n)}
            >
              Class {n}
            </button>
          ))}
        </div>
        <p className="seg-example">{cfg.example}</p>

        <div className="readout-grid">
          <div className="readout">
            <span className="readout__label">Mech. advantage</span>
            <strong>
              <span ref={maRef}>2.00×</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Effort : load arm</span>
            <strong>
              <span ref={armRef}>2.0 : 1.0</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Effort to balance</span>
            <strong className="cold">
              <span ref={balRef}>30 N</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">State</span>
            <strong>
              <span className="lever-state" ref={stateRef} data-state="ok">
                Balanced
              </span>
            </strong>
          </div>
        </div>

        <div className="control-row">
          <label htmlFor="load">Load</label>
          <span className="control-row__value hot-val">{load} N</span>
          <input id="load" type="range" min={10} max={100} value={load} onChange={(e) => setLoad(Number(e.target.value))} />
        </div>

        <div className="control-row">
          <label htmlFor="effort">Effort</label>
          <span className="control-row__value cool-val">{effort} N</span>
          <input
            id="effort"
            type="range"
            min={0}
            max={150}
            value={effort}
            onChange={(e) => setEffort(Number(e.target.value))}
          />
        </div>

        <ul className="legend">
          <li>
            <span className="panel-dot dot-fulcrum" /> Fulcrum
          </li>
          <li>
            <span className="panel-dot dot-load" /> Load
          </li>
          <li>
            <span className="panel-dot dot-effort" /> Effort
          </li>
        </ul>

        <p className="engine-hint">Drag to orbit · scroll to zoom</p>
      </div>
    </div>
  )
}
