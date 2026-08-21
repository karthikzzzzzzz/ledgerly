const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Content-Type': 'application/json',
}

function normalizePath(pathname) {
  let path = String(pathname || '/').split('?')[0].replace(/\/+$/, '') || '/'
  path = path.replace(/^\/\.netlify\/functions\/api/, '')
  if (!path.startsWith('/')) path = `/${path}`
  if (path === '/') path = '/data'
  if (!path.startsWith('/api/')) path = `/api${path}`
  return path
}

function parseBody(raw, base64) {
  if (raw == null || raw === '') return {}
  if (typeof raw === 'object') return raw
  const text = base64 ? Buffer.from(raw, 'base64').toString('utf8') : String(raw)
  if (!text) return {}
  return JSON.parse(text)
}

function isWebRequest(value) {
  return Boolean(value && typeof value.method === 'string' && typeof value.url === 'string' && typeof value.headers?.get === 'function')
}

async function loadStore() {
  return import('../../server/excelStore.js')
}

let booted = false

async function route(method, pathname, body, store) {
  if (!booted) {
    await store.initStore()
    booted = true
  }
  const path = normalizePath(pathname)
  const cardMatch = path.match(/^\/api\/cards\/([^/]+)$/)
  const txMatch = path.match(/^\/api\/transactions\/([^/]+)$/)

  if (method === 'GET' && path === '/api/data') return { status: 200, body: await store.refreshState() }
  if (method === 'POST' && path === '/api/cards') return { status: 201, body: await store.addCard(body || {}) }
  if (method === 'PATCH' && cardMatch) return { status: 200, body: await store.updateCard(cardMatch[1], body || {}) }
  if (method === 'DELETE' && cardMatch) return { status: 200, body: await store.deleteCard(cardMatch[1]) }
  if (method === 'POST' && path === '/api/transactions') return { status: 201, body: await store.addTransaction(body || {}) }
  if (method === 'DELETE' && txMatch) return { status: 200, body: await store.deleteTransaction(txMatch[1]) }

  return { status: 404, body: { error: `No API route for ${method} ${path}` } }
}

export async function handler(event = {}, context = {}) {
  try {
    if (isWebRequest(event)) {
      const url = new URL(event.url)
      const method = event.method
      if (method === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }
      const body = method === 'GET' || method === 'DELETE' ? {} : parseBody(await event.text())
      const store = await loadStore()
      try {
        const { attachLambdaEvent } = await import('../../server/blobStore.js')
        attachLambdaEvent({ blobs: context?.blobs })
      } catch {}
      const result = await route(method, url.pathname, body, store)
      return { statusCode: result.status, headers: CORS, body: JSON.stringify(result.body) }
    }

    const method = event.httpMethod || event.requestContext?.http?.method || 'GET'
    if (method === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' }

    const store = await loadStore()
    try {
      const { attachLambdaEvent } = await import('../../server/blobStore.js')
      if (event.blobs) {
        const { connectLambda } = await import('@netlify/blobs')
        try { connectLambda(event) } catch {}
      }
      attachLambdaEvent(event)
    } catch {
      // Store can still boot from memory.
    }

    const pathname = event.path || event.rawPath || '/'
    const result = await route(method, pathname, parseBody(event.body, event.isBase64Encoded), store)
    return { statusCode: result.status, headers: CORS, body: JSON.stringify(result.body) }
  } catch (err) {
    return {
      statusCode: err.status || 500,
      headers: CORS,
      body: JSON.stringify({ error: err.message || String(err) }),
    }
  }
}

export default async (request, context) => {
  const result = await handler(request, context)
  return new Response(result.body, { status: result.statusCode, headers: result.headers })
}
