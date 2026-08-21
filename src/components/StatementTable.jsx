import { Icon } from './Icon.jsx'
import { brandOf, cycleLabel, displayCardName, inr, statementRows } from '../lib/format.js'

export function StatementTable({ card, cycle, transactions }) {
  if (!card || !cycle) {
    return (
      <section className="panel">
        <p className="muted">Pick a card to see its statement cycle.</p>
      </section>
    )
  }

  const { rows, claim, amount } = statementRows(card, cycle, transactions)
  const tone = brandOf(card)

  return (
    <section className={`panel sheet-card ${tone}`}>
      <header className="sheet-head">
        <div className="sheet-identity">
          <span className="sheet-chip">
            <Icon name="chip" size={22} />
          </span>
          <div>
            <p className="eyebrow">Statement cycle</p>
            <strong>{displayCardName(card)}</strong>
            <p className="sheet-dates">{cycleLabel(cycle)}</p>
          </div>
        </div>
        <div className="sheet-stats">
          <div className="sheet-stat cash">
            <p className="eyebrow">Cashback</p>
            <b>{inr(claim)}</b>
          </div>
          <div className="sheet-stat">
            <p className="eyebrow">Spend</p>
            <b>{inr(amount)}</b>
          </div>
        </div>
      </header>
      <div className="sheet-scroll">
        <div className="sheet-table" role="table">
        <div className="sheet-cols" role="row">
          <span role="columnheader">Cashback</span>
          <span role="columnheader">Category</span>
          <span role="columnheader">Total Amount</span>
        </div>
        {rows.length === 0 ? (
          <div className="sheet-empty">
            <span className="sheet-empty-icon">
              <Icon name="spark" size={18} />
            </span>
            <strong>No spends in this cycle</strong>
            <p>Add a transaction and it will show up here by category.</p>
          </div>
        ) : (
          rows.map((row) => (
            <div className="sheet-row" role="row" key={row.category}>
              <span data-label="Cashback">{inr(row.claim)}</span>
              <span data-label="Category">
                <span className="sheet-cat">{row.category}</span>
              </span>
              <span data-label="Total Amount">{inr(row.amount)}</span>
            </div>
          ))
        )}
        <div className="sheet-row total" role="row">
          <span data-label="Cashback">{inr(claim)}</span>
          <span data-label="Category">Total</span>
          <span data-label="Total Amount">{inr(amount)}</span>
        </div>
        </div>
      </div>
    </section>
  )
}
