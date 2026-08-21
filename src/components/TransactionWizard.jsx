import { useMemo, useState } from 'react'
import { Icon } from './Icon.jsx'
import { SelectField, TextField } from './Field.jsx'
import {
  BANKS,
  brandOf,
  categoriesForCard,
  cycleContaining,
  displayCardName,
  earnedByBucket,
  getProduct,
  groupCategories,
  inr,
  percentLabel,
  productsForBank,
  quoteCashback,
  rewardWindow,
  todayISO,
} from '../lib/format.js'

const STEPS = {
  card: 'Card',
  category: 'Category',
  details: 'Amount',
}

export function TransactionWizard({
  cards,
  categories,
  transactions,
  onAddCard,
  onClose,
  onSave,
  busy,
}) {
  const [step, setStep] = useState('card')
  const [cardId, setCardId] = useState(cards[0]?.id || '')
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [newCardOpen, setNewCardOpen] = useState(false)
  const [newBank, setNewBank] = useState('hdfc')
  const [newProductId, setNewProductId] = useState('millennia')
  const [newName, setNewName] = useState('')
  const [newLast4, setNewLast4] = useState('')
  const [cycleStart, setCycleStart] = useState(() => cycleContaining(22, todayISO()).start)
  const [cycleEnd, setCycleEnd] = useState(() => cycleContaining(22, todayISO()).end)
  const [sheetLabel, setSheetLabel] = useState('')
  const [error, setError] = useState('')

  const path = ['card', 'category', 'details']
  const card = cards.find((item) => item.id === cardId)
  const product = getProduct(card?.productId)
  const spendCategories = categoriesForCard(card, categories)
  const grouped = groupCategories(spendCategories)
  const selectedCategory = spendCategories.find((item) => item.id === categoryId)
  const window = rewardWindow(card, date)
  const earned = earnedByBucket(transactions, card?.id, window.start, window.end)
  const quote = quoteCashback({
    productId: card?.productId,
    categoryId,
    amount: Number(amount) || 0,
    earned,
  })

  const bankOptions = BANKS.map((bank) => ({ value: bank.id, label: bank.name }))
  const productOptions = productsForBank(newBank).map((item) => ({
    value: item.id,
    label: item.name,
    hint: item.blurb,
  }))
  const customProduct = getProduct(newProductId)?.custom

  const cardSubtitle = useMemo(() => {
    if (!product) return 'Pick a card. Categories and cashback will follow it.'
    return product.blurb
  }, [product])

  function goNext() {
    setError('')
    if (step === 'card' && !cardId) {
      setError('Pick a card to continue.')
      return
    }
    if (step === 'category' && !categoryId) {
      setError('Pick a category. It is driven by the card you chose.')
      return
    }
    setStep(path[path.indexOf(step) + 1])
  }

  function goBack() {
    setError('')
    const index = path.indexOf(step)
    if (index <= 0) {
      onClose()
      return
    }
    setStep(path[index - 1])
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    try {
      await onSave({
        cardId,
        categoryId,
        category: selectedCategory?.name,
        amount: Number(amount),
        date,
        note,
        sheetLabel: sheetLabel.trim() || selectedCategory?.name,
      })
    } catch (err) {
      setError(err.message)
    }
  }

  async function createCard(event) {
    event.preventDefault()
    setError('')
    try {
      const before = new Set(cards.map((item) => item.id))
      const next = await onAddCard({
        bank: newBank,
        productId: newProductId,
        name: newName.trim(),
        last4: newLast4.trim(),
        cycleStart,
        cycleEnd,
        statementDay: Number(cycleStart.slice(8, 10)),
      })
      const created = next.cards.find((item) => !before.has(item.id)) || next.cards.at(-1)
      if (created) {
        setCardId(created.id)
        setCategoryId('')
      }
      setNewCardOpen(false)
      setNewName('')
      setNewLast4('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="wizard">
      <div className="wizard-shell">
        <div className="wizard-bar">
          <button className="btn ghost" type="button" onClick={goBack}>
            <Icon name="back" size={16} />
            Back
          </button>
          <ol className="steps">
            {path.map((key, index) => (
              <li key={key} className={key === step ? 'active' : path.indexOf(step) > index ? 'done' : ''}>
                <span>{index + 1}</span>
                {STEPS[key]}
              </li>
            ))}
          </ol>
          <button className="btn ghost" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        {step === 'card' && (
          <section className="wizard-page">
            <p className="eyebrow">Step 1 · Bank & card</p>
            <h1>Which card did you spend on?</h1>
            <p className="lede">
              Choose HDFC Millennia or HSBC Live+ and the cashback categories lock in automatically.
            </p>
            <div className="choice-grid cards">
              {cards.map((item) => {
                const itemProduct = getProduct(item.productId)
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`choice plastic ${brandOf(item)} ${item.id === cardId ? 'selected' : ''}`}
                    onClick={() => {
                      setCardId(item.id)
                      setCategoryId('')
                    }}
                  >
                    <span className="chip">
                      <Icon name="chip" size={22} />
                    </span>
                    <small>{itemProduct ? `${item.bank === 'hdfc' ? 'HDFC' : item.bank === 'hsbc' ? 'HSBC' : 'Card'}` : 'Card'}</small>
                    <strong>{itemProduct?.name || item.name}</strong>
                    <span>.... .... .... {item.last4}</span>
                  </button>
                )
              })}
            </div>
            <button className="text-link" type="button" onClick={() => setNewCardOpen((v) => !v)}>
              {newCardOpen ? 'Hide new card' : '+ Add another bank / card'}
            </button>
            {newCardOpen && (
              <form className="card-form" onSubmit={createCard}>
                <SelectField
                  label="Bank"
                  value={newBank}
                  options={bankOptions}
                  onChange={(next) => {
                    setNewBank(next)
                    const first = productsForBank(next)[0]
                    setNewProductId(first?.id || 'custom')
                  }}
                />
                <SelectField
                  label="Credit card"
                  value={newProductId}
                  options={productOptions}
                  onChange={setNewProductId}
                />
                {customProduct && (
                  <TextField
                    label="Card nickname"
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="e.g. Axis Ace"
                    required
                  />
                )}
                <TextField
                  label="Last 4 digits"
                  value={newLast4}
                  onChange={(event) => setNewLast4(event.target.value.replace(/[^0-9a-z]/gi, '').slice(0, 4))}
                  placeholder="Optional"
                  maxLength={4}
                  autoComplete="off"
                />
                <TextField
                  label="Statement cycle start"
                  type="date"
                  value={cycleStart}
                  onChange={(event) => setCycleStart(event.target.value)}
                  required
                />
                <TextField
                  label="Statement cycle end"
                  type="date"
                  value={cycleEnd}
                  onChange={(event) => setCycleEnd(event.target.value)}
                  required
                />
                <button className="btn primary" type="submit" disabled={busy}>
                  Save card
                </button>
              </form>
            )}
          </section>
        )}

        {step === 'category' && (
          <section className="wizard-page">
            <p className="eyebrow">Step 2 · {displayCardName(card)}</p>
            <h1>Cashback categories, auto-loaded.</h1>
            <p className="lede">{cardSubtitle}</p>
            {grouped.map((group) => (
              <div className="category-group" key={group.label}>
                <p className="eyebrow">{group.label}</p>
                <div className="choice-grid cats">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`choice taglike ${item.id === categoryId ? 'selected' : ''}`}
                      onClick={() => {
                        setCategoryId(item.id)
                        setSheetLabel(item.name)
                      }}
                    >
                      <span className="choice-top">
                        <strong>{item.name}</strong>
                        <span className={`rate-badge ${item.rate ? 'on' : 'off'}`} title={`${percentLabel(item.rate)} cashback`}>
                          {percentLabel(item.rate)}
                        </span>
                      </span>
                      <span className="cb-hint">{item.hint || (item.rate ? `${percentLabel(item.rate)} cashback` : 'No cashback')}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {step === 'details' && (
          <section className="wizard-page">
            <p className="eyebrow">Step 3 · {selectedCategory?.name}</p>
            <h1>Log the rupees.</h1>
            <form className="details-form" onSubmit={save}>
              <TextField
                label="Amount (INR)"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                required
              />
              <TextField
                label="Date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
              <TextField
                className="wide"
                label="Name on statement"
                value={sheetLabel}
                onChange={(event) => setSheetLabel(event.target.value)}
                placeholder="e.g. Food Sarvam, PVR, Other(Shopping)"
              />
              <TextField
                className="wide"
                label="Note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional — merchant, city, split…"
              />
              <aside className={`reward-preview ${quote.amount ? 'yes' : 'no'}`}>
                <Icon name={quote.amount ? 'spark' : 'card'} size={18} />
                <div>
                  {quote.amount > 0 ? (
                    <>
                      <strong>{inr(quote.amount)} cashback</strong>
                      <p>
                        {displayCardName(card)} pays {percentLabel(quote.rate)} on {selectedCategory?.name}.
                        {quote.capped
                          ? ` Cycle cap applied — ${inr(quote.remaining)} was left.`
                          : quote.cap
                            ? ` ${inr(Math.max(quote.cap - (earned[quote.bucket] || 0) - quote.amount, 0))} left on this cycle’s ${inr(quote.cap)} cap.`
                            : ' No cap on this bucket.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <strong>₹0 cashback on this category</strong>
                      <p>The spend still hits the statement. Cashback stays at 0 for {selectedCategory?.name}.</p>
                    </>
                  )}
                </div>
              </aside>
              <button className="btn primary" type="submit" disabled={busy}>
                Save
                <Icon name="arrow" size={16} />
              </button>
            </form>
          </section>
        )}

        {error && <p className="form-error wizard-error">{error}</p>}

        {step !== 'details' && (
          <div className="wizard-footer">
            <button className="btn primary" type="button" onClick={goNext}>
              Continue
              <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
