import { useEffect, useState } from 'react'
import './App.css'
import StirlingEngine from './StirlingEngine'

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

function App() {
  const prefersReducedMotion = usePrefersReducedMotion()
  return <StirlingEngine reducedMotion={prefersReducedMotion} />
}

export default App
