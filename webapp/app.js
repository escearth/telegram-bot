/* ── Earth Crypto Telegram Mini App ─────────────────────────────── */

(() => {
  "use strict";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      tg.setHeaderColor && tg.setHeaderColor("#0d1117");
    } catch (e) { /* non-fatal */ }
  }

  const searchParams = new URLSearchParams(location.search);
  // initData is only accepted from the Telegram client object: the backend
  // (bot.py _webapp_wsgi) reads it exclusively from the X-Telegram-Init-Data
  // header, and reading it from the URL would leak this bearer credential
  // into history, referrers and access logs.
  const INIT_DATA = (tg && tg.initData) || "";
  const DEV_UID = searchParams.get("dev_uid");

  /* ── i18n ──────────────────────────────────────────────────────── */
  const I18N = {
    en: {
      sub: "Prices · Portfolio · Market",
      prices: "Prices", portfolio: "Portfolio", market: "Market",
      alerts: "Alerts", wallets: "Wallets", currency: "Currency",
      search: "Search coins…",
      price: "Price", change24: "24h",
      pv_total: "Portfolio value",
      pv_pnl: "Profit / Loss",
      alloc: "Allocation",
      holdings: "Holdings",
      no_holdings: "No holdings yet",
      no_holdings_sub: "Add coins with /set in the bot, then come back here.",
      mkt_total_mcap: "Total Market Cap",
      mkt_vol: "24h Volume",
      mkt_btc_dom: "BTC Dominance",
      mkt_eth_dom: "ETH Dominance",
      mkt_active: "Active Coins",
      mkt_24h: "Market 24h Change",
      fng: "Fear & Greed",
      trending: "Trending",
      gainers: "Top Gainers 24h",
      losers: "Top Losers 24h",
      no_alerts: "No alerts yet",
      no_alerts_sub: "Set price alerts with /alert in the bot.",
      above: "above", below: "below",
      triggered: "Triggered", target: "Target", current: "Now",
      del: "Delete",
      wallets_title: "Wallets",
      no_wallets: "No wallets yet",
      no_wallets_sub: "Add TON/TRON addresses with /wallets in the bot.",
      total_value: "Total Value",
      refresh: "Refreshed",
      err: "Something went wrong. Pull the bot back up and retry.",
      err_unauthorized: "Not authorized — open this app from Telegram.",
      err_timeout: "Request timed out. Pull the bot back up and retry.",
      err_network: "No connection. Pull the bot back up and retry.",
      err_badjson: "Unexpected server reply. Pull the bot back up and retry.",
      lang_btn: "EN",
      back: "Back",
      currency_rates: "Exchange Rates",
      currency_updated: "Updated",
      pf_all: "All", pf_crypto: "Crypto", pf_gold: "Gold", pf_currency: "Currencies",
    },
    fa: {
      sub: "قیمت · پرتفو · بازار",
      prices: "قیمت‌ها", portfolio: "پرتفو", market: "بازار",
      alerts: "هشدارها", wallets: "کیف پول", currency: "ارز",
      search: "جستجوی ارزها…",
      price: "قیمت", change24: "۲۴ ساعت",
      pv_total: "ارزش پرتفو",
      pv_pnl: "سود / زیان",
      alloc: "ترکیب پرتفو",
      holdings: "دارایی‌ها",
      no_holdings: "هنوز دارایی ندارید",
      no_holdings_sub: "با /set در ربات ارزها را ثبت کنید و دوباره بیایید.",
      mkt_total_mcap: "ارزش کل بازار",
      mkt_vol: "حجم ۲۴ ساعت",
      mkt_btc_dom: "سلطه بیت‌کوین",
      mkt_eth_dom: "سلطه اتریوم",
      mkt_active: "ارزهای فعال",
      mkt_24h: "تغییر ۲۴ ساعت بازار",
      fng: "ترس و طمع",
      trending: "داغ‌ترین ارزها",
      gainers: "بیشترین رشد ۲۴ ساعت",
      losers: "بیشترین افت ۲۴ ساعت",
      no_alerts: "هنوز هشداری ندارید",
      no_alerts_sub: "با /alert در ربات هشدار قیمت تنظیم کنید.",
      above: "بالای", below: "پایین",
      triggered: "فعال شده", target: "هدف", current: "اکنون",
      del: "حذف",
      wallets_title: "کیف پول‌ها",
      no_wallets: "هنوز کیف پولی ندارید",
      no_wallets_sub: "با /wallets در ربات آدرس TON/TRON اضافه کنید.",
      total_value: "ارزش کل",
      refresh: "به‌روزرسانی شد",
      err: "مشکلی پیش آمد. دوباره تلاش کنید.",
      err_unauthorized: "دسترسی غیرمجاز — این برنامه را از تلگرام باز کنید.",
      err_timeout: "زمان درخواست تمام شد. ربات را دوباره بالا بیاورید و تلاش کنید.",
      err_network: "اتصال برقرار نشد. ربات را دوباره بالا بیاورید و تلاش کنید.",
      err_badjson: "پاسخ سرور نامعتبر بود. ربات را دوباره بالا بیاورید و تلاش کنید.",
      lang_btn: "فا",
      back: "بازگشت",
      currency_rates: "نرخ ارزها",
      currency_updated: "به‌روزرسانی",
      pf_all: "همه", pf_crypto: "کریپتو", pf_gold: "طلا", pf_currency: "ارزها",
    }
  };

  let lang = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code || "en").toLowerCase().startsWith("fa") ? "fa" : "en";
  const T = (k) => I18N[lang][k] || I18N.en[k] || k;

  /* ── helpers ───────────────────────────────────────────────────── */
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function fmtNum(n, maxD = 2) {
    if (n == null || isNaN(n)) return "—";
    return Number(n).toLocaleString(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: maxD });
  }
  function fmtUsd(n, maxD = 2) {
    if (n == null || isNaN(n)) return "—";
    return "$" + fmtNum(n, maxD);
  }
  function fmtCoin(n) {
    if (n == null || isNaN(n)) return "—";
    const v = Number(n);
    if (v >= 1000) return fmtNum(v, 0);
    if (v >= 1) return fmtNum(v, 2);
    if (v >= 0.0001) return fmtNum(v, 5);
    // Tiny values: fixed decimals would round them away to 0, so fall back
    // to an exponential representation (0 is still shown plainly).
    if (v !== 0 && Math.abs(v) < 0.0001) return v.toExponential(2);
    return fmtNum(v, 8);
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function showLoader(on) { $("#loader").classList.toggle("hidden", !on); }
  function setError(msg) {
    const el = document.createElement("div");
    el.className = "error-box";
    el.setAttribute("role", "alert");
    el.setAttribute("aria-live", "assertive");
    el.textContent = msg;
    const main = $("#main");
    main.prepend(el);
    setTimeout(() => el.remove(), 6000);
  }

  /* ── API ───────────────────────────────────────────────────────── */
  async function api(path, method = "GET") {
    const headers = {};
    if (INIT_DATA) headers["X-Telegram-Init-Data"] = INIT_DATA;
    let url = path;
    if (DEV_UID && !INIT_DATA) {
      url += `${url.includes("?") ? "&" : "?"}dev_uid=${encodeURIComponent(DEV_UID)}`;
    }
    // Do NOT include initData in URL - use X-Telegram-Init-Data header only
    // to prevent leaking auth material in URLs, logs, referrers, etc.
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
    let res;
    try {
      res = await fetch(url, { method, body: method === "POST" ? "" : undefined, headers, signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      throw new Error(e && e.name === "AbortError" ? "timeout" : "network");
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (res.status === 401) throw new Error("unauthorized");
    if (!res.ok) throw new Error("http_" + res.status);
    let data;
    try {
      data = await res.json();
    } catch (e) {
      throw new Error("badjson");
    }
    if (!data || data.ok !== true) throw new Error((data && data.error) || "api");
    return data;
  }

  // Ref-count the global loader: it stays visible until every in-flight
  // request has finished, so parallel tab refreshes don't flicker it off.
  let loaderCount = 0;
  async function request(path, method = "GET") {
    loaderCount++;
    showLoader(true);
    try {
      return await api(path, method);
    } catch (e) {
      console.error("API error for", path, ":", e.message, e);
      const msg =
        e.message === "unauthorized" ? T("err_unauthorized") :
        e.message === "timeout" ? T("err_timeout") :
        e.message === "network" ? T("err_network") :
        e.message === "badjson" ? T("err_badjson") :
        T("err") + " [" + e.message + "]";
      setError(msg);
      throw e;
    } finally {
      if (--loaderCount <= 0) { loaderCount = 0; showLoader(false); }
    }
  }

  /* ── state & tabs ──────────────────────────────────────────────── */
  let pricesCache = null;
  let portfolioCache = null;
  let portfolioTab = "crypto";
  let portfolioTabChosen = false;

  function setLang(l) {
    lang = l;
    $("#btn-lang").textContent = T("lang_btn");
    document.documentElement.lang = l;
    document.body.dir = l === "fa" ? "rtl" : "ltr";
    $("#brand-sub").textContent = T("sub");
    document.querySelectorAll(".tab-btn .lbl").forEach((el) => {
      const t = el.closest(".tab-btn").dataset.tab;
      el.textContent = T(t);
    });
  }

  function switchTab(name, force) {
    const current = $("#tabbar .tab-btn.active")?.dataset.tab;
    if (current === name && !force) return;
    document.querySelectorAll("#tabbar .tab-btn").forEach((b) => {
      const isActive = b.dataset.tab === name;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", isActive ? "true" : "false");
    });
    document.querySelectorAll("#main .tab").forEach((t) => t.classList.toggle("active", t.id === "tab-" + name));
    const loaders = { prices: loadPrices, portfolio: loadPortfolio, market: loadMarket, alerts: loadAlerts, wallets: loadWallets, currency: loadCurrency };
    loaders[name] && loaders[name](force);
  }

  $("#tabbar").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (btn) switchTab(btn.dataset.tab);
  });
  $("#tab-portfolio").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pf-tab]");
    if (!btn) return;
    portfolioTab = btn.dataset.pfTab;
    portfolioTabChosen = true;
    if (portfolioCache) renderPortfolio(portfolioCache);
  });
  $("#btn-refresh").addEventListener("click", () => {
    switchTab($("#tabbar .tab-btn.active").dataset.tab, true);
    toast(T("refresh") + " ✓");
  });
  $("#btn-lang").addEventListener("click", () => {
    setLang(lang === "en" ? "fa" : "en");
    switchTab($("#tabbar .tab-btn.active").dataset.tab, true);
  });

  /* ── rendering: prices ─────────────────────────────────────────── */
  function sparklineSVG(points) {
    if (!points || points.length < 2) return "";
    const min = Math.min(...points), max = Math.max(...points);
    const range = max - min || 1;
    const W = 58, H = 30, P = 2;
    const step = (W - P * 2) / (points.length - 1);
    const coords = points.map((p, i) => [P + i * step, H - P - ((p - min) / range) * (H - P * 2)]);
    const up = points[points.length - 1] >= points[0];
    const stroke = up ? "var(--green)" : "var(--red)";
    const path = coords.map(([x, y], i) => (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
    return `<svg class="spark" viewBox="0 0 ${W} ${H}"><polyline points="${coords.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" ")}" style="stroke:${stroke}" /></svg>`;
  }

  function changeBadge(chg) {
    chg = chg == null ? null : Number(chg);
    if (chg == null || isNaN(chg)) return `<span class="chg-badge flat">—</span>`;
    const cls = chg > 0 ? "up" : chg < 0 ? "down" : "flat";
    const arrow = chg > 0 ? "▲" : chg < 0 ? "▼" : "•";
    return `<span class="chg-badge ${cls}">${arrow} ${fmtNum(Math.abs(chg), 2)}%</span>`;
  }

  function renderPrices(data) {
    pricesCache = data;
    const el = $("#tab-prices");
    const coins = data.coins || [];
    const html = `
      <div class="search-wrap"><span class="search-ic" aria-hidden="true">🔎</span>
        <input id="coin-search" type="text" placeholder="${T("search")}" aria-label="${T("search")}" autocomplete="off"></div>
      <div id="coin-list">${coins.map(coinRow).join("") || emptyState("💱", T("price"), "")}</div>`;
    el.innerHTML = html;
    const input = $("#coin-search");
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      const filtered = coins.filter((c) => !skipCoin(c) && (c.name.toLowerCase().includes(q) || c.sym.toLowerCase().includes(q)));
      $("#coin-list").innerHTML = filtered.map(coinRow).join("") || emptyState("🔍", T("price"), "");
    });
  }

  // Skip USDT and Telegram Stars in the prices tab (shared by render + search).
  const skipCoin = (c) => c.cid === "tether" || c.cid === "telegram-stars";

  function coinRow(c) {
    // Skip USDT and Telegram Stars in prices tab
    if (skipCoin(c)) return '';
    const icons = { "🪙": "🪙", "⭐": "⭐" };
    return `
      <div class="coin-row">
        <div class="coin-icon">${icons[c.icon] || "🪙"}</div>
        <div class="coin-info">
          <div class="coin-name">${esc(c.name)}</div>
          <div class="coin-sym">${esc(c.sym)}</div>
        </div>
        ${c.sparkline ? sparklineSVG(c.sparkline) : ""}
        <div class="coin-price-col">
          <div class="coin-price">${fmtUsd(c.price)}</div>
          ${changeBadge(c.change)}
        </div>
      </div>`;
  }

  async function loadPrices(force) {
    const el = $("#tab-prices");
    if (pricesCache && !force) { renderPrices(pricesCache); return; }
    try {
      renderPrices(await request("/api/prices"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("📉", T("price"), msg);
    }
  }

  /* ── rendering: portfolio ──────────────────────────────────────── */
  function renderPortfolio(d) {
    const el = $("#tab-portfolio");
    portfolioCache = d;
    const tabOf = (it) => it.tab || (String(it.cid || "").startsWith("gold") ? "gold" : String(it.cid || "").startsWith("fiat") ? "currency" : "crypto");
    const tabOrder = ["all", "crypto", "gold", "currency"];
    const categoryTabs = tabOrder.slice(1);
    if (!portfolioTabChosen) {
      const firstWithItems = categoryTabs.find((t) => (d.items || []).some((it) => tabOf(it) === t));
      if (firstWithItems) portfolioTab = firstWithItems;
    }
    const tabs = '<div class="pf-tabs">' + tabOrder.map((t) =>
      `<button class="pf-tab ${t === portfolioTab ? "active" : ""}" type="button" data-pf-tab="${t}">${T("pf_" + t)}</button>`
    ).join("") + '</div>';

    const items = portfolioTab === "all"
      ? (d.items || [])
      : (d.items || []).filter((it) => tabOf(it) === portfolioTab);
    if (items.length === 0) {
      el.innerHTML = tabs + emptyState("💼", T("no_holdings"), T("no_holdings_sub"));
      return;
    }
    const totalVal = items.reduce((a, x) => a + (x.value || 0), 0);
    const totalPnl = items.reduce((a, x) => a + (x.pnl || 0), 0);
    const totalPct = totalVal ? (totalPnl / totalVal) * 100 : null;
    const pnlCls = totalPnl > 0 ? "up" : totalPnl < 0 ? "down" : "flat";
    const colors = ["#3f9ef0", "#6e40c9", "#3fb950", "#e3b341", "#f0883e", "#f85149", "#2dba8f", "#b083f0", "#58a6ff", "#e3b341"];

    let donut = "", legend = "";
    if (items.length > 1) {
      const parts = items
        .map((it, i) => ({ pct: totalVal ? (it.value / totalVal) * 100 : 0, color: colors[i % colors.length], name: it.name, sym: it.sym }))
        .filter((p) => p.pct > 0.5)
        .sort((a, b) => b.pct - a.pct);
      const partSum = parts.reduce((acc, p) => acc + p.pct, 0);
      if (partSum > 0) parts.forEach((p) => { p.pct = (p.pct / partSum) * 100; });
      let acc = 0;
      const segs = parts.map((p) => {
        const s = `${p.color} ${acc.toFixed(1)}deg ${(acc + p.pct * 3.6).toFixed(1)}deg`;
        acc += p.pct * 3.6;
        return s;
      }).join(", ");
      donut = `<div class="donut" style="background:conic-gradient(${segs || "var(--border) 0deg 360deg"})"></div>`;
      legend = `<div class="donut-legend">${parts.map((p) => `
        <div class="legend-row"><span class="legend-dot" style="background:${p.color}"></span>
          <span class="legend-name">${esc(p.name)}</span>
          <span class="legend-pct">${fmtNum(p.pct, 1)}%</span></div>`).join("")}</div>`;
    } else {
      donut = `<div class="donut" style="background:conic-gradient(${colors[0]} 0deg 360deg)"></div>`;
      legend = "";
    }

    el.innerHTML = tabs + `
      <div class="hero-card">
        <div class="hero-label">${T("pv_total")}</div>
        <div class="hero-value">${fmtUsd(totalVal)}</div>
        <div class="hero-sub ${pnlCls}">${T("pv_pnl")}: ${totalPnl >= 0 ? "+" : "−"}${fmtUsd(Math.abs(totalPnl))} ${totalPct != null ? `(${totalPct >= 0 ? "+" : "−"}${fmtNum(Math.abs(totalPct), 2)}%)` : ""}</div>
      </div>
      ${items.length > 1 ? `<div class="card"><div class="section-title" style="margin:0 0 10px">${T("alloc")}</div><div class="donut-wrap">${donut}${legend}</div></div>` : ""}
      <div class="section-title">${T("holdings")}</div>
      <div id="pf-list">${items.map(pfRow).join("")}</div>`;
  }

  function pfRow(it) {
    const pnl = it.pnl;
    const cls = pnl > 0 ? "up" : pnl < 0 ? "down" : "flat";
    const sign = pnl >= 0 ? "+" : "−";
    const pctStr = it.pnl_pct != null ? ` ${sign}${fmtNum(Math.abs(it.pnl_pct), 2)}%` : "";
    return `
      <div class="pf-row">
        <div class="coin-icon">${it.tab === "gold" ? "🥇" : it.tab === "currency" ? "💵" : "🪙"}</div>
        <div class="pf-info">
          <div class="pf-sym">${esc(it.sym)}</div>
          <div class="pf-meta">${fmtCoin(it.amount)} ${esc(it.sym)}${it.buy ? " · " + T("price") + " " + fmtUsd(it.buy) : ""}</div>
        </div>
        <div class="pf-val">
          <div class="pf-amount">${fmtUsd(it.value)}</div>
          <div class="pf-pnl ${cls}">${it.pnl == null ? "—" : sign + fmtUsd(Math.abs(it.pnl)) + pctStr}</div>
        </div>
      </div>`;
  }

  async function loadPortfolio(force) {
    const el = $("#tab-portfolio");
    try {
      renderPortfolio(await request("/api/portfolio"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("💼", msg, "");
    }
  }

  /* ── rendering: market ─────────────────────────────────────────── */
  function renderMarket(d) {
    const el = $("#tab-market");
    const g = d.global || {};
    const fng = d.fear_greed || {};
    const mcap = g.total_market_cap_usd, vol = g.total_volume_usd;
    const btcDom = g.market_cap_percentage_btc, ethDom = g.market_cap_percentage_eth;
    // Upstream values are untrusted: force a numeric string before they are
    // interpolated into a style attribute.
    const pct = (v) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(100, v)) : 0);
    const chg = g.market_cap_change_percentage_24h_usd;
    const fngVal = fng.value;
    const fngPct = fngVal != null ? Math.max(0, Math.min(100, fngVal)) : 50;

    let fngBlock = "";
    if (fngVal != null) {
      const fngTxt = fng.value_classification || "";
      fngBlock = `
        <div class="card">
          <div class="section-title" style="margin:0 0 10px">${T("fng")}</div>
          <div class="fng-scale"><div class="fng-marker" style="left:${fngPct}%"></div></div>
          <div class="fng-row">
            <div class="fng-value">${fmtNum(fngVal)} <span style="font-size:13px;color:var(--muted)">${esc(fngTxt)}</span></div>
            <div class="fng-label">0 · 50 · 100</div>
          </div>
        </div>`;
    }

    el.innerHTML = `
      <div class="hero-card">
        <div class="hero-label">${T("mkt_total_mcap")}</div>
        <div class="hero-value">${fmtUsd(mcap, 0)}</div>
        ${chg != null ? `<div class="hero-sub ${chg >= 0 ? "up" : "down"}">${chg >= 0 ? "▲" : "▼"} ${fmtNum(Math.abs(chg), 2)}%</div>` : ""}
      </div>
      <div class="stat-grid">
        <div class="stat"><div class="stat-label">${T("mkt_vol")}</div><div class="stat-value">${fmtUsd(vol, 0)}</div></div>
        <div class="stat"><div class="stat-label">${T("mkt_active")}</div><div class="stat-value">${fmtNum(g.active_cryptocurrencies, 0)}</div></div>
        <div class="stat">
          <div class="stat-label">${T("mkt_btc_dom")}</div>
          <div class="stat-value">${btcDom != null ? fmtNum(btcDom, 1) + "%" : "—"}</div>
          ${btcDom != null ? `<div class="bar-track"><div class="bar-fill" style="width:${pct(btcDom)}%;background:var(--gold)"></div></div>` : ""}
        </div>
        <div class="stat">
          <div class="stat-label">${T("mkt_eth_dom")}</div>
          <div class="stat-value">${ethDom != null ? fmtNum(ethDom, 1) + "%" : "—"}</div>
          ${ethDom != null ? `<div class="bar-track"><div class="bar-fill" style="width:${pct(ethDom)}%;background:var(--accent-2)"></div></div>` : ""}
        </div>
      </div>
      ${fngBlock}
      <div class="section-title">🔥 ${T("trending")}</div>
      ${(d.trending || []).map((t, i) => `
        <div class="trend-row">
          <div class="trend-rank">${i + 1}</div>
          ${t.thumb ? `<img class="trend-icon" src="${esc(t.thumb)}" alt="" loading="lazy">` : `<div class="trend-icon">🪙</div>`}
          <div class="trend-info">
            <div class="trend-name">${esc(t.name)}</div>
            <div class="trend-sym">${esc(t.symbol)}${t.market_cap_rank ? " · #" + fmtNum(t.market_cap_rank, 0) : ""}</div>
          </div>
          <div class="coin-price">${t.price_btc != null ? fmtCoin(t.price_btc) + " BTC" : ""}</div>
        </div>`).join("") || emptyState("🌍", T("trending"), "")}
      <div class="section-title">📈 ${T("gainers")}</div>
      ${(d.gainers || []).map((m) => {
        const up = m.change != null && m.change >= 0;
        return `
        <div class="trend-row">
          <div class="trend-icon">🪙</div>
          <div class="trend-info">
            <div class="trend-name">${esc(m.name)}</div>
            <div class="trend-sym">${esc(m.symbol)}</div>
          </div>
          <div class="coin-price-col">
            <div class="coin-price">${m.price != null ? fmtUsd(m.price) : "—"}</div>
            ${m.change != null ? `<span class="chg-badge ${up ? "up" : "down"}">${up ? "+" : "−"}${fmtNum(Math.abs(m.change), 2)}%</span>` : ""}
          </div>
        </div>`;
      }).join("") || emptyState("📈", T("gainers"), "")}
      <div class="section-title">📉 ${T("losers")}</div>
      ${(d.losers || []).map((m) => {
        const up = m.change != null && m.change >= 0;
        return `
        <div class="trend-row">
          <div class="trend-icon">🪙</div>
          <div class="trend-info">
            <div class="trend-name">${esc(m.name)}</div>
            <div class="trend-sym">${esc(m.symbol)}</div>
          </div>
          <div class="coin-price-col">
            <div class="coin-price">${m.price != null ? fmtUsd(m.price) : "—"}</div>
            ${m.change != null ? `<span class="chg-badge ${up ? "up" : "down"}">${up ? "+" : "−"}${fmtNum(Math.abs(m.change), 2)}%</span>` : ""}
          </div>
        </div>`;
      }).join("") || emptyState("📉", T("losers"), "")}`;

    if (fngVal != null) requestAnimationFrame(() => {
      const m = $("#tab-market .fng-marker");
      if (m) m.style.left = fngPct + "%";
    });
  }

  async function loadMarket(force) {
    const el = $("#tab-market");
    try {
      renderMarket(await request("/api/market"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("🌍", msg, "");
    }
  }

  /* ── rendering: alerts ─────────────────────────────────────────── */
  function renderAlerts(d) {
    const el = $("#tab-alerts");
    const items = d.items || [];
    if (items.length === 0) { el.innerHTML = emptyState("🔔", T("no_alerts"), T("no_alerts_sub")); return; }
    el.innerHTML = `<div class="section-title" style="margin-top:0">${T("alerts")} · ${fmtNum(items.length, 0)}</div>` +
      items.map((a) => `
        <div class="alert-row">
          <div class="coin-icon">🔔</div>
          <div class="alert-info">
            <div class="alert-head">
              <span class="alert-sym">${esc(a.sym)}</span>
              <span class="alert-tag ${esc(a.direction)}">${esc(T(a.direction))}</span>
              ${a.triggered ? `<span class="alert-tag" style="color:var(--gold);background:rgba(227,179,65,.15)">${T("triggered")}</span>` : ""}
            </div>
            <div class="alert-meta">${T("target")}: ${fmtUsd(a.target)} · ${T("current")}: ${fmtUsd(a.price)}</div>
          </div>
          <button class="alert-del" data-del-alert="${esc(a.id)}" title="${T("del")}" aria-label="${T("del")}">✕</button>
        </div>`).join("");
    el.querySelectorAll("[data-del-alert]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await request("/api/alerts/delete?alert_id=" + encodeURIComponent(btn.dataset.delAlert), "POST");
          toast(T("del") + " ✓");
          renderAlerts(await request("/api/alerts"));
        } catch (e) { /* toast already shown */ }
      });
    });
  }

  async function loadAlerts(force) {
    const el = $("#tab-alerts");
    try {
      renderAlerts(await request("/api/alerts"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("🔔", msg, "");
    }
  }

  /* ── rendering: wallets ────────────────────────────────────────── */
  function renderWallets(d) {
    const el = $("#tab-wallets");
    const items = d.items || [];
    if (items.length === 0) { el.innerHTML = emptyState("👛", T("no_wallets"), T("no_wallets_sub")); return; }
    el.innerHTML = `
      <div class="hero-card">
        <div class="hero-label">${T("total_value")}</div>
        <div class="hero-value">${fmtUsd(d.total_usd)}</div>
      </div>
      <div class="section-title" style="margin-top:0">${T("wallets_title")}</div>
      ${items.map((w) => {
        const isTon = w.chain === 'ton' || w.symbol === 'TON';
        const icon = isTon ? '💎' : '🔗';
        const balanceDisplay = w.balance != null ? fmtCoin(w.balance) : '—';
        return `
        <div class="wallet-row">
          <div class="wallet-ic">${icon}</div>
          <div class="wallet-info">
            <div class="wallet-addr" dir="ltr">${esc(w.address)}</div>
            <div class="wallet-meta">${T("current")}: ${fmtUsd(w.balance_usd)}</div>
          </div>
          <div class="wallet-val">
            <div class="wallet-amount">${balanceDisplay} ${esc(w.symbol)}</div>
            <div class="wallet-usd">${w.balance_usd != null ? fmtUsd(w.balance_usd) : "—"}</div>
          </div>
          <button class="alert-del" data-del-wallet="${esc(w.address)}" title="${T("del")}" aria-label="${T("del")}">✕</button>
        </div>`}).join("")}`;
    el.querySelectorAll("[data-del-wallet]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await request("/api/wallets/delete?address=" + encodeURIComponent(btn.dataset.delWallet), "POST");
          toast(T("del") + " ✓");
          renderWallets(await request("/api/wallets"));
        } catch (e) { /* toast already shown */ }
      });
    });
  }

  async function loadWallets(force) {
    const el = $("#tab-wallets");
    try {
      renderWallets(await request("/api/wallets"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("👛", msg, "");
    }
  }

  /* ── rendering: currency ─────────────────────────────────────────── */
  function renderCurrency(d) {
    const el = $("#tab-currency");
    const rates = d.rates || {};
    const date = d.updated != null && !isNaN(new Date(d.updated))
      ? new Date(d.updated).toLocaleString(lang === "fa" ? "fa-IR" : "en-US")
      : "—";
    const html = `
      <div class="hero-card">
        <div class="hero-label">${T("currency_updated")}</div>
        <div class="hero-value">${date}</div>
      </div>
      <div class="section-title">${T("currency_rates")}</div>
      <div class="currency-grid">
        ${Object.entries(rates).map(([code, rate]) => `
          <div class="currency-card">
            <div class="currency-code">${esc(code)}</div>
            <div class="currency-rate">${fmtNum(rate, 4)}</div>
            <div class="currency-desc">${esc(d.names?.[code] || code)}</div>
          </div>
        `).join("")}
      </div>`;
    el.innerHTML = html;
  }

  async function loadCurrency(force) {
    const el = $("#tab-currency");
    try {
      renderCurrency(await request("/api/currency"));
    } catch (e) {
      const msg = e.message === "unauthorized" ? T("err_unauthorized") : T("err");
      el.innerHTML = emptyState("💱", msg, "");
    }
  }

  /* ── shared ────────────────────────────────────────────────────── */
  function emptyState(ic, title, sub) {
    return `<div class="empty"><span class="empty-ic">${ic}</span><div class="empty-title">${esc(title)}</div>${sub ? `<div class="empty-sub">${esc(sub)}</div>` : ""}</div>`;
  }

  /* ── boot ──────────────────────────────────────────────────────── */
  function applyTheme() {
    if (!tg || !tg.themeParams) return;
    const p = tg.themeParams;
    const set = (v, def) => (v ? String(v) : def);
    document.documentElement.style.setProperty("--bg", set(p.bg_color, "#0d1117"));
    document.documentElement.style.setProperty("--surface", set(p.secondary_bg_color, "#161b22"));
    document.documentElement.style.setProperty("--text", set(p.text_color, "#e6edf3"));
    document.documentElement.style.setProperty("--muted", set(p.hint_color, "#8b949e"));
    document.documentElement.style.setProperty("--accent", set(p.button_color, "#3f9ef0"));
    const card = p.secondary_bg_color ? p.secondary_bg_color : "#1c2129";
    document.documentElement.style.setProperty("--card", card);
    document.documentElement.style.setProperty("--card-2", set(p.secondary_bg_color, "#21262e"));
    // The hero card keeps its own fixed dark gradient, so it needs light text
    // even when the Telegram theme (and thus --text) is light.
    if (tg.colorScheme === "light") {
      document.documentElement.style.setProperty("--hero-text", "#e6edf3");
    } else {
      document.documentElement.style.removeProperty("--hero-text");
    }
  }

  setLang(lang);
  applyTheme();
  tg && tg.onEvent && tg.onEvent("themeChanged", applyTheme);
  switchTab("prices");
})();
