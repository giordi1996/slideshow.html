# Taverna backend (Cloudflare Worker)

This tiny Worker is the secure bridge between the phone app and HubSpot. It holds
your HubSpot token so the browser never sees it, and exposes a small API the app
calls (read deals, edit the function sheet, create quotes).

## 1. Create a HubSpot Private App token

1. In HubSpot: **Settings → Integrations → Private Apps → Create a private app**.
2. Name it "Taverna Mobile App".
3. On the **Scopes** tab enable:
   - `crm.objects.deals.read`, `crm.objects.deals.write`
   - `crm.objects.line_items.read`, `crm.objects.line_items.write`
   - `crm.objects.quotes.read`, `crm.objects.quotes.write`
   - `crm.objects.contacts.read` (optional, for client info)
   - `crm.objects.owners.read` (optional)
4. Create it and copy the **access token** (starts with `pat-`).

## 2. Deploy the Worker (free Cloudflare account)

```bash
cd backend
cp wrangler.toml.example wrangler.toml      # edit ALLOWED_ORIGIN to your Pages URL
npx wrangler login                          # opens browser, sign in / sign up (free)
npx wrangler secret put HUBSPOT_TOKEN       # paste the pat- token
npx wrangler secret put APP_PASSWORD        # choose a team password for the app login
npx wrangler deploy
```

`wrangler deploy` prints a URL like `https://taverna-api.<you>.workers.dev`.

## 3. Point the app at it

In the repo root, edit **`config.js`** and set:

```js
BACKEND_URL: "https://taverna-api.<you>.workers.dev",
```

Commit & push. Open the app, enter the **team password** you chose, and you're live.

## Notes on quotes

HubSpot only produces a public, sendable quote link once the quote is valid and
published — which usually needs a **quote template** and e-sign/payment settings
configured in HubSpot. The Worker creates the quote with its line items and tries
to publish it. If HubSpot returns a public link, the app shares it straight away;
otherwise the app shares the HubSpot record link so you can finish/send it in one
tap. Set `QUOTE_TEMPLATE_ID` (and `PORTAL_ID`) in `wrangler.toml` to enable richer
one-tap publishing.

## Endpoints

| Method | Path | Purpose |
| ------ | ---- | ------- |
| GET | `/api/ping` | auth check |
| GET | `/api/deals?q=` | search deals |
| GET | `/api/deals/:id` | full function sheet |
| PATCH | `/api/deals/:id` | save edited fields |
| POST | `/api/deals/:id/quote` | create + publish a quote |
