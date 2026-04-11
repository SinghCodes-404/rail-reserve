import client from './client'

export const bookTicket = (data) =>
  client.post('/booking/book', data)

export const cancelTicket = (pnr) =>
  client.delete(`/booking/cancel/${pnr}`)
