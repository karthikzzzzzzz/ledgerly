import { Icon } from './Icon.jsx'
import { inr } from '../lib/format.js'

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

  return (
    <section className="panel ledger">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Ledger</p>
          <h2>Cycle transactions</h2>
        </div>
        <span className="pill">{expenses.length} rows</span>
      </div>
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
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  No transactions in this statement cycle.
                </td>
              </tr>
            ) : (
              expenses.map((row) => (
                <tr key={row.id}>
                  <td data-label="Date">{formatDate(row.date)}</td>
                  <td data-label="Card">{row.cardName}</td>
                  <td data-label="Category">
                    <span className="cat-chip">{row.sheetLabel || row.category}</span>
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
