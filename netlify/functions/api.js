import {
  addCard,
  addTransaction,
  deleteCard,
  deleteTransaction,
  initStore,
  refreshState,
  updateCard,
} from '../../server/excelStore.js'
import { attachLambdaEvent } from '../../server/blobStore.js'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Content-Type': 'application/json',
}

let boot

function normalizePath(pathname) {
  let path = String(pathname || '/').split('?')[0].replace(/\/+$/, '') || '/'
  path = path.replace(/^\/\.netlify\/functions\/api/, '')
  if (!path.startsWith('/')) path = `/${path}`
  if (path === '/') path = '/data'
  if (!path.startsWith('/api/')) path = `/api${path}`
  return path
}

function parseLambdaBody(event) {
  if (!event?.body) return {}
  let raw = event.body
  if (event.isBase64Encoded && typeof raw === 'string') {
    raw = Buffer.from(raw, 'base64').toString('utf8')
  }
  if (typeof raw === 'object') return raw
  if (!raw) return {}
  return JSON.parse(raw)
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

async function route(method, pathname, body) {
  await ensureStore()
  const path = normalizePath(pathname)
  const cardMatch = path.match(/^\/api\/cards\/([^/]+)$/)
  const txMatch = path.match(/^\/api\/transactions\/([^/]+)$/)

  if (method === 'GET' && path === '/api/data') return { status: 200, body: await refreshState() }
  if (method === 'POST' && path === '/api/cards') return { status: 201, body: await addCard(body || {}) }
  if (method === 'PATCH' && cardMatch) return { status: 200, body: await updateCard(cardMatch[1], body || {}) }
  if (method === 'DELETE' && cardMatch) return { status: 200, body: await deleteCard(cardMatch[1]) }
  if (method === 'POST' && path === '/api/transactions') return { status: 201, body: await addTransaction(body || {}) }
  if (method === 'DELETE' && txMatch) return { status: 200, body: await deleteTransaction(txMatch[1]) }

  return { status: 404, body: { error: `No API route for ${method} ${path}` } }
}

function fail(err) {
  return {
    statusCode: err.status || 500,
    headers: CORS,
    body: JSON.stringify({ error: err.message || 'Something went wrong' }),
  }
}

export async function handler(event = {}) {
  try {
    const method = event.httpMethod || event.requestContext?.http?.method || 'GET'
    if (method === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }

    try {
      if (event.blobs) {
        const { connectLambda } = await import('@netlify/blobs')
        connectLambda(event)
      }
    } catch {
      // Blobs context is optional on cold starts.
    }
    attachLambdaEvent(event)

    const pathname = event.path || event.rawPath || '/'
    const result = await route(method, pathname, parseLambdaBody(event))
    return {
      statusCode: result.status,
      headers: CORS,
      body: JSON.stringify(result.body),
    }
  } catch (err) {
    return fail(err)
  }
}
