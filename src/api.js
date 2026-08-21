import { applyDataProfiles, forgetCardProfile, rememberCardProfile } from './lib/cardProfiles.js'

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const text = await response.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    throw new Error(
      response.ok
        ? 'The server did not return data. Try again in a moment.'
        : `Request failed (${response.status})`,
    )
  }
  if (!response.ok) {
    throw new Error(body?.error || `Request failed (${response.status})`)
  }
  return body
}

export const api = {
  load: async () => applyDataProfiles(await request('/api/data')),
  addCard: async (body) => {
    const data = await request('/api/cards', { method: 'POST', body: JSON.stringify(body) })
    const created = data.cards?.at(-1)
    if (created) {
      rememberCardProfile({
        id: created.id,
        productId: body.productId,
        bank: body.bank,
        name: body.name,
      })
    }
    return applyDataProfiles(data)
  },
  updateCard: async (id, body) =>
    applyDataProfiles(await request(`/api/cards/${id}`, { method: 'PATCH', body: JSON.stringify(body) })),
  addTransaction: async (body) =>
    applyDataProfiles(await request('/api/transactions', { method: 'POST', body: JSON.stringify(body) })),
  deleteTransaction: async (id) =>
    applyDataProfiles(await request(`/api/transactions/${id}`, { method: 'DELETE' })),
  deleteCard: async (id) => {
    const data = await request(`/api/cards/${id}`, { method: 'DELETE' })
    forgetCardProfile(id)
    return applyDataProfiles(data)
  },
}
