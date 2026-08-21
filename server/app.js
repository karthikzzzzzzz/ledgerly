import express from 'express'
import cors from 'cors'
import {
  addCard,
  addTransaction,
  deleteCard,
  deleteTransaction,
  initStore,
  refreshState,
  updateCard,
} from './excelStore.js'

export const app = express()

app.use(cors())
app.use(express.json({ limit: '4mb' }))
app.use((req, _res, next) => {
  if (typeof req.body === 'string' && req.body) {
    try {
      req.body = JSON.parse(req.body)
    } catch {
      // keep the raw string; the route will validate
    }
  }
  next()
})

let boot

export function ensureStore() {
  if (!boot) {
    boot = initStore().catch((err) => {
      boot = undefined
      throw err
    })
  }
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
  res.json(await refreshState())
}))

app.post('/api/cards', asyncRoute(async (req, res) => {
  res.status(201).json(await addCard(req.body || {}))
}))

app.patch('/api/cards/:id', asyncRoute(async (req, res) => {
  res.json(await updateCard(req.params.id, req.body || {}))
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

app.use((err, _req, res, _next) => {
  const status = err.status || 500
  res.status(status).json({ error: err.message || 'Something went wrong' })
})
