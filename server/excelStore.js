import {
  bankById,
  displayCardName,
  earnedByBucket,
  getProduct,
  inferBank,
  inferProductId,
  percentLabel,
  quoteCashback,
} from '../shared/cardCatalog.js'
import { normalizeStatementDay, rewardWindow } from '../shared/cycle.js'
import { readLedger, storageLabel, writeLedger } from './blobStore.js'

const DEFAULT_CARDS = [
  {
    id: 'card-hdfc',
    name: 'HDFC Millennia',
    last4: 'C8DF',
    bank: 'hdfc',
    productId: 'millennia',
    brand: 'hdfc',
    statementDay: 1,
  },
  {
    id: 'card-hsbc',
    name: 'HSBC Live+',
    last4: 'A4FB',
    bank: 'hsbc',
    productId: 'live-plus',
    brand: 'hsbc',
    statementDay: 22,
  },
]

const DEFAULT_CATEGORIES = [
  { id: 'cat-food', name: 'Food' },
  { id: 'cat-travel', name: 'Travel' },
  { id: 'cat-shopping', name: 'Shopping' },
  { id: 'cat-bills', name: 'Bills' },
  { id: 'cat-entertainment', name: 'Entertainment' },
]

let state = { cards: [], categories: [], transactions: [] }
let chain = Promise.resolve()

function serialize(fn) {
  const run = chain.then(async () => {
    if (process.env.NETLIFY) {
      const saved = await readLedger()
      if (saved) applySaved(saved)
    }
    return fn()
  }, async () => {
    if (process.env.NETLIFY) {
      const saved = await readLedger()
      if (saved) applySaved(saved)
    }
    return fn()
  })
  chain = run.catch(() => {})
  return run
}

function storageMeta() {
  return { connected: true, storage: storageLabel(), error: '' }
}

function clone(value) {
  return structuredClone(value)
}

export function getState() {
  return { ...clone(state), storage: storageMeta() }
}

function normalizeCard(row) {
  const bank = inferBank(row)
  const productId = inferProductId({ ...row, bank, id: row.id })
  const product = getProduct(productId)
  const fallbackName = product && !product.custom
    ? displayCardName({ productId, name: row.name })
    : readText(row.name)
  return {
    id: readText(row.id) || `card-${crypto.randomUUID()}`,
    name: fallbackName || bankById(bank).name,
    last4: readText(row.last4).slice(-4).toUpperCase() || product?.last4Default || '0000',
    bank,
    productId,
    brand: bank,
    statementDay: normalizeStatementDay(row.statementDay || (bank === 'hsbc' ? 22 : 1)),
  }
}

function readText(value) {
  if (value == null) return ''
  if (typeof value === 'object' && value.text) return String(value.text)
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value)
}

function readNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function readBool(value) {
  if (typeof value === 'boolean') return value
  const text = String(value || '').toLowerCase()
  return text === 'true' || text === '1' || text === 'yes'
}

async function persist() {
  await writeLedger({
    cards: state.cards,
    categories: state.categories,
    transactions: state.transactions,
  })
}

function applySaved(saved) {
  const cards = (saved.cards || []).map(normalizeCard).filter((row) => row.id && row.name)
  const categories = (saved.categories || []).map((row) => ({
    id: readText(row.id),
    name: readText(row.name),
  })).filter((row) => row.id && row.name)
  const transactions = (saved.transactions || []).map((row) => ({
    id: readText(row.id) || crypto.randomUUID(),
    date: readText(row.date).slice(0, 10),
    cardId: readText(row.cardId),
    cardName: readText(row.cardName),
    category: readText(row.category),
    categoryId: readText(row.categoryId) || null,
    sheetLabel: readText(row.sheetLabel) || readText(row.category),
    note: readText(row.note),
    amount: readNumber(row.amount),
    type: readText(row.type) === 'cashback' ? 'cashback' : 'expense',
    cashbackRate: readNumber(row.cashbackRate),
    bucket: readText(row.bucket) || null,
    cashbackEligible: readBool(row.cashbackEligible),
    relatedId: readText(row.relatedId) || null,
  })).filter((row) => row.id)

  state = {
    cards: cards.length ? cards : clone(DEFAULT_CARDS),
    categories: categories.length ? categories : clone(DEFAULT_CATEGORIES),
    transactions,
  }
}

export async function initStore() {
  const saved = await readLedger()
  if (saved && (saved.cards?.length || saved.transactions?.length || saved.categories?.length)) {
    applySaved(saved)
  } else {
    state = {
      cards: clone(DEFAULT_CARDS),
      categories: clone(DEFAULT_CATEGORIES),
      transactions: [],
    }
  }
  if (!state.cards.length) state.cards = clone(DEFAULT_CARDS)
  if (!state.categories.length) state.categories = clone(DEFAULT_CATEGORIES)
  try {
    await persist()
  } catch {
    // Still serve the in-memory ledger if Netlify Blobs is not ready.
  }
  return getState()
}

export async function refreshState() {
  const saved = await readLedger()
  if (saved) applySaved(saved)
  return getState()
}

function last4Digits(value) {
  return String(value || '').replace(/[^0-9a-z]/gi, '').slice(-4).toUpperCase()
}

function assignLast4(cards, productId, requested, fallback) {
  const wanted = last4Digits(requested)
  if (wanted) {
    const taken = cards.some((card) => card.productId === productId && card.last4 === wanted)
    if (taken) {
      throw Object.assign(new Error('That card is already in your wallet'), { status: 409 })
    }
    return wanted
  }
  const fromProduct = last4Digits(fallback)
  if (fromProduct && !cards.some((card) => card.productId === productId && card.last4 === fromProduct)) {
    return fromProduct
  }
  let next = ''
  do {
    next = crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()
  } while (cards.some((card) => card.productId === productId && card.last4 === next))
  return next
}

export function addCard({ name, last4, bank, productId, brand, statementDay, cycleStart, cycleEnd }) {
  return serialize(async () => {
    const resolvedBank = inferBank({ bank, brand, name, productId })
    const resolvedProduct = inferProductId({ bank: resolvedBank, name, productId })
    const product = getProduct(resolvedProduct)
    const trimmed = String(name || '').trim()
    const resolvedName = trimmed || (product && !product.custom
      ? displayCardName({ productId: resolvedProduct, name: trimmed })
      : '')

    if (!resolvedName) throw Object.assign(new Error('Card name is required'), { status: 400 })

    const dayFromDates = cycleStart ? Number(String(cycleStart).slice(8, 10)) : null
    const resolvedDay = normalizeStatementDay(
      statementDay || dayFromDates || (resolvedBank === 'hsbc' ? 22 : 1),
    )
    if (!cycleStart || !cycleEnd) {
      throw Object.assign(new Error('Enter this card’s statement cycle start and end dates'), { status: 400 })
    }

    if (product?.custom && state.cards.some((card) => card.name.toLowerCase() === resolvedName.toLowerCase())) {
      throw Object.assign(new Error('That card is already in your wallet'), { status: 409 })
    }

    const card = {
      id: `card-${crypto.randomUUID()}`,
      name: resolvedName,
      last4: assignLast4(state.cards, resolvedProduct, last4, product?.last4Default),
      bank: resolvedBank,
      productId: resolvedProduct,
      brand: resolvedBank,
      statementDay: resolvedDay,
    }
    state.cards.push(card)
    await persist()
    return getState()
  })
}

export function updateCard(id, patch) {
  return serialize(async () => {
    const card = state.cards.find((item) => item.id === id)
    if (!card) throw Object.assign(new Error('Card not found'), { status: 404 })
    if (patch.statementDay || patch.cycleStart) {
      card.statementDay = normalizeStatementDay(patch.statementDay || String(patch.cycleStart).slice(8, 10))
    }
    await persist()
    return getState()
  })
}

export function addTransaction(payload) {
  return serialize(async () => {
    const card = state.cards.find((item) => item.id === payload.cardId)
    if (!card) throw Object.assign(new Error('Select a card first'), { status: 400 })

    const categoryId = String(payload.categoryId || '').trim()
    const categoryName = String(payload.category || '').trim()
    if (!categoryId && !categoryName) {
      throw Object.assign(new Error('Select a category'), { status: 400 })
    }

    const amount = Number(payload.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw Object.assign(new Error('Enter an amount greater than 0'), { status: 400 })
    }

    const date = String(payload.date || new Date().toISOString().slice(0, 10)).slice(0, 10)
    const note = String(payload.note || '').trim()
    const sheetLabel = String(payload.sheetLabel || payload.category || '').trim()
    const window = rewardWindow(card, date)
    const quote = quoteCashback({
      productId: card.productId,
      categoryId,
      amount,
      earned: earnedByBucket(state.transactions, card.id, window.start, window.end),
    })
    const label = quote.category?.name || categoryName
    const expenseId = crypto.randomUUID()

    state.transactions.unshift({
      id: expenseId,
      date,
      cardId: card.id,
      cardName: card.name,
      category: label,
      categoryId: quote.category?.id || categoryId || null,
      sheetLabel: sheetLabel || label,
      note,
      amount: Number(amount.toFixed(2)),
      type: 'expense',
      cashbackRate: quote.rate,
      bucket: quote.bucket,
      cashbackEligible: quote.amount > 0,
      relatedId: null,
    })

    if (quote.amount > 0) {
      state.transactions.unshift({
        id: crypto.randomUUID(),
        date,
        cardId: card.id,
        cardName: card.name,
        category: 'Cashback',
        categoryId: quote.category?.id || null,
        sheetLabel: 'Cashback',
        note: `${card.name} ${percentLabel(quote.rate)} on ${sheetLabel || label}${quote.capped ? ' · cycle cap applied' : ''}${note ? ` · ${note}` : ''}`,
        amount: quote.amount,
        type: 'cashback',
        cashbackRate: quote.rate,
        bucket: quote.bucket,
        cashbackEligible: false,
        relatedId: expenseId,
      })
    }

    await persist()
    return getState()
  })
}

export function deleteTransaction(id) {
  return serialize(async () => {
    const before = state.transactions.length
    state.transactions = state.transactions.filter(
      (row) => row.id !== id && row.relatedId !== id,
    )
    if (state.transactions.length === before) {
      throw Object.assign(new Error('Transaction not found'), { status: 404 })
    }
    await persist()
    return getState()
  })
}

export function deleteCard(id) {
  return serialize(async () => {
    const card = state.cards.find((item) => item.id === id)
    if (!card) throw Object.assign(new Error('Card not found'), { status: 404 })
    const inUse = state.transactions.some((row) => row.cardId === id)
    if (inUse) {
      throw Object.assign(new Error('Remove this card’s transactions first'), { status: 409 })
    }
    state.cards = state.cards.filter((item) => item.id !== id)
    await persist()
    return getState()
  })
}
