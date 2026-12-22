import { BAYS, lower, shortName, titleCase } from '../lib/tickets'

// `train` is where the train is: away, arriving, station or leaving.
// Without onPick and onOpen the coach is only for looking at.
export default function Coach({ train = 'station', chart, mine, type, onPick, onOpen }) {
  const closed = train === 'away' || train === 'arriving'
  const berths = new Map((chart?.confirmed ?? []).map((b) => [b.berthNumber, b]))

  return (
    <div className="track">
      <div className={train === 'station' ? 'train' : `train ${train}`}>
        <Engine />
        <div className="coach">
          <div className="roof" />
          <div className="body">
            <Door />
            <div className="bays">
              {BAYS.map((numbers) => (
                <div className="bay" key={numbers[0]}>
                  {numbers.map((number) => (
                    <Berth
                      key={number}
                      number={number}
                      berth={berths.get(number)}
                      mine={mine}
                      dimmed={type !== null && berths.get(number)?.berthType !== type}
                      onPick={onPick}
                      onOpen={onOpen}
                    />
                  ))}
                  {closed && <div className="window" />}
                </div>
              ))}
            </div>
            <Door />
          </div>
          <Wheels />
        </div>
        <NextCoach />
      </div>
    </div>
  )
}

function Berth({ number, berth, mine, dimmed, onPick, onOpen }) {
  if (!berth) return <div className="berth" />
  if (!berth.occupied) {
    return (
      <button
        className={`berth free ${dimmed ? 'dimmed' : ''}`}
        onClick={() => onPick(berth)}
        disabled={!onPick}
        aria-label={`Book berth ${number}, ${lower(berth.berthType)}`}
      >
        <b>{number}</b><span>{titleCase(berth.berthType)}</span>
      </button>
    )
  }
  const own = mine.has(berth.id)
  const opens = own && onOpen
  const Tag = opens ? 'button' : 'div'
  return (
    <div className={`berth taken ${own ? 'own' : ''} ${dimmed ? 'dimmed' : ''}`}>
      <Tag
        data-who={berth.id}
        data-place={`berth ${number}`}
        title={opens ? `Open ${berth.name}'s ticket` : 'Booked'}
        onClick={opens ? () => onOpen(berth.id) : undefined}
      >
        <b>{number}</b><span>{shortName(berth.name)}</span>
      </Tag>
    </div>
  )
}

const Door = () => <div className="door"><i /></div>

const Wheels = () => (
  <div className="wheels" aria-hidden="true">
    <span><i /><i /></span><span><i /><i /></span>
  </div>
)

function Engine() {
  return (
    <div className="engine" aria-hidden="true">
      <svg viewBox="0 0 420 312" preserveAspectRatio="none">
        <path d="M120 44l40-34 40 34M230 44l30-26 30 26" fill="none" stroke="#39414d" strokeWidth="5" />
        <path d="M108 9h110" stroke="#39414d" strokeWidth="5" />
        <path d="M60 44h350v232H16l6-120z" fill="#d8432e" />
        <path d="M60 44h350v18H54z" fill="#8f2415" />
        <path d="M20 190h390v26H18z" fill="#f4ead2" />
        <path d="M58 78h62v66H34z" fill="#20303f" />
        <path d="M58 78h28l-30 66H34z" fill="#55708a" />
        {[170, 230, 290, 350].map((x) => <g key={x}><rect x={x} y="84" width="44" height="60" rx="4" fill="#a83120" /><path d={`M${x + 6} 98h32M${x + 6} 112h32M${x + 6} 126h32`} stroke="#d8432e" strokeWidth="5" /></g>)}
        <circle cx="30" cy="170" r="10" fill="#fff3b8" />
        <rect x="8" y="272" width="402" height="14" fill="#1c2430" />
      </svg>
      <Wheels />
    </div>
  )
}

const NextCoach = () => (
  <div className="coach next" aria-hidden="true">
    <div className="roof" />
    <div className="body"><Door /><div className="bays">{BAYS.map((b) => <div className="bay" key={b[0]}><div className="window" /></div>)}</div></div>
    <Wheels />
  </div>
)
