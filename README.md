# Ledgerly

Credit-card spend tracker by **statement cycle**, with cashback maps for hubbybank millenyeah and hatsunbank liveitup.

Data is stored locally while you develop, and in **Netlify Blobs** after you deploy (Free plan, no extra bill). Download Excel anytime as Cashback / Category / Total Amount.

## Run locally

```bash
npm install
npm run dev
```

App: http://localhost:5173

## Deploy on Netlify

Connect this GitHub repo in Netlify (do not drag-and-drop the project folder).

- Build command: `npm run build`
- Publish directory: `dist`

Netlify Functions handle `/api/*`. After deploy, every device uses the same ledger.
