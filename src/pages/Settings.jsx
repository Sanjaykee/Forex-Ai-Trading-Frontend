import { useEffect, useState } from 'react'
import { settingsAPI } from '../services/api'
import { Button, Loader } from '../components/common'

export default function Settings() {
  const [mt5, setMt5]         = useState({ mt5_login: '', mt5_password: '', mt5_server: '', telegram_chat_id: '' })
  const [risk, setRisk]       = useState({ max_risk_usd: 1, max_trades_day: 2, max_losses_day: 2, rr_ratio: 2 })
  const [dataSource, setDataSource] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [telegramChatId, setTelegramChatId] = useState('')
  const [telegramStatus, setTelegramStatus] = useState('')
  const [testingTelegram, setTestingTelegram] = useState(false)
  const [execMode, setExecMode] = useState('manual')
  const [metaApi, setMetaApi] = useState({ token: '', account_id: '', region: 'backup-new-york' })
  const [metaApiStatus, setMetaApiStatus] = useState(null)
  const [savingMetaApi, setSavingMetaApi] = useState(false)
  const [ctrader, setCtrader] = useState({ account_id: '', server: 'demo.ctrader.com' })
  const [ctraderStatus, setCtraderStatus] = useState(null)
  const [savingCtrader, setSavingCtrader] = useState(false)
  const [mt5Status, setMt5Status] = useState(null)
  const [strategyModels, setStrategyModels] = useState([
    {
      model_code: 'U6_SNIPER',
      display_name: 'U6 Sniper',
      description: 'High-WR A++ Tier (Top 8 Sniper pairs, Pure SMC, No Judas open, D1 ADX >= 20)',
      is_enabled: true,
      risk_usd: 1,
    },
    {
      model_code: 'U1_STANDARD',
      display_name: 'U1 Standard',
      description: 'Base H4-aligned setups across active clean pairs (incl. Asian Fade & Judas hours)',
      is_enabled: true,
      risk_usd: 1,
    },
  ])
  const [loading, setLoading] = useState(true)
  const [saved, setSaved]     = useState('')

  useEffect(() => {
    Promise.all([
      settingsAPI.get().then(r => {
        const s = r.data
        setRisk({
          max_risk_usd:   parseFloat(s.max_risk_usd  || 1),
          max_trades_day: parseInt(s.max_trades_day  || 2),
          max_losses_day: parseInt(s.max_losses_day  || 2),
          rr_ratio:       parseFloat(s.rr_ratio      || 2),
        })
        if (Array.isArray(s.strategy_models) && s.strategy_models.length > 0) {
          setStrategyModels(s.strategy_models.map(m => ({
            ...m,
            is_enabled: !!m.is_enabled,
            risk_usd:   m.risk_usd ?? 1,
          })))
        }
        setDataSource(s.data_source || 'yfinance')
        setHasPassword(!!s.has_mt5_password)
        setTelegramChatId(s.telegram_chat_id || '')
        setExecMode(s.execution_mode || 'manual')
        setMt5(prev => ({
          ...prev,
          mt5_login:        s.mt5_login || '',
          mt5_server:       s.mt5_server || '',
          telegram_chat_id: s.telegram_chat_id || '',
        }))
        if (s.mt5_login) {
          setMt5Status({
            connected: !!s.mt5_connected,
            balance:   s.mt5_balance,
            currency:  s.mt5_currency,
            login:     s.mt5_login,
          })
        }
        if (s.ctrader_account_id) {
          setCtraderStatus({ configured: true, connected: s.ctrader_connected, account_id: s.ctrader_account_id })
          setCtrader(prev => ({
            ...prev,
            account_id: s.ctrader_account_id || '',
            server:     s.ctrader_server     || 'demo.ctrader.com',
          }))
        }
        if (s.metaapi_account_id || s.has_metaapi) {
          setMetaApi(prev => ({ ...prev, account_id: s.metaapi_account_id || '' }))
          setMetaApiStatus({
            configured: true,
            connected:  s.metaapi_connected || false,
            account_id: s.metaapi_account_id || '',
            account: s.metaapi_connected ? {
              balance:  s.metaapi_balance,
              currency: s.metaapi_currency,
              server:   s.metaapi_server,
            } : null,
          })
        }
      }),
    ]).finally(() => setLoading(false))
  }, [])

  const saveMetaApi = async () => {
    if (!metaApi.token.trim() || !metaApi.account_id.trim()) {
      setSaved('⚠️ Please enter both MetaApi Token and Account ID')
      setTimeout(() => setSaved(''), 4000)
      return
    }
    setSavingMetaApi(true)
    try {
      const res = await settingsAPI.setupMetaApi({
        metaapi_token: metaApi.token.trim(),
        metaapi_account_id: metaApi.account_id.trim(),
        metaapi_region: metaApi.region || 'backup-new-york'
      })
      if (res.data?.success) {
        setMetaApiStatus({ configured: true, connected: true, account: res.data.account })
        setDataSource('metaapi')
        setSaved(res.data?.message || 'MetaApi Connected!')
      } else {
        setSaved(res.data?.message || 'Failed to connect MetaApi')
      }
      setTimeout(() => setSaved(''), 5000)
    } catch (e) {
      setSaved('Error connecting to MetaApi')
      setTimeout(() => setSaved(''), 4000)
    } finally {
      setSavingMetaApi(false)
    }
  }


  const saveTelegram = async () => {
    try {
      await settingsAPI.update({ ...risk, data_source: dataSource, telegram_chat_id: telegramChatId.trim(), execution_mode: execMode })
      setSaved('Telegram settings saved successfully!')
      setTimeout(() => setSaved(''), 4000)
    } catch (e) {
      setSaved('Failed to save Telegram settings')
      setTimeout(() => setSaved(''), 4000)
    }
  }

  const testTelegram = async () => {
    if (!telegramChatId.trim()) {
      setTelegramStatus('⚠️ Please enter your Telegram Chat ID first.')
      return
    }
    setTestingTelegram(true)
    setTelegramStatus('Sending test message to your Telegram...')
    try {
      const res = await settingsAPI.testTelegram({ telegram_chat_id: telegramChatId.trim() })
      if (res.data?.success) {
        setTelegramStatus('✅ Test message sent! Check your Telegram app.')
      } else {
        setTelegramStatus(`⚠️ ${res.data?.message || 'Failed to send'}`)
      }
    } catch (e) {
      setTelegramStatus('⚠️ Connection error. Check server and bot token.')
    } finally {
      setTestingTelegram(false)
    }
  }

  const handleDataSourceChange = async (val) => {
    setDataSource(val)
    try {
      await settingsAPI.update({ ...risk, data_source: val, telegram_chat_id: telegramChatId, execution_mode: execMode })
      setSaved(`Data source switched to ${val === 'mt5' ? 'MetaTrader 5 Desktop' : 'MetaApi Cloud'}`)
      setTimeout(() => setSaved(''), 3000)
    } catch (e) {
      console.error(e)
    }
  }

  const saveCtrader = async () => {
    if (!ctrader.account_id.trim()) {
      setSaved('⚠️ Please enter your Account ID')
      setTimeout(() => setSaved(''), 4000)
      return
    }
    setSavingCtrader(true)
    try {
      const res = await settingsAPI.setupCtrader({
        ctrader_account_id: ctrader.account_id,
        ctrader_server:     ctrader.server,
      })
      if (res.data?.success) {
        if (res.data?.connected) {
          setCtraderStatus({ configured: true, account_id: ctrader.account_id, server: ctrader.server, account: res.data.account })
          setDataSource('ctrader')
        }
        setSaved(res.data.message)
      } else {
        setSaved('⚠️ ' + (res.data?.message || 'Failed to save'))
      }
    } catch { setSaved('Error saving cTrader credentials') }
    finally { setSavingCtrader(false); setTimeout(() => setSaved(''), 4000) }
  }

  const saveMT5 = async () => {
    try {
      const res = await settingsAPI.setupMT5({ ...mt5, telegram_chat_id: telegramChatId })
      setDataSource('mt5')
      setSaved(res.data?.message || 'MT5 connected successfully!')
      const acc = res.data?.account
      setMt5Status(res.data?.connected
        ? { connected: true, balance: acc?.balance, currency: acc?.currency, login: mt5.mt5_login }
        : { connected: false, balance: null, currency: null, login: mt5.mt5_login })
      setTimeout(() => setSaved(''), 4000)
    } catch (e) {
      setSaved('Failed to connect MT5')
      setTimeout(() => setSaved(''), 4000)
    }
  }

  const disconnectMT5 = async () => {
    try {
      const res = await settingsAPI.disconnectMT5()
      setMt5Status({ connected: false, balance: null, currency: null, login: mt5.mt5_login })
      setSaved(res.data?.message || 'MT5 disconnected successfully!')
      setTimeout(() => setSaved(''), 4000)
    } catch (e) {
      setSaved('Failed to disconnect MT5')
      setTimeout(() => setSaved(''), 4000)
    }
  }

  const disconnectMetaApi = async () => {
    try {
      const res = await settingsAPI.disconnectMetaApi()
      setMetaApiStatus(prev => ({ ...(prev || {}), connected: false, account: null }))
      setSaved(res.data?.message || 'MetaApi disconnected successfully!')
      setTimeout(() => setSaved(''), 4000)
    } catch (e) {
      setSaved('Failed to disconnect MetaApi')
      setTimeout(() => setSaved(''), 4000)
    }
  }

  const toggleModel = (code) => {
    setStrategyModels(prev =>
      prev.map(m => m.model_code === code ? { ...m, is_enabled: !m.is_enabled } : m)
    )
  }

  const updateModelRisk = (code, val) => {
    setStrategyModels(prev =>
      prev.map(m => m.model_code === code
        ? { ...m, risk_usd: val === '' ? '' : Math.max(0, parseFloat(val) || 0) }
        : m
      )
    )
  }

  const applyModelPreset = (enabledCodes) => {
    const allowed = new Set(enabledCodes)
    setStrategyModels(prev =>
      prev.map(m => ({ ...m, is_enabled: allowed.has(m.model_code) }))
    )
  }

  const saveRisk = async () => {
    const sanitizedModels = strategyModels.map(m => ({
      model_code:   m.model_code,
      display_name: m.display_name,
      description:  m.description || '',
      is_enabled:   !!m.is_enabled,
      risk_usd:     parseFloat(m.risk_usd) > 0 ? parseFloat(m.risk_usd) : 0,
    }))
    try {
      await settingsAPI.update({
        ...risk,
        data_source:      dataSource,
        telegram_chat_id: telegramChatId,
        execution_mode:   execMode,
        strategy_models:  sanitizedModels,
      })
      setStrategyModels(sanitizedModels)
      setSaved('Settings & Strategy Models saved!')
      setTimeout(() => setSaved(''), 3000)
    } catch (e) {
      setSaved('Failed to save settings')
      setTimeout(() => setSaved(''), 4000)
    }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-bold text-white">Settings</h2>
      {saved && <p className="text-buy text-sm bg-buy/10 px-4 py-2 rounded-lg">{saved}</p>}

      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <h3 className="font-semibold text-white">Data Source</h3>
        <p className="text-xs text-wait">Choose where to fetch market data from</p>
        {[
          { value: 'ctrader', label: 'cTrader Open API (IC Markets)', desc: 'Free forever — candles + live price + auto trade execution from cloud' },
          { value: 'metaapi', label: 'MetaApi Cloud MT5', desc: 'Direct cloud connection to broker — trades open on MT5 mobile' },
          { value: 'mt5',     label: 'MetaTrader 5 Desktop (Local PC)', desc: 'Requires MT5 terminal running on your Windows PC' },
        ].map(opt => (
          <label key={opt.value} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
            dataSource === opt.value ? 'border-accent bg-accent/10' : 'border-border'
          }`}>
            <input type="radio" name="dataSource" value={opt.value}
              checked={dataSource === opt.value}
              onChange={() => handleDataSourceChange(opt.value)}
              className="mt-1 accent-indigo-500" />
            <div>
              <p className="text-white text-sm font-medium">{opt.label}</p>
              <p className="text-wait text-xs">{opt.desc}</p>
            </div>
          </label>
        ))}
      </div>

      {dataSource === 'ctrader' && (
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">🔴 cTrader Open API (IC Markets)</h3>
          {ctraderStatus?.connected
            ? <span className="text-[10px] text-buy font-medium bg-buy/10 px-2 py-0.5 rounded border border-buy/20">✓ Connected (Account: {ctraderStatus.account_id})</span>
            : ctraderStatus?.configured
            ? <span className="text-[10px] text-yellow-400 font-medium bg-yellow-400/10 px-2 py-0.5 rounded border border-yellow-400/20">⚠️ Saved — click Connect to authorize</span>
            : null
          }
        </div>
        <p className="text-xs text-wait">
          Free forever — connects IC Markets cTrader demo/live account. Provides historical candles, live prices and auto trade execution directly from Render cloud. No MetaApi needed.
        </p>
        {[
          { label: 'Account ID', key: 'account_id', type: 'text', placeholder: 'IC Markets account number e.g. 10124555' },
          { label: 'Server',     key: 'server',     type: 'text', placeholder: 'demo.ctrader.com' },
        ].map(({ label, key, type, placeholder }) => (
          <div key={key}>
            <label className="text-xs text-wait block mb-1">{label}</label>
            <input type={type} placeholder={placeholder}
              className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
              value={ctrader[key]}
              onChange={e => setCtrader({ ...ctrader, [key]: e.target.value })} />
          </div>
        ))}
        <Button onClick={saveCtrader} disabled={savingCtrader}>
          {savingCtrader ? 'Saving...' : 'Save cTrader Credentials'}
        </Button>
        {ctraderStatus?.configured && (
          <button
            onClick={async () => {
              const res = await settingsAPI.getCtraderAuthUrl()
              if (res.data?.auth_url) window.open(res.data.auth_url, '_blank')
              else setSaved('⚠️ Save credentials first')
            }}
            className="w-full px-4 py-2 text-sm font-semibold text-white bg-green-700 hover:bg-green-600 rounded-lg transition-colors"
          >
            🔗 Connect cTrader Account (Browser Login)
          </button>
        )}
      </div>
      )}

      {dataSource === 'metaapi' && (
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">⚡ MetaApi Cloud Bridge (MT5 Mobile Real Execution)</h3>
          {metaApiStatus?.connected ? (
            <span className="text-[10px] text-buy font-medium bg-buy/10 px-2 py-0.5 rounded border border-buy/20">
              ✓ Connected ({metaApiStatus.account?.currency} {metaApiStatus.account?.balance})
            </span>
          ) : (
            <span className="text-[10px] text-wait font-medium bg-wait/10 px-2 py-0.5 rounded border border-wait/20">
              ● Disconnected
            </span>
          )}
        </div>
        <p className="text-xs text-wait">
          Connects your broker MT5 account directly from the cloud. When you approve trades, orders automatically open inside your <strong>MT5 Mobile App</strong> with no PC needed. Get free API token at <a href="https://app.metaapi.cloud" target="_blank" rel="noreferrer" className="text-accent underline">app.metaapi.cloud</a>.
        </p>
        <div>
          <label className="text-xs text-wait block mb-1">MetaApi Token</label>
          <input
            type="password"
            placeholder={metaApiStatus?.configured ? "•••••••••••••••• (Saved in Cloud)" : "Paste your MetaApi API Token"}
            className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
            value={metaApi.token}
            onChange={e => setMetaApi({ ...metaApi, token: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs text-wait block mb-1">MetaApi Account ID</label>
          <input
            type="text"
            placeholder={metaApiStatus?.configured ? `Account: ${metaApiStatus.account_id || 'Active'}` : "e.g. 5e1b8c2e-4b2a-4a6c-9c71-..."}
            className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
            value={metaApi.account_id}
            onChange={e => setMetaApi({ ...metaApi, account_id: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs text-wait block mb-1">Broker Region</label>
          <select
            className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
            value={metaApi.region}
            onChange={e => setMetaApi({ ...metaApi, region: e.target.value })}
          >
            <option value="backup-new-york">New York (cloud-g2 / backup-new-york)</option>
            <option value="new-york">New York (standard)</option>
            <option value="london">London</option>
            <option value="singapore">Singapore</option>
            <option value="frankfurt">Frankfurt</option>
          </select>
        </div>
        {metaApiStatus?.connected ? (
          <div className="flex gap-3">
            <Button onClick={saveMetaApi} disabled={savingMetaApi} className="flex-1">
              {savingMetaApi ? "Connecting to MT5..." : "Reconnect MetaApi"}
            </Button>
            <button
              onClick={disconnectMetaApi}
              className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex-1"
            >
              Disconnect MetaApi
            </button>
          </div>
        ) : (
          <Button onClick={saveMetaApi} disabled={savingMetaApi}>
            {savingMetaApi ? "Connecting to MT5..." : "Connect MetaApi Cloud MT5"}
          </Button>
        )}
      </div>
      )}

      {dataSource === 'mt5' && (
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">MT5 Connection (Local PC)</h3>
          {mt5Status?.connected ? (
            <span className="text-[10px] text-buy font-medium bg-buy/10 px-2 py-0.5 rounded border border-buy/20">
              ✓ Connected ({mt5Status.currency} {mt5Status.balance})
            </span>
          ) : (
            <span className="text-[10px] text-wait font-medium bg-wait/10 px-2 py-0.5 rounded border border-wait/20">
              ● Disconnected
            </span>
          )}
        </div>
        <p className="text-xs text-wait">Required only if using MetaTrader 5 Desktop as data source.</p>
        {[
          { label: 'MT5 Login',    key: 'mt5_login',    type: 'text' },
          { label: 'MT5 Password', key: 'mt5_password', type: 'password', placeholder: hasPassword ? '•••••••• (Saved)' : 'Enter MT5 password' },
          { label: 'MT5 Server',   key: 'mt5_server',   type: 'text', placeholder: 'e.g. ICMarkets-Demo' },
        ].map(({ label, key, type, placeholder }) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-wait block">{label}</label>
              {key === 'mt5_password' && hasPassword && !mt5.mt5_password && (
                <span className="text-[10px] text-buy font-medium">✓ Saved & Active</span>
              )}
            </div>
            <input type={type} placeholder={placeholder}
              className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
              value={mt5[key]} onChange={e => setMt5({ ...mt5, [key]: e.target.value })} />
          </div>
        ))}
        {mt5Status?.connected ? (
          <div className="flex gap-3">
            <Button onClick={saveMT5} className="flex-1">Reconnect MT5</Button>
            <button
              onClick={disconnectMT5}
              className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex-1"
            >
              Disconnect MT5
            </button>
          </div>
        ) : (
          <Button onClick={saveMT5}>Connect MT5</Button>
        )}
      </div>
      )}

      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">📱 Telegram Alerts (Mobile Push Notifications)</h3>
          {telegramChatId && (
            <span className="text-[10px] text-buy font-medium bg-buy/10 px-2 py-0.5 rounded border border-buy/20">
              ✓ Alerts Active
            </span>
          )}
        </div>
        <p className="text-xs text-wait">
          Receive real-time institutional trade alerts, Dynamic Ladder targets, and Stop Loss updates directly on your mobile Telegram app.
          To get your Chat ID: message <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="text-accent underline">@userinfobot</a> on Telegram.
        </p>
        <div>
          <label className="text-xs text-wait block mb-1">Your Telegram Chat ID</label>
          <input
            type="text"
            placeholder="e.g. 123456789"
            className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
            value={telegramChatId}
            onChange={e => setTelegramChatId(e.target.value)}
          />
        </div>
        {telegramStatus && (
          <p className="text-xs px-3 py-1.5 rounded bg-dark border border-border text-white">
            {telegramStatus}
          </p>
        )}
        <div>
          <label className="text-xs text-wait block mb-2">Execution Mode</label>
          <div className="space-y-2">
            {[
              { value: 'manual', label: '🖐 Manual', desc: 'Telegram sends signal with Accept/Reject buttons — you approve each trade' },
              { value: 'auto',   label: '⚡ Auto Execute', desc: 'Trades execute automatically on MT5 — HIGH confidence signals only (score ≥ 55%)' },
            ].map(opt => (
              <label key={opt.value} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                execMode === opt.value ? 'border-accent bg-accent/10' : 'border-border'
              }`}>
                <input type="radio" name="execMode" value={opt.value}
                  checked={execMode === opt.value}
                  onChange={() => setExecMode(opt.value)}
                  className="mt-1 accent-indigo-500" />
                <div>
                  <p className="text-white text-sm font-medium">{opt.label}</p>
                  <p className="text-wait text-xs">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
          {execMode === 'auto' && (
            <p className="mt-2 text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 rounded-lg px-3 py-2">
              ⚠️ Auto mode executes trades without your confirmation. Ensure MetaApi is connected and Risk $ is correctly set. Max trades/day and max losses/day limits apply.
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <Button onClick={saveTelegram}>Save Telegram Settings</Button>
          <button
            onClick={testTelegram}
            disabled={testingTelegram}
            className="px-4 py-2 text-xs font-semibold text-white bg-dark border border-border hover:border-accent rounded-lg transition-colors"
          >
            {testingTelegram ? 'Testing...' : 'Send Test Alert'}
          </button>
        </div>
      </div>



      <div className="bg-card border border-border rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-white">Strategy Models & Per-Model Risk ($)</h3>
            <p className="text-xs text-wait mt-0.5">
              Choose which model(s) the bot trades &amp; alerts on, and set each model&apos;s exact $ risk.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'U6 Sniper Only', codes: ['U6_SNIPER'] },
              { label: 'U1 Only',        codes: ['U1_STANDARD'] },
              { label: 'Both / All',     codes: strategyModels.map(m => m.model_code) },
            ].map(preset => {
              const activeMatch =
                strategyModels.length > 0 &&
                strategyModels.every(m => preset.codes.includes(m.model_code) === !!m.is_enabled)
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyModelPreset(preset.codes)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                    activeMatch
                      ? 'border-accent bg-accent/20 text-white'
                      : 'border-border bg-dark text-wait hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-3">
          {strategyModels.map(m => (
            <div
              key={m.model_code}
              className={`p-4 rounded-xl border transition-colors ${
                m.is_enabled ? 'border-accent bg-accent/10' : 'border-border bg-dark/60 opacity-75'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-[200px]">
                  <input
                    type="checkbox"
                    checked={!!m.is_enabled}
                    onChange={() => toggleModel(m.model_code)}
                    className="mt-1 h-4 w-4 accent-indigo-500 rounded"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-semibold">{m.display_name}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                        m.is_enabled
                          ? 'text-buy bg-buy/10 border-buy/30'
                          : 'text-wait bg-wait/10 border-border'
                      }`}>
                        {m.is_enabled ? '● ACTIVE' : 'OFF'}
                      </span>
                    </div>
                    {m.description && (
                      <p className="text-xs text-wait mt-1">{m.description}</p>
                    )}
                  </div>
                </label>

                <div className="w-36">
                  <label className="text-[11px] text-wait block mb-1">Risk Per Trade ($)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0}
                    className="w-full bg-dark border border-border rounded-lg px-3 py-1.5 text-white text-sm outline-none focus:border-accent"
                    value={m.risk_usd}
                    onChange={e => updateModelRisk(m.model_code, e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {strategyModels.every(m => !m.is_enabled) && (
          <p className="text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 rounded-lg px-3 py-2">
            ⚠️ No strategy model is enabled. Enable at least one model (e.g. U6 Sniper) for the bot to send alerts or execute trades.
          </p>
        )}

        <div className="pt-2 border-t border-border space-y-4">
          <h4 className="text-sm font-semibold text-white">Risk Management</h4>
          {[
            { label: 'Default Fallback Risk ($)', key: 'max_risk_usd',   step: 0.5 },
            { label: 'Max Trades Per Day',        key: 'max_trades_day', step: 1   },
            { label: 'Max Losses Per Day',        key: 'max_losses_day', step: 1   },
            { label: 'Risk:Reward Ratio (1:X)',   key: 'rr_ratio',       step: 0.5 },
          ].map(({ label, key, step }) => (
            <div key={key}>
              <label className="text-xs text-wait block mb-1">{label}</label>
              <input type="number" step={step} min={0}
                className="w-full bg-dark border border-border rounded-lg px-4 py-2 text-white text-sm outline-none focus:border-accent"
                value={risk[key]} onChange={e => setRisk({ ...risk, [key]: e.target.value === '' ? 0 : parseFloat(e.target.value) })} />
            </div>
          ))}
        </div>

        <Button onClick={saveRisk}>Save Settings</Button>
      </div>
    </div>
  )
}
