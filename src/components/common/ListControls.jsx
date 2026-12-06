import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'

const toYMD = (d) => {
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return ''
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const day = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function filterByDateRange(items, getDateVal, fromDate, toDate) {
  if (!fromDate && !toDate) return items
  return items.filter((item) => {
    const raw = getDateVal(item)
    if (!raw) return false
    const ymd = toYMD(raw)
    if (!ymd) return false
    if (fromDate && ymd < fromDate) return false
    if (toDate && ymd > toDate) return false
    return true
  })
}

export function DateFilterBar({
  fromDate,
  toDate,
  onFromChange,
  onToChange,
  onClear,
  totalCount,
  filteredCount,
  extraFilter = null,
}) {
  const applyPreset = (days) => {
    if (days === null) {
      onClear()
      return
    }
    const now = new Date()
    const start = new Date(now)
    start.setDate(now.getDate() - days)
    onFromChange(toYMD(start))
    onToChange(toYMD(now))
  }

  const todayStr = toYMD(new Date())
  const isAll = !fromDate && !toDate
  const isToday = fromDate === todayStr && toDate === todayStr

  return (
    <div className="bg-card border border-border rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 text-xs text-wait font-medium mr-1">
          <Calendar size={14} className="text-accent" />
          <span>Date Filter</span>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { label: 'All', days: null, active: isAll },
            { label: 'Today', days: 0, active: isToday },
            { label: '7D', days: 6, active: false },
            { label: '30D', days: 29, active: false },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p.days)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                p.active
                  ? 'bg-accent text-white border-accent'
                  : 'bg-dark border-border text-wait hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromChange(e.target.value)}
            onClick={(e) => e.currentTarget.showPicker?.()}
            style={{ colorScheme: 'dark' }}
            className="bg-dark border border-border rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:border-accent cursor-pointer"
            aria-label="From date"
          />
          <span className="text-xs text-wait">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToChange(e.target.value)}
            onClick={(e) => e.currentTarget.showPicker?.()}
            style={{ colorScheme: 'dark' }}
            className="bg-dark border border-border rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:border-accent cursor-pointer"
            aria-label="To date"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-wait hover:text-white bg-dark border border-border"
              title="Clear date filter"
            >
              <X size={12} /> Clear
            </button>
          )}
        </div>
        {extraFilter}
      </div>

      <span className="text-xs text-wait">
        Showing <strong className="text-white">{filteredCount}</strong> of {totalCount}
      </span>
    </div>
  )
}

export function PaginationBar({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, totalItems)

  return (
    <div className="bg-card border border-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2 text-wait">
        <span>Rows per page:</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="bg-dark border border-border rounded-lg px-2 py-1 text-white outline-none focus:border-accent"
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        <span className="ml-2">
          {start}–{end} of <strong className="text-white">{totalItems}</strong>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-dark border border-border text-white hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <span className="text-wait px-1">
          Page <strong className="text-white">{safePage}</strong> / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-dark border border-border text-white hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
