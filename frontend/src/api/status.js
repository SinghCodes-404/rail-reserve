import client from './client'

export const getSummary = () =>
  client.get('/status/summary')

export const getPNRStatus = (pnr) =>
  client.get(`/status/status/${pnr}`)

export const getChart = () =>
  client.get('/status/chart')
