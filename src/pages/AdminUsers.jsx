import { useEffect, useState } from 'react'
import { UserPlus, X, Pencil, KeyRound, Trash2, ShieldCheck, ShieldOff } from 'lucide-react'
import { adminAPI } from '../services/api'
import ConfirmModal from '../components/common/ConfirmModal'

const sanitizeMobile = (val) => val.replace(/\D/g, '').slice(0, 10)

export default function AdminUsers() {
  const [users, setUsers]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [userModal, setUserModal]       = useState(null) // null | { mode: 'add'|'edit', id?, full_name, email, mobile_number, role? }
  const [modalError, setModalError]     = useState('')
  const [confirmAction, setConfirmAction] = useState(null) // { type: 'reset'|'toggle'|'delete', user }
  const [submitting, setSubmitting]     = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [error, setError]               = useState('')
  const [msg, setMsg]                   = useState('')

  const loadUsers = async () => {
    setLoading(true)
    try {
      const res = await adminAPI.listUsers()
      setUsers(res.data || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    if (!userModal) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) setUserModal(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [userModal, submitting])

  const openAddModal = () => {
    setModalError('')
    setError('')
    setMsg('')
    setUserModal({ mode: 'add', full_name: '', email: '', mobile_number: '', role: 'user' })
  }

  const openEditModal = (u) => {
    setModalError('')
    setError('')
    setMsg('')
    setUserModal({
      mode: 'edit',
      id: u.id,
      full_name: u.full_name || '',
      email: u.email || '',
      mobile_number: sanitizeMobile(u.mobile_number || ''),
      role: u.role || 'user',
    })
  }

  const handleSaveUserModal = async (e) => {
    e.preventDefault()
    if (!userModal) return
    setModalError('')

    const isAdminTarget = userModal.mode === 'edit' && userModal.role === 'admin'
    if (!isAdminTarget && userModal.mobile_number.length !== 10) {
      setModalError('Mobile number must be exactly 10 digits')
      return
    }
    if (isAdminTarget && userModal.mobile_number.length > 0 && userModal.mobile_number.length !== 10) {
      setModalError('Mobile number must be exactly 10 digits')
      return
    }

    setSubmitting(true)
    try {
      if (userModal.mode === 'add') {
        await adminAPI.createUser({
          full_name: userModal.full_name,
          email: userModal.email,
          mobile_number: userModal.mobile_number,
        })
        setMsg(`User ${userModal.email} added! They can now set their password on the login page.`)
      } else {
        await adminAPI.updateUser(userModal.id, {
          full_name: userModal.full_name,
          email: userModal.email,
          mobile_number: userModal.mobile_number || null,
        })
        setMsg(`Updated user ${userModal.email}`)
      }
      setUserModal(null)
      await loadUsers()
    } catch (err) {
      setModalError(err.response?.data?.detail || 'Failed to save user')
    } finally {
      setSubmitting(false)
    }
  }

  const executeConfirmAction = async () => {
    if (!confirmAction) return
    const { type, user } = confirmAction
    setModalLoading(true)
    setError('')
    setMsg('')
    try {
      if (type === 'reset') {
        const res = await adminAPI.resetPassword(user.id)
        setMsg(res.data?.message || `Password reset for ${user.email}`)
      } else if (type === 'toggle') {
        await adminAPI.toggleActive(user.id)
        setMsg(`User ${user.email} is now ${user.is_active ? 'Disabled' : 'Active'}`)
      } else if (type === 'delete') {
        const res = await adminAPI.deleteUser(user.id)
        setMsg(res.data?.message || `Deleted ${user.email}`)
      }
      setConfirmAction(null)
      await loadUsers()
    } catch (err) {
      setError(err.response?.data?.detail || 'Action failed')
      setConfirmAction(null)
    } finally {
      setModalLoading(false)
    }
  }

  const modalProps = (() => {
    if (!confirmAction) return { open: false }
    const { type, user } = confirmAction
    const label = user.full_name ? `${user.full_name} (${user.email})` : user.email
    if (type === 'reset') {
      return {
        open: true,
        title: 'Reset User Password',
        message: `Reset password for ${label}? Their existing password will be cleared so they can set a new one on the login page.`,
        confirmLabel: 'Reset Password',
        tone: 'accent',
      }
    }
    if (type === 'toggle') {
      const disabling = user.is_active
      return {
        open: true,
        title: disabling ? 'Disable User Account' : 'Enable User Account',
        message: disabling
          ? `Disable ${label}? They will be blocked from logging in or using the app until re-enabled.`
          : `Re-enable ${label}? They will be allowed to log in again.`,
        confirmLabel: disabling ? 'Disable' : 'Enable',
        tone: disabling ? 'warning' : 'accent',
      }
    }
    return {
      open: true,
      title: 'Permanently Delete User',
      message: `Are you sure you want to permanently delete ${label}? All associated signals, trades, and settings for this user will be removed. This cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      tone: 'danger',
    }
  })()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">User Access Management</h1>
          <p className="text-wait text-sm mt-1">
            Only users you add here can create a password and log in.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 bg-accent hover:bg-accent/85 text-white px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-accent/20 transition-all shrink-0"
        >
          <UserPlus size={16} />
          Add User
        </button>
      </div>

      {error && (
        <div className="bg-sell/10 border border-sell/30 text-sell text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      )}
      {msg && (
        <div className="bg-buy/10 border border-buy/30 text-buy text-sm px-4 py-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Authorized Users ({users.length})</h2>
        </div>

        {loading ? (
          <p className="p-5 text-wait text-sm">Loading users...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-dark/60 text-wait text-xs uppercase border-b border-border">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Password</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-dark/30">
                    <td className="px-4 py-3 text-white font-medium">{u.full_name || '—'}</td>
                    <td className="px-4 py-3 text-white">{u.email}</td>
                    <td className="px-4 py-3 text-wait">{u.mobile_number || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                        u.role === 'admin'
                          ? 'bg-accent/20 text-accent border border-accent/30'
                          : 'bg-border text-wait'
                      }`}>
                        {(u.role || 'user').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                        u.is_password_set
                          ? 'bg-buy/20 text-buy'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {u.is_password_set ? 'Set' : 'Pending Setup'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                        u.is_active ? 'bg-buy/20 text-buy' : 'bg-sell/20 text-sell'
                      }`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-border text-white hover:bg-white/20 transition-colors"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        onClick={() => setConfirmAction({ type: 'reset', user: u })}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-accent/20 text-accent hover:bg-accent hover:text-white transition-colors"
                      >
                        <KeyRound size={12} /> Reset Password
                      </button>
                      {u.role !== 'admin' && (
                        <>
                          <button
                            onClick={() => setConfirmAction({ type: 'toggle', user: u })}
                            className={`inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                              u.is_active
                                ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500 hover:text-black'
                                : 'bg-buy/20 text-buy hover:bg-buy hover:text-white'
                            }`}
                          >
                            {u.is_active ? <ShieldOff size={12} /> : <ShieldCheck size={12} />}
                            {u.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => setConfirmAction({ type: 'delete', user: u })}
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-sell/20 text-sell hover:bg-sell hover:text-white transition-colors"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit User Modal */}
      {userModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          onClick={() => !submitting && setUserModal(null)}
        >
          <div
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center">
                  {userModal.mode === 'add' ? <UserPlus size={20} /> : <Pencil size={18} />}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {userModal.mode === 'add' ? 'Add Allowed User' : 'Edit User Details'}
                  </h3>
                  <p className="text-xs text-wait mt-0.5">
                    {userModal.mode === 'add'
                      ? 'User can set their password on the login page.'
                      : 'Update name, email, or 10-digit mobile number.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setUserModal(null)}
                className="text-wait hover:text-white p-1 rounded-lg transition-colors disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveUserModal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-wait mb-1.5">Full Name</label>
                <input
                  className="w-full bg-dark border border-border rounded-xl px-3.5 py-2.5 text-white text-sm outline-none focus:border-accent"
                  placeholder="Enter full name"
                  value={userModal.full_name}
                  onChange={(e) => setUserModal({ ...userModal, full_name: e.target.value })}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-wait mb-1.5">Email Address</label>
                <input
                  className="w-full bg-dark border border-border rounded-xl px-3.5 py-2.5 text-white text-sm outline-none focus:border-accent"
                  placeholder="name@example.com"
                  type="email"
                  value={userModal.email}
                  onChange={(e) => setUserModal({ ...userModal, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-wait">Mobile Number (10 Digits)</label>
                  <span className="text-[11px] text-wait">{userModal.mobile_number.length}/10</span>
                </div>
                <input
                  className="w-full bg-dark border border-border rounded-xl px-3.5 py-2.5 text-white text-sm outline-none focus:border-accent"
                  placeholder="10-digit mobile number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  pattern={userModal.mode === 'edit' && userModal.role === 'admin' ? undefined : '\\d{10}'}
                  title="Enter exactly 10 digits"
                  value={userModal.mobile_number}
                  onChange={(e) => setUserModal({ ...userModal, mobile_number: sanitizeMobile(e.target.value) })}
                  required={!(userModal.mode === 'edit' && userModal.role === 'admin')}
                />
              </div>

              {modalError && <p className="text-sell text-sm">{modalError}</p>}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setUserModal(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-dark border border-border text-wait hover:text-white transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-sm font-medium bg-accent hover:bg-accent/85 text-white shadow-lg shadow-accent/20 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : userModal.mode === 'add' ? 'Add User' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        {...modalProps}
        loading={modalLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirmAction}
      />
    </div>
  )
}
