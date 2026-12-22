import client from './client'

export const resetSystem = () =>
  client.post('/admin/reset')

export const fillTrain = () =>
  client.post('/admin/demo')
