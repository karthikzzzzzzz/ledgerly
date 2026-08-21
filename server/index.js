import { app, ensureStore } from './app.js'

const PORT = 8787

await ensureStore()
app.listen(PORT, () => {
  console.log(`Ledgerly → http://127.0.0.1:${PORT}`)
})
