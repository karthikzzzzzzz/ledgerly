import { readError } from './lib/format.js'

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!response.ok) throw new Error(await readError(response))
  return response.json()
}

export const api = {
  load: () => request('/api/data'),
  addCard: (body) => request('/api/cards', { method: 'POST', body: JSON.stringify(body) }),
  updateCard: (id, body) => request(`/api/cards/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addCategory: (body) => request('/api/categories', { method: 'POST', body: JSON.stringify(body) }),
  addTransaction: (body) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(body) }),
  deleteTransaction: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
  deleteCard: (id) => request(`/api/cards/${id}`, { method: 'DELETE' }),
  deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),
}
