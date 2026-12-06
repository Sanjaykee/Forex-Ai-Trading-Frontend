import { useEffect } from 'react'
import { AlertTriangle, ShieldAlert, Info, X } from 'lucide-react'

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'accent', // 'accent' | 'danger' | 'warning'
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onCancel])

  if (!open) return null

  const palette =
    tone === 'danger'
      ? {
          iconBg: 'bg-sell/15 text-sell border-sell/30',
          btn: 'bg-sell hover:bg-sell/85 text-white shadow-lg shadow-sell/20',
          Icon: ShieldAlert,
        }
      : tone === 'warning'
      ? {
          iconBg: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
          btn: 'bg-yellow-500 hover:bg-yellow-400 text-black font-semibold',
          Icon: AlertTriangle,
        }
      : {
          iconBg: 'bg-accent/15 text-accent border-accent/30',
          btn: 'bg-accent hover:bg-accent/85 text-white shadow-lg shadow-accent/20',
          Icon: Info,
        }

  const { Icon } = palette

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.iconBg}`}>
              <Icon size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="text-sm text-wait mt-1.5 leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="text-wait hover:text-white p-1 rounded-lg transition-colors disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-border/60">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-dark border border-border text-wait hover:text-white hover:border-white/20 transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-50 ${palette.btn}`}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
