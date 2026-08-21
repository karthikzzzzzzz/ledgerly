import express from 'express'
import cors from 'cors'
import {
  addCard,
  addCategory,
  addTransaction,
  deleteCard,
  deleteCategory,
  deleteTransaction,
  exportCcExpenses,
  getState,
  initStore,
  updateCard,
} from './excelStore.js'

export const app = express()

app.use(cors())
app.use(express.json({ limit: '4mb' }))

let boot

export function ensureStore() {
  if (!boot) boot = initStore()
  return boot
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(ensureStore())
      .then(() => handler(req, res))
      .catch(next)
  }
}

app.get('/api/data', asyncRoute(async (_req, res) => {
  res.json(getState())
}))

app.post('/api/cards', asyncRoute(async (req, res) => {
  res.status(201).json(await addCard(req.body || {}))
}))

app.patch('/api/cards/:id', asyncRoute(async (req, res) => {
  res.json(await updateCard(req.params.id, req.body || {}))
}))

app.post('/api/categories', asyncRoute(async (req, res) => {
  res.status(201).json(await addCategory(req.body || {}))
}))

app.post('/api/transactions', asyncRoute(async (req, res) => {
  res.status(201).json(await addTransaction(req.body || {}))
}))

app.delete('/api/transactions/:id', asyncRoute(async (req, res) => {
  res.json(await deleteTransaction(req.params.id))
}))

app.delete('/api/cards/:id', asyncRoute(async (req, res) => {
  res.json(await deleteCard(req.params.id))
}))

app.delete('/api/categories/:id', asyncRoute(async (req, res) => {
  res.json(await deleteCategory(req.params.id))
}))

app.get('/api/export', asyncRoute(async (_req, res) => {
  const buffer = await exportCcExpenses()
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename="CC-Expenses.xlsx"')
  res.send(Buffer.from(buffer))
}))

app.use((err, _req, res, _next) => {
  const status = err.status || 500
  res.status(status).json({ error: err.message || 'Something went wrong' })
})
