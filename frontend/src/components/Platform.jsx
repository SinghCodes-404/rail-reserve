import Person from './Person'

export default function Platform({ chart, mine, onOpen }) {
  return (
    <div className="platform">
      <div className="sign" aria-hidden="true"><b lang="hi">नई दिल्ली</b><b>NEW DELHI</b></div>
      <Queue title="RAC" note="next in line for a berth" people={chart?.rac} total={chart?.stats.racTotal} position="racPosition" mine={mine} onOpen={onOpen} />
      <Queue title="Waiting list" note="next in line for RAC" people={chart?.waitlist} total={chart?.stats.wlTotal} position="wlPosition" mine={mine} onOpen={onOpen} />
    </div>
  )
}

function Queue({ title, note, people = [], total, position, mine, onOpen }) {
  return (
    <section className="queue">
      <h2>{title} {total && <span>{people.length} of {total}</span>}</h2>
      {people.length === 0
        ? <p className="nobody">{total ? 'Nobody is waiting.' : ''}</p>
        : (
          <ol aria-label={`${title}, ${note}`}>
            {people.map((p) => (
              <li key={p.id} data-who={p.id} data-place={`${title[0]} ${p[position]}`} className={mine.has(p.id) ? 'own' : ''}>
                <Person id={p.id} gender={p.gender} />
                <b>{p[position]}</b>
                {mine.has(p.id) && onOpen
                  ? <button onClick={() => onOpen(p.id)} aria-label={`Open ${p.name}'s ticket`}>You</button>
                  : <span>{p.name.split(' ')[0]}</span>}
              </li>
            ))}
          </ol>
        )}
    </section>
  )
}
