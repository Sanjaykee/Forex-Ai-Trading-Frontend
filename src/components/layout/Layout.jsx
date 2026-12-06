import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Radio, TrendingUp, BookOpen, BarChart2, Settings, LogOut, Bot, Users } from 'lucide-react'
import useStore from '../../store/signalStore'
import { authAPI } from '../../services/api'
import ConfirmModal from '../common/ConfirmModal'

const nav = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard'   },
  { to: '/scanner',     icon: Radio,           label: 'Scanner'     },
  { to: '/signals',     icon: TrendingUp,      label: 'Signals'     },
  { to: '/trades',      icon: BookOpen,        label: 'Trades'      },
  { to: '/performance', icon: BarChart2,        label: 'Performance' },
  { to: '/chat',        icon: Bot,             label: 'AI Chat'     },
  { to: '/settings',    icon: Settings,        label: 'Settings'    },
]

export default function Layout({ children }) {
  const { user, token, setUser, logout } = useStore()
  const [confirmLogout, setConfirmLogout] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (token && !user?.role) {
      authAPI.me()
        .then((res) => setUser(res.data))
        .catch(() => {})
    }
  }, [token])

  const items = user?.role === 'admin'
    ? [...nav, { to: '/admin/users', icon: Users, label: 'Users' }]
    : nav

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen bg-dark">
      <aside className="w-56 bg-card border-r border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h1 className="text-accent font-bold text-lg">🤖 ForexAI</h1>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
              (import.meta.env.VITE_ACTIVE_PROFILE || '').toLowerCase() === 'prod' || import.meta.env.PROD
                ? 'bg-buy/20 text-buy border border-buy/30'
                : 'bg-accent/20 text-accent border border-accent/30'
            }`}>
              {(import.meta.env.VITE_ACTIVE_PROFILE || '').toLowerCase() === 'prod' || import.meta.env.PROD ? 'PROD' : 'LOCAL'}
            </span>
          </div>
          <p className="text-xs text-wait mt-0.5">$1 Risk Per Trade</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {items.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-accent text-white' : 'text-wait hover:text-white hover:bg-border'
                }`}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => setConfirmLogout(true)}
          className="flex items-center gap-3 px-6 py-4 text-sm text-wait hover:text-sell border-t border-border">
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <main className="flex-1 overflow-auto p-6">{children}</main>
      <ConfirmModal
        open={confirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to log out of your ForexAI session?"
        confirmLabel="Logout"
        tone="danger"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false)
          handleLogout()
        }}
      />
    </div>
  )
}
