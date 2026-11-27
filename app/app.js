// PriceHound app: renders the deals, search and filters, and the hash routes
// (#/ home, #/deal/<id> detail, #/category/<slug>). No network requests:
// everything shown comes from data.js in this folder.
(function () {
  "use strict";

  var DEALS = window.PRICEHOUND_DEALS || [];
  var META = window.PRICEHOUND_META || {};
  var V = window.DealVerdict;

  var CATEGORIES = ["Audio", "Laptops", "TVs", "Home & Kitchen", "Gaming", "Smart Home"];
  var STORES = ["Amazon", "Best Buy", "Walmart", "GameStop"];

  var state = { q: "", category: "All", store: "All", minOff: 0, bargainsOnly: false, sort: "best" };

  function $(sel) { return document.querySelector(sel); }
  function money(n) {
    return "$" + n.toFixed(2).replace(/\.00$/, "");
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  function verdictBadge(deal) {
    var v = V.verdictFor(deal);
    var cls = v.rank >= 4 ? "v4" : v.rank === 3 ? "v3" : v.rank === 2 ? "v2" : "v1";
    var low = v.low ? ' <span class="low">All-time low</span>' : "";
    return '<span class="verdict ' + cls + '">' + esc(v.label) + "</span>" + low;
  }

  function dealCard(deal) {
    var v = V.verdictFor(deal);
    return '<article class="card" data-id="' + esc(deal.id) + '">' +
      '<div class="card-top"><span class="cat">' + esc(deal.category) + '</span>' +
      '<span class="store">' + esc(deal.store) + "</span></div>" +
      '<h3><a href="#/deal/' + esc(deal.id) + '">' + esc(deal.name) + "</a></h3>" +
      '<div class="prices"><span class="sale">' + money(deal.sale) + "</span>" +
      '<span class="usual">' + money(deal.usual) + "</span>" +
      '<span class="off">−' + v.pct + '%</span></div>' +
      '<p class="save">You save ' + money(v.saved) + "</p>" +
      '<div class="verdict-row">' + verdictBadge(deal) + "</div>" +
      '<p class="why">' + esc(deal.why) + "</p>" +
      '<p class="checked">Checked ' + esc(META.checkedLabel) + " · Source: " + esc(deal.source) + "</p>" +
      '<a class="cta" href="' + esc(deal.url) + '" target="_blank" rel="noopener">View at ' + esc(deal.store) + " →</a>" +
      "</article>";
  }

  function filtered() {
    var list = DEALS.filter(function (d) {
      if (state.category !== "All" && d.category !== state.category) return false;
      if (state.store !== "All" && d.store !== state.store) return false;
      var v = V.verdictFor(d);
      if (v.pct < state.minOff) return false;
      if (state.bargainsOnly && v.rank < 4) return false;
      if (state.q) {
        var hay = (d.name + " " + d.category + " " + d.store).toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    if (state.sort === "best") list.sort(V.compareDeals);
    else if (state.sort === "discount") list.sort(function (a, b) { return V.pctOff(b) - V.pctOff(a); });
    else if (state.sort === "saving") list.sort(function (a, b) { return V.saving(b) - V.saving(a); });
    else if (state.sort === "price") list.sort(function (a, b) { return a.sale - b.sale; });
    return list;
  }

  function statsLine(list) {
    var total = DEALS.length;
    var shown = list.length;
    var avg = 0, saved = 0;
    DEALS.forEach(function (d) { avg += V.pctOff(d); saved += V.saving(d); });
    avg = Math.round(avg / total);
    var bargains = DEALS.filter(function (d) { return V.verdictFor(d).rank >= 4; }).length;
    return "<strong>" + shown + " of " + total + " deals</strong> · " + bargains +
      " true bargains · average discount " + avg + "% · total savings $" +
      saved.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function renderHome() {
    var list = filtered();
    var grid = $("#grid");
    var empty = "";
    if (!list.length) {
      empty = '<p class="empty">No deals match those filters. <a href="#/">Clear the filters</a> to see all ' + DEALS.length + " deals.</p>";
    }
    grid.innerHTML = list.map(dealCard).join("") + empty;
    $("#stats").innerHTML = statsLine(list);
    $("#count").textContent = list.length + " deals";
    document.title = "PriceHound — Real Black Friday Deal Finder";
  }

  function renderDeal(id) {
    var deal = null;
    DEALS.forEach(function (d) { if (d.id === id) deal = d; });
    var main = $("#view");
    if (!deal) {
      main.innerHTML = '<p class="empty">That deal is not in this finder. <a href="#/">Back to all deals</a>.</p>';
      return;
    }
    var v = V.verdictFor(deal);
    var sameCat = DEALS.filter(function (d) { return d.category === deal.category && d.id !== deal.id; })
      .sort(V.compareDeals).slice(0, 3);
    main.innerHTML =
      '<p class="back"><a href="#/">← All deals</a></p>' +
      '<article class="detail">' +
      '<div class="card-top"><span class="cat">' + esc(deal.category) + '</span>' +
      '<span class="store">' + esc(deal.store) + "</span></div>" +
      "<h2>" + esc(deal.name) + "</h2>" +
      '<div class="prices big"><span class="sale">' + money(deal.sale) + "</span>" +
      '<span class="usual">' + money(deal.usual) + "</span>" +
      '<span class="off">−' + v.pct + '%</span></div>' +
      "<p class=\"save\">You save " + money(v.saved) + " off the usual price.</p>" +
      '<div class="verdict-row">' + verdictBadge(deal) + "</div>" +
      '<p class="evidence"><strong>Why this verdict:</strong> ' + esc(v.evidence) + ". " + esc(deal.why) + "</p>" +
      '<p class="checked">Price checked ' + esc(META.checkedLabel) +
      " · Source: <a href=\"" + esc(deal.sourceUrl) + '" target="_blank" rel="noopener">' + esc(deal.source) + "</a></p>" +
      '<a class="cta big" href="' + esc(deal.url) + '" target="_blank" rel="noopener">View at ' + esc(deal.store) + " →</a>" +
      '<p class="fine">The store link opens the store\u2019s own search for this product. ' + esc(META.note) + "</p>" +
      "</article>" +
      (sameCat.length ? '<h3 class="more">More in ' + esc(deal.category) + "</h3>" +
        '<div class="grid">' + sameCat.map(dealCard).join("") + "</div>" : "");
    document.title = deal.name + " — PriceHound";
  }

  function renderCategory(catSlug) {
    var cat = null;
    CATEGORIES.forEach(function (c) { if (slug(c) === catSlug) cat = c; });
    if (!cat) { renderHome(); return; }
    state.category = cat;
    syncControls();
    renderHome();
    var h = $("#view h2");
    if (h) h.textContent = cat + " deals";
  }

  function syncControls() {
    var q = $("#q"); if (q) q.value = state.q;
    var c = $("#f-cat"); if (c) c.value = state.category;
    var s = $("#f-store"); if (s) s.value = state.store;
    var d = $("#f-off"); if (d) d.value = String(state.minOff);
    var b = $("#f-bargain"); if (b) b.checked = state.bargainsOnly;
    var o = $("#f-sort"); if (o) o.value = state.sort;
  }

  function route() {
    var hash = location.hash || "#/";
    var parts = hash.replace(/^#\//, "").split("/");
    if (parts[0] === "deal" && parts[1]) { renderDeal(parts[1]); return; }
    if (parts[0] === "category" && parts[1]) {
      $("#view").innerHTML = homeHtml();
      bindControls();
      renderCategory(parts[1]);
      return;
    }
    $("#view").innerHTML = homeHtml();
    bindControls();
    renderHome();
  }

  function homeHtml() {
    return '<h2>Today\u2019s checked deals</h2>' +
      '<p class="lede">Every price below was checked on Black Friday itself, Nov 27, 2026, in a deals source that names the store — never guessed, never last year\u2019s price. The verdict badge says whether it is really a deal.</p>' +
      '<p id="stats" class="stats"></p>' +
      '<div class="controls">' +
      '<input id="q" type="search" placeholder="Search deals, brands, stores…" aria-label="Search deals">' +
      '<select id="f-cat" aria-label="Category"><option>All</option>' +
      CATEGORIES.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + "</select>" +
      '<select id="f-store" aria-label="Store"><option>All</option>' +
      STORES.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("") + "</select>" +
      '<select id="f-off" aria-label="Minimum discount">' +
      '<option value="0">Any discount</option><option value="15">15% off or more</option>' +
      '<option value="30">30% off or more</option><option value="45">45% off or more</option></select>' +
      '<select id="f-sort" aria-label="Sort"><option value="best">Best verdict first</option>' +
      '<option value="discount">Biggest % off</option><option value="saving">Biggest $ saving</option>' +
      '<option value="price">Lowest price</option></select>' +
      '<label class="bargain"><input id="f-bargain" type="checkbox"> True bargains only</label>' +
      "</div>" +
      '<div class="chips">' + CATEGORIES.map(function (c) {
        return '<a class="chip" href="#/category/' + slug(c) + '">' + esc(c) + "</a>";
      }).join("") + "</div>" +
      '<p id="count" class="count"></p>' +
      '<div id="grid" class="grid"></div>';
  }

  function bindControls() {
    var q = $("#q");
    if (q) q.addEventListener("input", function () { state.q = q.value; renderHome(); });
    var c = $("#f-cat");
    if (c) c.addEventListener("change", function () { state.category = c.value; renderHome(); });
    var s = $("#f-store");
    if (s) s.addEventListener("change", function () { state.store = s.value; renderHome(); });
    var d = $("#f-off");
    if (d) d.addEventListener("change", function () { state.minOff = parseInt(d.value, 10) || 0; renderHome(); });
    var b = $("#f-bargain");
    if (b) b.addEventListener("change", function () { state.bargainsOnly = b.checked; renderHome(); });
    var o = $("#f-sort");
    if (o) o.addEventListener("change", function () { state.sort = o.value; renderHome(); });
    syncControls();
  }

  window.addEventListener("hashchange", route);
  document.addEventListener("DOMContentLoaded", route);
  if (document.readyState !== "loading") route();
})();
