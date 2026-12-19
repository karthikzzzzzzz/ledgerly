import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { Breakdown } from './components/Breakdown.jsx'
import { Categories } from './components/Categories.jsx'
import { Header } from './components/Header.jsx'
import { Icon } from './components/Icon.jsx'
import { SelectField } from './components/Field.jsx'
import { KpiGrid } from './components/KpiGrid.jsx'
import { Ledger } from './components/Ledger.jsx'
import { StatementTable } from './components/StatementTable.jsx'
import { TransactionWizard } from './components/TransactionWizard.jsx'
import { Wallet } from './components/Wallet.jsx'
import { downloadCcExpenses } from './lib/downloadExcel.js'
import { applyDataProfiles, rememberCardProfile } from './lib/cardProfiles.js'
import {
  brandOf,
  cycleContaining,
  cycleLabel,
  displayBankName,
  displayCardName,
  acceleratedCapProgress,
  earnedByBucket,
  getProduct,
  inCycle,
  percentLabel,
  shiftCycle,
  todayISO,
} from './lib/format.js'

export default function App() {
  const [data, setData] = useState({ cards: [], categories: [], transactions: [], storage: {} })
  const [cardId, setCardId] = useState('')
  const [cycleOffset, setCycleOffset] = useState(0)
  const [view, setView] = useState('dashboard')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    api
      .load()
      .then((next) => {
        setData(next)
        const latest = next.transactions?.[0]
        setCardId((current) => current || latest?.cardId || next.cards[0]?.id || '')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(id)
  }, [toast])

  const card = data.cards.find((item) => item.id === cardId) || data.cards[0]
  const cycle = useMemo(() => {
    if (!card) return null
    return shiftCycle(cycleContaining(card.statementDay || 1, todayISO()), cycleOffset)
  }, [card, cycleOffset])

  const cycleRows = useMemo(() => {
    if (!card || !cycle) return []
    return data.transactions.filter(
      (row) => row.cardId === card.id && inCycle(row.date, cycle.start, cycle.end),
    )
  }, [data.transactions, card, cycle])

  const expenses = cycleRows.filter((row) => row.type === 'expense')
  const rewards = cycleRows.filter((row) => row.type === 'cashback')
  const spend = expenses.reduce((sum, row) => sum + row.amount, 0)
  const cashback = rewards.reduce((sum, row) => sum + row.amount, 0)
  const accelerated = card && cycle
    ? acceleratedCapProgress(getProduct(card.productId), earnedByBucket(data.transactions, card.id, cycle.start, cycle.end))
    : null
  const acceleratedKpi = accelerated
    ? { ...accelerated, rateLabel: percentLabel(accelerated.rate) }
    : null

  const byCategory = Object.values(
    expenses.reduce((acc, row) => {
      const label = row.category || row.sheetLabel || 'Other'
      acc[label] = acc[label] || { label, value: 0 }
      acc[label].value += row.amount
      return acc
    }, {}),
  ).sort((a, b) => b.value - a.value)

  const byCard = Object.values(
    expenses.reduce((acc, row) => {
      const key = row.cardId || row.cardName
      acc[key] = acc[key] || { label: row.cardName, value: 0 }
      acc[key].value += row.amount
      return acc
    }, {}),
  ).sort((a, b) => b.value - a.value)

  async function mutate(fn, successMessage) {
    setBusy(true)
    setError('')
    try {
      const next = await fn()
      setData(next)
      if (next.cards && !next.cards.some((item) => item.id === cardId)) {
        setCardId(next.cards[0]?.id || '')
      }
      if (successMessage) setToast(successMessage)
      return next
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setBusy(false)
    }
  }

  async function handleDownloadExcel() {
    setDownloading(true)
    setError('')
    try {
      let payload = data
      try {
        payload = await api.load()
        setData(payload)
      } catch {
        // Use the ledger already on screen if the API is unreachable.
      }
      await downloadCcExpenses(payload)
      setToast('Excel downloaded')
    } catch (err) {
      setError(err.message || 'Could not create Excel file')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="boot">
        <span className="brand-mark">
          <Icon name="wallet" size={18} />
        </span>
        Opening your ledger…
      </div>
    )
  }

  if (view === 'wizard') {
    return (
      <TransactionWizard
        cards={data.cards}
        categories={data.categories}
        busy={busy}
        onAddCard={(payload) => mutate(() => api.addCard(payload))}
        onClose={() => setView('dashboard')}
        onSave={async (payload) => {
          await mutate(() => api.addTransaction(payload), 'Saved')
          setCardId(payload.cardId)
          setCycleOffset(0)
          setView('dashboard')
        }}
        transactions={data.transactions}
      />
    )
  }

  return (
    <div className="app">
      <div className="shell">
        <Header
          onNew={() => setView('wizard')}
          onDownload={handleDownloadExcel}
          downloading={downloading}
        />

        <section className="hero">
          <div>
            <span className="hero-pill">Statement cycle tracker</span>
            <h1>Own every rupee across every card.</h1>
            <p>
              Spend is grouped by each card’s statement cycle — not the calendar month. Download
              Excel anytime in Cashback / Category / Total Amount.
            </p>
          </div>
          <div className="cycle-box">
            <SelectField
              label="Card"
              value={card?.id || ''}
              placeholder={data.cards.length ? 'Select a card' : 'Add a card first'}
              disabled={!data.cards.length}
              options={data.cards.map((item) => ({
                value: item.id,
                label: displayCardName(item),
                hint: displayBankName(item.bank, item),
              }))}
              onChange={(next) => {
                setCardId(next)
                setCycleOffset(0)
              }}
            />
            <div className="field">
              <span className="field-label">Cycle</span>
              <div className={`month-picker ${brandOf(card)}`}>
                <button type="button" className="icon-btn cycle-nav" onClick={() => setCycleOffset((n) => n - 1)} aria-label="Previous cycle">
                  <Icon name="chevronLeft" size={18} />
                </button>
                <div className="cycle-copy">
                  <p className="eyebrow">Statement cycle</p>
                  <strong>{cycle ? cycleLabel(cycle) : 'Set a cycle'}</strong>
                  {card && <span className="cycle-bank">{displayCardName(card)}</span>}
                </div>
                <button type="button" className="icon-btn cycle-nav" onClick={() => setCycleOffset((n) => n + 1)} aria-label="Next cycle">
                  <Icon name="chevronRight" size={18} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {error && <p className="banner">{error}</p>}

        <KpiGrid spend={spend} cashback={cashback} count={expenses.length} accelerated={acceleratedKpi} />

        <div className="layout-split">
          <StatementTable card={card} cycle={cycle} transactions={data.transactions} accelerated={acceleratedKpi} />
          <Wallet
            cards={data.cards}
            transactions={data.transactions}
            busy={busy}
            onAdd={(payload) => mutate(() => api.addCard(payload), 'Card saved')}
            onUpdate={(id, payload) => mutate(() => api.updateCard(id, payload), 'Statement cycle updated')}
            onDelete={(id) => mutate(() => api.deleteCard(id))}
            onAssignProduct={(id, productId) => {
              const product = getProduct(productId)
              rememberCardProfile({
                id,
                productId,
                bank: product?.bank,
                name: displayCardName({ productId }),
              })
              setData((current) => applyDataProfiles(current))
              // Persist server-side too so the card resolves on every device.
              mutate(() => api.updateCard(id, { productId }), 'Card updated')
            }}
          />
        </div>

        <div className="layout-split">
          <Breakdown byCategory={byCategory} byCard={byCard} />
          <Categories cards={data.cards} />
        </div>

        <Ledger
          rows={cycleRows}
          onDelete={(id) => mutate(() => api.deleteTransaction(id), 'Removed')}
        />
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
