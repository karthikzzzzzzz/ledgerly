import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon.jsx'

const MENU_MAX_HEIGHT = 320

function menuPosition(trigger) {
  if (!trigger) return { sheet: false, style: {} }

  const rect = trigger.getBoundingClientRect()
  const sheet = window.innerWidth <= 980

  if (sheet) {
    return {
      sheet: true,
      style: {
        position: 'fixed',
        left: 12,
        right: 12,
        top: 'auto',
        bottom: 'calc(12px + env(safe-area-inset-bottom))',
        width: 'auto',
        maxHeight: 'min(70vh, 420px)',
      },
    }
  }

  const spaceBelow = window.innerHeight - rect.bottom
  const openUp = spaceBelow < MENU_MAX_HEIGHT + 16 && rect.top > spaceBelow
  const maxHeight = Math.min(
    MENU_MAX_HEIGHT,
    openUp ? rect.top - 16 : spaceBelow - 16,
  )

  if (openUp) {
    return {
      sheet: false,
      style: {
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        top: 'auto',
        bottom: window.innerHeight - rect.top + 8,
        maxHeight,
      },
    }
  }

  return {
    sheet: false,
    style: {
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      top: rect.bottom + 8,
      bottom: 'auto',
      maxHeight,
    },
  }
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState({})
  const [sheetMenu, setSheetMenu] = useState(false)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)
  const labelId = useId()
  const selected = options.find((option) => option.value === value)

  function closeMenu() {
    setOpen(false)
  }

  function updateMenuPosition() {
    const next = menuPosition(triggerRef.current)
    setSheetMenu(next.sheet)
    setMenuStyle(next.style)
  }

  useLayoutEffect(() => {
    if (!open) return undefined
    updateMenuPosition()
    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)
    return () => {
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
  }, [open, options.length])

  useEffect(() => {
    if (!open) return undefined

    function onPointer(event) {
      const target = event.target
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      closeMenu()
    }

    function onKey(event) {
      if (event.key === 'Escape') closeMenu()
    }

    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open || !sheetMenu) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open, sheetMenu])

  const menu = open ? (
    <>
      <div className="select-backdrop" aria-hidden onClick={closeMenu} />
      <ul
        className={`select-menu ${sheetMenu ? 'select-menu-sheet' : ''}`}
        style={menuStyle}
        role="listbox"
        ref={menuRef}
      >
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
                  closeMenu()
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
    </>
  ) : null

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
      {menu && createPortal(menu, document.body)}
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
