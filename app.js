/*
 * Taverna Catering — app logic (vanilla JS, no build step)
 */
(function () {
  const cfg = window.TAVERNA_CONFIG;
  const S = window.TAVERNA_SCHEMA;
  const API = window.TavernaAPI;
  const root = document.getElementById("app");
  const sym = cfg.CURRENCY_SYMBOL || "£";

  // ---------- tiny helpers ----------
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isUrl = (s) => /^https?:\/\//i.test(String(s || "").trim());

  function labelFor(optionsKey, value) {
    const opts = (S.options[optionsKey] || []);
    const found = opts.find((o) => o.value === value);
    return found ? found.label : value;
  }
  function fmtMoney(v) {
    if (v === "" || v == null) return "";
    const n = Number(v);
    if (isNaN(n)) return v;
    return sym + n.toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  function fmtDate(v) {
    if (!v) return "";
    const d = new Date(v);
    if (isNaN(d)) return v;
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  function stageClass(stage) {
    if (stage === "closedwon" || stage === "4188447975") return "stage-won";
    if (stage === "closedlost" || stage === "5350204619") return "stage-lost";
    return "stage-live";
  }
  function toast(msg, kind) {
    const t = el(`<div class="toast ${kind || ""}">${esc(msg)}</div>`);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), kind === "err" ? 4000 : 2400);
  }

  // ---------- routing (hash based) ----------
  function go(hash) { location.hash = hash; }
  window.addEventListener("hashchange", route);

  function route() {
    if (!API.isAuthed()) return renderLogin();
    const h = location.hash.replace(/^#/, "");
    const parts = h.split("/").filter(Boolean);
    if (parts[0] === "deal" && parts[1]) {
      if (parts[2] === "quote") return renderQuote(parts[1]);
      return renderDeal(parts[1]);
    }
    return renderList();
  }

  // ---------- app bar ----------
  function appbar(title, sub, opts = {}) {
    const bar = el(`<div class="appbar"></div>`);
    if (opts.back) {
      const b = el(`<button class="iconbtn backbtn" aria-label="Back">‹</button>`);
      b.onclick = () => (opts.back === true ? history.back() : go(opts.back));
      bar.appendChild(b);
    }
    bar.appendChild(el(`<h1>${esc(title)}${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</h1>`));
    (opts.actions || []).forEach((a) => {
      const b = el(`<button class="iconbtn" aria-label="${esc(a.label)}">${a.icon}</button>`);
      b.onclick = a.onClick;
      bar.appendChild(b);
    });
    return bar;
  }

  function mount(nodes) {
    root.innerHTML = "";
    if (API.isDemo) root.appendChild(el(`<div class="demo-banner">DEMO MODE — sample data. Add your backend URL in config.js to go live.</div>`));
    (Array.isArray(nodes) ? nodes : [nodes]).forEach((n) => root.appendChild(n));
    window.scrollTo(0, 0);
  }

  // ---------- LOGIN ----------
  function renderLogin() {
    root.innerHTML = "";
    const wrap = el(`
      <div class="login">
        <div class="logo">🍽️</div>
        <h2>Taverna Catering</h2>
        <p class="muted">Enter the team password to continue.</p>
        <input type="password" id="pw" placeholder="Team password" autocomplete="current-password" />
        <button class="btn btn-primary" id="go">Sign in</button>
        <p class="muted" style="margin-top:18px;font-size:13px">Internal use only.</p>
      </div>`);
    const input = wrap.querySelector("#pw");
    const btn = wrap.querySelector("#go");
    const submit = async () => {
      btn.disabled = true; btn.textContent = "Checking…";
      try {
        await API.login(input.value.trim());
        route();
      } catch (e) {
        toast(e.code === 401 ? "Wrong password" : "Can't reach backend", "err");
        btn.disabled = false; btn.textContent = "Sign in";
      }
    };
    btn.onclick = submit;
    input.onkeydown = (e) => { if (e.key === "Enter") submit(); };
    root.appendChild(wrap);
    setTimeout(() => input.focus(), 100);
  }

  // ---------- DEAL LIST ----------
  let listCache = null;
  async function renderList() {
    const bar = appbar("Taverna Catering", "Deals", {
      actions: API.isDemo ? [] : [{ label: "Sign out", icon: "⎋", onClick: () => { API.clearToken(); route(); } }],
    });
    const screen = el(`<div class="screen"></div>`);
    const search = el(`
      <div class="searchbar"><input type="search" placeholder="Search deals…" id="q" autocomplete="off" /></div>`);
    const results = el(`<div id="results"></div>`);
    screen.appendChild(search); screen.appendChild(results);
    mount([bar, screen]);

    const input = search.querySelector("#q");
    const draw = (deals) => {
      results.innerHTML = "";
      if (!deals.length) { results.appendChild(el(`<div class="empty-state"><div class="big">📭</div>No deals found.</div>`)); return; }
      deals.forEach((d) => {
        const card = el(`
          <a class="deal-card" href="#deal/${encodeURIComponent(d.id)}">
            <div class="title">${esc(d.name)}</div>
            <div class="deal-meta">
              <span class="badge ${stageClass(d.stage)}">${esc(labelFor("dealstage", d.stage))}</span>
              ${d.date ? `<span class="item">📅 ${esc(fmtDate(d.date))}</span>` : ""}
              ${d.guests ? `<span class="item">👥 ${esc(d.guests)}</span>` : ""}
              ${d.serviceType ? `<span class="item">🍽️ ${esc(d.serviceType)}</span>` : ""}
              ${d.amount ? `<span class="item">💷 ${esc(fmtMoney(d.amount))}</span>` : ""}
            </div>
          </a>`);
        results.appendChild(card);
      });
    };

    results.appendChild(el(`<div class="loader"><div class="spinner"></div>Loading deals…</div>`));
    const load = async (q) => {
      try { listCache = await API.listDeals(q); draw(listCache); }
      catch (e) { results.innerHTML = ""; results.appendChild(el(`<div class="empty-state"><div class="big">⚠️</div>${esc(e.message)}</div>`)); }
    };
    let timer;
    input.oninput = () => { clearTimeout(timer); timer = setTimeout(() => load(input.value), 300); };
    load("");
  }

  // ---------- DEAL DETAIL ----------
  let editing = false;
  let edits = {};

  async function renderDeal(id) {
    editing = false; edits = {};
    const bar = appbar("Deal", "", { back: "#" });
    const screen = el(`<div class="screen"><div class="loader"><div class="spinner"></div>Loading…</div></div>`);
    mount([bar, screen]);

    let deal;
    try { deal = await API.getDeal(id); }
    catch (e) { screen.innerHTML = `<div class="empty-state"><div class="big">⚠️</div>${esc(e.message)}</div>`; return; }

    const P = deal.properties || {};
    drawDeal(id, P);
  }

  function fieldValue(P, key) { return key in edits ? edits[key] : (P[key] || ""); }

  function viewField(f, P) {
    const raw = P[f.key] || "";
    let display;
    if (!raw) display = `<span class="value empty">—</span>`;
    else if (f.type === "money") display = `<span class="value">${esc(fmtMoney(raw))}</span>`;
    else if (f.type === "date") display = `<span class="value">${esc(fmtDate(raw))}</span>`;
    else if (f.type === "select") display = `<span class="value">${esc(labelFor(f.optionsKey, raw))}</span>`;
    else if (f.type === "multiselect") display = `<div class="chips">${raw.split(";").filter(Boolean).map((v) => `<span class="chip on">${esc(labelFor(f.optionsKey, v))}</span>`).join("")}</div>`;
    else if (f.type === "email") display = `<a class="value" href="mailto:${esc(raw)}">${esc(raw)}</a>`;
    else if (f.type === "tel") display = `<a class="value" href="tel:${esc(raw.replace(/\s/g, ""))}">${esc(raw)}</a>`;
    else if (f.type === "url" || (f.type === "link" && isUrl(raw))) display = `<a class="value" href="${esc(raw)}" target="_blank" rel="noopener">${esc(raw)}</a>`;
    else display = `<span class="value">${esc(raw)}</span>`;
    return el(`<div class="field"><div class="label">${esc(f.label)}</div>${display}</div>`);
  }

  function editField(f, P) {
    const val = fieldValue(P, f.key);
    const wrap = el(`<div class="field"><div class="label">${esc(f.label)}</div></div>`);
    let input;
    if (f.type === "textarea") input = el(`<textarea>${esc(val)}</textarea>`);
    else if (f.type === "select") {
      const opts = [`<option value="">—</option>`].concat((S.options[f.optionsKey] || []).map((o) => `<option value="${esc(o.value)}" ${o.value === val ? "selected" : ""}>${esc(o.label)}</option>`));
      input = el(`<select>${opts.join("")}</select>`);
    } else if (f.type === "multiselect") {
      const sel = String(val).split(";").filter(Boolean);
      const chips = el(`<div class="chips"></div>`);
      (S.options[f.optionsKey] || []).forEach((o) => {
        const on = sel.includes(o.value);
        const c = el(`<span class="chip ${on ? "on" : ""}">${esc(o.label)}</span>`);
        c.onclick = () => {
          const i = sel.indexOf(o.value);
          if (i >= 0) sel.splice(i, 1); else sel.push(o.value);
          c.classList.toggle("on");
          edits[f.key] = sel.join(";");
        };
        chips.appendChild(c);
      });
      wrap.appendChild(chips);
      return wrap;
    } else {
      const t = f.type === "number" || f.type === "money" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text";
      input = el(`<input type="${t}" value="${esc(val)}" ${f.type === "money" ? 'step="0.01" inputmode="decimal"' : ""} />`);
    }
    input.oninput = () => { edits[f.key] = input.value; };
    input.onchange = () => { edits[f.key] = input.value; };
    wrap.appendChild(input);
    return wrap;
  }

  function renderSection(sec, P, group) {
    const collapsed = group === "extra";
    const card = el(`<div class="section ${group} ${collapsed ? "collapsed" : ""}"></div>`);
    const head = el(`<div class="section-head"><span>${sec.icon}</span><span>${esc(sec.title)}</span><span class="chev">▾</span></div>`);
    const body = el(`<div class="section-body"></div>`);
    head.onclick = () => card.classList.toggle("collapsed");
    sec.fields.forEach((f) => body.appendChild(editing ? editField(f, P) : viewField(f, P)));
    card.appendChild(head); card.appendChild(body);
    return card;
  }

  function drawDeal(id, P) {
    const name = P.dealname || P.event_name || "Deal";
    const bar = appbar(name, P.reference_id ? "Ref " + P.reference_id : "", {
      back: "#",
      actions: [{ label: editing ? "Cancel" : "Edit", icon: editing ? "✕" : "✎", onClick: () => { editing = !editing; edits = {}; drawDeal(id, P); } }],
    });
    const screen = el(`<div class="screen"></div>`);

    // Summary chips (read-only context, always visible)
    const chips = el(`<div class="summary-chips">
      <span class="pill"><b>Stage</b>${esc(labelFor("dealstage", P.dealstage))}</span>
      ${P.event_date ? `<span class="pill"><b>Date</b>${esc(fmtDate(P.event_date))}</span>` : ""}
      ${P.guests ? `<span class="pill"><b>Guests</b>${esc(P.guests)}</span>` : ""}
      ${P.amount ? `<span class="pill"><b>Amount</b>${esc(fmtMoney(P.amount))}</span>` : ""}
    </div>`);
    screen.appendChild(chips);

    // About this deal
    screen.appendChild(el(`<div class="group-label">About this deal</div>`));
    S.aboutSections.forEach((sec) => screen.appendChild(renderSection(sec, P, "about")));

    // Function sheet
    screen.appendChild(el(`<div class="group-label sheet">⭐ Function Sheet</div>`));
    S.sheetSections.forEach((sec) => screen.appendChild(renderSection(sec, P, "sheet")));

    // Extras
    S.extraSections.forEach((sec) => screen.appendChild(renderSection(sec, P, "extra")));

    mount([bar, screen]);

    // Action bar
    const actions = el(`<div class="actionbar"></div>`);
    if (editing) {
      const cancel = el(`<button class="btn btn-ghost">Cancel</button>`);
      cancel.onclick = () => { editing = false; edits = {}; drawDeal(id, P); };
      const save = el(`<button class="btn btn-primary">💾 Save</button>`);
      save.onclick = async () => {
        const changed = {};
        Object.keys(edits).forEach((k) => { if (String(edits[k]) !== String(P[k] || "")) changed[k] = edits[k]; });
        if (!Object.keys(changed).length) { editing = false; return drawDeal(id, P); }
        save.disabled = true; save.textContent = "Saving…";
        try {
          await API.updateDeal(id, changed);
          Object.assign(P, changed);
          editing = false; edits = {};
          drawDeal(id, P);
          toast("Saved to HubSpot", "ok");
        } catch (e) { toast(e.message, "err"); save.disabled = false; save.textContent = "💾 Save"; }
      };
      actions.appendChild(cancel); actions.appendChild(save);
    } else {
      const quoteBtn = el(`<button class="btn btn-accent">🧾 Create quote</button>`);
      quoteBtn.onclick = () => go(`deal/${encodeURIComponent(id)}/quote`);
      const editBtn = el(`<button class="btn btn-primary">✎ Edit sheet</button>`);
      editBtn.onclick = () => { editing = true; edits = {}; drawDeal(id, P); };
      actions.appendChild(quoteBtn); actions.appendChild(editBtn);
    }
    root.appendChild(actions);
  }

  // ---------- QUOTE BUILDER ----------
  async function renderQuote(id) {
    const bar = appbar("Create quote", "", { back: `#deal/${encodeURIComponent(id)}` });
    const screen = el(`<div class="screen"><div class="loader"><div class="spinner"></div>Loading…</div></div>`);
    mount([bar, screen]);

    let deal;
    try { deal = await API.getDeal(id); } catch (e) { screen.innerHTML = `<div class="empty-state">${esc(e.message)}</div>`; return; }
    const P = deal.properties || {};

    const items = [];
    const guests = Number(P.guests) || 0;
    // Seed with a sensible first line.
    items.push({ name: P.service_type ? P.service_type + " — per head" : "Catering — per head", qty: guests || 1, price: 0 });

    screen.innerHTML = "";
    screen.appendChild(el(`<div class="group-label">Quote for ${esc(P.dealname || P.event_name || "deal")}</div>`));
    const list = el(`<div id="li-list"></div>`);
    screen.appendChild(list);

    // presets
    const presetRow = el(`<div class="preset-row"></div>`);
    (cfg.QUOTE.PRESET_ITEMS || []).forEach((p) => {
      const b = el(`<span class="chip">+ ${esc(p.name)}</span>`);
      b.onclick = () => { items.push({ name: p.name, qty: 1, price: p.price || 0 }); drawItems(); };
      presetRow.appendChild(b);
    });
    const addCustom = el(`<span class="chip">+ Custom line</span>`);
    addCustom.onclick = () => { items.push({ name: "", qty: 1, price: 0 }); drawItems(); };
    presetRow.appendChild(addCustom);
    screen.appendChild(presetRow);

    const totals = el(`<div class="totals"></div>`);
    screen.appendChild(totals);

    function drawTotals() {
      const sub = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
      const tax = (cfg.QUOTE.TAX_RATE || 0) * sub;
      totals.innerHTML = `
        <div class="t-row"><span>Subtotal</span><span>${fmtMoney(sub)}</span></div>
        ${cfg.QUOTE.TAX_RATE ? `<div class="t-row"><span>VAT (${Math.round(cfg.QUOTE.TAX_RATE * 100)}%)</span><span>${fmtMoney(tax)}</span></div>` : ""}
        <div class="t-row grand"><span>Total</span><span>${fmtMoney(sub + tax)}</span></div>`;
    }

    function drawItems() {
      list.innerHTML = "";
      items.forEach((it, idx) => {
        const card = el(`
          <div class="line-item">
            <div class="row">
              <input class="li-name" placeholder="Item description" value="${esc(it.name)}" />
              <button class="li-del" aria-label="Remove">🗑️</button>
            </div>
            <div class="row" style="margin-top:8px">
              <span class="muted" style="font-size:13px">Qty</span>
              <input class="li-qty" type="number" inputmode="numeric" value="${esc(it.qty)}" />
              <span class="muted" style="font-size:13px">×</span>
              <span class="muted" style="font-size:13px">${sym}</span>
              <input class="li-price" type="number" inputmode="decimal" step="0.01" value="${esc(it.price)}" />
              <span class="li-line" style="margin-left:auto;font-weight:600"></span>
            </div>
          </div>`);
        const nameI = card.querySelector(".li-name");
        const qtyI = card.querySelector(".li-qty");
        const priceI = card.querySelector(".li-price");
        const lineEl = card.querySelector(".li-line");
        const upd = () => {
          it.name = nameI.value; it.qty = qtyI.value; it.price = priceI.value;
          lineEl.textContent = fmtMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
          drawTotals();
        };
        nameI.oninput = upd; qtyI.oninput = upd; priceI.oninput = upd;
        card.querySelector(".li-del").onclick = () => { items.splice(idx, 1); drawItems(); };
        lineEl.textContent = fmtMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
        list.appendChild(card);
      });
      drawTotals();
    }
    drawItems();

    // action bar
    const actions = el(`<div class="actionbar"></div>`);
    const send = el(`<button class="btn btn-accent">📤 Create & send quote</button>`);
    send.onclick = async () => {
      const clean = items.filter((it) => it.name && Number(it.price) >= 0).map((it) => ({
        name: it.name, quantity: Number(it.qty) || 1, price: Number(it.price) || 0,
      }));
      if (!clean.length) return toast("Add at least one line item", "err");
      send.disabled = true; send.textContent = "Creating in HubSpot…";
      try {
        const expiry = new Date(Date.now() + (cfg.QUOTE.EXPIRY_DAYS || 14) * 86400000).toISOString().slice(0, 10);
        const res = await API.createQuote(id, {
          title: (P.event_name || P.dealname || "Quote") + " — Taverna Catering",
          expiresOn: expiry,
          lineItems: clean,
        });
        await shareQuote(res, P);
        toast(res.demo ? "Demo quote created" : "Quote created in HubSpot", "ok");
        send.disabled = false; send.textContent = "📤 Create & send quote";
      } catch (e) { toast(e.message, "err"); send.disabled = false; send.textContent = "📤 Create & send quote"; }
    };
    actions.appendChild(send);
    root.appendChild(actions);
  }

  async function shareQuote(res, P) {
    const url = res.quoteUrl;
    const name = [P.first_name, P.last_name].filter(Boolean).join(" ") || "there";
    const text = `Hi ${name}, here is your quote from Taverna Catering:\n${url}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Taverna Catering quote", text, url }); return; } catch (_) {}
    }
    // Fallback: copy + show link
    try { await navigator.clipboard.writeText(url); toast("Quote link copied to clipboard", "ok"); } catch (_) {}
    prompt("Quote link (copy to share):", url);
  }

  // ---------- boot ----------
  if (!location.hash) location.hash = "#";
  route();
})();
