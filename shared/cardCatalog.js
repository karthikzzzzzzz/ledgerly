export const BANKS = [
  { id: 'hdfc', name: 'HDFC Bank' },
  { id: 'hsbc', name: 'HSBC' },
  { id: 'other', name: 'Other bank' },
]

const GENERIC_ZERO = [
  { id: 'food', name: 'Food', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'travel', name: 'Travel', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'shopping', name: 'Shopping', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'bills', name: 'Bills', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'entertainment', name: 'Entertainment', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'other', name: 'Other', rate: 0, bucket: 'none', group: 'Your categories' },
]

export const CARD_PRODUCTS = [
  {
    id: 'millennia',
    bank: 'hdfc',
    name: 'Millennia',
    custom: false,
    last4Default: 'C8DF',
    blurb: '5% on 10 partner brands, 1% on other eligible spends.',
    acceleratedCap: 1000,
    baseCap: 1000,
    categories: [
      { id: 'amazon', name: 'Amazon', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'flipkart', name: 'Flipkart', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'myntra', name: 'Myntra', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'tata-cliq', name: 'Tata CLiQ', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'swiggy', name: 'Swiggy', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'zomato', name: 'Zomato', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'uber', name: 'Uber', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'bookmyshow', name: 'BookMyShow', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'sonyliv', name: 'Sony LIV', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'cultfit', name: 'Cult.fit', rate: 0.05, bucket: 'accelerated', group: '5% Millennia partners' },
      { id: 'other-eligible', name: 'Other eligible spend', rate: 0.01, bucket: 'base', group: '1% other spends' },
      { id: 'fuel', name: 'Fuel', rate: 0, bucket: 'excluded', group: 'No cashback' },
    ],
  },
  {
    id: 'live-plus',
    bank: 'hsbc',
    name: 'Live+',
    custom: false,
    last4Default: 'A4FB',
    blurb: '10% on dining, delivery, grocery, shopping and utilities. 1.5% on most other retail.',
    acceleratedCap: 1200,
    baseCap: null,
    categories: [
      { id: 'dining', name: 'Dining', rate: 0.1, bucket: 'accelerated', group: '10% Live+ accelerated' },
      { id: 'food-delivery', name: 'Food delivery', rate: 0.1, bucket: 'accelerated', group: '10% Live+ accelerated' },
      { id: 'groceries', name: 'Groceries', rate: 0.1, bucket: 'accelerated', group: '10% Live+ accelerated' },
      { id: 'shopping', name: 'Shopping', rate: 0.1, bucket: 'accelerated', group: '10% Live+ accelerated', hint: 'Not Amazon, Flipkart or Myntra' },
      { id: 'utilities', name: 'Utilities', rate: 0.1, bucket: 'accelerated', group: '10% Live+ accelerated' },
      { id: 'amazon-flipkart-myntra', name: 'Amazon / Flipkart / Myntra', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'hotels', name: 'Hotels', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'entertainment', name: 'Entertainment', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'medicine', name: 'Medicine', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'other-eligible', name: 'Other eligible spend', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'fuel', name: 'Fuel', rate: 0, bucket: 'excluded', group: 'No cashback' },
    ],
  },
  {
    id: 'hdfc-other',
    bank: 'hdfc',
    name: 'Other HDFC card',
    custom: true,
    blurb: 'No auto cashback map. Pick a purpose and log the spend.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
  {
    id: 'hsbc-other',
    bank: 'hsbc',
    name: 'Other HSBC card',
    custom: true,
    blurb: 'No auto cashback map. Pick a purpose and log the spend.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
  {
    id: 'custom',
    bank: 'other',
    name: 'Custom card',
    custom: true,
    blurb: 'Your own issuer. Categories stay manual.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
]

export function bankById(id) {
  return BANKS.find((bank) => bank.id === id) || BANKS[2]
}

export function getProduct(id) {
  return CARD_PRODUCTS.find((product) => product.id === id) || null
}

export function productsForBank(bankId) {
  return CARD_PRODUCTS.filter((product) => product.bank === bankId)
}

export function displayCardName(card) {
  const product = getProduct(card?.productId)
  if (product && !product.custom) return `${bankById(product.bank).name.replace(' Bank', '')} ${product.name}`
  return card?.name || 'Card'
}

export function percentLabel(rate) {
  const value = Number(rate) || 0
  if (value === 0) return '0%'
  const pct = value * 100
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`
}

export function groupCategories(categories) {
  const groups = []
  for (const item of categories || []) {
    const label = item.group || 'Categories'
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }
  return groups
}

export function categoriesForCard(card, extraCategories = []) {
  const product = getProduct(card?.productId)
  if (product && !product.custom) return product.categories
  const extras = extraCategories
    .filter((item) => !GENERIC_ZERO.some((base) => base.name.toLowerCase() === item.name.toLowerCase()))
    .map((item) => ({
      id: item.id,
      name: item.name,
      rate: 0,
      bucket: 'none',
      group: 'Your categories',
    }))
  return [...(product?.categories || GENERIC_ZERO), ...extras]
}

function capFor(product, bucket) {
  if (!product) return null
  if (bucket === 'accelerated') return product.acceleratedCap
  if (bucket === 'base') return product.baseCap
  return null
}

export function earnedByBucket(transactions, cardId, start, end) {
  const monthOnly = start && !end && /^\d{4}-\d{2}$/.test(String(start))
  const from = monthOnly ? `${start}-01` : start
  const to = monthOnly ? `${start}-32` : end
  const map = {}
  for (const row of transactions || []) {
    if (row.type !== 'cashback' || row.cardId !== cardId) continue
    const date = String(row.date || '')
    if (from && date < from) continue
    if (to && date >= to) continue
    const bucket = row.bucket || 'accelerated'
    map[bucket] = Number(((map[bucket] || 0) + Number(row.amount || 0)).toFixed(2))
  }
  return map
}

export function quoteCashback({ productId, categoryId, amount, earned = {} }) {
  const product = getProduct(productId)
  const category = product?.categories.find((item) => item.id === categoryId) || null
  if (!product || !category || !category.rate) {
    return {
      rate: 0,
      amount: 0,
      raw: 0,
      capped: false,
      remaining: 0,
      cap: null,
      bucket: category?.bucket || 'none',
      category,
      product,
    }
  }

  const cap = capFor(product, category.bucket)
  const used = Number(earned[category.bucket] || 0)
  const remaining = cap == null ? Infinity : Math.max(0, Number((cap - used).toFixed(2)))
  const raw = Number((Number(amount || 0) * category.rate).toFixed(2))
  const reward = cap == null ? raw : Number(Math.min(raw, remaining).toFixed(2))

  return {
    rate: category.rate,
    amount: reward,
    raw,
    capped: cap != null && raw > remaining,
    remaining: cap == null ? null : remaining,
    cap,
    bucket: category.bucket,
    category,
    product,
  }
}

export function inferProductId({ bank, name, productId, id }) {
  if (productId && getProduct(productId)) return productId
  const n = String(name || '').trim().toLowerCase()
  const key = `${id || ''} ${bank || ''} ${n}`
  if (id === 'card-hsbc' || n === 'hsbc' || n.includes('live')) return 'live-plus'
  if (id === 'card-hdfc' || n === 'hdfc' || n.includes('millennia')) return 'millennia'
  if (key.includes('hsbc')) return 'hsbc-other'
  if (key.includes('hdfc')) return 'hdfc-other'
  return 'custom'
}

export function inferBank({ bank, brand, name, productId }) {
  if (bank === 'hdfc' || bank === 'hsbc' || bank === 'other') return bank
  if (brand === 'hdfc' || brand === 'hsbc') return brand
  const product = getProduct(productId)
  if (product) return product.bank
  const hay = String(name || '').toLowerCase()
  if (hay.includes('hsbc')) return 'hsbc'
  if (hay.includes('hdfc')) return 'hdfc'
  return 'other'
}
