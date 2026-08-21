import { existsSync } from 'node:fs'
import ExcelJS from 'exceljs'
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
import { DATA_DIR, readLedger, storageLabel, writeLedger } from './blobStore.js'
import { ccExpensesBuffer } from './ccExpensesWorkbook.js'

export const LEDGER_FILE = `${DATA_DIR}/ledger.xlsx`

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

function sheetToObjects(sheet) {
  const rows = []
  if (!sheet || sheet.rowCount < 2) return rows
  const headers = (sheet.getRow(1).values || []).map((cell) =>
    String(cell || '').trim(),
  )
  sheet.eachRow((row, index) => {
    if (index === 1) return
    const record = {}
    headers.forEach((header, col) => {
      if (!header || col === 0) return
      record[header] = row.getCell(col).value
    })
    rows.push(record)
  })
  return rows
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

async function loadFromDisk() {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(LEDGER_FILE)

  const cards = sheetToObjects(wb.getWorksheet('Cards'))
    .map(normalizeCard)
    .filter((row) => row.id && row.name)

  const categories = sheetToObjects(wb.getWorksheet('Categories')).map((row) => ({
    id: readText(row.id),
    name: readText(row.name),
  })).filter((row) => row.id && row.name)

  const transactions = sheetToObjects(wb.getWorksheet('Transactions')).map((row) => ({
    id: readText(row.id),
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
  } else if (existsSync(LEDGER_FILE)) {
    await loadFromDisk()
  } else {
    state = {
      cards: clone(DEFAULT_CARDS),
      categories: clone(DEFAULT_CATEGORIES),
      transactions: [],
    }
  }
  if (!state.cards.length) state.cards = clone(DEFAULT_CARDS)
  if (!state.categories.length) state.categories = clone(DEFAULT_CATEGORIES)
  await persist()
  return getState()
}

export async function exportCcExpenses() {
  if (process.env.NETLIFY) {
    const saved = await readLedger()
    if (saved) applySaved(saved)
  }
  return ccExpensesBuffer(state)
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

    const exists = state.cards.some((card) => (
      card.productId === resolvedProduct && !product?.custom
    ) || card.name.toLowerCase() === resolvedName.toLowerCase())
    if (exists) throw Object.assign(new Error('That card is already in your wallet'), { status: 409 })

    const card = {
      id: `card-${crypto.randomUUID()}`,
      name: resolvedName,
      last4: String(last4 || product?.last4Default || crypto.randomUUID().replace(/-/g, '').slice(0, 4)).slice(-4).toUpperCase(),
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

export function addCategory({ name }) {
  return serialize(async () => {
    const trimmed = String(name || '').trim()
    if (!trimmed) throw Object.assign(new Error('Category name is required'), { status: 400 })
    const exists = state.categories.some(
      (cat) => cat.name.toLowerCase() === trimmed.toLowerCase(),
    )
    if (exists) throw Object.assign(new Error('That category already exists'), { status: 409 })

    state.categories.push({
      id: `cat-${crypto.randomUUID()}`,
      name: trimmed,
    })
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

export function deleteCategory(id) {
  return serialize(async () => {
    const category = state.categories.find((item) => item.id === id)
    if (!category) throw Object.assign(new Error('Category not found'), { status: 404 })
    const inUse = state.transactions.some((row) => row.category === category.name)
    if (inUse) {
      throw Object.assign(new Error('This category is used on a transaction'), { status: 409 })
    }
    state.categories = state.categories.filter((item) => item.id !== id)
    await persist()
    return getState()
  })
}
