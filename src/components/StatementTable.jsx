import { useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon.jsx'
import { CategoryFilter } from './CategoryFilter.jsx'
import { brandOf, cycleLabel, displayCardName, inr, statementRows } from '../lib/format.js'

export function StatementTable({ card, cycle, transactions, accelerated }) {
  const [categoryFilter, setCategoryFilter] = useState('all')

  const { rows, claim, amount } = useMemo(() => {
    if (!card || !cycle) return { rows: [], claim: 0, amount: 0 }
    return statementRows(card, cycle, transactions)
  }, [card, cycle, transactions])

  const categories = useMemo(
    () => [...rows]
      .map((row) => ({ label: row.category, total: row.amount }))
      .sort((a, b) => b.total - a.total),
    [rows],
  )

  useEffect(() => {
    setCategoryFilter('all')
  }, [card?.id, cycle?.start, cycle?.end])

  const filteredRows = useMemo(() => {
    if (categoryFilter === 'all') return rows
    return rows.filter((row) => row.category === categoryFilter)
  }, [rows, categoryFilter])

  const filteredClaim = filteredRows.reduce((sum, row) => sum + row.claim, 0)
  const filteredAmount = filteredRows.reduce((sum, row) => sum + row.amount, 0)
  const showFiltered = categoryFilter !== 'all'
  const displayClaim = showFiltered ? filteredClaim : claim
  const displayAmount = showFiltered ? filteredAmount : amount

  if (!card || !cycle) {
    return (
      <section className="panel">
        <p className="muted">Pick a card to see its statement cycle.</p>
      </section>
    )
  }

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
            <b>{inr(displayClaim)}</b>
          </div>
          {accelerated && (
            <div className="sheet-stat cash">
              <p className="eyebrow">{accelerated.rateLabel} cashback</p>
              <b>{inr(accelerated.earned)} / {inr(accelerated.cap)}</b>
            </div>
          )}
          <div className="sheet-stat">
            <p className="eyebrow">Spend</p>
            <b>{inr(displayAmount)}</b>
          </div>
        </div>
      </header>

      <CategoryFilter
        items={categories}
        value={categoryFilter}
        onChange={setCategoryFilter}
        allCount={rows.length}
      />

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
          ) : filteredRows.length === 0 ? (
            <div className="sheet-empty">
              <span className="sheet-empty-icon">
                <Icon name="filter" size={18} />
              </span>
              <strong>No matching category</strong>
              <p>Try another filter or clear to see all spends.</p>
            </div>
          ) : (
            filteredRows.map((row) => (
              <div className="sheet-row" role="row" key={row.category}>
                <span data-label="Cashback">{inr(row.claim)}</span>
                <span data-label="Category">
                  <span className="sheet-cat">{row.category}</span>
                </span>
                <span data-label="Total Amount">{inr(row.amount)}</span>
              </div>
            ))
          )}
          {filteredRows.length > 0 && (
            <div className="sheet-row total" role="row">
              <span data-label="Cashback">{inr(displayClaim)}</span>
              <span data-label="Category">{showFiltered ? 'Filtered total' : 'Total'}</span>
              <span data-label="Total Amount">{inr(displayAmount)}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
