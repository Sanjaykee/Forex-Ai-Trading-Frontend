import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import useStore from '../store/signalStore'

export default function Login() {
  // step: 'email' | 'login' | 'setup'
  const [step, setStep]           = useState('email')
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [mobile, setMobile]       = useState('')
  const [accountMeta, setAccountMeta] = useState(null)
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const { setAuth }               = useStore()
  const navigate                  = useNavigate()

  const handleCheckEmail = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await authAPI.checkEmail(email.trim())
      setAccountMeta(res.data)
      setStep(res.data.is_password_set ? 'login' : 'setup')
      setPassword('')
      setConfirmPw('')
      setMobile('')
    } catch (err) {
      setError(err.response?.data?.detail || 'Email not authorized. Contact admin.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await authAPI.login({ email: email.trim(), password })
      const { access_token, user_id, email: userEmail, full_name, role } = res.data
      setAuth({ id: user_id, email: userEmail, full_name, role }, access_token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const handleSetPassword = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPw) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const res = await authAPI.setPassword({
        email: email.trim(),
        password,
        mobile_number: accountMeta?.requires_mobile_verify ? mobile.trim() : null,
      })
      const { access_token, user_id, email: userEmail, full_name, role } = res.data
      setAuth({ id: user_id, email: userEmail, full_name, role }, access_token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to set password')
    } finally {
      setLoading(false)
    }
  }

  const resetToEmail = () => {
    setStep('email')
    setPassword('')
    setConfirmPw('')
    setMobile('')
    setAccountMeta(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4">
      <div className="bg-card border border-border rounded-2xl p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-white mb-1">🤖 ForexAI</h1>
        <p className="text-wait text-sm mb-6">
          {step === 'email' && 'Private Access — Enter your invited email'}
          {step === 'login' && `Welcome back${accountMeta?.full_name ? `, ${accountMeta.full_name}` : ''}`}
          {step === 'setup' && 'Create your new password to activate access'}
        </p>

        {step === 'email' && (
          <form onSubmit={handleCheckEmail} className="space-y-4">
            <input
              className="w-full bg-dark border border-border rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-accent"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && <p className="text-sell text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent hover:bg-accent/80 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Continue'}
            </button>
          </form>
        )}

        {step === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex items-center justify-between bg-dark border border-border rounded-lg px-4 py-2.5 text-sm">
              <span className="text-white truncate">{email}</span>
              <button type="button" onClick={resetToEmail} className="text-accent text-xs hover:underline ml-2 shrink-0">
                Change
              </button>
            </div>
            <input
              className="w-full bg-dark border border-border rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-accent"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
            {error && <p className="text-sell text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent hover:bg-accent/80 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <p className="text-center text-wait text-xs mt-2">
              Forgot password? Contact Admin to reset your password, then return here.
            </p>
          </form>
        )}

        {step === 'setup' && (
          <form onSubmit={handleSetPassword} className="space-y-4">
            <div className="flex items-center justify-between bg-dark border border-border rounded-lg px-4 py-2.5 text-sm">
              <span className="text-white truncate">{email}</span>
              <button type="button" onClick={resetToEmail} className="text-accent text-xs hover:underline ml-2 shrink-0">
                Change
              </button>
            </div>
            {accountMeta?.requires_mobile_verify && (
              <input
                className="w-full bg-dark border border-border rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-accent"
                placeholder="Verify 10-digit Mobile Number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="\d{10}"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                required
              />
            )}
            <input
              className="w-full bg-dark border border-border rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-accent"
              placeholder="New Password (min 6 chars)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <input
              className="w-full bg-dark border border-border rounded-lg px-4 py-3 text-white text-sm outline-none focus:border-accent"
              placeholder="Confirm New Password"
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
            />
            {error && <p className="text-sell text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent hover:bg-accent/80 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Create Password & Login'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
