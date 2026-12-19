import {
  bankById,
  earnedByBucket,
  getProduct,
  inferBank,
  inferProductId,
  normalizeCustomCategories,
  percentLabel,
  quoteCashback,
} from '../shared/cardCatalog.js'
import {
  bankNickname,
  cardNickname,
  isCatalogBank,
  knownCardProfile,
  publicCardId,
  scrubSensitiveText,
} from '../shared/nicknames.js'
import { normalizeStatementDay, rewardWindow } from '../shared/cycle.js'
import { readLedger, storageLabel, writeLedger } from './blobStore.js'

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
  const run = async () => {
    if (process.env.NETLIFY) {
      const saved = await readLedger()
      if (saved) applySaved(saved)
    }
    return fn()
  }
  const next = chain.then(run, run)
  chain = next.catch(() => {})
  return next
}

function storageMeta() {
  return { connected: true, storage: storageLabel(), error: '' }
}

function clone(value) {
  return structuredClone(value)
}

function storedProductFor(id, productId) {
  // A card's product (e.g. liveitup / millenyeah) is a public catalog name,
  // not sensitive data, so we persist it. This lets every browser resolve the
  // card's cashback map without relying on per-device localStorage.
  const product = getProduct(productId) || getProduct(knownCardProfile(id)?.productId)
  return product ? product.id : ''
}

function storedNameFor(id, name, productId) {
  const product = getProduct(productId) || getProduct(knownCardProfile(id)?.productId)
  if (product?.name && !product.custom) return product.name
  if (!name) return cardNickname(id)
  return name
}

function storedBankFor(id, bank) {
  const known = knownCardProfile(id)?.bank
  if (isCatalogBank(bank)) return bank
  if (known) return known
  return bankNickname(bank || 'otherbank')
}

function toStoredCard(card) {
  const id = publicCardId(card.id)
  const productId = storedProductFor(id, card.productId)
  const bankName = String(card.bankName || '').trim()
  const customCategories = normalizeCustomCategories(card.customCategories)
  return {
    id,
    name: storedNameFor(id, card.name, productId),
    bank: storedBankFor(id, card.bank),
    ...(bankName ? { bankName } : {}),
    productId,
    statementDay: card.statementDay,
    ...(customCategories.length ? { customCategories } : {}),
  }
}

function toStoredTransaction(row, cards = state.cards) {
  const cardId = publicCardId(row.cardId)
  const card = cards.find((item) => item.id === cardId || publicCardId(item.id) === cardId)
  return {
    ...row,
    cardId,
    cardName: card?.name || cardNickname(cardId),
    note: scrubSensitiveText(row.note),
  }
}

function ledgerNeedsScrub(saved = state) {
  const cards = saved.cards || []
  const transactions = saved.transactions || []
  return cards.some((card) => (
    card.last4
    || card.brand
    || (card.bank && !isCatalogBank(card.bank))
    // Older ledgers stored no productId; re-persist so a resolvable card gets
    // its product written and every device can read it.
    || (!card.productId && getProduct(knownCardProfile(card.id)?.productId))
    || (knownCardProfile(card.id) && card.name !== getProduct(knownCardProfile(card.id)?.productId)?.name)
  )) || transactions.some((row) => !row.cardName)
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

function normalizeCard(row) {
  const id = publicCardId(readText(row.id) || `card-${crypto.randomUUID()}`)
  const productId = storedProductFor(id, readText(row.productId))
  const bankName = readText(row.bankName).trim()
  const customCategories = normalizeCustomCategories(row.customCategories)
  return {
    id,
    name: storedNameFor(id, readText(row.name), productId),
    bank: storedBankFor(id, readText(row.bank)),
    ...(bankName ? { bankName } : {}),
    productId,
    statementDay: normalizeStatementDay(row.statementDay || 1),
    ...(customCategories.length ? { customCategories } : {}),
  }
}

async function persist() {
  const cards = state.cards.map(toStoredCard)
  const idMap = new Map(state.cards.map((card, index) => [card.id, cards[index].id]))
  const transactions = state.transactions.map((row) => {
    const nextId = idMap.get(row.cardId) || publicCardId(row.cardId)
    return toStoredTransaction({ ...row, cardId: nextId }, cards)
  })
  state = { ...state, cards, transactions }
  await writeLedger({
    cards: state.cards,
    categories: state.categories,
    transactions: state.transactions,
  })
}

function applySaved(saved) {
  const rawCards = saved.cards || []
  const cards = rawCards.map(normalizeCard)
  const idMap = new Map()
  rawCards.forEach((row, index) => {
    const oldId = readText(row.id)
    if (oldId && cards[index]) idMap.set(oldId, cards[index].id)
  })

  const categories = (saved.categories || []).map((row) => ({
    id: readText(row.id),
    name: readText(row.name),
  })).filter((row) => row.id && row.name)

  const transactions = (saved.transactions || []).map((row) => {
    const oldCardId = readText(row.cardId)
    const cardId = idMap.get(oldCardId) || publicCardId(oldCardId)
    return toStoredTransaction({
      id: readText(row.id) || crypto.randomUUID(),
      date: readText(row.date).slice(0, 10),
      cardId,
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
    }, cards)
  }).filter((row) => row.id)

  state = {
    cards,
    categories: categories.length ? categories : clone(DEFAULT_CATEGORIES),
    transactions,
  }
}

export function getState() {
  return {
    cards: state.cards.map(toStoredCard),
    categories: clone(state.categories),
    transactions: state.transactions.map((row) => toStoredTransaction(row)),
    storage: storageMeta(),
  }
}

export async function initStore() {
  const saved = await readLedger()
  if (saved && (saved.cards?.length || saved.transactions?.length || saved.categories?.length)) {
    applySaved(saved)
  } else {
    state = {
      cards: [],
      categories: clone(DEFAULT_CATEGORIES),
      transactions: [],
    }
  }
  if (!state.categories.length) state.categories = clone(DEFAULT_CATEGORIES)
  if (ledgerNeedsScrub(saved || state)) {
    try {
      await persist()
    } catch {
      // Still serve the in-memory ledger if Netlify Blobs is not ready.
    }
  }
  return getState()
}

export async function refreshState() {
  const saved = await readLedger()
  if (saved) applySaved(saved)
  if (ledgerNeedsScrub(saved || state)) {
    try {
      await persist()
    } catch {
      // Keep serving the in-memory ledger if Netlify Blobs is not ready.
    }
  }
  return getState()
}

export function addCard({ name, bank, bankName, productId, brand, statementDay, cycleStart, cycleEnd, categories }) {
  return serialize(async () => {
    const resolvedBank = inferBank({ bank, brand, name, productId })
    const resolvedProduct = inferProductId({ name, productId })
    const product = getProduct(resolvedProduct)
    const trimmed = String(name || '').trim()

    if (product?.custom && !trimmed) {
      throw Object.assign(new Error('Card name is required'), { status: 400 })
    }

    const inputCategories = Array.isArray(categories) ? categories : []
    if (inputCategories.length && !product?.custom) {
      throw Object.assign(new Error('Custom cashback categories are only for custom cards'), { status: 400 })
    }
    for (const row of inputCategories) {
      if (!String(row?.name || '').trim()) continue
      const rate = Number(row?.rate)
      if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
        throw Object.assign(new Error('Enter a cashback rate between 0 and 100'), { status: 400 })
      }
    }
    const customCategories = product?.custom ? normalizeCustomCategories(inputCategories) : []

    const dayFromDates = cycleStart ? Number(String(cycleStart).slice(8, 10)) : null
    const resolvedDay = normalizeStatementDay(
      statementDay || dayFromDates || bankById(resolvedBank).cycleDay || 1,
    )
    if (!cycleStart || !cycleEnd) {
      throw Object.assign(new Error('Enter this card’s statement cycle start and end dates'), { status: 400 })
    }

    const id = publicCardId(`card-${crypto.randomUUID()}`)
    const storedName = product?.custom && trimmed
      ? trimmed
      : (product?.name || cardNickname(id))

    if (product?.custom && state.cards.some((card) => card.name.toLowerCase() === storedName.toLowerCase())) {
      throw Object.assign(new Error('That card is already in your wallet'), { status: 409 })
    }

    // A non-custom catalog product maps 1:1 to a stored name, so two of them
    // would be indistinguishable in the wallet, the card picker and the
    // per-card breakdown. Block the duplicate.
    if (product && !product.custom
      && state.cards.some((card) => card.name.toLowerCase() === storedName.toLowerCase())) {
      throw Object.assign(new Error('That card is already in your wallet'), { status: 409 })
    }

    const trimmedBankName = String(bankName || '').trim()
    state.cards.push({
      id,
      name: storedName,
      bank: bankNickname(resolvedBank),
      ...(trimmedBankName ? { bankName: trimmedBankName } : {}),
      productId: product ? product.id : '',
      statementDay: resolvedDay,
      ...(customCategories.length ? { customCategories } : {}),
    })
    await persist()
    return getState()
  })
}

export function updateCard(id, patch) {
  return serialize(async () => {
    const card = state.cards.find((item) => item.id === id || publicCardId(item.id) === id)
    if (!card) throw Object.assign(new Error('Card not found'), { status: 404 })
    // Cycles are derived from the statement day; accept an explicit day or fall
    // back to the day-of-month of a supplied cycle start date.
    if (patch.statementDay || patch.cycleStart) {
      card.statementDay = normalizeStatementDay(patch.statementDay || String(patch.cycleStart).slice(8, 10))
    }
    // Assigning a catalog product persists server-side so every device
    // resolves the card's cashback map, not just the browser that set it.
    if (patch.productId) {
      const product = getProduct(String(patch.productId).trim())
      if (product) {
        card.productId = product.id
        if (!product.custom) card.name = product.name
      }
    }
    await persist()
    return getState()
  })
}

export function addTransaction(payload) {
  return serialize(async () => {
    const card = state.cards.find((item) => item.id === payload.cardId || publicCardId(item.id) === payload.cardId)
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
    const note = scrubSensitiveText(payload.note)
    const sheetLabel = String(payload.sheetLabel || payload.category || '').trim()
    const productId = card.productId || String(payload.productId || '').trim()
    const working = { ...card, productId }
    const window = rewardWindow(working, date)
    const quote = quoteCashback({
      productId,
      customCategories: card.customCategories,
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
        note: `${percentLabel(quote.rate)} on ${sheetLabel || label}${quote.capped ? ' · cycle cap applied' : ''}${note ? ` · ${note}` : ''}`,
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
    const card = state.cards.find((item) => item.id === id || publicCardId(item.id) === id)
    if (!card) throw Object.assign(new Error('Card not found'), { status: 404 })
    const inUse = state.transactions.some((row) => row.cardId === card.id)
    if (inUse) {
      throw Object.assign(new Error('Remove this card’s transactions first'), { status: 409 })
    }
    state.cards = state.cards.filter((item) => item.id !== card.id)
    await persist()
    return getState()
  })
}
