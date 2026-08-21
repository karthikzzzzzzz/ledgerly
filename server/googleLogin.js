import { existsSync, readFileSync } from 'node:fs'
import { KEY_FILE, SHEET_URL } from './googleSheets.js'

if (existsSync(KEY_FILE)) {
  const key = JSON.parse(readFileSync(KEY_FILE, 'utf8'))
  if (!key.client_email) {
    console.error('server/data/google.json is not a service-account key.')
    process.exit(1)
  }
  console.log('Service account is ready.')
  console.log('')
  console.log('Share the CC Expenses sheet with this email as Editor:')
  console.log(key.client_email)
  console.log('')
  console.log(SHEET_URL)
  process.exit(0)
}

console.log(`Google blocked gcloud from reading Sheets. Do not use that browser login.

Use a service account on your personal Gmail instead:

1. Open https://console.cloud.google.com/ and create a project named Ledgerly
2. Enable Google Sheets API:
   https://console.cloud.google.com/apis/library/sheets.googleapis.com
3. IAM & Admin → Service Accounts → Create service account
4. Open the account → Keys → Add key → JSON
5. Save that file exactly here:
   ${KEY_FILE}
6. Run npm run google:login again — it will print the service account email
7. Open the CC Expenses sheet, click Share, paste that email, role Editor

Then restart npm run dev and save a transaction.
`)
process.exit(1)
