export const BANKS = [
  { id: 'hubbybank', name: 'hubbybank', cycleDay: 1 },
  { id: 'hatsunbank', name: 'hatsunbank', cycleDay: 22 },
  { id: 'otherbank', name: 'otherbank', cycleDay: 1 },
]

const GENERIC_ZERO = [
  { id: 'food', name: 'Food', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'travel', name: 'Travel', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'shopping', name: 'Shopping', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'bills', name: 'Bills', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'entertainment', name: 'Entertainment', rate: 0, bucket: 'none', group: 'Your categories' },
  { id: 'other', name: 'Other', rate: 0, bucket: 'none', group: 'Your categories' },
]

const CARD_PRODUCTS = [
  {
    id: 'millenyeah',
    bank: 'hubbybank',
    name: 'millenyeah',
    custom: false,
    calendarMonth: true,
    blurb: '5% on 10 partner brands, 1% on other eligible spends.',
    acceleratedCap: 1500,
    baseCap: 1000,
    categories: [
      { id: 'amazon', name: 'Amazon', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'flipkart', name: 'Flipkart', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'myntra', name: 'Myntra', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'tata-cliq', name: 'Tata CLiQ', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'swiggy', name: 'Swiggy', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'zomato', name: 'Zomato', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'uber', name: 'Uber', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'bookmyshow', name: 'BookMyShow', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'sonyliv', name: 'Sony LIV', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'cultfit', name: 'Cult.fit', rate: 0.05, bucket: 'accelerated', group: '5% millenyeah partners' },
      { id: 'other-eligible', name: 'Other eligible spend', rate: 0.01, bucket: 'base', group: '1% other spends' },
      { id: 'fuel', name: 'Fuel', rate: 0, bucket: 'excluded', group: 'No cashback' },
    ],
  },
  {
    id: 'liveitup',
    bank: 'hatsunbank',
    name: 'liveitup',
    custom: false,
    blurb: '10% on dining, delivery, grocery, shopping and utilities. 1.5% on most other retail.',
    acceleratedCap: 1200,
    baseCap: null,
    categories: [
      { id: 'dining', name: 'Dining', rate: 0.1, bucket: 'accelerated', group: '10% liveitup accelerated' },
      { id: 'food-delivery', name: 'Food delivery', rate: 0.1, bucket: 'accelerated', group: '10% liveitup accelerated' },
      { id: 'groceries', name: 'Groceries', rate: 0.1, bucket: 'accelerated', group: '10% liveitup accelerated' },
      { id: 'shopping', name: 'Shopping', rate: 0.1, bucket: 'accelerated', group: '10% liveitup accelerated', hint: 'Not Amazon, Flipkart or Myntra' },
      { id: 'utilities', name: 'Utilities', rate: 0.1, bucket: 'accelerated', group: '10% liveitup accelerated' },
      { id: 'amazon-flipkart-myntra', name: 'Amazon / Flipkart / Myntra', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'hotels', name: 'Hotels', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'entertainment', name: 'Entertainment', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'medicine', name: 'Medicine', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'other-eligible', name: 'Other eligible spend', rate: 0.015, bucket: 'base', group: '1.5% other retail' },
      { id: 'fuel', name: 'Fuel', rate: 0, bucket: 'excluded', group: 'No cashback' },
    ],
  },
  {
    id: 'hubbyspare',
    bank: 'hubbybank',
    name: 'hubbyspare',
    custom: true,
    blurb: 'No auto cashback map. Pick a purpose and log the spend.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
  {
    id: 'hatsunspare',
    bank: 'hatsunbank',
    name: 'hatsunspare',
    custom: true,
    blurb: 'No auto cashback map. Pick a purpose and log the spend.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
  {
    id: 'wildcard',
    bank: 'otherbank',
    name: 'wildcard',
    custom: true,
    blurb: 'Your own issuer. Categories stay manual.',
    acceleratedCap: null,
    baseCap: null,
    categories: GENERIC_ZERO,
  },
]

function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category'
}

// Custom cards keep their own cashback map. Rates are fractions (0.05 = 5%).
export function normalizeCustomCategories(input) {
  if (!Array.isArray(input)) return []
  const seen = new Set()
  const out = []
  for (const row of input) {
    const name = String(row?.name || '').trim()
    if (!name) continue
    const rate = Number(row?.rate)
    if (!Number.isFinite(rate)) continue
    let id = slugify(row?.id || name)
    if (seen.has(id)) {
      let suffix = 2
      while (seen.has(`${id}-${suffix}`)) suffix += 1
      id = `${id}-${suffix}`
    }
    seen.add(id)
    out.push({
      id,
      name,
      rate: Math.max(0, Math.min(1, rate)),
      bucket: 'base',
      group: String(row?.group || 'Your categories'),
    })
  }
  return out
}

export function bankById(id) {
  return BANKS.find((bank) => bank.id === id) || BANKS[2]
}

export function displayBankName(bank, card) {
  const custom = card && typeof card === 'object' ? String(card.bankName || '').trim() : ''
  return custom || bankById(bank).name
}

export function bankSelectOptions() {
  return BANKS.map((bank) => ({ value: bank.id, label: bank.name }))
}

export function getProduct(id) {
  return CARD_PRODUCTS.find((product) => product.id === id) || null
}

export function productForCard(card) {
  if (!card) return null
  if (typeof card === 'string') return getProduct(card)
  const base = getProduct(card.productId)
  const custom = base?.custom ? normalizeCustomCategories(card.customCategories) : []
  if (base && custom.length) {
    return { ...base, categories: custom, blurb: 'Your own cashback rates.' }
  }
  return base
}

export function productsForBank(bankId) {
  return CARD_PRODUCTS.filter((product) => product.bank === bankId)
}

export function displayProductName(productOrId) {
  const product = typeof productOrId === 'string'
    ? getProduct(productOrId)
    : getProduct(productOrId?.id) || productOrId
  return product?.name || 'Card'
}

export function productSelectOptions(bankId) {
  return productsForBank(bankId).map((item) => ({
    value: item.id,
    label: displayProductName(item),
    hint: item.blurb,
  }))
}

export function displayCardName(card) {
  const product = getProduct(card?.productId)
  if (product && !product.custom) return `${displayBankName(product.bank)} ${displayProductName(product)}`
  if (product?.custom) return card?.name || displayProductName(product)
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
  const product = productForCard(card)
  if (product && !product.custom) return product.categories
  const custom = normalizeCustomCategories(card?.customCategories)
  if (custom.length) return custom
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

export function acceleratedCapProgress(product, earned = {}) {
  const cap = product?.acceleratedCap
  if (!cap) return null
  const category = (product.categories || []).find((item) => item.bucket === 'accelerated' && item.rate)
  if (!category) return null
  return {
    rate: category.rate,
    earned: Number((Number(earned.accelerated || 0)).toFixed(2)),
    cap,
  }
}

export function totalEarned(earned = {}) {
  return Number(Object.values(earned).reduce((sum, value) => sum + Number(value || 0), 0).toFixed(2))
}

export function earnedByBucket(transactions, cardId, start, end) {
  const map = {}
  for (const row of transactions || []) {
    if (row.type !== 'cashback' || row.cardId !== cardId) continue
    const date = String(row.date || '')
    if (start && date < start) continue
    if (end && date >= end) continue
    const bucket = row.bucket || 'accelerated'
    map[bucket] = Number(((map[bucket] || 0) + Number(row.amount || 0)).toFixed(2))
  }
  return map
}

export function quoteCashback({ productId, customCategories, categoryId, amount, earned = {} }) {
  const base = getProduct(productId)
  const custom = base?.custom ? normalizeCustomCategories(customCategories) : []
  const product = base && custom.length ? { ...base, categories: custom } : base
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

export function inferProductId({ name, productId }) {
  if (productId && getProduct(productId)) return productId
  const fromName = getProduct(String(name || '').trim().toLowerCase())
  if (fromName) return fromName.id
  return 'wildcard'
}

export function inferBank({ bank, brand, name, productId }) {
  if (BANKS.some((item) => item.id === bank)) return bank
  if (BANKS.some((item) => item.id === brand)) return brand
  const product = getProduct(productId)
  if (product) return product.bank
  const fromName = BANKS.find((item) => item.id === String(name || '').trim().toLowerCase())
  if (fromName) return fromName.id
  return 'otherbank'
}
