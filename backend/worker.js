/*
 * Taverna Catering — backend proxy (Cloudflare Worker)
 * ====================================================
 * The phone app talks ONLY to this Worker. The HubSpot Private App token lives
 * here as a secret and never reaches the browser.
 *
 * Required secrets / vars (set with `wrangler secret put` or the dashboard):
 *   HUBSPOT_TOKEN     - HubSpot Private App access token (starts with "pat-")
 *   APP_PASSWORD      - the shared team password typed into the app's login screen
 * Optional vars (wrangler.toml [vars]):
 *   ALLOWED_ORIGIN    - your GitHub Pages origin, e.g. https://giordi1996.github.io  (default "*")
 *   QUOTE_TEMPLATE_ID - a HubSpot quote template id, enables richer/publishable quotes
 *   PORTAL_ID         - your HubSpot portal id (used to build record links)
 *   STAGE_ON_QUOTE    - deal stage to move to after a quote is made (e.g. presentationscheduled)
 *
 * Endpoints:
 *   GET   /api/ping                  -> auth check
 *   GET   /api/deals?q=...           -> search deals (summaries)
 *   GET   /api/deals/:id             -> full deal (function sheet)
 *   PATCH /api/deals/:id             -> update deal properties   { properties: {...} }
 *   POST  /api/deals/:id/quote       -> create + (best-effort) publish a quote
 */

const HS = "https://api.hubapi.com";

const DEAL_PROPERTIES = [
  "dealname", "dealstage", "pipeline", "amount", "deal_currency_code",
  "reference_id", "hubspot_owner_id", "occassion", "service_type", "event_name",
  "first_name", "last_name", "company", "email", "phone_number",
  "deposit_amount", "remaining_balance", "full_payment_date", "payment_method",
  "event_date", "guests", "timings", "dress_code", "menu", "dietaryallergies",
  "extras", "final_event_address", "staff", "contact_for_the_day",
  "set_up_and_other_notes", "our_notes", "quote", "function_sheet_link", "typeform_link",
  "service_hours", "event_address", "event_address_line_2", "event_citytown",
  "event_post_code", "venue_setup", "drinks", "kitchen", "crockery_cutlery",
  "glasses", "mobile_bar_setup", "canapes_waiters", "notes",
];

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || "*";
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Max-Age": "86400",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...cors } });

    try {
      // ---- auth: Bearer must equal APP_PASSWORD ----
      const auth = request.headers.get("Authorization") || "";
      const token = auth.replace(/^Bearer\s+/i, "");
      if (!env.APP_PASSWORD || token !== env.APP_PASSWORD) return json({ error: "Unauthorized" }, 401);

      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "");
      const hs = hsClient(env.HUBSPOT_TOKEN);

      if (path === "/api/ping") return json({ ok: true });

      // /api/deals  (search)
      if (path === "/api/deals" && request.method === "GET") {
        const q = url.searchParams.get("q") || "";
        const deals = await searchDeals(hs, q);
        return json({ deals });
      }

      // /api/deals/:id
      const m = path.match(/^\/api\/deals\/([^/]+)(\/quote)?$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        const isQuote = !!m[2];

        if (isQuote && request.method === "POST") {
          const body = await request.json();
          const result = await createQuote(hs, env, id, body);
          return json(result);
        }
        if (!isQuote && request.method === "GET") {
          const deal = await hs(`/crm/v3/objects/deals/${id}?properties=${DEAL_PROPERTIES.join(",")}`);
          return json(deal);
        }
        if (!isQuote && request.method === "PATCH") {
          const body = await request.json();
          const deal = await hs(`/crm/v3/objects/deals/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ properties: body.properties || {} }),
          });
          return json(deal);
        }
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: err.message || "Server error" }, err.status || 500);
    }
  },
};

// ---- HubSpot fetch helper ----
function hsClient(apiToken) {
  return async function hs(pathOrUrl, opts = {}) {
    const res = await fetch(pathOrUrl.startsWith("http") ? pathOrUrl : HS + pathOrUrl, {
      ...opts,
      headers: { Authorization: "Bearer " + apiToken, "Content-Type": "application/json", ...(opts.headers || {}) },
    });
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).message || ""; } catch (_) {}
      const e = new Error(`HubSpot ${res.status}: ${detail || res.statusText}`);
      e.status = res.status === 401 ? 502 : res.status; // 401 from HubSpot = our config problem, not the user's
      throw e;
    }
    if (res.status === 204) return {};
    return res.json();
  };
}

async function searchDeals(hs, q) {
  const sorts = [{ propertyName: "event_date", direction: "DESCENDING" }];
  const body = {
    limit: 50,
    sorts,
    properties: ["dealname", "dealstage", "event_date", "guests", "amount", "service_type", "event_citytown", "event_name"],
  };
  if (q && q.trim()) {
    body.query = q.trim();
  } else {
    // No query: just list recent open deals.
    body.filterGroups = [];
  }
  const data = await hs(`/crm/v3/objects/deals/search`, { method: "POST", body: JSON.stringify(body) });
  return (data.results || []).map((d) => {
    const p = d.properties || {};
    return {
      id: d.id,
      name: p.dealname || p.event_name || "(untitled)",
      stage: p.dealstage,
      date: p.event_date,
      guests: p.guests,
      amount: p.amount,
      serviceType: p.service_type,
      city: p.event_citytown,
    };
  });
}

/*
 * Create a quote for a deal.
 * Flow: create line items -> create quote -> associate (deal, line items, template)
 *       -> best-effort publish -> return a shareable link.
 *
 * NOTE: HubSpot only generates a public, sendable link (hs_quote_link) once a quote
 * is valid and published, which usually needs a quote template + e-sign/payment
 * settings configured in HubSpot. If we can't get a public link, we return the
 * internal record URL and `needsReview: true` so the team can finish/send it in
 * one tap. Set QUOTE_TEMPLATE_ID to enable richer publishing.
 */
async function createQuote(hs, env, dealId, body) {
  const { title, expiresOn, lineItems = [] } = body;

  // 1) line items
  const lineItemIds = [];
  for (const li of lineItems) {
    const created = await hs(`/crm/v3/objects/line_items`, {
      method: "POST",
      body: JSON.stringify({
        properties: {
          name: li.name,
          quantity: String(li.quantity ?? 1),
          price: String(li.price ?? 0),
        },
      }),
    });
    lineItemIds.push(created.id);
  }

  // 2) quote
  const quoteProps = {
    hs_title: title || "Quote",
    hs_expiration_date: expiresOn,
    hs_status: "DRAFT",
    hs_currency: "GBP",
  };
  const quote = await hs(`/crm/v3/objects/quotes`, {
    method: "POST",
    body: JSON.stringify({ properties: quoteProps }),
  });
  const quoteId = quote.id;

  // 3) associations (v4 default associations)
  const assoc = (from, fromId, to, toId) =>
    hs(`/crm/v4/objects/${from}/${fromId}/associations/default/${to}/${toId}`, { method: "PUT" });

  await assoc("quotes", quoteId, "deals", dealId);
  for (const liId of lineItemIds) {
    await assoc("quotes", quoteId, "line_items", liId);
    await assoc("deals", dealId, "line_items", liId);
  }
  if (env.QUOTE_TEMPLATE_ID) {
    try { await assoc("quotes", quoteId, "quote_template", env.QUOTE_TEMPLATE_ID); } catch (_) {}
  }

  // 4) best-effort publish + read back the public link
  let quoteUrl = null;
  let needsReview = true;
  try {
    const published = await hs(`/crm/v3/objects/quotes/${quoteId}`, {
      method: "PATCH",
      body: JSON.stringify({ properties: { hs_status: "APPROVAL_NOT_NEEDED" } }),
    });
    const link = published?.properties?.hs_quote_link;
    if (link) { quoteUrl = link; needsReview = false; }
  } catch (_) { /* publishing not possible yet — fall through */ }

  if (!quoteUrl) {
    const read = await hs(`/crm/v3/objects/quotes/${quoteId}?properties=hs_quote_link,hs_quote_slug`);
    const link = read?.properties?.hs_quote_link;
    if (link) { quoteUrl = link; needsReview = false; }
  }
  if (!quoteUrl && env.PORTAL_ID) {
    quoteUrl = `https://app.hubspot.com/contacts/${env.PORTAL_ID}/record/0-14/${quoteId}`;
  }

  // 5) optionally advance the deal stage
  if (env.STAGE_ON_QUOTE) {
    try {
      await hs(`/crm/v3/objects/deals/${dealId}`, {
        method: "PATCH",
        body: JSON.stringify({ properties: { dealstage: env.STAGE_ON_QUOTE } }),
      });
    } catch (_) {}
  }

  return { quoteId, quoteUrl, needsReview };
}
