import { displayCardName, getProduct } from './format.js'
import { isCatalogBank, knownCardProfile } from '../../shared/nicknames.js'

const KEY = 'ledgerly.card-profiles'

function readProfiles() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {}
  } catch {
    return {}
  }
}

function writeProfiles(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Private mode can block localStorage; the UI still works for this session.
  }
}

function profileFrom(card) {
  const known = knownCardProfile(card.id)
  const productId = card.productId || known?.productId
  const product = getProduct(productId)
  const bank = product?.bank || (isCatalogBank(card.bank) ? card.bank : known?.bank)
  if (!productId) return null
  return {
    productId,
    bank,
    name: displayCardName({ productId, name: card.name }),
  }
}

export function rememberCardProfile(card) {
  const profile = profileFrom(card)
  if (!card?.id || !profile) return
  const all = readProfiles()
  all[card.id] = profile
  writeProfiles(all)
}

export function forgetCardProfile(id) {
  const all = readProfiles()
  delete all[id]
  writeProfiles(all)
}

export function applyDataProfiles(data) {
  if (!data) return data
  const all = readProfiles()
  let dirty = false
  const cards = (data.cards || []).map((card) => {
    const incoming = profileFrom(card)
    const stored = all[card.id]
    // Drop a stored profile whose productId no longer exists in the catalog
    // (e.g. left over from before a product rename) so stale localStorage
    // can't force a card back to the generic zero-cashback categories.
    const storedValid = stored && getProduct(stored.productId)
    if (incoming && (!storedValid || stored.productId !== incoming.productId)) {
      all[card.id] = incoming
      dirty = true
    }
    const profile = (getProduct(all[card.id]?.productId) ? all[card.id] : null) || incoming
    if (!profile?.productId) return card
    return {
      ...card,
      productId: profile.productId,
      bank: profile.bank,
      brand: profile.bank,
      name: profile.name,
    }
  })
  if (dirty) writeProfiles(all)

  const byId = Object.fromEntries(cards.map((card) => [card.id, card]))
  const transactions = (data.transactions || []).map((row) => {
    const card = byId[row.cardId]
    if (!card?.productId) return row
    const name = displayCardName(card)
    if (row.cardName === name) return row
    return { ...row, cardName: name }
  })
  return { ...data, cards, transactions }
}
