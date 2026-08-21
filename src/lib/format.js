export {
  BANKS,
  bankById,
  getProduct,
  productsForBank,
  displayCardName,
  percentLabel,
  groupCategories,
  categoriesForCard,
  earnedByBucket,
  quoteCashback,
} from '../../shared/cardCatalog.js'

export {
  cycleContaining,
  shiftCycle,
  inCycle,
  cycleLabel,
  categoryLabel,
  rewardWindow,
  statementRows,
  todayISO,
} from '../../shared/cycle.js'

export function inr(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0)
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
