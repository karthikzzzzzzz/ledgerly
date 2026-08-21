import { useState } from 'react'
import { Icon } from './Icon.jsx'
import { SelectField, TextField } from './Field.jsx'
import { BANKS, brandOf, cycleLabel, cycleContaining, getProduct, productsForBank, todayISO } from '../lib/format.js'
import { isRealBank } from '../../shared/nicknames.js'

function unusedCardStart(cards) {
  const owned = new Set((cards || []).map((card) => card.productId))
  for (const bank of BANKS) {
    const product = productsForBank(bank.id).find((item) => !item.custom && !owned.has(item.id))
    if (product) {
      const day = bank.id === 'hsbc' ? 22 : 1
      const cycle = cycleContaining(day, todayISO())
      return { bank: bank.id, productId: product.id, cycleStart: cycle.start, cycleEnd: cycle.end }
    }
  }
  const cycle = cycleContaining(1, todayISO())
  return { bank: 'hdfc', productId: 'millennia', cycleStart: cycle.start, cycleEnd: cycle.end }
}

function CycleFields({ start, end, onStart, onEnd }) {
  return (
    <>
      <TextField label="Statement cycle start" type="date" value={start} onChange={(event) => onStart(event.target.value)} required />
      <TextField label="Statement cycle end" type="date" value={end} onChange={(event) => onEnd(event.target.value)} required />
    </>
  )
}

export function Wallet({ cards, onAdd, onUpdate, onDelete, onAssignProduct, busy }) {
  const initial = unusedCardStart(cards)
  const [open, setOpen] = useState(false)
  const [bank, setBank] = useState(initial.bank)
  const [productId, setProductId] = useState(initial.productId)
  const [name, setName] = useState('')
  const [cycleStart, setCycleStart] = useState(initial.cycleStart)
  const [cycleEnd, setCycleEnd] = useState(initial.cycleEnd)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState('')

  const product = getProduct(productId)
  const productOptions = productsForBank(bank).map((item) => ({
    value: item.id,
    label: item.name,
    hint: item.blurb,
  }))

  function applyBank(next) {
    setBank(next)
    const first = productsForBank(next)[0]
    setProductId(first?.id || 'custom')
    const day = next === 'hsbc' ? 22 : 1
    const cycle = cycleContaining(day, todayISO())
    setCycleStart(cycle.start)
    setCycleEnd(cycle.end)
  }

  function openForm() {
    const start = unusedCardStart(cards)
    setBank(start.bank)
    setProductId(start.productId)
    setName('')
    setCycleStart(start.cycleStart)
    setCycleEnd(start.cycleEnd)
    setError('')
    setOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      await onAdd({
        bank,
        productId,
        name: name.trim(),
        cycleStart,
        cycleEnd,
        statementDay: Number(cycleStart.slice(8, 10)),
      })
      setOpen(false)
      setName('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="panel wallet">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Your cards</p>
          <h2>Wallet</h2>
        </div>
        <button className="btn tiny ghost" type="button" onClick={() => (open ? setOpen(false) : openForm())}>
          <Icon name="plus" size={14} />
          Add
        </button>
      </div>

      {open && (
        <form className="card-form" onSubmit={submit}>
          <SelectField
            label="Bank"
            value={bank}
            options={BANKS.map((item) => ({ value: item.id, label: item.name }))}
            onChange={applyBank}
          />
          <SelectField
            label="Credit card"
            value={productId}
            options={productOptions}
            onChange={setProductId}
          />
          {error && <p className="form-error">{error}</p>}
          {product?.custom && (
            <TextField
              label="Card nickname"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Axis Ace"
              required
            />
          )}
          <CycleFields start={cycleStart} end={cycleEnd} onStart={setCycleStart} onEnd={setCycleEnd} />
          <p className="muted">Netlify stores nicknames only. Bank and card type stay on this device.</p>
          <button className="btn primary" type="submit" disabled={busy}>
            Save card
          </button>
        </form>
      )}

      <div className="plastic-stack">
        {cards.map((card) => {
          const tone = brandOf(card)
          const item = getProduct(card.productId)
          const cycle = cycleContaining(card.statementDay || 1, todayISO())
          const assignBank = isRealBank(card.bank) ? card.bank : ''
          const assignOptions = (assignBank ? productsForBank(assignBank) : [
            ...productsForBank('hdfc'),
            ...productsForBank('hsbc'),
          ]).map((entry) => ({
            value: entry.id,
            label: entry.name,
            hint: entry.blurb,
          }))
          return (
            <article key={card.id} className={`plastic ${tone}`}>
              <div className="plastic-top">
                <span className="chip">
                  <Icon name="chip" size={22} />
                </span>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label={`Remove ${card.name || 'card'}`}
                  onClick={() => onDelete(card.id)}
                >
                  <Icon name="x" />
                </button>
              </div>
              <p className="plastic-bank">{tone === 'other' ? 'Card' : tone.toUpperCase()}</p>
              <p className="plastic-product">{item?.name || card.name || 'Credit card'}</p>
              <p className="plastic-pan">Cycle {cycleLabel(cycle)}</p>
              {!item && onAssignProduct && (
                <SelectField
                  label="Credit card"
                  value=""
                  placeholder="Choose Millennia or Live+"
                  options={assignOptions}
                  onChange={(next) => onAssignProduct(card.id, next)}
                />
              )}
              <button className="text-link" type="button" onClick={() => setEditingId(editingId === card.id ? '' : card.id)}>
                Edit statement cycle
              </button>
              {editingId === card.id && (
                <form
                  className="card-form nested"
                  onSubmit={async (event) => {
                    event.preventDefault()
                    const start = event.target.elements.start.value
                    const end = event.target.elements.end.value
                    await onUpdate(card.id, { cycleStart: start, cycleEnd: end, statementDay: Number(start.slice(8, 10)) })
                    setEditingId('')
                  }}
                >
                  <TextField name="start" label="Cycle start" type="date" defaultValue={cycle.start} required />
                  <TextField name="end" label="Cycle end" type="date" defaultValue={cycle.end} required />
                  <button className="btn primary tiny" type="submit" disabled={busy}>Update cycle</button>
                </form>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
