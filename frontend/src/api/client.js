import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor: return data directly, extract error message
client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Something went wrong'
    const err = new Error(message)
    err.status = error.response?.status
    err.data = error.response?.data
    return Promise.reject(err)
  }
)

export default client
