import { connectLambda } from '@netlify/blobs'
import serverless from 'serverless-http'
import { app, ensureStore } from '../../server/app.js'
import { attachLambdaEvent } from '../../server/blobStore.js'

const handle = serverless(app)

function decodeEvent(event) {
  if (!event?.body || !event.isBase64Encoded) return event
  return {
    ...event,
    body: Buffer.from(event.body, 'base64').toString('utf8'),
    isBase64Encoded: false,
  }
}

export async function handler(rawEvent, context) {
  const event = decodeEvent(rawEvent)
  try {
    connectLambda(event)
  } catch {
    // Local or missing blobs context — attachLambdaEvent still lets getStore retry.
  }
  attachLambdaEvent(event)
  if (event.path && !event.path.startsWith('/api')) {
    event.path = `/api${event.path.startsWith('/') ? event.path : `/${event.path}`}`
  }
  await ensureStore()
  return handle(event, context)
}
