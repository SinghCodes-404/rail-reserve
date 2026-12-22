// Code 39 barcode for digits. Each character is five bars and four gaps, three
// of them wide, followed by a narrow gap. `*` starts and ends every code.
const PATTERNS = {
  0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw',
  5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw', 8: 'wnnwnnwnn', 9: 'nnwwnnwnn',
  '*': 'nwnnwnwnn',
}
const WIDE = 2.5

// Returns the bars as { x, width } and the total width.
export function code39(digits) {
  const bars = []
  let x = 0
  for (const char of `*${digits}*`) {
    ;[...PATTERNS[char]].forEach((size, i) => {
      const width = size === 'w' ? WIDE : 1
      if (i % 2 === 0) bars.push({ x, width })
      x += width
    })
    x += 1
  }
  return { bars, width: x - 1 }
}
