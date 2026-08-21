const SENSITIVE = /hdfc|hsbc|millennia|live\+|live-plus/i

const CARD_WORDS = [
  'Atlas', 'Beacon', 'Cedar', 'Drift', 'Ember', 'Flint', 'Grove', 'Haven',
  'Ivory', 'Jasper', 'Keel', 'Lumen', 'Nimbus', 'Orbit', 'Pike', 'Quill',
]

const BANK_WORDS = [
  'North', 'East', 'South', 'West', 'Peak', 'Vale', 'Ridge', 'Cove',
  'Dune', 'Fjord', 'Glen', 'Heath',
]

export function looksSensitive(text) {
  return SENSITIVE.test(String(text || ''))
}

export function fnv1a(text) {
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
  if (!looksSensitive(raw)) return raw
  return `card-${hex8(`id:${raw}`)}${hex8(`id2:${raw}`)}`
}

export function cardNickname(id) {
  const hash = fnv1a(`card:${id}`)
  const first = CARD_WORDS[hash % CARD_WORDS.length]
  const second = CARD_WORDS[Math.floor(hash / 11) % CARD_WORDS.length]
  return first === second ? first : `${first} ${second}`
}

export function bankNickname(id) {
  return BANK_WORDS[fnv1a(`bank:${id}`) % BANK_WORDS.length]
}

export function isRealBank(bank) {
  return bank === 'hdfc' || bank === 'hsbc' || bank === 'other'
}

export function scrubSensitiveText(text) {
  return String(text || '')
    .replace(/Â·/g, '·')
    .replace(/HDFC Millennia/gi, '')
    .replace(/HSBC Live\+/gi, '')
    .replace(/\bHDFC\b/gi, '')
    .replace(/\bHSBC\b/gi, '')
    .replace(/\bMillennia\b/gi, '')
    .replace(/Live\+/g, '')
    .replace(/live-plus/gi, '')
    .replace(/^[ ·,;:\-]+/, '')
    .replace(/[ ·,;:\-]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/[ ·]{2,}/g, ' · ')
    .trim()
}

export function knownCardProfile(id) {
  const catalog = {
    'card-hdfc': { productId: 'millennia', bank: 'hdfc' },
    'card-hsbc': { productId: 'live-plus', bank: 'hsbc' },
  }
  if (catalog[id]) return catalog[id]
  return Object.entries(catalog).find(([oldId]) => publicCardId(oldId) === id)?.[1] || null
}
