import { create } from 'zustand'

const storedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
})()

const useStore = create((set) => ({
  user:        storedUser,
  token:       localStorage.getItem('token') || null,
  signals:     [],
  trades:      [],
  performance: null,

  setAuth: (user, token) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ user, token })
  },

  setUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user))
    set({ user })
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ user: null, token: null, signals: [], trades: [] })
  },

  setSignals:     (signals)     => set({ signals }),
  setTrades:      (trades)      => set({ trades }),
  setPerformance: (performance) => set({ performance }),
}))

export default useStore
