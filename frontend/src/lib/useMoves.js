import { useLayoutEffect, useRef } from 'react'
import { reducedMotion } from './motion'

// Animates passengers from their old place to their new one. Mark each with
// data-who (the passenger) and data-place (where they are); when the place of
// a passenger changes between renders, the new element starts at the old spot.
// With `walkIn`, new passengers come in from the right end of the platform.
export function useMoves(ref, walkIn = false) {
  const last = useRef(new Map())

  useLayoutEffect(() => {
    const now = new Map()
    for (const el of ref.current.querySelectorAll('[data-who]')) {
      const box = el.getBoundingClientRect()
      now.set(el.dataset.who, { el, place: el.dataset.place, x: box.left + scrollX, y: box.top + scrollY })
    }
    if (!reducedMotion()) {
      for (const [who, to] of now) {
        const from = last.current.get(who) ?? (walkIn && entrance(ref.current, to))
        if (!from || from.place === to.place) continue
        to.el.animate(
          [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }],
          { duration: from.place?.[0] === to.place[0] ? 600 : 1300, easing: 'cubic-bezier(.45, 0, .2, 1)' },
        )
      }
    }
    last.current = now
  })
}

function entrance(scene, to) {
  const platform = scene.querySelector('.platform').getBoundingClientRect()
  return { x: platform.right + scrollX, y: to.place.startsWith('berth') ? platform.top + scrollY + 60 : to.y }
}
