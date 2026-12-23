// The online demo has no server: the C++ engine runs in the visitor's browser.
const DEMO = import.meta.env.MODE === 'demo'

async function callBrowser(method, path, body) {
  const { answer } = await import('./browser/desk')
  const { status, data } = await answer(method, path, body)
  return new Response(JSON.stringify(data), { status })
}

const callServer = (method, path, body) => fetch(`/api${path}`, {
  method,
  headers: body ? { 'Content-Type': 'application/json' } : undefined,
  body: body ? JSON.stringify(body) : undefined,
})

async function call(method, path, body) {
  let res
  try {
    res = await (DEMO ? callBrowser : callServer)(method, path, body)
  } catch {
    throw new Error('Could not reach the reservation desk. Check your connection and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(data.error || 'The reservation desk is not answering. Try again in a moment.')
    error.status = res.status
    throw error
  }
  return data
}

export const getChart = () => call('GET', '/status/chart')
export const getTicket = (pnr) => call('GET', `/status/status/${pnr}`).then((r) => r.passenger)
export const bookTicket = (details) => call('POST', '/booking/book', details)
export const cancelTicket = (pnr) => call('DELETE', `/booking/cancel/${pnr}`)
export const fillTrain = () => call('POST', '/admin/demo')
export const getDemo = () => call('GET', '/demo')
export const emptyTrain = () => call('POST', '/admin/reset')
