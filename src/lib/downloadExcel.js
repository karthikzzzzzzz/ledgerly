import ExcelJS from 'exceljs'
import { expenseGrid } from '../../shared/statementSheet.js'

const PURPLE = 'FFD5A6E6'
const GREEN = 'FFB6D7A8'
const TEXT = 'FF1A1020'

function createWorkbook() {
  const Excel = ExcelJS?.Workbook ? ExcelJS : ExcelJS?.default
  if (!Excel?.Workbook) throw new Error('Could not load Excel writer')
  return new Excel.Workbook()
}

async function buildCcExpensesWorkbook(state) {
  const wb = createWorkbook()
  wb.creator = 'Ledgerly'
  wb.created = new Date()
  const sheet = wb.addWorksheet('CC Expenses')
  const { grid, merges, columnRows, width } = expenseGrid(state)
  const cols = Math.max(width, 3)

  sheet.columns = Array.from({ length: cols }, (_, index) => ({
    width: index % 4 === 1 ? 32 : 16,
  }))

  if (!grid.length) {
    sheet.getCell('A1').value = 'No cards or spends yet.'
    return wb
  }

  grid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const cell = sheet.getCell(rowIndex + 1, colIndex + 1)
      cell.value = value === '' || value == null ? null : value
      if (typeof cell.value === 'number') cell.numFmt = '0.00'
    })
  })

  for (const merge of merges) {
    sheet.mergeCells(merge.startRow, merge.startCol, merge.startRow, merge.endCol)
    const title = sheet.getCell(merge.startRow, merge.startCol)
    title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PURPLE } }
    title.font = { bold: true, color: { argb: TEXT }, size: 12 }
    title.alignment = { horizontal: 'center', vertical: 'middle' }
    sheet.getRow(merge.startRow).height = 22
  }

  for (const item of columnRows) {
    for (let offset = 0; offset < 3; offset += 1) {
      const cell = sheet.getCell(item.row + 1, item.col + 1 + offset)
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }
      cell.font = { bold: true, color: { argb: TEXT } }
    }
    sheet.getRow(item.row + 1).height = 20
  }

  return wb
}

export async function downloadCcExpenses(state) {
  const wb = await buildCcExpensesWorkbook(state)
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'CC-Expenses.xlsx'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
