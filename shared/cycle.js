import { getProduct } from './cardCatalog.js'

function pad(n) {
  return String(n).padStart(2, '0')
}

function toISO(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

function parseISO(iso) {
  const [year, month, day] = String(iso || '').split('-').map(Number)
  return { year, month, day }
}

export function todayISO() {
  const now = new Date()
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

function clampDayToMonth(year, month, day) {
  return Math.min(day, daysInMonth(year, month))
}

function addMonthsClamped(year, month, day, delta) {
  const date = new Date(year, month - 1 + delta, 1)
  const targetYear = date.getFullYear()
  const targetMonth = date.getMonth() + 1
  const safeDay = clampDayToMonth(targetYear, targetMonth, Math.max(Number(day) || 1, 1))
  return { year: targetYear, month: targetMonth, day: safeDay }
}

export function normalizeStatementDay(value) {
  const day = Number(value)
  if (!Number.isFinite(day)) return 1
  return Math.min(31, Math.max(1, Math.round(day)))
}

export function cycleContaining(statementDay, iso = todayISO()) {
  const day = normalizeStatementDay(statementDay)
  const { year, month, day: current } = parseISO(iso)
  if (!year) return cycleContaining(day, todayISO())

  const effectiveDay = clampDayToMonth(year, month, day)

  if (current >= effectiveDay) {
    const start = toISO(year, month, effectiveDay)
    const endParts = addMonthsClamped(year, month, day, 1)
    return { start, end: toISO(endParts.year, endParts.month, endParts.day), statementDay: day }
  }

  const startParts = addMonthsClamped(year, month, day, -1)
  return {
    start: toISO(startParts.year, startParts.month, startParts.day),
    end: toISO(year, month, effectiveDay),
    statementDay: day,
  }
}

export function shiftCycle(cycle, delta) {
  const start = parseISO(cycle.start)
  const end = parseISO(cycle.end)
  const nextStart = addMonthsClamped(start.year, start.month, start.day, delta)
  const nextEnd = addMonthsClamped(end.year, end.month, end.day, delta)
  return {
    start: toISO(nextStart.year, nextStart.month, nextStart.day),
    end: toISO(nextEnd.year, nextEnd.month, nextEnd.day),
    statementDay: cycle.statementDay,
  }
}

export function inCycle(iso, start, end) {
  const date = String(iso || '')
  return date >= start && date < end
}

function formatSlash(iso) {
  const { year, month, day } = parseISO(iso)
  if (!year) return ''
  return `${pad(day)}/${pad(month)}/${String(year).slice(-2)}`
}

function bankHeaderName(bank) {
  return String(bank || 'Card')
}

export function cycleHeader(cycle, bank) {
  return `${formatSlash(cycle.start)}-${formatSlash(cycle.end)}(${bankHeaderName(bank)})`
}

export function cycleLabel(cycle) {
  return `${formatSlash(cycle.start)} – ${formatSlash(cycle.end)}`
}

function calendarMonthWindow(iso) {
  const { year, month } = parseISO(iso)
  const start = toISO(year, month, 1)
  const next = addMonthsClamped(year, month, 1, 1)
  return { start, end: toISO(next.year, next.month, 1) }
}

export function rewardWindow(card, iso) {
  if (getProduct(card?.productId)?.calendarMonth) return calendarMonthWindow(iso)
  return cycleContaining(card?.statementDay || 1, iso)
}

export function cyclesForCard(card, transactions = []) {
  const seen = new Set()
  const cycles = []
  const dates = [
    todayISO(),
    ...transactions.filter((row) => row.cardId === card.id).map((row) => row.date),
  ]
  for (const date of dates) {
    const cycle = cycleContaining(card.statementDay || 1, date)
    if (seen.has(cycle.start)) continue
    seen.add(cycle.start)
    cycles.push(cycle)
  }
  return cycles.sort((a, b) => (a.start < b.start ? 1 : -1))
}

export function statementCategory(expense) {
  return String(expense?.category || '').trim() || 'Other'
}

export function categoryLabel(expense) {
  return statementCategory(expense)
}

export function statementRows(card, cycle, transactions = []) {
  const expenses = transactions.filter(
    (row) => row.type === 'expense' && row.cardId === card.id && inCycle(row.date, cycle.start, cycle.end),
  )
  const groups = new Map()
  for (const expense of expenses) {
    const key = statementCategory(expense)
    const current = groups.get(key) || { category: key, amount: 0, claim: 0 }
    current.amount = Number((current.amount + Number(expense.amount || 0)).toFixed(2))
    const reward = transactions.find((row) => row.type === 'cashback' && row.relatedId === expense.id)
    if (reward) current.claim = Number((current.claim + Number(reward.amount || 0)).toFixed(2))
    groups.set(key, current)
  }
  const rows = [...groups.values()]
  const claim = Number(rows.reduce((sum, row) => sum + row.claim, 0).toFixed(2))
  const amount = Number(rows.reduce((sum, row) => sum + row.amount, 0).toFixed(2))
  return { rows, claim, amount }
}
