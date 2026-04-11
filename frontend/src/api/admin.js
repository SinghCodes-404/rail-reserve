import client from './client'

export const resetSystem = () =>
  client.post('/admin/reset')
