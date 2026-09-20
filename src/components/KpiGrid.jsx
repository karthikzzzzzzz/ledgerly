import { Icon } from './Icon.jsx'
import { inr } from '../lib/format.js'

export function KpiGrid({ spend, cashback, count, accelerated }) {
  const items = [
    { label: 'Total Spend', value: inr(spend), icon: 'ledger' },
    { label: 'Cashback', value: inr(cashback), icon: 'spark' },
  ]
  if (accelerated) {
    items.push({
      label: `${accelerated.rateLabel} Cashback`,
      value: `${inr(accelerated.earned)} / ${inr(accelerated.cap)}`,
      icon: 'spark',
    })
  }
  items.push(
    { label: 'Net Spend', value: inr(spend - cashback), icon: 'clock' },
    { label: 'Transactions', value: String(count), icon: 'card', mono: true },
  )

  return (
    <section className="kpi-grid">
      {items.map((item) => (
        <article key={item.label} className="panel kpi">
          <div>
            <p className="eyebrow">{item.label}</p>
            <p className={`kpi-value ${item.mono ? 'tabular' : ''}`}>{item.value}</p>
          </div>
          <span className="kpi-icon">
            <Icon name={item.icon} size={18} />
          </span>
        </article>
      ))}
    </section>
  )
}
