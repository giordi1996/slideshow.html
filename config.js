/*
 * Taverna Catering — app configuration
 * ------------------------------------
 * This is the ONLY file you normally need to edit.
 *
 * 1) Leave BACKEND_URL empty ("") to run in DEMO MODE with sample data.
 * 2) Once you've deployed the Cloudflare Worker (see backend/README.md),
 *    paste its URL below, e.g. "https://taverna-api.yourname.workers.dev".
 */
window.TAVERNA_CONFIG = {
  // URL of the deployed backend Worker. Empty string = demo mode.
  BACKEND_URL: "",

  // Default currency symbol used in the UI (HubSpot account currency is GBP).
  CURRENCY: "GBP",
  CURRENCY_SYMBOL: "£",

  // Quote defaults
  QUOTE: {
    // Days until the quote expires (used to prefill the expiry date).
    EXPIRY_DAYS: 14,
    // Default VAT/tax rate applied in the quote builder (e.g. 0.20 = 20%). Set 0 to disable.
    TAX_RATE: 0,
    // Standard line items offered as quick-add buttons in the quote builder.
    PRESET_ITEMS: [
      { name: "Catering — per head", price: 0, unit: "guest" },
      { name: "Staff — per waiter", price: 0, unit: "staff" },
      { name: "Mobile bar setup", price: 0, unit: "item" },
      { name: "Travel / delivery", price: 0, unit: "item" },
    ],
  },
};
