import { useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon.jsx'
import { CategoryFilter } from './CategoryFilter.jsx'
import { inr } from '../lib/format.js'

function categoryLabel(row) {
  return row.category || 'Other'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function claimFor(rows, expense) {
  const reward = rows.find((row) => row.type === 'cashback' && row.relatedId === expense.id)
  return reward?.amount || 0
}

export function Ledger({ rows, onDelete }) {
  const expenses = rows.filter((row) => row.type === 'expense')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const categories = useMemo(() => {
    const map = new Map()
    for (const row of expenses) {
      const label = categoryLabel(row)
      const current = map.get(label) || { label, count: 0, total: 0 }
      current.count += 1
      current.total += row.amount
      map.set(label, current)
    }
    return [...map.values()].sort((a, b) => b.total - a.total)
  }, [expenses])

  useEffect(() => {
    setCategoryFilter('all')
  }, [rows])

  const filtered = useMemo(() => {
    const rowsForFilter = categoryFilter === 'all'
      ? expenses
      : expenses.filter((row) => categoryLabel(row) === categoryFilter)
    // Show newest first; break date ties with id so the order is stable.
    return [...rowsForFilter].sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1
      return String(a.id) < String(b.id) ? 1 : -1
    })
  }, [expenses, categoryFilter])

  return (
    <section className="panel ledger">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Ledger</p>
          <h2>Cycle transactions</h2>
        </div>
        <span className="pill">
          {filtered.length}
          {categoryFilter !== 'all' ? ` / ${expenses.length}` : ''} rows
        </span>
      </div>

      <CategoryFilter
        items={categories}
        value={categoryFilter}
        onChange={setCategoryFilter}
        allCount={expenses.length}
      />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Card</th>
              <th>Category</th>
              <th>Note</th>
              <th>Cashback</th>
              <th>Total Amount</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  {categoryFilter === 'all'
                    ? 'No transactions in this statement cycle.'
                    : `No ${categoryFilter} spends in this cycle.`}
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td data-label="Date">{formatDate(row.date)}</td>
                  <td data-label="Card">{row.cardName}</td>
                  <td data-label="Category">
                    <span className="cat-chip">{row.sheetLabel || row.category || 'Other'}</span>
                  </td>
                  <td className="note" data-label="Note">{row.note || '—'}</td>
                  <td className="amount cashback" data-label="Cashback">{inr(claimFor(rows, row))}</td>
                  <td className="amount" data-label="Total Amount">{inr(row.amount)}</td>
                  <td data-label="">
                    <button
                      className="icon-btn"
                      type="button"
                      aria-label="Delete transaction"
                      onClick={() => onDelete(row.id)}
                    >
                      <Icon name="x" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
