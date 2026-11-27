// Deal verdicts: the "is it really a deal?" signal. Every verdict is computed
// from the deal's own two prices plus the all-time-low flag the source gave
// it — no verdict is hand-written per deal, so the signal cannot be gamed by
// editing a label. Discount bands:
//
//   >= 45% off            -> True bargain
//   30–44% off            -> Solid deal
//   15–29% off            -> Decent deal
//   under 15% off         -> Routine sale
//
// An all-time low lifts a deal one band, because a record price beats a big
// percentage off an inflated list. A deal under 15% that is not a record low
// stays a routine sale, however red its sticker is.
(function () {
  "use strict";

  var BANDS = [
    { min: 45, label: "True bargain", rank: 4 },
    { min: 30, label: "Solid deal", rank: 3 },
    { min: 15, label: "Decent deal", rank: 2 },
    { min: 0, label: "Routine sale", rank: 1 },
  ];

  function pctOff(deal) {
    if (!deal.usual || deal.usual <= 0) return 0;
    return Math.round((1 - deal.sale / deal.usual) * 100);
  }

  function saving(deal) {
    return Math.max(0, Math.round((deal.usual - deal.sale) * 100) / 100);
  }

  function bandFor(pct) {
    for (var i = 0; i < BANDS.length; i++) {
      if (pct >= BANDS[i].min) return BANDS[i];
    }
    return BANDS[BANDS.length - 1];
  }

  // The verdict for one deal: label, rank (1-4), whether it is a record low,
  // and a one-line evidence sentence built from the numbers.
  function verdictFor(deal) {
    var pct = pctOff(deal);
    var band = bandFor(pct);
    var rank = band.rank;
    if (deal.low && rank < 4) rank += 1;
    var label = BANDS.filter(function (b) { return b.rank === rank; })[0].label;
    var evidence = pct + "% off list ($" + saving(deal).toFixed(2) + " saved)";
    if (deal.low) evidence += " · all-time low";
    if (pct < 15 && !deal.low) {
      evidence += " · small cut, check it against the usual street price";
    }
    return { pct: pct, saved: saving(deal), label: label, rank: rank, low: !!deal.low, evidence: evidence };
  }

  // Sort key: true bargains first, then biggest percentage, then biggest saving.
  function compareDeals(a, b) {
    var va = verdictFor(a), vb = verdictFor(b);
    if (vb.rank !== va.rank) return vb.rank - va.rank;
    if (vb.pct !== va.pct) return vb.pct - va.pct;
    return vb.saved - va.saved;
  }

  window.DealVerdict = { pctOff: pctOff, saving: saving, verdictFor: verdictFor, compareDeals: compareDeals };
})();
