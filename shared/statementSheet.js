import { cycleHeader, cyclesForCard, statementRows } from './cycle.js'

export function expenseGrid(state) {
  const cards = state.cards || []
  const grid = []
  const merges = []
  const headerRows = []
  const columnRows = []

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
        startRow: row + 1,
        startCol: col + 1,
        endCol: col + 3,
      })
      headerRows.push({ row, col })
      row += 1
      cell(row, col, 'Cashback')
      cell(row, col + 1, 'Category')
      cell(row, col + 2, 'Total Amount')
      columnRows.push({ row, col })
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

  const width = Math.max(3, ...grid.map((row) => row.length), 3)
  const normalized = grid.map((row) => {
    const next = row.slice()
    while (next.length < width) next.push('')
    return next
  })
  return { grid: normalized, merges, headerRows, columnRows, width }
}
