import axios from 'axios'

const activeProfile = (import.meta.env.VITE_ACTIVE_PROFILE || (import.meta.env.PROD ? 'prod' : 'local')).toLowerCase()
const isProd = activeProfile === 'prod' || activeProfile === 'production'

export const API_BASE_URL =
  (isProd ? import.meta.env.VITE_API_URL_PROD : import.meta.env.VITE_API_URL_LOCAL) ||
  'http://localhost:8001'

const api = axios.create({ baseURL: API_BASE_URL })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const authAPI = {
  checkEmail:  (email) => api.post('/auth/check-email', { email }),
  setPassword: (data)  => api.post('/auth/set-password', data),
  register:    (data)  => api.post('/auth/register', data),
  login:       (data)  => api.post('/auth/login', data),
  me:          ()      => api.get('/auth/me'),
}

export const adminAPI = {
  listUsers:    ()         => api.get('/admin/users'),
  createUser:   (data)     => api.post('/admin/users', data),
  updateUser:   (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser:   (id)       => api.delete(`/admin/users/${id}`),
  resetPassword:(id)       => api.post(`/admin/users/${id}/reset-password`),
  toggleActive: (id)       => api.post(`/admin/users/${id}/toggle-active`),
}

export const signalsAPI = {
  scan:          ()     => api.get('/signals/scan'),
  backtestQuick:     (days) => api.get('/signals/backtest-quick', { params: { days } }),
  backtestYesterday: ()     => api.get('/signals/backtest-yesterday'),
  history:       ()     => api.get('/signals/history'),
  approve:       (id)   => api.post(`/signals/${id}/approve`),
  reject:        (id)   => api.post(`/signals/${id}/reject`),
}

export const tradesAPI = {
  getAll: () => api.get('/trades/'),
}

export const performanceAPI = {
  get: () => api.get('/performance/'),
}

export const settingsAPI = {
  get:                ()     => api.get('/settings/'),
  update:             (data) => api.put('/settings/', data),
  setupMT5:           (data) => api.post('/settings/mt5', data),
  disconnectMT5:      ()     => api.post('/settings/mt5/disconnect'),
  testTelegram:       (data) => api.post('/settings/telegram/test', data),
  setupMetaApi:       (data) => api.post('/settings/metaapi', data),
  disconnectMetaApi:  ()     => api.post('/settings/metaapi/disconnect'),
  getMetaApiStatus:   ()     => api.get('/settings/metaapi/status'),
  setupCtrader:       (data) => api.post('/settings/ctrader', data),
  getCtraderAuthUrl:  ()     => api.get('/settings/ctrader/auth'),
}

export const chatAPI = {
  send: (message) => api.post('/chat/', { message }),
}

export const pairsAPI = {
  getAll: () => api.get('/pairs/'),
}

export default api
