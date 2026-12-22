import { useEffect, useState } from 'react'
import { reducedMotion } from '../lib/motion'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const randomLetter = () => LETTERS[Math.floor(Math.random() * LETTERS.length)]

// One line of a split-flap station board. Every change of text makes the flaps
// turn through random letters and settle from left to right.
export default function Flaps({ text, length }) {
  const target = text.toUpperCase().slice(0, length).padEnd(length)
  const [shown, setShown] = useState(' '.repeat(length))

  useEffect(() => {
    let step = 0
    const timer = setInterval(() => {
      step++
      const settled = reducedMotion() ? length : step - 5
      setShown((old) => [...target].map((char, i) => {
        if (i < settled) return char
        return char === ' ' && old[i] === ' ' ? ' ' : randomLetter()
      }).join(''))
      if (settled >= length) clearInterval(timer)
    }, 55)
    return () => clearInterval(timer)
  }, [target, length])

  return (
    <span className="flaps" role="img" aria-label={text}>
      {[...shown].map((char, i) => <i key={i}><span key={char}>{char}</span></i>)}
    </span>
  )
}
