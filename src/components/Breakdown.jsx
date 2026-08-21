import { colorFor, inr } from '../lib/format.js'

function Bars({ title, rows }) {
  const max = Math.max(...rows.map((row) => row.value), 0)

  return (
    <div className="chart-slot">
      <p className="eyebrow">{title}</p>
      {rows.length === 0 ? (
        <div className="empty-chart">Add a transaction to see the split.</div>
      ) : (
        <ul className="bars">
          {rows.map((row, index) => (
            <li key={row.label}>
              <div className="bar-meta">
                <span>{row.label}</span>
                <b>{inr(row.value)}</b>
              </div>
              <div className="bar-track">
                <span
                  className="bar-fill"
                  style={{
                    width: `${max ? (row.value / max) * 100 : 0}%`,
                    background: colorFor(row.label, index),
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Breakdown({ byCategory, byCard }) {
  return (
    <section className="panel breakdown">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Breakdown</p>
          <h2>Spend by category &amp; card</h2>
        </div>
      </div>
      <div className="chart-grid">
        <Bars title="By category" rows={byCategory} />
        <Bars title="By card" rows={byCard} />
      </div>
    </section>
  )
}
