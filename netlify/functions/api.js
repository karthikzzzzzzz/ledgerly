import serverless from 'serverless-http'
import { app, ensureStore } from '../../server/app.js'

const handle = serverless(app)

export async function handler(event, context) {
  if (event.path && !event.path.startsWith('/api')) {
    event.path = `/api${event.path.startsWith('/') ? event.path : `/${event.path}`}`
  }
  await ensureStore()
  return handle(event, context)
}
