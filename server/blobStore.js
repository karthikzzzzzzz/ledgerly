import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const DATA_DIR = path.join(process.env.LAMBDA_TASK_ROOT || process.cwd(), 'server', 'data')
const TMP_DIR = '/tmp/ledgerly'
export const JSON_FILE = path.join(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME ? TMP_DIR : DATA_DIR, 'ledger.json')
const BLOB_KEY = 'state'

let lambdaEvent

export function attachLambdaEvent(event) {
  if (event) lambdaEvent = event
}

function useNetlifyBlobs() {
  return Boolean(
    process.env.NETLIFY
    || process.env.NETLIFY_DEV
    || process.env.NETLIFY_BLOBS_CONTEXT
    || process.env.BLOBS_TOKEN
    || lambdaEvent?.blobs,
  )
}

export function storageLabel() {
  return useNetlifyBlobs() ? 'netlify-blobs' : 'local'
}

async function blobStore() {
  const { connectLambda, getStore } = await import('@netlify/blobs')
  if (lambdaEvent?.blobs) {
    try {
      connectLambda(lambdaEvent)
    } catch {
      // Environment-based getStore can still work.
    }
  }
  return getStore('ledgerly')
}

export async function readLedger() {
  if (useNetlifyBlobs()) {
    try {
      const store = await blobStore()
      return await store.get(BLOB_KEY, { type: 'json' })
    } catch {
      return null
    }
  }
  if (!existsSync(JSON_FILE)) return null
  try {
    return JSON.parse(await readFile(JSON_FILE, 'utf8'))
  } catch {
    return null
  }
}

export async function writeLedger(data) {
  if (useNetlifyBlobs()) {
    try {
      const store = await blobStore()
      await store.setJSON(BLOB_KEY, data)
      return
    } catch (err) {
      throw Object.assign(
        new Error(err.message || 'Could not save to Netlify storage'),
        { status: 503 },
      )
    }
  }
  await mkdir(path.dirname(JSON_FILE), { recursive: true })
  await writeFile(JSON_FILE, JSON.stringify(data, null, 2))
}
