import ExcelJS from 'exceljs'
import { expenseGrid } from '../shared/statementSheet.js'

const PURPLE = 'FFD5A6E6'
const GREEN = 'FFB6D7A8'
const TEXT = 'FF1A1020'

export async function buildCcExpensesWorkbook(state) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Ledgerly'
  wb.created = new Date()
  const sheet = wb.addWorksheet('CC Expenses')
  const { grid, merges, headerRows, columnRows, width } = expenseGrid(state)

  sheet.columns = Array.from({ length: width }, () => ({ width: 18 }))

  if (!grid.length) {
    sheet.getCell(1, 1).value = 'No cards or spends yet.'
    return wb
  }

  grid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      sheet.getCell(rowIndex + 1, colIndex + 1).value = value === '' ? null : value
    })
  })

  for (const merge of merges) {
    sheet.mergeCells(merge.startRow, merge.startCol, merge.startRow, merge.endCol)
  }

  for (const item of headerRows) {
    for (let offset = 0; offset < 3; offset += 1) {
      const cell = sheet.getCell(item.row + 1, item.col + 1 + offset)
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PURPLE } }
      cell.font = { bold: true, color: { argb: TEXT } }
      cell.alignment = { horizontal: 'center', vertical: 'middle' }
    }
  }

  for (const item of columnRows) {
    for (let offset = 0; offset < 3; offset += 1) {
      const cell = sheet.getCell(item.row + 1, item.col + 1 + offset)
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }
      cell.font = { bold: true, color: { argb: TEXT } }
    }
  }

  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (typeof cell.value === 'number') cell.numFmt = '0.00'
    })
  })

  return wb
}

export async function ccExpensesBuffer(state) {
  const wb = await buildCcExpensesWorkbook(state)
  return wb.xlsx.writeBuffer()
}
