# Taverna Catering — internal mobile app

A lightweight, installable mobile app (PWA) for managing Taverna Catering deals on
your phone: browse deals, view and edit the **Function Sheet**, and **create &
send quotes** — all backed by your existing HubSpot data.

> Built to fix the two pain points: HubSpot feels clumsy on mobile, and you can't
> send quotes from it. This app gives you a clean phone-first deal view and quote
> sending, while HubSpot stays the source of truth.

## What it does

- **Deals list + search** — find a deal fast.
- **About this deal** — the standard summary (stage, amount, client, payment), kept
  separate from the operational sheet.
- **Function Sheet** — your control point: event date, guests, timings, dress code,
  final address, menu, dietary/allergies, extras, staff, contact for the day, set-up
  & our notes, and document links (quote / function sheet / typeform). Tap **Edit**
  to change a field and **Save** writes straight back to HubSpot.
- **Create quote** — build line items (pre-seeded from guest count), then create the
  quote in HubSpot and share the link via WhatsApp/email/SMS using your phone's
  native share sheet.

## Try it now (demo mode)

Open `index.html` (or the GitHub Pages URL). With no backend configured it runs in
**demo mode** with sample deals — fully clickable, edits persist locally — so you can
feel the UX before wiring HubSpot. On a phone, use **Share → Add to Home Screen** to
install it like a native app.

## Go live with your HubSpot

The app can't safely hold a HubSpot secret in the browser, so it talks to a tiny
backend that does. Two steps:

1. Deploy the backend → see [`backend/README.md`](backend/README.md) (free Cloudflare
   Worker, ~5 minutes).
2. Put its URL in [`config.js`](config.js) (`BACKEND_URL`), then commit & push.

That's it — the app authenticates with a team password and reads/writes your live deals.

## Files

| File | Purpose |
| ---- | ------- |
| `index.html` | app shell |
| `config.js` | **the only file you edit** — backend URL, currency, quote defaults |
| `schema.js` | field definitions (mapped to your HubSpot deal properties) + demo data |
| `api.js` | backend client (with demo fallback) |
| `app.js` | UI / screens / logic |
| `styles.css` | mobile-first styling |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA install + offline shell |
| `backend/worker.js` | Cloudflare Worker that proxies to HubSpot |

## Customising the Function Sheet

Field groupings live in `schema.js` (`aboutSections`, `sheetSections`,
`extraSections`). Each field's `key` is a real HubSpot deal property internal name,
so adding/moving a field is a one-line change. Dropdown options for stage, service
type, occasion, drinks and payment method are mirrored there too.
