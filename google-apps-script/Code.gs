const SHEET_ID = '1UF5ezBfMOcKKGmPX0wA2m7FG4HXHD-HdVixfuxaRf1o'
const PURPLE = '#D5A6E6'
const GREEN = '#B6D7A8'

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON)
}

function readPayload(e) {
  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents)
    } catch (err) {
      return { action: 'ping', error: String(err) }
    }
  }
  return e.parameter || {}
}

function doGet(e) {
  return json(handle(readPayload(e)))
}

function doPost(e) {
  return json(handle(readPayload(e)))
}

function handle(payload) {
  const ss = SpreadsheetApp.openById(SHEET_ID)
  const action = payload.action || 'ping'
  if (action === 'ping') return { ok: true, title: ss.getName(), id: ss.getId() }
  if (action === 'load') return loadState(ss)
  if (action === 'save') {
    saveState(ss, payload.state || {})
    return { ok: true, title: ss.getName() }
  }
  return { ok: false, error: 'Unknown action' }
}

function loadState(ss) {
  const cards = readTable(ensureSheet(ss, 'Ledgerly Cards'))
  const transactions = readTable(ensureSheet(ss, 'Ledgerly Transactions'))
  let nextCards = cards
  let nextTx = transactions
  if (!nextCards.length || !nextTx.length) {
    const imported = importBlocks(ss.getSheets()[0], nextCards, nextTx)
    nextCards = imported.cards
    nextTx = imported.transactions
  }
  return {
    ok: true,
    title: ss.getName(),
    cards: nextCards,
    transactions: nextTx,
    categories: [],
  }
}

function saveState(ss, state) {
  writeTable(ensureSheet(ss, 'Ledgerly Cards'), [
    'id', 'name', 'last4', 'bank', 'productId', 'brand', 'statementDay',
  ], state.cards || [])
  writeTable(ensureSheet(ss, 'Ledgerly Transactions'), [
    'id', 'date', 'cardId', 'cardName', 'category', 'categoryId', 'sheetLabel',
    'note', 'amount', 'type', 'cashbackRate', 'bucket', 'cashbackEligible', 'relatedId',
  ], state.transactions || [])
  writeExpenseBlocks(ss.getSheets()[0], state)
}

function ensureSheet(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name)
}

function readTable(sheet) {
  const values = sheet.getDataRange().getDisplayValues()
  if (values.length < 2) return []
  const headers = values[0].map((cell) => String(cell || '').trim())
  return values.slice(1).map((row) => {
    const record = {}
    headers.forEach((header, index) => {
      if (header) record[header] = row[index]
    })
    return record
  }).filter((row) => row.id)
}

function writeTable(sheet, headers, rows) {
  sheet.clear()
  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold')
  if (!rows.length) return
  const data = rows.map((row) => headers.map((header) => row[header] == null ? '' : row[header]))
  sheet.getRange(2, 1, data.length, headers.length).setValues(data)
}

function writeExpenseBlocks(sheet, state) {
  sheet.clear()
  sheet.setName('CC Expenses')
  const cards = state.cards || []
  cards.forEach((card, index) => {
    writeCardColumn(sheet, 1 + index * 4, card, state)
  })
}

function writeCardColumn(sheet, col, card, state) {
  const cycles = cyclesFor(card, state.transactions || [])
  let row = 1
  cycles.forEach((cycle) => {
    const agg = aggregate(card, cycle, state.transactions || [])
    const header = cycleHeader(cycle, card.bank)
    sheet.getRange(row, col, 1, 3).merge()
    sheet.getRange(row, col).setValue(header)
    sheet.getRange(row, col, 1, 3)
      .setBackground(PURPLE)
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
    row += 1

    sheet.getRange(row, col, 1, 3).setValues([['Claim', 'Category', 'Total Amount']])
    sheet.getRange(row, col, 1, 3)
      .setBackground(GREEN)
      .setFontWeight('bold')
    row += 1

    if (agg.rows.length) {
      const values = agg.rows.map((item) => [item.claim, item.category, item.amount])
      sheet.getRange(row, col, values.length, 3).setValues(values)
      sheet.getRange(row, col, values.length, 1).setNumberFormat('0.00')
      sheet.getRange(row, col + 2, values.length, 1).setNumberFormat('0.00')
      row += values.length
    }

    sheet.getRange(row, col, 1, 3).setValues([[agg.claim, 'Total', agg.amount]])
    sheet.getRange(row, col, 1, 3).setFontWeight('bold')
    sheet.getRange(row, col).setNumberFormat('0.00')
    sheet.getRange(row, col + 2).setNumberFormat('0.00')
    row += 1

    sheet.getRange(row, col, 1, 3).setValues([['', 'Cashback', '']])
    row += 2
  })
  sheet.setColumnWidth(col, 90)
  sheet.setColumnWidth(col + 1, 160)
  sheet.setColumnWidth(col + 2, 110)
}

function cyclesFor(card, transactions) {
  const day = Number(card.statementDay) || 1
  const seen = {}
  const cycles = []
  const dates = ['']
  dates.pop()
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd')
  dates.push(today)
  transactions.forEach((row) => {
    if (row.cardId === card.id && row.date) dates.push(String(row.date).slice(0, 10))
  })
  dates.forEach((iso) => {
    const cycle = cycleContaining(day, iso)
    if (seen[cycle.start]) return
    seen[cycle.start] = true
    cycles.push(cycle)
  })
  cycles.sort((a, b) => a.start < b.start ? 1 : -1)
  return cycles
}

function cycleContaining(statementDay, iso) {
  const parts = String(iso).split('-').map(Number)
  const year = parts[0]
  const month = parts[1]
  const day = parts[2]
  const close = Math.min(28, Math.max(1, statementDay))
  if (day >= close) {
    return { start: isoDate(year, month, close), end: addMonths(year, month, close, 1) }
  }
  return { start: addMonths(year, month, close, -1), end: isoDate(year, month, close) }
}

function addMonths(year, month, day, delta) {
  const date = new Date(year, month - 1 + delta, day)
  return isoDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

function isoDate(year, month, day) {
  const mm = ('0' + month).slice(-2)
  const dd = ('0' + day).slice(-2)
  return year + '-' + mm + '-' + dd
}

function cycleHeader(cycle, bank) {
  const label = bank === 'hsbc' ? 'Hsbc' : bank === 'hdfc' ? 'Hdfc' : 'Card'
  return slash(cycle.start) + '-' + slash(cycle.end) + '(' + label + ')'
}

function slash(iso) {
  const parts = String(iso).split('-')
  return parts[2] + '/' + parts[1] + '/' + String(parts[0]).slice(-2)
}

function inCycle(iso, start, end) {
  const date = String(iso || '').slice(0, 10)
  return date >= start && date < end
}

function aggregate(card, cycle, transactions) {
  const groups = {}
  transactions.forEach((row) => {
    if (row.type !== 'expense' || row.cardId !== card.id) return
    if (!inCycle(row.date, cycle.start, cycle.end)) return
    const key = row.sheetLabel || row.category
    if (!groups[key]) groups[key] = { category: key, amount: 0, claim: 0 }
    groups[key].amount += Number(row.amount || 0)
    const reward = transactions.find((item) => item.type === 'cashback' && item.relatedId === row.id)
    if (reward) groups[key].claim += Number(reward.amount || 0)
  })
  const rows = Object.keys(groups).map((key) => ({
    category: groups[key].category,
    amount: round2(groups[key].amount),
    claim: round2(groups[key].claim),
  }))
  return {
    rows: rows,
    claim: round2(rows.reduce((sum, row) => sum + row.claim, 0)),
    amount: round2(rows.reduce((sum, row) => sum + row.amount, 0)),
  }
}

function round2(value) {
  return Math.round(Number(value || 0) * 100) / 100
}

function importBlocks(sheet, cards, transactions) {
  const values = sheet.getDataRange().getDisplayValues()
  const nextCards = cards.slice()
  const nextTx = transactions.slice()
  if (!values.length) return { cards: nextCards, transactions: nextTx }

  const width = values[0].length
  for (let col = 0; col < width; col += 4) {
    let row = 0
    while (row < values.length) {
      const header = String(values[row][col] || '').trim()
      const parsed = header.match(/^(\d{2}\/\d{2}\/\d{2})-(\d{2}\/\d{2}\/\d{2})\((.+)\)$/)
      if (!parsed) {
        row += 1
        continue
      }
      const start = slashToIso(parsed[1])
      const bankName = String(parsed[3] || '').toLowerCase()
      const bank = bankName.indexOf('hsbc') >= 0 ? 'hsbc' : bankName.indexOf('hdfc') >= 0 ? 'hdfc' : 'other'
      let card = nextCards.find((item) => item.bank === bank)
      if (!card) {
        card = {
          id: 'card-' + bank,
          name: bank === 'hsbc' ? 'HSBC Live+' : bank === 'hdfc' ? 'HDFC Millennia' : parsed[3],
          last4: bank === 'hsbc' ? 'A4FB' : 'C8DF',
          bank: bank,
          productId: bank === 'hsbc' ? 'live-plus' : bank === 'hdfc' ? 'millennia' : 'custom',
          brand: bank,
          statementDay: Number(parsed[1].slice(0, 2)),
        }
        nextCards.push(card)
      }
      row += 1
      if (String(values[row] && values[row][col] || '').toLowerCase() === 'claim') row += 1
      while (row < values.length) {
        const category = String(values[row][col + 1] || '').trim()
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
          const expenseId = Utilities.getUuid()
          nextTx.push({
            id: expenseId,
            date: start,
            cardId: card.id,
            cardName: card.name,
            category: category,
            categoryId: '',
            sheetLabel: category,
            note: 'Imported from CC Expenses',
            amount: amount,
            type: 'expense',
            cashbackRate: amount ? claim / amount : 0,
            bucket: claim > 0 ? 'accelerated' : 'none',
            cashbackEligible: claim > 0,
            relatedId: '',
          })
          if (claim > 0) {
            nextTx.push({
              id: Utilities.getUuid(),
              date: start,
              cardId: card.id,
              cardName: card.name,
              category: 'Cashback',
              categoryId: '',
              sheetLabel: 'Cashback',
              note: 'Imported claim for ' + category,
              amount: claim,
              type: 'cashback',
              cashbackRate: amount ? claim / amount : 0,
              bucket: 'accelerated',
              cashbackEligible: false,
              relatedId: expenseId,
            })
          }
        }
        row += 1
      }
    }
  }
  return { cards: nextCards, transactions: nextTx }
}

function slashToIso(value) {
  const parts = value.split('/')
  return '20' + parts[2] + '-' + parts[1] + '-' + parts[0]
}
