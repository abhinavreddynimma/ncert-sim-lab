import { useEffect, useState } from 'react'
import { Atom, BookText, Cog, FlaskConical, Hammer, Rocket, Scale, Wrench } from 'lucide-react'
import './App.css'
import StirlingEngine from './StirlingEngine'
import ConceptsLab from './ConceptsLab'
import Levers from './Levers'
import Torque from './Torque'
import Kinematics from './Kinematics'
import SimpleMachines from './SimpleMachines'
import Ncert9 from './Ncert9'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = () => setReduced(query.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])
  return reduced
}

function useRoute() {
  const [route, setRoute] = useState(() => window.location.hash.replace(/^#\/?/, ''))
  useEffect(() => {
    const onChange = () => setRoute(window.location.hash.replace(/^#\/?/, ''))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

const NAV = [
  { id: 'stirling', label: 'Stirling engine', icon: Cog },
  { id: 'concepts', label: 'Class 7–12 concepts', icon: FlaskConical },
  { id: 'levers', label: 'Levers', icon: Scale },
  { id: 'torque', label: 'Torque', icon: Wrench },
  { id: 'kinematics', label: 'Kinematics JEE', icon: Rocket },
  { id: 'simple-machines', label: 'Simple machines', icon: Hammer },
  { id: 'ncert9', label: 'NCERT Class 9', icon: BookText },
]

const PAGES = [
  {
    id: 'stirling',
    icon: Cog,
    title: 'Alpha Stirling engine',
    blurb: 'A 3D closed-cycle heat engine — crank kinematics, glass cylinders and a heat-driven working gas.',
  },
  {
    id: 'concepts',
    icon: FlaskConical,
    title: 'Class 7–12 concepts',
    blurb: 'Interactive NCERT-aligned physics, chemistry and maths simulations across the senior school years.',
  },
  {
    id: 'levers',
    icon: Scale,
    title: 'Levers & the fulcrum',
    blurb: 'The three classes of lever, set by where the fulcrum, load and effort sit along the beam.',
  },
  {
    id: 'torque',
    icon: Wrench,
    title: 'Torque & the wrench',
    blurb: 'Turn of force — a nut, a wrench of variable length, and a grip applying force along the handle.',
  },
  {
    id: 'kinematics',
    icon: Rocket,
    title: 'Kinematics JEE questions',
    blurb: 'IIT-JEE kinematics problems with animated, interactive diagrams — projectiles, v–t graphs and relative motion.',
  },
  {
    id: 'simple-machines',
    icon: Hammer,
    title: 'Simple machines',
    blurb: 'The six classical machines — lever, wheel & axle, pulley, inclined plane, wedge and screw — each an animated render.',
  },
  {
    id: 'ncert9',
    icon: BookText,
    title: 'NCERT Class 9 Physics',
    blurb: 'Motion, Force, Gravitation, Work & Energy and Sound — every textbook diagram rebuilt as an interactive render.',
  },
]

function App() {
  const reducedMotion = usePrefersReducedMotion()
  const route = useRoute()

  return (
    <div className="site">
      <nav className="topnav">
        <a className="topnav__brand" href="#/">
          <span className="topnav__mark" aria-hidden="true">
            <Atom size={18} />
          </span>
          Sim Lab
        </a>
        <div className="topnav__links">
          {NAV.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.id}
                className={route === item.id ? 'topnav__link active' : 'topnav__link'}
                href={`#/${item.id}`}
              >
                <Icon size={15} aria-hidden="true" />
                {item.label}
              </a>
            )
          })}
        </div>
      </nav>

      <main className="page">
        {route === 'stirling' ? (
          <StirlingEngine reducedMotion={reducedMotion} />
        ) : route === 'concepts' ? (
          <ConceptsLab reducedMotion={reducedMotion} />
        ) : route === 'levers' ? (
          <Levers />
        ) : route === 'torque' ? (
          <Torque />
        ) : route === 'kinematics' ? (
          <Kinematics />
        ) : route === 'simple-machines' ? (
          <SimpleMachines />
        ) : route === 'ncert9' ? (
          <Ncert9 />
        ) : (
          <section className="home">
            <div className="home__hero">
              <p className="home__eyebrow">Interactive science</p>
              <h1>A small lab of simulations you can poke at.</h1>
              <p className="home__lede">
                Three self-contained experiences — a 3D heat engine, an NCERT concept bench, and the
                physics of levers. Pick one to start.
              </p>
            </div>
            <div className="home__grid">
              {PAGES.map((p) => {
                const Icon = p.icon
                return (
                  <a key={p.id} className="home__card" href={`#/${p.id}`}>
                    <span className="home__icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h2>{p.title}</h2>
                    <p>{p.blurb}</p>
                    <span className="home__go">Open →</span>
                  </a>
                )
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
