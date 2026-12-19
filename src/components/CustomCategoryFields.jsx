import { Icon } from './Icon.jsx'
import { TextField } from './Field.jsx'

export function emptyCategoryRow() {
  return { name: '', rate: '' }
}

// Convert form rows (percent values) into API categories (fraction rates).
export function categoriesFromRows(rows) {
  const out = []
  const seen = new Set()
  for (const row of rows || []) {
    const name = String(row.name || '').trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) {
      throw new Error(`Duplicate category: ${name}`)
    }
    seen.add(key)
    const pct = Number(row.rate)
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      throw new Error(`Enter a cashback rate between 0 and 100 for ${name}`)
    }
    out.push({ name, rate: pct / 100 })
  }
  return out
}

export function CustomCategoryFields({ rows, onChange }) {
  function update(index, key, value) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  }

  function remove(index) {
    onChange(rows.filter((_, i) => i !== index))
  }

  return (
    <div className="custom-cats">
      <span className="field-label">Cashback categories</span>
      {rows.map((row, index) => (
        <div className="custom-cat-row" key={index}>
          <TextField
            label="Category name"
            value={row.name}
            onChange={(event) => update(index, 'name', event.target.value)}
            placeholder="e.g. Dining"
          />
          <TextField
            label="Cashback %"
            type="number"
            min="0"
            max="100"
            step="0.1"
            inputMode="decimal"
            value={row.rate}
            onChange={(event) => update(index, 'rate', event.target.value)}
            placeholder="5"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="Remove category"
            onClick={() => remove(index)}
            disabled={rows.length === 1 && !row.name && !row.rate}
          >
            <Icon name="x" />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="text-link"
        onClick={() => onChange([...rows, emptyCategoryRow()])}
      >
        <Icon name="plus" size={14} />
        Add category
      </button>
    </div>
  )
}
