import { useState } from 'react'
import { Icon } from './Icon.jsx'
import { CycleDateFields, DateField, SelectField, TextField } from './Field.jsx'
import { CustomCategoryFields, categoriesFromRows, emptyCategoryRow } from './CustomCategoryFields.jsx'
import { BANKS, acceleratedCapProgress, brandOf, bankSelectOptions, cycleLabel, cycleContaining, displayBankName, displayCardName, displayProductName, earnedByBucket, getProduct, inr, percentLabel, productSelectOptions, productsForBank, todayISO, totalEarned } from '../lib/format.js'
import { isCatalogBank } from '../../shared/nicknames.js'

function unusedCardStart(cards) {
  const owned = new Set((cards || []).map((card) => card.productId))
  for (const bank of BANKS) {
    const product = productsForBank(bank.id).find((item) => !item.custom && !owned.has(item.id))
    if (product) {
      const day = bank.cycleDay || 1
      const cycle = cycleContaining(day, todayISO())
      return { bank: bank.id, productId: product.id, cycleStart: cycle.start, cycleEnd: cycle.end }
    }
  }
  const cycle = cycleContaining(1, todayISO())
  return { bank: 'hubbybank', productId: 'millenyeah', cycleStart: cycle.start, cycleEnd: cycle.end }
}

export function Wallet({ cards, transactions = [], onAdd, onUpdate, onDelete, onAssignProduct, busy }) {
  const initial = unusedCardStart(cards)
  const [open, setOpen] = useState(false)
  const [bank, setBank] = useState(initial.bank)
  const [productId, setProductId] = useState(initial.productId)
  const [name, setName] = useState('')
  const [bankName, setBankName] = useState('')
  const [categoryRows, setCategoryRows] = useState([emptyCategoryRow()])
  const [cycleStart, setCycleStart] = useState(initial.cycleStart)
  const [cycleEnd, setCycleEnd] = useState(initial.cycleEnd)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState('')

  const product = getProduct(productId)
  const productOptions = productSelectOptions(bank).map(({ hint, ...option }) => option)

  function applyBank(next) {
    setBank(next)
    const first = productsForBank(next)[0]
    setProductId(first?.id || 'wildcard')
    setBankName('')
    setCategoryRows([emptyCategoryRow()])
    const day = BANKS.find((item) => item.id === next)?.cycleDay || 1
    const cycle = cycleContaining(day, todayISO())
    setCycleStart(cycle.start)
    setCycleEnd(cycle.end)
  }

  function openForm() {
    const start = unusedCardStart(cards)
    setBank(start.bank)
    setProductId(start.productId)
    setName('')
    setBankName('')
    setCategoryRows([emptyCategoryRow()])
    setCycleStart(start.cycleStart)
    setCycleEnd(start.cycleEnd)
    setError('')
    setOpen(true)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      const payload = {
        bank,
        productId,
        name: name.trim(),
        cycleStart,
        cycleEnd,
        statementDay: Number(cycleStart.slice(8, 10)),
      }
      if (product?.custom) {
        payload.bankName = bankName.trim()
        payload.categories = categoriesFromRows(categoryRows)
      }
      await onAdd(payload)
      setOpen(false)
      setName('')
      setBankName('')
      setCategoryRows([emptyCategoryRow()])
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(card) {
    if (!window.confirm(`Delete ${displayCardName(card)} from your wallet?`)) return
    try {
      await onDelete(card.id)
    } catch {
      // The app banner shows the error (for example, when transactions still use this card).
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
            options={bankSelectOptions()}
            onChange={applyBank}
          />
          <SelectField
            label="Credit card"
            value={productId}
            options={productOptions}
            onChange={setProductId}
          />
          {product?.custom && (
            <>
              <TextField
                label="Card nickname"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Axis Ace"
                required
              />
              <TextField
                label="Bank name (optional)"
                value={bankName}
                onChange={(event) => setBankName(event.target.value)}
                placeholder="e.g. Axis Bank"
              />
              <CustomCategoryFields rows={categoryRows} onChange={setCategoryRows} />
            </>
          )}
          {error && <p className="form-error">{error}</p>}
          <CycleDateFields
            start={cycleStart}
            end={cycleEnd}
            onStart={setCycleStart}
            onEnd={setCycleEnd}
          />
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
          const assignBank = isCatalogBank(card.bank) ? card.bank : ''
          const assignOptions = (assignBank ? productSelectOptions(assignBank) : [
            ...productSelectOptions('hubbybank'),
            ...productSelectOptions('hatsunbank'),
          ]).map(({ hint, ...option }) => option)
          const earned = earnedByBucket(transactions, card.id, cycle.start, cycle.end)
          const cap = acceleratedCapProgress(item, earned)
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
                  disabled={busy}
                  onClick={() => remove(card)}
                >
                  <Icon name="x" />
                </button>
              </div>
              <p className="plastic-bank">{displayBankName(card.bank, card)}</p>
              <p className="plastic-product">{item && !item.custom ? displayProductName(item) : (card.name || 'Credit card')}</p>
              <p className="plastic-pan">Cycle {cycleLabel(cycle)}</p>
              <p className="plastic-cashback total">Total cashback {inr(totalEarned(earned))}</p>
              {cap && (
                <p className="plastic-cashback">
                  {percentLabel(cap.rate)} cashback {inr(cap.earned)} / {inr(cap.cap)}
                </p>
              )}
              {!item && onAssignProduct && (
                <SelectField
                  label="Credit card"
                  value=""
                  placeholder="Choose millenyeah or liveitup"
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
                    if (!start) return
                    // The cycle is derived from the statement day; the month/year
                    // of the picked date only fixes which day of the month starts
                    // each cycle.
                    await onUpdate(card.id, { statementDay: Number(start.slice(8, 10)) })
                    setEditingId('')
                  }}
                >
                  <DateField
                    label="Cycle start day"
                    name="start"
                    defaultValue={cycle.start}
                    required
                  />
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
