export {
  BANKS,
  bankSelectOptions,
  displayBankName,
  displayCardName,
  displayProductName,
  getProduct,
  productForCard,
  normalizeCustomCategories,
  productSelectOptions,
  productsForBank,
  percentLabel,
  groupCategories,
  categoriesForCard,
  acceleratedCapProgress,
  earnedByBucket,
  totalEarned,
  quoteCashback,
} from '../../shared/cardCatalog.js'

export {
  cycleContaining,
  shiftCycle,
  inCycle,
  cycleLabel,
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
  if (!card) return 'otherbank'
  if (card.bank === 'hubbybank' || card.bank === 'hatsunbank') return card.bank
  if (card.brand === 'hubbybank' || card.brand === 'hatsunbank') return card.brand
  return 'otherbank'
}

const PALETTE = ['#3d7eff', '#f59e0b', '#34d399', '#a78bfa', '#fb7185', '#38bdf8']

export function colorFor(label, index = 0) {
  const key = String(label || '').toLowerCase()
  if (key.includes('food') || key.includes('dining') || key.includes('swiggy') || key.includes('zomato')) return '#f59e0b'
  if (key.includes('travel') || key.includes('uber') || key.includes('hotel')) return '#38bdf8'
  if (key.includes('shop') || key.includes('amazon') || key.includes('flipkart') || key.includes('myntra')) return '#a78bfa'
  if (key.includes('bill') || key.includes('utilit')) return '#34d399'
  if (key.includes('entertain') || key.includes('bookmy') || key.includes('sony')) return '#fb7185'
  if (key.includes('hubbybank') || key.includes('millenyeah')) return '#3d7eff'
  if (key.includes('hatsunbank') || key.includes('liveitup')) return '#e11d48'
  return PALETTE[index % PALETTE.length]
}
