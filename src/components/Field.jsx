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
