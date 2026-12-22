const CLOTHES = ['#d8432e', '#14478f', '#2f7d5b', '#8a4b9b', '#e08a1e', '#3b8ea5', '#b23a63', '#5b6b3a']
const SKIN = ['#8d5a3a', '#a8714a', '#c08a5e', '#744a30']

// A waiting passenger. The look comes from the id, so it stays the same.
export default function Person({ id, gender }) {
  const n = parseInt(id.slice(0, 6), 16)
  const cloth = CLOTHES[n % CLOTHES.length]
  const skin = SKIN[(n >> 4) % SKIN.length]
  const bag = CLOTHES[(n >> 7) % CLOTHES.length]
  const trousers = (n >> 9) % 2 ? '#26324a' : '#54493f'
  const woman = gender === 'F'

  return (
    <svg className="person" viewBox="0 0 40 74" aria-hidden="true">
      <ellipse cx="20" cy="71" rx="15" ry="2.6" fill="#0002" />
      {woman && <path d="M11 13q0-10 9-10t9 10v14H11z" fill="#231a18" />}
      <path d="M14 44h5.4v26H14zM20.6 44H26v26h-5.4z" fill={trousers} />
      <path d={woman ? 'M12 28q8-5 16 0l3 28H9z' : 'M11 29q9-6 18 0v20H11z'} fill={cloth} />
      <path d={woman ? 'M20 25.600q5 0 8 2.400l3 28H20z' : 'M20 26q5 0 9 3v20h-9z'} fill="#0002" />
      <path d="M17 20h6v7q-3 2.500-6 0z" fill={skin} />
      <circle cx="20" cy="14" r="7.500" fill={skin} />
      <path d={woman ? 'M12 14q0-9 8-9t8 9q-5-1-8-5-3 4-8 5z' : 'M12.300 13q0-9 7.700-9t7.700 9q-3-4-7.700-4t-7.700 4z'} fill="#231a18" />
      {n % 3 === 0 && <><path d="M30 54v-4h5v4" fill="none" stroke="#3b3b3b" strokeWidth="1.500" /><rect x="27" y="54" width="11" height="16" rx="2" fill={bag} /></>}
      {n % 3 === 1 && <><path d="M12 30l15 16" stroke="#3b2c20" strokeWidth="2" /><rect x="24" y="44" width="10" height="9" rx="2" fill={bag} /></>}
    </svg>
  )
}
