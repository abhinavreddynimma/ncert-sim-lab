import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* ------------------------------------------------------------------ *
 * Alpha Stirling engine — a single-crank, two-cylinder heat engine.
 * The two cylinders sit in a V, 90° apart, so their pistons run a
 * quarter-cycle out of phase. Geometry and gas particles are derived
 * from one set of constants so the working gas tracks the real bores.
 * ------------------------------------------------------------------ */

// crank centre, crank radius, connecting-rod length (world units)
const C = new THREE.Vector3(0, -0.12, 0)
const CRANK_R = 0.3
const ROD_L = 1.5
const FLYWHEEL_R = 0.86

// cylinder axes, measured from +X. Hot on the left, cold on the right.
const A_HOT = THREE.MathUtils.degToRad(118)
const A_COLD = THREE.MathUtils.degToRad(62)
const BORE_R = 0.185
const CYL_LEN = 1.55
const CYL_CENTER = 1.68 // distance of cylinder mid-point from crank centre
const CYL_TOP = CYL_CENTER + CYL_LEN / 2 // closed (hot/cold) end

const HOT_COLOR = new THREE.Color('#ff6a2c')
const WARM_COLOR = new THREE.Color('#ffd27a')
const COLD_COLOR = new THREE.Color('#56c8e6')

const axisVec = (a: number) => new THREE.Vector3(Math.cos(a), Math.sin(a), 0)
const along = (a: number, s: number) => axisVec(a).multiplyScalar(s).add(C)

// slider-crank: piston distance from crank centre along a cylinder axis
function pistonOffset(theta: number, axisAngle: number) {
  const phi = theta - axisAngle
  return CRANK_R * Math.cos(phi) + Math.sqrt(ROD_L * ROD_L - CRANK_R * CRANK_R * Math.sin(phi) * Math.sin(phi))
}

// soft round sprite for the gas particles
function makeSpriteTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.65)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

type Controls = { heat: number; gas: boolean; glass: boolean; spin: boolean }

export default function StirlingEngine({ reducedMotion }: { reducedMotion: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null)

  const [heat, setHeat] = useState(26)
  const [gas, setGas] = useState(true)
  const [glass, setGlass] = useState(true)

  // live control values read by the render loop without re-running the effect
  const controls = useRef<Controls>({ heat: 26, gas: true, glass: true, spin: !reducedMotion })

  // readout DOM nodes updated directly from the loop (no React re-render churn)
  const rpmRef = useRef<HTMLSpanElement>(null)
  const effRef = useRef<HTMLSpanElement>(null)
  const hotRef = useRef<HTMLSpanElement>(null)
  const coldRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    controls.current.heat = heat
    controls.current.gas = gas
    controls.current.glass = glass
    controls.current.spin = !reducedMotion
  }, [heat, gas, glass, reducedMotion])

  useEffect(() => {
    const mount = mountRef.current!

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0a0c10')

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(1.7, 1.0, 6.6)

    // studio reflections from a procedural room — no external HDR needed
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const controlsOrbit = new OrbitControls(camera, renderer.domElement)
    controlsOrbit.enableDamping = true
    controlsOrbit.dampingFactor = 0.06
    controlsOrbit.enablePan = false
    controlsOrbit.minDistance = 3
    controlsOrbit.maxDistance = 9
    controlsOrbit.maxPolarAngle = Math.PI * 0.62
    controlsOrbit.target.set(0, 0.72, 0)

    // ---- lighting -------------------------------------------------
    scene.add(new THREE.AmbientLight(0xffffff, 0.4))
    const key = new THREE.DirectionalLight(0xffffff, 2.4)
    key.position.set(3, 5, 4)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xfff0dd, 1.1)
    fill.position.set(-2, 3, 5)
    scene.add(fill)
    const rim = new THREE.DirectionalLight(0x9fc4ff, 1.1)
    rim.position.set(-4, 2, -3)
    scene.add(rim)
    const burnerLight = new THREE.PointLight(0xff5a1e, 0, 6, 2)
    burnerLight.position.copy(along(A_HOT, 0.78))
    scene.add(burnerLight)

    const engine = new THREE.Group()
    scene.add(engine)

    const disposables: Array<{ dispose: () => void }> = [envTex]
    const track = <T extends { dispose: () => void }>(o: T) => {
      disposables.push(o)
      return o
    }

    // ---- materials ------------------------------------------------
    const brass = new THREE.MeshStandardMaterial({ color: '#edc25e', metalness: 1, roughness: 0.15, envMapIntensity: 1.6 })
    const brassDark = new THREE.MeshStandardMaterial({ color: '#a8842f', metalness: 1, roughness: 0.3, envMapIntensity: 1.4 })
    const steel = new THREE.MeshStandardMaterial({ color: '#e2e7ee', metalness: 1, roughness: 0.16, envMapIntensity: 1.7 })
    const glassMats: THREE.MeshPhysicalMaterial[] = []
    const makeGlass = () => {
      const m = new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        metalness: 0,
        roughness: 0.04,
        transmission: 1,
        thickness: 0.4,
        ior: 1.5,
        transparent: true,
        opacity: 1,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.5,
      })
      glassMats.push(m)
      return m
    }
    const hotPistonMat = new THREE.MeshStandardMaterial({
      color: '#c0552a',
      metalness: 0.9,
      roughness: 0.35,
      emissive: '#ff4d12',
      emissiveIntensity: 0,
    })

    // ---- flywheel + crank ----------------------------------------
    const flywheel = new THREE.Group()
    const rim3d = new THREE.Mesh(track(new THREE.TorusGeometry(FLYWHEEL_R, 0.05, 28, 140)), brass)
    flywheel.add(rim3d)
    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 32)), brass)
    hub.rotation.x = Math.PI / 2
    flywheel.add(hub)
    const spokeGeo = track(new THREE.BoxGeometry(0.032, FLYWHEEL_R * 2 - 0.1, 0.045))
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(spokeGeo, brass)
      spoke.rotation.z = (i * Math.PI) / 4
      flywheel.add(spoke)
    }
    // crank web + pin ride on the flywheel face, offset by the crank radius
    const crankWeb = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 24)), brassDark)
    crankWeb.rotation.x = Math.PI / 2
    crankWeb.position.set(CRANK_R, 0, 0.18)
    flywheel.add(crankWeb)
    flywheel.position.copy(C)
    flywheel.position.z = 0
    engine.add(flywheel)

    // crank pin lives in world space (both rods pivot on it)
    const crankPin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 20)), steel)
    crankPin.rotation.x = Math.PI / 2
    engine.add(crankPin)

    // ---- support stand -------------------------------------------
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 20)), brass)
    post.position.set(0, C.y - 0.5, 0)
    engine.add(post)
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.62, 0.08, 48)), brass)
    base.position.set(0, C.y - 1.0, 0)
    engine.add(base)

    // ---- a cylinder assembly (body, fins, piston) ----------------
    type Cyl = { piston: THREE.Mesh; axis: number; phase: number }
    const cyls: Cyl[] = []

    function buildCylinder(axisAngle: number, hot: boolean) {
      const dir = axisVec(axisAngle)
      const rot = axisAngle - Math.PI / 2 // align CylinderGeometry's +Y to the axis

      const wall = new THREE.Mesh(
        track(new THREE.CylinderGeometry(BORE_R + 0.035, BORE_R + 0.035, CYL_LEN, 48, 1, true)),
        makeGlass(),
      )
      wall.position.copy(along(axisAngle, CYL_CENTER))
      wall.rotation.z = rot
      engine.add(wall)

      // closed end cap
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(BORE_R + 0.05, BORE_R + 0.05, 0.05, 48)), brass)
      cap.position.copy(along(axisAngle, CYL_TOP + 0.03))
      cap.rotation.z = rot
      engine.add(cap)

      // cooling fins on the cold cylinder
      if (!hot) {
        const finGeo = track(new THREE.TorusGeometry(BORE_R + 0.07, 0.022, 12, 40))
        for (let i = 0; i < 9; i++) {
          const fin = new THREE.Mesh(finGeo, steel)
          fin.position.copy(along(axisAngle, CYL_CENTER - 0.42 + i * 0.1))
          fin.rotation.y = Math.PI / 2
          fin.rotation.z = rot
          engine.add(fin)
        }
      }

      const piston = new THREE.Mesh(
        track(new THREE.CylinderGeometry(BORE_R - 0.005, BORE_R - 0.005, 0.26, 40)),
        hot ? hotPistonMat : steel,
      )
      piston.rotation.z = rot
      engine.add(piston)

      cyls.push({ piston, axis: axisAngle, phase: 0 })
      return dir
    }

    buildCylinder(A_HOT, true)
    buildCylinder(A_COLD, false)

    // ---- connecting rods -----------------------------------------
    const rodGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 1, 16))
    const rods = cyls.map(() => {
      const rod = new THREE.Mesh(rodGeo, steel)
      engine.add(rod)
      return rod
    })

    // ---- glass transfer tube across the tops ---------------------
    const hotTop = along(A_HOT, CYL_TOP)
    const coldTop = along(A_COLD, CYL_TOP)
    const arcMid = hotTop.clone().add(coldTop).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.55, 0))
    const tubeCurve = new THREE.CatmullRomCurve3([hotTop, arcMid, coldTop])
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: '#eef4f8',
      metalness: 0,
      roughness: 0.32,
      transmission: 0.55,
      thickness: 0.6,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 1,
    })
    const tube = new THREE.Mesh(track(new THREE.TubeGeometry(tubeCurve, 96, 0.08, 24, false)), tubeMat)
    engine.add(tube)

    // ---- working-gas particles -----------------------------------
    // a path tracing hot bore -> tube -> cold bore; u=0 hottest, u=1 coldest
    const gasCurve = new THREE.CatmullRomCurve3([
      along(A_HOT, CYL_CENTER - 0.3),
      hotTop,
      arcMid,
      coldTop,
      along(A_COLD, CYL_CENTER - 0.3),
    ])
    const COUNT = 650
    const positions = new Float32Array(COUNT * 3)
    const colors = new Float32Array(COUNT * 3)
    const baseU = new Float32Array(COUNT)
    const jitter = new Float32Array(COUNT * 3)
    const tmpColor = new THREE.Color()
    for (let i = 0; i < COUNT; i++) {
      const u = Math.random()
      baseU[i] = u
      jitter[i * 3] = (Math.random() - 0.5) * BORE_R * 0.8
      jitter[i * 3 + 1] = (Math.random() - 0.5) * BORE_R * 0.8
      jitter[i * 3 + 2] = (Math.random() - 0.5) * BORE_R * 0.8
      if (u < 0.4) tmpColor.copy(HOT_COLOR).lerp(WARM_COLOR, u / 0.4)
      else tmpColor.copy(WARM_COLOR).lerp(COLD_COLOR, (u - 0.4) / 0.6)
      colors[i * 3] = tmpColor.r
      colors[i * 3 + 1] = tmpColor.g
      colors[i * 3 + 2] = tmpColor.b
    }
    const gasGeo = new THREE.BufferGeometry()
    gasGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    gasGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const spriteTex = track(makeSpriteTexture())
    const gasMat = new THREE.PointsMaterial({
      size: 0.05,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
    const gasPoints = new THREE.Points(gasGeo, gasMat)
    gasPoints.frustumCulled = false
    engine.add(gasPoints)
    track(gasGeo)

    // ---- burner glow ---------------------------------------------
    const burner = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.16, 0.32, 24)),
      new THREE.MeshStandardMaterial({ color: '#ff7a2c', emissive: '#ff5a14', emissiveIntensity: 1.4, roughness: 0.6 }),
    )
    burner.position.copy(along(A_HOT, 0.62))
    burner.rotation.z = A_HOT + Math.PI / 2
    engine.add(burner)

    // ---- animation loop ------------------------------------------
    const clock = new THREE.Clock()
    let theta = 0
    let rpm = 0
    let raf = 0
    let readoutAcc = 0
    const pinPos = new THREE.Vector3()
    const pistonPos = new THREE.Vector3()
    const rodMid = new THREE.Vector3()
    const rodDir = new THREE.Vector3()
    const yUp = new THREE.Vector3(0, 1, 0)
    const gasPos = new THREE.Vector3()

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
      const { heat: h, gas: g, glass: gl, spin } = controls.current
      const heat01 = h / 100

      // thermodynamics
      const tHot = Math.round(20 + heat01 * 600)
      const tCold = 20
      const carnot = Math.max(0, 1 - (tCold + 273) / (tHot + 273))
      const efficiency = carnot * 0.42 * 100
      const targetRpm = heat01 < 0.04 ? 0 : heat01 * 510
      rpm += (targetRpm - rpm) * Math.min(1, dt / 2) // flywheel inertia
      const omega = (rpm / 60) * Math.PI * 2
      theta += omega * dt

      // crank + flywheel
      flywheel.rotation.z = theta
      pinPos.set(C.x + CRANK_R * Math.cos(theta), C.y + CRANK_R * Math.sin(theta), 0.18)
      crankPin.position.copy(pinPos)

      // pistons + rods
      cyls.forEach((cyl, i) => {
        const s = pistonOffset(theta, cyl.axis)
        pistonPos.copy(axisVec(cyl.axis)).multiplyScalar(s).add(C)
        cyl.piston.position.copy(pistonPos)

        const rod = rods[i]
        rodMid.addVectors(pinPos, pistonPos).multiplyScalar(0.5)
        rod.position.copy(rodMid)
        rodDir.subVectors(pistonPos, pinPos)
        const len = rodDir.length()
        rod.scale.y = len
        rod.quaternion.setFromUnitVectors(yUp, rodDir.normalize())
      })

      // burner + hot piston glow
      const flicker = 0.85 + 0.15 * Math.sin(theta * 7)
      burnerLight.intensity = heat01 * 6 * flicker
      ;(burner.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + heat01 * 2 * flicker
      hotPistonMat.emissiveIntensity = heat01 * 1.3

      // glass refraction toggle
      glassMats.forEach((m) => {
        m.transmission = gl ? 1 : 0
        m.roughness = gl ? 0.04 : 0.5
        m.opacity = gl ? 1 : 0.28
        m.color.set(gl ? '#ffffff' : '#aebccc')
      })

      // working gas: shuttle particles between hot and cold with the crank
      gasPoints.visible = g
      if (g) {
        const breathe = 0.16 * Math.sin(theta) // bulk gas displacement
        const arr = gasGeo.attributes.position.array as Float32Array
        for (let i = 0; i < COUNT; i++) {
          let u = baseU[i] + breathe + 0.04 * Math.sin(theta * 2 + baseU[i] * 12)
          u = u < 0 ? 0 : u > 1 ? 1 : u
          gasCurve.getPointAt(u, gasPos)
          arr[i * 3] = gasPos.x + jitter[i * 3]
          arr[i * 3 + 1] = gasPos.y + jitter[i * 3 + 1]
          arr[i * 3 + 2] = gasPos.z + jitter[i * 3 + 2]
        }
        gasGeo.attributes.position.needsUpdate = true
        gasMat.opacity = 0.18 + heat01 * 0.32
      }

      if (spin) controlsOrbit.autoRotate = false
      controlsOrbit.update()
      renderer.render(scene, camera)

      // throttle text readouts to ~10 Hz
      readoutAcc += dt
      if (readoutAcc > 0.1) {
        readoutAcc = 0
        if (rpmRef.current) rpmRef.current.textContent = `${Math.round(rpm)}`
        if (effRef.current) effRef.current.textContent = `${efficiency.toFixed(1)}%`
        if (hotRef.current) hotRef.current.textContent = `${tHot} °C`
        if (coldRef.current) coldRef.current.textContent = `${tCold} °C`
      }
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controlsOrbit.dispose()
      disposables.forEach((d) => d.dispose())
      brass.dispose()
      brassDark.dispose()
      steel.dispose()
      hotPistonMat.dispose()
      glassMats.forEach((m) => m.dispose())
      tubeMat.dispose()
      gasMat.dispose()
      ;(burner.material as THREE.Material).dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div className="engine-stage">
      <div className="engine-canvas" ref={mountRef} />

      <div className="engine-panel">
        <header className="engine-panel__head">
          <span className="engine-panel__dot" aria-hidden="true" />
          <div>
            <h1>Alpha Stirling</h1>
            <p>Closed-cycle heat engine</p>
          </div>
        </header>

        <div className="readout-grid">
          <div className="readout">
            <span className="readout__label">Speed</span>
            <strong>
              <span ref={rpmRef}>0</span> <em>RPM</em>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Efficiency</span>
            <strong>
              <span ref={effRef}>0%</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Expansion</span>
            <strong className="hot">
              <span ref={hotRef}>20 °C</span>
            </strong>
          </div>
          <div className="readout">
            <span className="readout__label">Compression</span>
            <strong className="cold">
              <span ref={coldRef}>20 °C</span>
            </strong>
          </div>
        </div>

        <div className="control-row">
          <label htmlFor="burner">Burner heat</label>
          <span className="control-row__value">{heat}%</span>
          <input
            id="burner"
            type="range"
            min={0}
            max={100}
            value={heat}
            onChange={(e) => setHeat(Number(e.target.value))}
          />
        </div>

        <button
          type="button"
          className={`toggle-row ${gas ? 'on' : ''}`}
          onClick={() => setGas((v) => !v)}
          aria-pressed={gas}
        >
          <span>Working gas</span>
          <span className="switch" />
        </button>

        <button
          type="button"
          className={`toggle-row ${glass ? 'on' : ''}`}
          onClick={() => setGlass((v) => !v)}
          aria-pressed={glass}
        >
          <span>Glass refraction</span>
          <span className="switch" />
        </button>

        <p className="engine-hint">Drag to orbit · scroll to zoom</p>
      </div>
    </div>
  )
}
