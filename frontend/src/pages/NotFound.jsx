import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="page empty">
      <h1>This page does not exist</h1>
      <p>The address may be mistyped.</p>
      <Link className="button" to="/">Go to booking</Link>
    </section>
  )
}
