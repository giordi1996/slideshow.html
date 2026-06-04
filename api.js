/*
 * Taverna Catering — API client
 * -----------------------------
 * Talks to the Cloudflare Worker backend when BACKEND_URL is set,
 * otherwise serves bundled demo data so the app works offline.
 *
 * Auth: a shared "team password" is stored in localStorage and sent as a
 * Bearer token. The HubSpot secret lives only on the Worker, never here.
 */
window.TavernaAPI = (function () {
  const cfg = window.TAVERNA_CONFIG || {};
  const base = (cfg.BACKEND_URL || "").replace(/\/$/, "");
  const DEMO = !base;

  const TOKEN_KEY = "taverna_token";
  const getToken = () => localStorage.getItem(TOKEN_KEY) || "";
  const setToken = (t) => localStorage.setItem(TOKEN_KEY, t || "");
  const clearToken = () => localStorage.removeItem(TOKEN_KEY);

  async function request(path, opts = {}) {
    const res = await fetch(base + path, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + getToken(),
        ...(opts.headers || {}),
      },
    });
    if (res.status === 401) {
      const e = new Error("Unauthorized");
      e.code = 401;
      throw e;
    }
    if (!res.ok) {
      let msg = "Request failed (" + res.status + ")";
      try { const j = await res.json(); if (j.error) msg = j.error; } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  }

  // ---------- Demo helpers ----------
  function demoDeals() {
    const stored = JSON.parse(localStorage.getItem("taverna_demo") || "null");
    return stored || window.TAVERNA_DEMO_DEALS.map((d) => ({ ...d, properties: { ...d.properties } }));
  }
  function saveDemo(deals) {
    localStorage.setItem("taverna_demo", JSON.stringify(deals));
  }

  function summarize(d) {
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
  }

  return {
    isDemo: DEMO,
    isAuthed: () => DEMO || !!getToken(),
    setToken,
    clearToken,

    async login(password) {
      if (DEMO) return true;
      setToken(password);
      // Validate against a lightweight endpoint.
      await request("/api/ping");
      return true;
    },

    async listDeals(query) {
      if (DEMO) {
        const q = (query || "").toLowerCase().trim();
        return demoDeals()
          .map(summarize)
          .filter((d) => !q || (d.name + " " + (d.city || "")).toLowerCase().includes(q));
      }
      const qs = query ? "?q=" + encodeURIComponent(query) : "";
      const data = await request("/api/deals" + qs);
      return data.deals || [];
    },

    async getDeal(id) {
      if (DEMO) {
        const d = demoDeals().find((x) => x.id === id);
        if (!d) throw new Error("Deal not found");
        return d;
      }
      return request("/api/deals/" + encodeURIComponent(id));
    },

    async updateDeal(id, properties) {
      if (DEMO) {
        const deals = demoDeals();
        const d = deals.find((x) => x.id === id);
        if (!d) throw new Error("Deal not found");
        Object.assign(d.properties, properties);
        saveDemo(deals);
        return d;
      }
      return request("/api/deals/" + encodeURIComponent(id), {
        method: "PATCH",
        body: JSON.stringify({ properties }),
      });
    },

    // Create + publish a quote. Returns { quoteUrl, quoteId }.
    async createQuote(dealId, payload) {
      if (DEMO) {
        await new Promise((r) => setTimeout(r, 600));
        return {
          quoteId: "demo-quote",
          quoteUrl: "https://example.com/quote/demo-" + dealId,
          demo: true,
        };
      }
      return request("/api/deals/" + encodeURIComponent(dealId) + "/quote", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  };
})();
