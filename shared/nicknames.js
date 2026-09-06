import { BANKS } from './cardCatalog.js'

const CARD_WORDS = [
  'Atlas', 'Beacon', 'Cedar', 'Drift', 'Ember', 'Flint', 'Grove', 'Haven',
  'Ivory', 'Jasper', 'Keel', 'Lumen', 'Nimbus', 'Orbit', 'Pike', 'Quill',
]

function fnv1a(text) {
  let hash = 2166136261
  for (const char of String(text)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

function hex8(text) {
  return fnv1a(text).toString(16).padStart(8, '0')
}

export function publicCardId(id) {
  const raw = String(id || '')
  if (!raw) return `card-${hex8('empty')}${hex8('empty2')}`
  return raw
}

export function cardNickname(id) {
  const hash = fnv1a(`card:${id}`)
  const first = CARD_WORDS[hash % CARD_WORDS.length]
  const second = CARD_WORDS[Math.floor(hash / 11) % CARD_WORDS.length]
  return first === second ? first : `${first} ${second}`
}

export function bankNickname(bank) {
  if (BANKS.some((item) => item.id === bank)) return bank
  return 'otherbank'
}

export function isCatalogBank(bank) {
  return BANKS.some((item) => item.id === bank)
}

export function scrubSensitiveText(text) {
  return String(text || '')
    .replace(/Â·/g, '·')
    .replace(/^[ ·,;:\-]+/, '')
    .replace(/[ ·,;:\-]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[ ·]{2,}/g, ' · ')
    .trim()
}

export function knownCardProfile(id) {
  const catalog = {
    'card-f3a299b8a185b84a': { productId: 'millenyeah', bank: 'hubbybank' },
    'card-e5edda7df60a833b': { productId: 'liveitup', bank: 'hatsunbank' },
    'card-c2a534c8-5235-4632-8ded-aa2214c31db6': { productId: 'millenyeah', bank: 'hubbybank' },
    'card-875cc325-2871-4de1-8760-eaefbf7ab921': { productId: 'liveitup', bank: 'hatsunbank' },
  }
  return catalog[id] || null
}
