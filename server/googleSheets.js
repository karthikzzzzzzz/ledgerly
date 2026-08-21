import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { google } from 'googleapis'
import {
  SHEET_ID,
  SHEET_URL,
  cycleHeader,
  cyclesForCard,
  parseCycleHeader,
  statementRows,
} from '../shared/cycle.js'

export { SHEET_ID, SHEET_URL }

const KEY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'google.json')
export { KEY_FILE }

const PURPLE = { red: 0.835, green: 0.651, blue: 0.902 }
const GREEN = { red: 0.714, green: 0.843, blue: 0.659 }
const CARD_HEADERS = ['id', 'name', 'last4', 'bank', 'productId', 'brand', 'statementDay']
const TX_HEADERS = [
  'id', 'date', 'cardId', 'cardName', 'category', 'categoryId', 'sheetLabel',
  'note', 'amount', 'type', 'cashbackRate', 'bucket', 'cashbackEligible', 'relatedId',
]

let cached

async function sheetsClient() {
  if (!cached) {
    if (!existsSync(KEY_FILE)) {
      throw new Error(
        'Google Sheets is not connected. Save a service-account JSON key as server/data/google.json, then share the CC Expenses sheet with that service account email.',
      )
    }
    const auth = new google.auth.GoogleAuth({
      keyFile: KEY_FILE,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    })
    cached = google.sheets({ version: 'v4', auth: await auth.getClient() })
  }
  return cached
}

export function resetSheetsClient() {
  cached = undefined
}

function a1(tab, rows, cols) {
  const lastCol = String.fromCharCode(64 + Math.max(cols, 1))
  return `'${tab}'!A1:${lastCol}${Math.max(rows, 1)}`
}

function recordsFromValues(values) {
  if (!values || values.length < 2) return []
  const headers = values[0].map((cell) => String(cell || '').trim())
  return values.slice(1).map((row) => {
    const record = {}
    headers.forEach((header, index) => {
      if (header) record[header] = row[index] ?? ''
    })
    return record
  }).filter((row) => row.id)
}

function tableValues(headers, rows) {
  return [
    headers,
    ...rows.map((row) => headers.map((header) => (row[header] == null ? '' : row[header]))),
  ]
}

async function tabId(sheets, title, create = true) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID })
  const found = meta.data.sheets.find((sheet) => sheet.properties.title === title)
  if (found) return { id: found.properties.sheetId, title, first: false }
  if (!create) return { id: meta.data.sheets[0].properties.sheetId, title: meta.data.sheets[0].properties.title, first: true }
  const added = await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: { requests: [{ addSheet: { properties: { title } } }] },
  })
  return { id: added.data.replies[0].addSheet.properties.sheetId, title, first: false }
}

async function readTab(sheets, title) {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: `'${title}'`,
    })
    return res.data.values || []
  } catch {
    return []
  }
}

async function writeTab(sheets, title, values) {
  const tab = await tabId(sheets, title)
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: {
      requests: [{
        updateCells: {
          range: { sheetId: tab.id },
          fields: 'userEnteredValue',
        },
      }],
    },
  })
  if (!values.length) return
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: a1(title, values.length, values[0].length),
    valueInputOption: 'USER_ENTERED',
    requestBody: { values },
  })
}

function importExpenseBlocks(values) {
  const cards = []
  const transactions = []
  if (!values?.length) return { cards, transactions }
  const width = Math.max(...values.map((row) => row.length), 0)
  for (let col = 0; col < width; col += 4) {
    let row = 0
    while (row < values.length) {
      const parsed = parseCycleHeader(values[row]?.[col])
      if (!parsed) {
        row += 1
        continue
      }
      const bankName = String(parsed.bank || '').toLowerCase()
      const bank = bankName.includes('hsbc') ? 'hsbc' : bankName.includes('hdfc') ? 'hdfc' : 'other'
      let card = cards.find((item) => item.bank === bank)
      if (!card) {
        card = {
          id: `card-${bank}`,
          name: bank === 'hsbc' ? 'HSBC Live+' : bank === 'hdfc' ? 'HDFC Millennia' : parsed.bank,
          last4: bank === 'hsbc' ? 'A4FB' : 'C8DF',
          bank,
          productId: bank === 'hsbc' ? 'live-plus' : bank === 'hdfc' ? 'millennia' : 'custom',
          brand: bank,
          statementDay: Number(String(values[row][col]).slice(0, 2)),
        }
        cards.push(card)
      }
      row += 1
      const header = String(values[row]?.[col] || '').toLowerCase()
      const headerNext = String(values[row]?.[col + 1] || '').toLowerCase()
      if ((header === 'claim' || header === 'cashback') && headerNext === 'category') row += 1
      while (row < values.length) {
        const category = String(values[row]?.[col + 1] || '').trim()
        if (!category || category.toLowerCase() === 'cashback') {
          row += 1
          break
        }
        if (category.toLowerCase() === 'total') {
          row += 1
          continue
        }
        const amount = Number(String(values[row][col + 2] || '0').replace(/,/g, '')) || 0
        const claim = Number(String(values[row][col] || '0').replace(/,/g, '')) || 0
        if (amount > 0) {
          const expenseId = crypto.randomUUID()
          transactions.push({
            id: expenseId,
            date: parsed.start,
            cardId: card.id,
            cardName: card.name,
            category,
            sheetLabel: category,
            note: 'Imported from CC Expenses',
            amount,
            type: 'expense',
            cashbackRate: amount ? claim / amount : 0,
            cashbackEligible: claim > 0,
            relatedId: '',
          })
          if (claim > 0) {
            transactions.push({
              id: crypto.randomUUID(),
              date: parsed.start,
              cardId: card.id,
              cardName: card.name,
              category: 'Cashback',
              sheetLabel: 'Cashback',
              note: `Imported claim for ${category}`,
              amount: claim,
              type: 'cashback',
              cashbackRate: amount ? claim / amount : 0,
              relatedId: expenseId,
            })
          }
        }
        row += 1
      }
    }
  }
  return { cards, transactions }
}

function expenseGrid(state) {
  const cards = state.cards || []
  const grid = []
  const merges = []
  const purpleRows = []
  const greenRows = []

  function cell(row, col, value) {
    while (grid.length <= row) grid.push([])
    while (grid[row].length <= col) grid[row].push('')
    grid[row][col] = value
  }

  cards.forEach((card, index) => {
    const col = index * 4
    let row = 0
    const cycles = cyclesForCard(card, state.transactions || [])
    for (const cycle of cycles) {
      const agg = statementRows(card, cycle, state.transactions || [])
      cell(row, col, cycleHeader(cycle, card.bank))
      cell(row, col + 1, '')
      cell(row, col + 2, '')
      merges.push({
        startRowIndex: row,
        endRowIndex: row + 1,
        startColumnIndex: col,
        endColumnIndex: col + 3,
      })
      purpleRows.push({ row, col })
      row += 1
      cell(row, col, 'Cashback')
      cell(row, col + 1, 'Category')
      cell(row, col + 2, 'Total Amount')
      greenRows.push({ row, col })
      row += 1
      for (const item of agg.rows) {
        cell(row, col, item.claim)
        cell(row, col + 1, item.category)
        cell(row, col + 2, item.amount)
        row += 1
      }
      cell(row, col, agg.claim)
      cell(row, col + 1, 'Total')
      cell(row, col + 2, agg.amount)
      row += 2
    }
  })

  const width = Math.max(3, ...grid.map((row) => row.length))
  const normalized = grid.map((row) => {
    const next = row.slice()
    while (next.length < width) next.push('')
    return next
  })
  return { grid: normalized, merges, purpleRows, greenRows, width }
}

async function writeExpenseSheet(sheets, state) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID })
  const first = meta.data.sheets[0]
  const sheetId = first.properties.sheetId
  const title = first.properties.title
  const { grid, merges, purpleRows, greenRows, width } = expenseGrid(state)

  const requests = [
    {
      updateCells: {
        range: { sheetId },
        fields: 'userEnteredValue,userEnteredFormat',
      },
    },
    {
      unmergeCells: {
        range: { sheetId },
      },
    },
  ]

  if (title !== 'CC Expenses') {
    requests.push({
      updateSheetProperties: {
        properties: { sheetId, title: 'CC Expenses' },
        fields: 'title',
      },
    })
  }

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SHEET_ID,
    requestBody: { requests },
  })

  if (grid.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: a1('CC Expenses', grid.length, width),
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: grid },
    })
  }

  const formatRequests = [
    ...merges.map((range) => ({ mergeCells: { range: { sheetId, ...range }, mergeType: 'MERGE_ALL' } })),
    ...purpleRows.map((item) => ({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: item.row,
          endRowIndex: item.row + 1,
          startColumnIndex: item.col,
          endColumnIndex: item.col + 3,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: PURPLE,
            horizontalAlignment: 'CENTER',
            textFormat: { bold: true },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,horizontalAlignment,textFormat)',
      },
    })),
    ...greenRows.map((item) => ({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: item.row,
          endRowIndex: item.row + 1,
          startColumnIndex: item.col,
          endColumnIndex: item.col + 3,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: GREEN,
            textFormat: { bold: true },
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)',
      },
    })),
  ]

  if (formatRequests.length) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID,
      requestBody: { requests: formatRequests },
    })
  }
}

export async function loadFromSheets() {
  const sheets = await sheetsClient()
  const cardValues = await readTab(sheets, 'Ledgerly Cards')
  const txValues = await readTab(sheets, 'Ledgerly Transactions')
  let cards = recordsFromValues(cardValues)
  let transactions = recordsFromValues(txValues)
  if (!cards.length || !transactions.length) {
    const first = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID })
    const title = first.data.sheets[0].properties.title
    const imported = importExpenseBlocks(await readTab(sheets, title))
    if (!cards.length && imported.cards.length) cards = imported.cards
    if (!transactions.length && imported.transactions.length) transactions = imported.transactions
  }
  return { ok: true, cards, transactions }
}

export async function saveToSheets(state) {
  const sheets = await sheetsClient()
  await writeTab(sheets, 'Ledgerly Cards', tableValues(CARD_HEADERS, state.cards || []))
  await writeTab(sheets, 'Ledgerly Transactions', tableValues(TX_HEADERS, state.transactions || []))
  await writeExpenseSheet(sheets, state)
  return { ok: true }
}
