import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDemo } from '../api'
import Coach from '../components/Coach'
import Platform from '../components/Platform'
import { useMoves } from '../lib/useMoves'

// Plays an evening at the station. The steps come from the booking engine.
export default function Demo() {
  const [demo, setDemo] = useState(null)
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)

  const load = useCallback(() => {
    getDemo().then((d) => { setDemo(d); setError('') }, (err) => setError(err.message))
  }, [])
  useEffect(load, [load])

  if (error) return <p className="error banner" role="alert">{error} <button className="link" onClick={load}>Try again</button></p>
  if (!demo) return null
  return <Evening key={round} demo={demo} onReplay={() => setRound(round + 1)} />
}

function Evening({ demo, onReplay }) {
  const { steps } = demo
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(false)
  const scene = useRef(null)
  useMoves(scene, true)

  const { time, text, hold, scene: train, chart } = steps[index]
  const follow = useMemo(() => new Set(demo.follow), [demo])

  useEffect(() => {
    if (paused || done) return
    const timer = setTimeout(() => {
      if (index + 1 < steps.length) setIndex(index + 1)
      else setDone(true)
    }, hold)
    return () => clearTimeout(timer)
  }, [index, paused, done, hold, steps.length])

  return (
    <>
      <section className="journey demo-bar">
        <span className="flaps clock" role="img" aria-label={time}>
          {[...time].map((char, i) => <i key={i}><span key={char}>{char}</span></i>)}
        </span>
        <div className="caption">
          <h1 key={text} aria-live="polite">{done ? 'Now it is your turn.' : text}</h1>
          {index === 0 && <p>This is a live demo on its own train. Your bookings are not touched.</p>}
        </div>
        <div className="offer">
          {done
            ? <button className="plain" onClick={onReplay}>Play again</button>
            : <button className="plain" onClick={() => setPaused(!paused)}>{paused ? 'Continue' : 'Pause'}</button>}
          <Link className={done ? 'button' : 'button plain'} to="/">{done ? 'Book a ticket' : 'Leave demo'}</Link>
        </div>
      </section>
      <div className="progress"><i style={{ transform: `scaleX(${(index + 1) / steps.length})` }} /></div>
      <section className="station" ref={scene}>
        <Coach train={train} chart={chart} mine={follow} type={null} />
        <Platform chart={chart} mine={follow} />
      </section>
    </>
  )
}
