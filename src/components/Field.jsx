import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon.jsx'

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)
  const labelId = useId()
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return undefined

    function onPointer(event) {
      const target = event.target
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }

    function onKey(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={`field select-field ${open ? 'open' : ''} ${disabled ? 'disabled' : ''}`}>
      {label && (
        <span className="field-label" id={labelId}>
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        className="select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span className={`select-value ${selected ? '' : 'placeholder'}`}>
          <strong>{selected?.label || placeholder}</strong>
          {selected?.hint && <small>{selected.hint}</small>}
        </span>
        <span className="select-chevron" aria-hidden>
          <Icon name="chevron" size={16} />
        </span>
      </button>
      {open && <div className="select-backdrop" />}
      {open && (
        <ul className="select-menu" role="listbox" ref={menuRef}>
          {options.length === 0 ? (
            <li className="select-empty">No options</li>
          ) : (
            options.map((option) => (
              <li key={option.value} role="option" aria-selected={option.value === value}>
                <button
                  type="button"
                  className={option.value === value ? 'selected' : ''}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  <span className="select-option">
                    <strong>{option.label}</strong>
                    {option.hint && <small>{option.hint}</small>}
                  </span>
                  {option.value === value && <Icon name="check" size={16} />}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

export function TextField({ label, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}</span>}
      <input {...props} />
    </label>
  )
}

function formatDateLabel(iso) {
  if (!iso) return ''
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function DateField({
  label,
  value,
  defaultValue,
  onChange,
  name,
  required,
  className = '',
}) {
  const controlled = value !== undefined
  const [internal, setInternal] = useState(defaultValue || '')
  const current = controlled ? value : internal

  function handleChange(event) {
    if (!controlled) setInternal(event.target.value)
    onChange?.(event)
  }

  return (
    <label className={`field date-field ${className}`}>
      {label && <span className="field-label">{label}</span>}
      <div className={`date-input-wrap ${current ? 'filled' : ''}`}>
        <input
          type="date"
          name={name}
          value={controlled ? value : undefined}
          defaultValue={controlled ? undefined : defaultValue}
          onChange={handleChange}
          required={required}
        />
        <span className={`date-display ${current ? '' : 'placeholder'}`}>
          {current ? formatDateLabel(current) : 'Select date'}
        </span>
        <span className="date-trigger" aria-hidden>
          <Icon name="calendar" size={16} />
        </span>
      </div>
    </label>
  )
}

export function CycleDateFields({
  start,
  end,
  onStart,
  onEnd,
  startName,
  endName,
  startDefault,
  endDefault,
}) {
  const [localStart, setLocalStart] = useState(startDefault || '')
  const [localEnd, setLocalEnd] = useState(endDefault || '')
  const startValue = start ?? localStart
  const endValue = end ?? localEnd

  return (
    <div className="cycle-date-block">
      <span className="field-label">Statement cycle</span>
      <div className="cycle-date-grid">
        <DateField
          label="Start"
          value={start}
          defaultValue={startDefault}
          name={startName}
          onChange={(event) => {
            const next = event.target.value
            if (start === undefined) setLocalStart(next)
            onStart?.(next)
          }}
          required
        />
        <span className="cycle-date-arrow" aria-hidden>
          <Icon name="arrow" size={14} />
        </span>
        <DateField
          label="End"
          value={end}
          defaultValue={endDefault}
          name={endName}
          onChange={(event) => {
            const next = event.target.value
            if (end === undefined) setLocalEnd(next)
            onEnd?.(next)
          }}
          required
        />
      </div>
      {startValue && endValue && (
        <p className="cycle-date-hint">
          {formatDateLabel(startValue)} → {formatDateLabel(endValue)}
        </p>
      )}
    </div>
  )
}
