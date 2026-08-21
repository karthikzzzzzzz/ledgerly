export const SHEET_ID = '1UF5ezBfMOcKKGmPX0wA2m7FG4HXHD-HdVixfuxaRf1o'
export const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit?usp=sharing`

function pad(n) {
  return String(n).padStart(2, '0')
}

export function toISO(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

export function parseISO(iso) {
  const [year, month, day] = String(iso || '').split('-').map(Number)
  return { year, month, day }
}

export function todayISO() {
  const now = new Date()
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function addMonthsClamped(year, month, day, delta) {
  const safeDay = Math.min(Math.max(Number(day) || 1, 1), 28)
  const date = new Date(year, month - 1 + delta, safeDay)
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  }
}

export function normalizeStatementDay(value) {
  const day = Number(value)
  if (!Number.isFinite(day)) return 1
  return Math.min(28, Math.max(1, Math.round(day)))
}

export function cycleContaining(statementDay, iso = todayISO()) {
  const day = normalizeStatementDay(statementDay)
  const { year, month, day: current } = parseISO(iso)
  if (!year) return cycleContaining(day, todayISO())

  if (current >= day) {
    const start = toISO(year, month, day)
    const endParts = addMonthsClamped(year, month, day, 1)
    return { start, end: toISO(endParts.year, endParts.month, endParts.day), statementDay: day }
  }

  const startParts = addMonthsClamped(year, month, day, -1)
  return {
    start: toISO(startParts.year, startParts.month, startParts.day),
    end: toISO(year, month, day),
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

export function formatSlash(iso) {
  const { year, month, day } = parseISO(iso)
  if (!year) return ''
  return `${pad(day)}/${pad(month)}/${String(year).slice(-2)}`
}

export function bankHeaderName(bank) {
  if (bank === 'hsbc') return 'Hsbc'
  if (bank === 'hdfc') return 'Hdfc'
  return 'Card'
}

export function cycleHeader(cycle, bank) {
  return `${formatSlash(cycle.start)}-${formatSlash(cycle.end)}(${bankHeaderName(bank)})`
}

export function cycleLabel(cycle) {
  return `${formatSlash(cycle.start)} – ${formatSlash(cycle.end)}`
}

export function parseCycleHeader(text) {
  const match = String(text || '').trim().match(/^(\d{2}\/\d{2}\/\d{2})-(\d{2}\/\d{2}\/\d{2})\((.+)\)$/)
  if (!match) return null
  return {
    start: slashToISO(match[1]),
    end: slashToISO(match[2]),
    bank: match[3],
  }
}

function slashToISO(value) {
  const [day, month, year] = value.split('/')
  return `20${year}-${month}-${day}`
}

export function calendarMonthWindow(iso) {
  const { year, month } = parseISO(iso)
  const start = toISO(year, month, 1)
  const next = addMonthsClamped(year, month, 1, 1)
  return { start, end: toISO(next.year, next.month, 1) }
}

export function rewardWindow(card, iso) {
  if (card?.productId === 'millennia') return calendarMonthWindow(iso)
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

export function statementRows(card, cycle, transactions = []) {
  const expenses = transactions.filter(
    (row) => row.type === 'expense' && row.cardId === card.id && inCycle(row.date, cycle.start, cycle.end),
  )
  const groups = new Map()
  for (const expense of expenses) {
    const key = expense.sheetLabel || expense.category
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
