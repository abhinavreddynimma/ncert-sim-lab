import './ncert9/ncert9.css'
import Motion from './ncert9/Motion'
import Force from './ncert9/Force'
import Gravitation from './ncert9/Gravitation'
import WorkEnergy from './ncert9/WorkEnergy'
import Sound from './ncert9/Sound'

const CHAPTERS = [
  { id: 'motion', label: 'Motion' },
  { id: 'force', label: 'Force & Laws' },
  { id: 'gravitation', label: 'Gravitation' },
  { id: 'work-energy', label: 'Work & Energy' },
  { id: 'sound', label: 'Sound' },
]

export default function Ncert9() {
  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="n9-page">
      <header className="n9-page-head">
        <p className="n9-eyebrow">NCERT · Class 9 Science</p>
        <h1>Class 9 Physics</h1>
        <p>
          The physics half of the NCERT Class 9 Science textbook — Motion, Force &amp; Laws of Motion,
          Gravitation, Work &amp; Energy and Sound. Every chapter diagram is rebuilt here as an
          animated, interactive render you can play with.
        </p>
      </header>

      <nav className="n9-chapnav" aria-label="Chapters">
        {CHAPTERS.map((c) => (
          <a
            key={c.id}
            href={`#/ncert9`}
            onClick={(e) => {
              e.preventDefault()
              jump(c.id)
            }}
          >
            {c.label}
          </a>
        ))}
      </nav>

      <Motion />
      <Force />
      <Gravitation />
      <WorkEnergy />
      <Sound />
    </div>
  )
}
