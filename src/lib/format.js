import { BANKS } from '../../shared/cardCatalog.js'

export {
  BANKS,
  CARD_PRODUCTS,
  bankById,
  getProduct,
  productsForBank,
  displayCardName,
  percentLabel,
  groupCategories,
  categoriesForCard,
  earnedByBucket,
  quoteCashback,
  inferProductId,
  inferBank,
} from '../../shared/cardCatalog.js'

export {
  SHEET_ID,
  SHEET_URL,
  cycleContaining,
  shiftCycle,
  inCycle,
  cycleHeader,
  cycleLabel,
  rewardWindow,
  statementRows,
  todayISO,
  normalizeStatementDay,
} from '../../shared/cycle.js'

export function inr(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0)
}

export function monthKey(date) {
  return String(date || '').slice(0, 7)
}

export function currentMonth() {
  return new Date().toISOString().slice(0, 7)
}

export function shiftMonth(value, delta) {
  const [year, month] = value.split('-').map(Number)
  const next = new Date(year, month - 1 + delta, 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(value) {
  const [year, month] = value.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function brandOf(card) {
  if (!card) return 'other'
  if (card.bank === 'hdfc' || card.bank === 'hsbc') return card.bank
  if (card.brand === 'hdfc' || card.brand === 'hsbc') return card.brand
  if (/hsbc/i.test(card.name || '')) return 'hsbc'
  if (/hdfc/i.test(card.name || '')) return 'hdfc'
  return 'other'
}

const PALETTE = ['#3d7eff', '#f59e0b', '#34d399', '#a78bfa', '#fb7185', '#38bdf8']

export function colorFor(label, index = 0) {
  const key = String(label || '').toLowerCase()
  if (key.includes('food') || key.includes('dining') || key.includes('swiggy') || key.includes('zomato')) return '#f59e0b'
  if (key.includes('travel') || key.includes('uber') || key.includes('hotel')) return '#38bdf8'
  if (key.includes('shop') || key.includes('amazon') || key.includes('flipkart') || key.includes('myntra')) return '#a78bfa'
  if (key.includes('bill') || key.includes('utilit')) return '#34d399'
  if (key.includes('entertain') || key.includes('bookmy') || key.includes('sony')) return '#fb7185'
  if (key.includes('hdfc') || key.includes('millennia')) return '#3d7eff'
  if (key.includes('hsbc') || key.includes('live')) return '#e11d48'
  return PALETTE[index % PALETTE.length]
}

export async function readError(response) {
  try {
    const body = await response.json()
    return body.error || response.statusText
  } catch {
    return response.statusText || 'Request failed'
  }
}

export function bankOptions() {
  return BANKS.map((bank) => ({ value: bank.id, label: bank.name }))
}
