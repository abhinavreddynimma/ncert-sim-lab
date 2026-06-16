import type { ComponentType } from 'react'

export type Subject = 'Physics' | 'Chemistry' | 'Mathematics'

export type SimulatorProps = {
  playing: boolean
  reducedMotion: boolean
}

export type SimulationModule = {
  id: string
  classLevel: 7 | 8 | 9 | 10 | 11 | 12
  subject: Subject
  chapter: string
  title: string
  prompt: string
  why: string
  ncertUrl: string
  controls: string[]
  Simulator: ComponentType<SimulatorProps>
}
