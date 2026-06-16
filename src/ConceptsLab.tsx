import { useMemo, useState } from 'react'
import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  Gauge,
  GraduationCap,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react'
import './ConceptsLab.css'
import { modules } from './simulations/registry'

export default function ConceptsLab({ reducedMotion }: { reducedMotion: boolean }) {
  const [motionEnabled, setMotionEnabled] = useState(!reducedMotion)
  const [activeId, setActiveId] = useState(modules[0]?.id)

  const activeModule = useMemo(
    () => modules.find((module) => module.id === activeId) ?? modules[0],
    [activeId],
  )

  const bySubject = useMemo(
    () =>
      modules.reduce(
        (acc, module) => {
          acc[module.subject] = (acc[module.subject] ?? 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ),
    [],
  )

  const Simulator = activeModule.Simulator

  return (
    <main className="app-shell">
      <aside className="class-rail" aria-label="NCERT class modules">
        <div className="brand-lockup">
          <div>
            <p className="eyebrow">NCERT Sim Lab</p>
            <h1>Concept Bench</h1>
          </div>
        </div>

        <nav className="class-list">
          {modules.map((module) => (
            <button
              className={module.id === activeModule.id ? 'class-tab active' : 'class-tab'}
              key={module.id}
              onClick={() => setActiveId(module.id)}
              type="button"
            >
              <span className="class-number">Class {module.classLevel}</span>
              <span className="class-topic">{module.title}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ))}
        </nav>

        <div className="rail-metrics" aria-label="Coverage">
          <div>
            <strong>{modules.length}</strong>
            <span>class modules</span>
          </div>
          <div>
            <strong>{bySubject.Physics ?? 0}</strong>
            <span>physics</span>
          </div>
          <div>
            <strong>{(bySubject.Chemistry ?? 0) + (bySubject.Mathematics ?? 0)}</strong>
            <span>chem + maths</span>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="module-header">
          <div>
            <div className="module-kicker">
              <GraduationCap size={18} aria-hidden="true" />
              Class {activeModule.classLevel}
              <span>{activeModule.subject}</span>
            </div>
            <h2>{activeModule.title}</h2>
            <p>{activeModule.prompt}</p>
          </div>

          <div className="module-actions">
            <button
              className="icon-button"
              type="button"
              onClick={() => setMotionEnabled((value) => !value)}
              title={motionEnabled ? 'Pause animation' : 'Play animation'}
              aria-label={motionEnabled ? 'Pause animation' : 'Play animation'}
            >
              {motionEnabled ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <a
              className="icon-button"
              href={activeModule.ncertUrl}
              rel="noreferrer"
              target="_blank"
              title="Open NCERT source"
              aria-label="Open NCERT source"
            >
              <ExternalLink size={20} />
            </a>
          </div>
        </header>

        <div className="stage-grid">
          <section className="instrument-panel" aria-label={`${activeModule.title} simulation`}>
            <Simulator playing={motionEnabled} reducedMotion={reducedMotion} />
          </section>

          <aside className="concept-notes">
            <div className="note-block">
              <BookOpen size={19} aria-hidden="true" />
              <div>
                <span>NCERT chapter</span>
                <strong>{activeModule.chapter}</strong>
              </div>
            </div>
            <div className="note-block">
              <Sparkles size={19} aria-hidden="true" />
              <div>
                <span>Why simulate it</span>
                <strong>{activeModule.why}</strong>
              </div>
            </div>
            <div className="note-block">
              <Gauge size={19} aria-hidden="true" />
              <div>
                <span>Student controls</span>
                <ul>
                  {activeModule.controls.map((control) => (
                    <li key={control}>{control}</li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}
