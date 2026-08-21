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
  load: () => request('/api/data'),
  addCard: (body) => request('/api/cards', { method: 'POST', body: JSON.stringify(body) }),
  updateCard: (id, body) => request(`/api/cards/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addTransaction: (body) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(body) }),
  deleteTransaction: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
  deleteCard: (id) => request(`/api/cards/${id}`, { method: 'DELETE' }),
}
