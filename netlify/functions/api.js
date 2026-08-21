import {
  addCard,
  addTransaction,
  deleteCard,
  deleteTransaction,
  initStore,
  refreshState,
  updateCard,
} from '../../server/excelStore.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
}

let boot

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

function apiPath(url) {
  let path = url.pathname.replace(/\/+$/, '') || '/'
  path = path.replace(/^\/\.netlify\/functions\/api/, '')
  if (!path.startsWith('/')) path = `/${path}`
  if (path === '/') path = '/data'
  if (!path.startsWith('/api/')) path = `/api${path}`
  return path
}

async function readBody(request) {
  if (request.method === 'GET' || request.method === 'HEAD' || request.method === 'DELETE') return {}
  const text = await request.text()
  if (!text) return {}
  return JSON.parse(text)
}

async function ensureStore() {
  if (!boot) {
    boot = initStore().catch((err) => {
      boot = undefined
      throw err
    })
  }
  return boot
}

export default async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('', { status: 204, headers: CORS })
  }

  try {
    await ensureStore()
    const path = apiPath(new URL(request.url))
    const method = request.method
    const body = await readBody(request)
    const cardMatch = path.match(/^\/api\/cards\/([^/]+)$/)
    const txMatch = path.match(/^\/api\/transactions\/([^/]+)$/)

    if (method === 'GET' && path === '/api/data') return json(200, await refreshState())
    if (method === 'POST' && path === '/api/cards') return json(201, await addCard(body))
    if (method === 'PATCH' && cardMatch) return json(200, await updateCard(cardMatch[1], body))
    if (method === 'DELETE' && cardMatch) return json(200, await deleteCard(cardMatch[1]))
    if (method === 'POST' && path === '/api/transactions') return json(201, await addTransaction(body))
    if (method === 'DELETE' && txMatch) return json(200, await deleteTransaction(txMatch[1]))

    return json(404, { error: `No API route for ${method} ${path}` })
  } catch (err) {
    return json(err.status || 500, { error: err.message || 'Something went wrong' })
  }
}
