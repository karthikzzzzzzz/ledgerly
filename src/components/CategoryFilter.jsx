import { Icon } from './Icon.jsx'
import { colorFor, inr } from '../lib/format.js'

export function CategoryFilter({ items, value, onChange, allCount }) {
  if (!items.length) return null

  return (
    <div className="category-filters">
      <div className="category-filters-head">
        <span className="category-filters-label">
          <Icon name="filter" size={14} />
          Filter by category
        </span>
        {value !== 'all' && (
          <button type="button" className="filter-clear" onClick={() => onChange('all')}>
            Clear filter
          </button>
        )}
      </div>
      <div className="category-filter-bar">
        <button
          type="button"
          className={`filter-chip ${value === 'all' ? 'active' : ''}`}
          onClick={() => onChange('all')}
        >
          <span className="filter-dot all" />
          <span>All</span>
          <em>{allCount}</em>
        </button>
        {items.map((item, index) => (
          <button
            key={item.label}
            type="button"
            className={`filter-chip ${value === item.label ? 'active' : ''}`}
            onClick={() => onChange(item.label)}
          >
            <span
              className="filter-dot"
              style={{ background: colorFor(item.label, index) }}
            />
            <span>{item.label}</span>
            <em>{inr(item.total)}</em>
          </button>
        ))}
      </div>
    </div>
  )
}
