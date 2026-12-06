import { useEffect, useMemo, useState } from 'react'
import { tradesAPI } from '../services/api'
import { Loader } from '../components/common'
import { DateFilterBar, PaginationBar, filterByDateRange } from '../components/common/ListControls'

const fmtPrice = (val, symbol) => {
  if (val == null) return '—'
  const num = Number(val)
  if (Number.isNaN(num)) return String(val)
  return num.toFixed(String(symbol || '').includes('JPY') ? 3 : 5)
}

const getBadgeStyle = (rawResult) => {
  const r = String(rawResult || 'OPEN').toUpperCase()
  if (r === 'WIN') return 'bg-buy/20 text-buy'
  if (r === 'LOSS') return 'bg-sell/20 text-sell'
  if (r === 'OPEN' || r === 'PENDING') return 'bg-accent/20 text-accent'
  if (r === 'MISSED' || r === 'CANCELLED') return 'bg-yellow-500/20 text-yellow-400'
  return 'bg-wait/20 text-wait'
}

const matchesResultFilter = (rawResult, filterVal) => {
  if (filterVal === 'ALL') return true
  const r = String(rawResult || 'OPEN').toUpperCase()
  if (filterVal === 'MISSED') return r === 'MISSED' || r === 'CANCELLED'
  if (filterVal === 'OPEN') return r === 'OPEN' || r === 'PENDING'
  if (filterVal === 'OTHER') return !['WIN', 'LOSS', 'MISSED', 'CANCELLED', 'OPEN', 'PENDING', 'REJECTED'].includes(r)
  return r === filterVal
}

export default function Trades() {
  const [trades, setTrades]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [fromDate, setFromDate]     = useState('')
  const [toDate, setToDate]         = useState('')
  const [resultFilter, setResultFilter] = useState('ALL')
  const [page, setPage]             = useState(1)
  const [pageSize, setPageSize]     = useState(10)

  useEffect(() => {
    tradesAPI.getAll().then(r => setTrades(r.data || [])).finally(() => setLoading(false))
  }, [])

  const dateFiltered = useMemo(
    () => filterByDateRange(trades, (t) => t.open_time, fromDate, toDate),
    [trades, fromDate, toDate]
  )

  const filtered = useMemo(
    () => dateFiltered.filter((t) => matchesResultFilter(t.result, resultFilter)),
    [dateFiltered, resultFilter]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedTrades = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handleFromChange   = (val) => { setFromDate(val); setPage(1) }
  const handleToChange     = (val) => { setToDate(val); setPage(1) }
  const handleClear        = () => { setFromDate(''); setToDate(''); setResultFilter('ALL'); setPage(1) }
  const handleResultChange = (val) => { setResultFilter(val); setPage(1) }
  const handleSizeChange   = (sz) => { setPageSize(sz); setPage(1) }

  if (loading) return <Loader />

  const isRealized = (r) => ['WIN', 'LOSS', 'BREAKEVEN'].includes(String(r || '').toUpperCase())
  const wins     = dateFiltered.filter(t => String(t.result || '').toUpperCase() === 'WIN').length
  const losses   = dateFiltered.filter(t => String(t.result || '').toUpperCase() === 'LOSS').length
  const missed   = dateFiltered.filter(t => ['MISSED', 'CANCELLED'].includes(String(t.result || '').toUpperCase())).length
  const openCnt  = dateFiltered.filter(t => ['OPEN', 'PENDING'].includes(String(t.result || '').toUpperCase())).length
  const rejCnt   = dateFiltered.filter(t => String(t.result || '').toUpperCase() === 'REJECTED').length
  const otherCnt = dateFiltered.length - wins - losses - missed
  const net      = dateFiltered.reduce((sum, t) => sum + (isRealized(t.result) ? (t.profit_usd || 0) : 0), 0)

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-white">Trade Journal</h2>

      <DateFilterBar
        fromDate={fromDate}
        toDate={toDate}
        onFromChange={handleFromChange}
        onToChange={handleToChange}
        onClear={handleClear}
        totalCount={trades.length}
        filteredCount={filtered.length}
        extraFilter={(
          <div className="flex items-center gap-2 ml-1">
            <span className="text-xs text-wait">Result:</span>
            <select
              value={resultFilter}
              onChange={(e) => handleResultChange(e.target.value)}
              className="bg-dark border border-border rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:border-accent"
              aria-label="Filter by result"
            >
              <option value="ALL">All</option>
              <option value="WIN">WIN</option>
              <option value="LOSS">LOSS</option>
              <option value="MISSED">MISSED / CANCELLED</option>
              <option value="OPEN">OPEN / PENDING</option>
              <option value="REJECTED">REJECTED</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        )}
      />

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Total Trades</p>
          <p className="text-2xl font-bold text-white">{dateFiltered.length}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Wins</p>
          <p className="text-2xl font-bold text-buy">{wins}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Losses</p>
          <p className="text-2xl font-bold text-sell">{losses}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Missed</p>
          <p className="text-2xl font-bold text-yellow-400">{missed}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Open / Rejected</p>
          <p className="text-2xl font-bold text-accent">{otherCnt}</p>
          <p className="text-[11px] text-wait mt-0.5">Open: {openCnt} · Rej: {rejCnt}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-wait">Net P&L</p>
          <p className={`text-2xl font-bold ${net >= 0 ? 'text-buy' : 'text-sell'}`}>${net.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-wait text-left border-b border-border bg-dark/50">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Pair</th>
              <th className="px-4 py-3">Direction</th>
              <th className="px-4 py-3">Entry</th>
              <th className="px-4 py-3">Close</th>
              <th className="px-4 py-3">Result</th>
              <th className="px-4 py-3">P&L</th>
              <th className="px-4 py-3">R:R</th>
            </tr>
          </thead>
          <tbody>
            {pagedTrades.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-wait">
                  {trades.length === 0 ? 'No trades yet' : 'No trades match the selected filters'}
                </td>
              </tr>
            ) : pagedTrades.map(t => (
              <tr key={t.id} className="border-b border-border/50 hover:bg-border/20">
                <td className="px-4 py-3 text-wait">{t.open_time ? new Date(t.open_time).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3 font-semibold text-white">{t.symbol}</td>
                <td className="px-4 py-3">
                  <span className={t.direction === 'BUY' ? 'text-buy' : 'text-sell'}>{t.direction}</span>
                </td>
                <td className="px-4 py-3 text-wait">{fmtPrice(t.entry_price, t.symbol)}</td>
                <td className="px-4 py-3 text-wait">{fmtPrice(t.close_price, t.symbol)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getBadgeStyle(t.result)}`}>
                    {t.result ?? 'OPEN'}
                  </span>
                </td>
                <td className={`px-4 py-3 font-medium ${!isRealized(t.result) ? 'text-wait' : (t.profit_usd || 0) >= 0 ? 'text-buy' : 'text-sell'}`}>
                  {isRealized(t.result) && t.profit_usd != null ? `$${t.profit_usd.toFixed(2)}` : '—'}
                </td>
                <td className="px-4 py-3 text-wait">{t.actual_rr ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <PaginationBar
          page={safePage}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={handleSizeChange}
        />
      )}
    </div>
  )
}
