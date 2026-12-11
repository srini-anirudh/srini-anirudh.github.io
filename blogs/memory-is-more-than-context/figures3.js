/* Figures 11-15 for "Memory Is More Than Context", then boot. Requires figures.js. */
(function () {
  "use strict";
  var MF = window.__MemFig;
  if (!MF) { if (window.console) console.error("figures3.js loaded before figures.js"); return; }
  var C = MF.C, T = MF.T, R = MF.R, L = MF.L, P = MF.P, Ci = MF.Ci, AL = MF.AL, AP = MF.AP, tw = MF.tw,
    lab = MF.lab, clamp = MF.clamp, fmt = MF.fmt, n1 = MF.n1, reg = MF.reg;

  /* =====================================================================
     FIG 11 - retrieval scoring lab
     ===================================================================== */
  (function () {
    var MEM = [
      { n: "project-x deploys via GitHub Actions", sem: 0.92, rec: 0.95, imp: 0.90, tag: "" },
      { n: "project-x deploys via Jenkins (2025)", sem: 0.91, rec: 0.10, imp: 0.80, tag: "stale" },
      { n: "workflow file: .github/deploy-staging.yml", sem: 0.88, rec: 0.90, imp: 0.85, tag: "" },
      { n: "deployments go through GitHub Actions", sem: 0.90, rec: 0.93, imp: 0.86, tag: "near-duplicate of #1" },
      { n: "staging requires OAuth scope read:user", sem: 0.62, rec: 0.88, imp: 0.96, tag: "" },
      { n: "production deploys need a second approval", sem: 0.58, rec: 0.66, imp: 0.55, tag: "" },
      { n: "project-y deploys via Cloud Build", sem: 0.55, rec: 0.80, imp: 0.30, tag: "wrong entity" },
      { n: "the user prefers long-form writing", sem: 0.05, rec: 0.70, imp: 0.40, tag: "" }
    ];
    var TH = 0.6;
    function ranked(r, i) {
      var a = r.state.a, b = i >= 3 ? r.state.b : 0, g = i >= 4 ? r.state.g : 0;
      var tot = Math.max(a + b + g, 1e-4);
      var arr = MEM.map(function (m, k) { return { k: k, s: (a * m.sem + b * m.rec + g * m.imp) / tot, pen: 0 }; });
      arr.sort(function (x, y) { return y.s - x.s; });
      if (i >= 6) {
        var p0 = -1, p3 = -1;
        arr.forEach(function (e, q) { if (e.k === 0) p0 = q; if (e.k === 3) p3 = q; });
        var later = p0 < p3 ? arr[p3] : arr[p0];
        later.pen = 0.45 * 0.96; later.s -= later.pen;
        arr.sort(function (x, y) { return y.s - x.s; });
      }
      return arr;
    }
    reg("fig-ranking", {
      size: function (N) { return N ? [360, 560] : [960, 470]; },
      lab: function (r, box) {
        r.state.a = 0.6; r.state.b = 0.25; r.state.g = 0.3;
        function f2(v) { return (v / 100).toFixed(2); }
        MF.slider(box, { id: "rank-alpha", label: "α, semantic relevance", min: 0, max: 100, step: 5, value: 60, fmt: f2 }, function (v) { r.state.a = v / 100; r.lastOut = null; r.render(); });
        MF.slider(box, { id: "rank-beta", label: "β, recency", min: 0, max: 100, step: 5, value: 25, fmt: f2 }, function (v) { r.state.b = v / 100; r.lastOut = null; r.render(); });
        MF.slider(box, { id: "rank-gamma", label: "γ, importance", min: 0, max: 100, step: 5, value: 30, fmt: f2 }, function (v) { r.state.g = v / 100; r.lastOut = null; r.render(); });
      },
      stages: [
        { t: "The pool and the query", c: "Eight memories with three observable features each. The query is “how do we deploy project-x to staging?”" },
        { t: "Semantic similarity alone", c: "Rank by similarity alone and the answer is nearly right, but a stale fact from 2025 ranks near the top because it is about exactly the same topic (similarity 0.91)." },
        { t: "Why that happens", c: "Similarity measures aboutness, not truth or currency. Two assertions in the same slot with different objects are near neighbours by construction." },
        { t: "Add recency", c: "A decayed time signal pushes the 2025 record down without needing to know it is wrong. Cheap, and it fixes the most common failure." },
        { t: "Add importance", c: "A stored significance score lifts the scope requirement: only moderately on-topic, but it breaks the deploy if you miss it." },
        { t: "It is a log-odds", c: "The weighted sum is not an arbitrary hack. If the features are independent given usefulness, it is the naive-Bayes posterior log-odds, and the weights are per-feature calibration constants." },
        { t: "Penalise redundancy", c: "Two records saying the same thing use two of your k slots for one fact’s worth of information. A marginal-relevance penalty drops the second." },
        { t: "Threshold, not top-k", c: "Because the score is a log-odds it can be thresholded. Always returning k means returning irrelevant records when nothing relevant exists, and abstention becomes impossible." }
      ],
      frame: function (i, N, r) {
        var s = "", arr = ranked(r, i), x0 = N ? 10 : 20;
        var feats = i >= 4 ? "α·sem + β·rec + γ·imp" : i >= 3 ? "α·sem + β·rec" : "α·sem only";
        s += lab(x0, 20, "score = " + feats + (i >= 6 ? " − redundancy" : ""));
        var rh = N ? 52 : 44, y0 = 34;
        var bx = N ? x0 : 480, bw = N ? 250 : 380;
        arr.forEach(function (e, q) {
          var m = MEM[e.k], y = y0 + q * rh;
          var below = i >= 7 && e.s < TH, stale = e.k === 1 && (i === 1 || i === 2), dup = e.pen > 0;
          var col = below ? C.faint : stale ? C.rose : dup ? C.amber : C.sky;
          s += T(x0, y + 17, (q + 1) + ".", { size: 13, mono: true, fill: C.faint });
          s += T(x0 + 26, y + 17, m.n, { size: N ? 12.5 : 14, fill: below ? C.faint : C.txt, weight: q === 0 && !below ? 600 : 400 });
          var tag = stale ? "stale, still ranks high" : dup ? "penalised: duplicate of #1" : below ? "below threshold, not returned" : m.tag;
          if (!N && tag) s += T(x0 + 26, y + 35, tag, { size: 12.5, fill: stale || below ? (below ? C.faint : C.rose) : dup ? C.amber : C.faint });
          var yb = N ? y + 26 : y + 6;
          s += R(N ? x0 + 26 : bx, yb, N ? bw : bw, 14, { fill: C.track, rx: 2 });
          s += R(N ? x0 + 26 : bx, yb, (N ? bw : bw) * clamp(e.s, 0, 1), 14, { fill: col, fo: 0.75, rx: 2 });
          s += T(N ? x0 + 26 + bw + 8 : bx + bw + 14, yb + 12, e.s.toFixed(2), { size: 12.5, mono: true, fill: C.dim });
          if (N && tag && (stale || dup || below)) s += T(x0 + 26, yb + 30, "", {});
        });
        var py = y0 + 8 * rh + (N ? 6 : 8);
        if (i >= 7) {
          var tx = (N ? x0 + 26 : bx) + (N ? bw : bw) * TH;
          s += L(tx, y0 - 4, tx, py - 6, { stroke: C.amber, dash: "4 3", sw: 1.4 });
          s += T(tx + 4, py + 14, "threshold (illustrative)", { size: 12.5, fill: C.amber });
        } else if (i === 5) {
          s += T(x0, py + 16, N ? "log odds = log prior + Σ log LR(fⱼ)" : "log P(useful | f) / P(not useful | f) = log prior + Σⱼ log likelihood ratio(fⱼ)", { size: N ? 12.5 : 14, mono: true, fill: C.violet });
        } else if (i === 0) {
          s += T(x0, py + 16, "query: how do we deploy project-x to staging?", { size: N ? 13 : 14, fill: C.dim });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 12 - the memory hierarchy and paging
     ===================================================================== */
  (function () {
    var TI = [
      { n: "Current context", sub: "instructions, tools, plan, turns, retrieved memories", size: "32k tokens", acc: "prefill", an: "registers + L1", col: C.sky },
      { n: "Session state", sub: "rolling summary, scratchpad, open questions", size: "about 10⁴ tokens", acc: "string concat", an: "RAM", col: C.teal },
      { n: "Long-term store", sub: "facts, episodes, skills, entity graph", size: "10⁶ to 10⁹ tokens", acc: "retrieval call", an: "SSD", col: C.mint },
      { n: "Archive", sub: "raw transcripts, logs, artifacts", size: "unbounded", acc: "explicit search", an: "cold storage", col: C.violet }
    ];
    var OCC = [0.35, 0.68, 0.93, 0.86, 0.52, 0.52, 0.52, 0.64, 0.64, 0.64];
    var MOVE = [null, null, null, [0, 2, "write out"], [0, 1, "evict as summary"], [1, 2, "consolidate"], [1, 3, "archive raw"], [2, 0, "page back in"], null, null];
    reg("fig-hierarchy", {
      size: function (N) { return N ? [360, 600] : [960, 420]; },
      stages: [
        { t: "Four tiers", c: "Small and expensive at the top, large and cheap at the bottom. The same shape as a CPU memory hierarchy, for the same reason." },
        { t: "The context fills", c: "Steps accumulate: tool output, turns, retrieved memories. Nothing has been thrown away yet, and the window is finite." },
        { t: "Memory pressure", c: "At some occupancy the system raises an alert. MemGPT does this literally: a system message tells the model the window is filling, so it can act before truncation does it blindly." },
        { t: "Write out", c: "The model calls a memory function to save what it wants to keep. The model manages its own memory through tool calls rather than being managed." },
        { t: "Evict to session state", c: "Older turns leave the window and land in the session tier as a summary. They are not gone; they are one hop away." },
        { t: "Consolidate downward", c: "Session material that proves durable is promoted into long-term storage as facts, episodes and skills with provenance." },
        { t: "Raw material to the archive", c: "The unprocessed transcript falls to cold storage. Cheap, and the only tier from which you can re-derive everything above when extraction improves." },
        { t: "Page back in", c: "A new query needs something evicted twenty steps ago. Retrieval pulls it up through the tiers into the window: the illusion of a much larger context." },
        { t: "The cost ladder", c: "Each hop down is cheaper to hold and more expensive to reach. That asymmetry is what makes placement a real decision." },
        { t: "Eviction is the policy", c: "As in a cache, the intelligence is not in the storage. It is in choosing what to page out, which is choosing what the agent will find hard to think about next." }
      ],
      frame: function (i, N) {
        var s = "", mv = MOVE[i];
        var bx = N ? 40 : 200, bw = N ? 310 : 520, th = N ? 112 : 80, gap = N ? 20 : 18, y0 = N ? 12 : 20;
        function ty(k) { return y0 + k * (th + gap); }
        TI.forEach(function (t, k) {
          var y = ty(k), hi = mv && (mv[0] === k || mv[1] === k);
          s += R(bx, y, bw, th, { fill: C.card, stroke: hi ? t.col : C.line, sw: hi ? 1.8 : 1 });
          s += R(bx, y, 6, th, { fill: t.col, rx: 2 });
          s += T(bx + 18, y + 24, t.n, { size: 15.5, weight: 600, fill: t.col });
          if (N) {
            s += tw(bx + 18, y + 46, t.sub, bw - 30, 17, { size: 12.5, fill: C.dim });
            s += T(bx + 18, y + 86, t.size + " · " + t.acc, { size: 12.5, fill: C.txt });
            s += T(bx + 18, y + 103, "like " + t.an, { size: 12.5, fill: C.faint });
          } else {
            s += T(bx + 18, y + 48, t.sub, { size: 13.5, fill: C.dim });
            s += T(bx + 18, y + 68, t.size + " · " + t.acc, { size: 13, fill: C.faint });
            s += T(bx + bw + 20, y + 30, "analogue", { size: 12.5, fill: C.faint });
            s += T(bx + bw + 20, y + 52, t.an, { size: 15 });
          }
          if (k === 0) {
            var occ = OCC[i], mx = N ? bx + 150 : bx + 300, mw = N ? 145 : 200, my = N ? y + 12 : y + 14;
            s += R(mx, my, mw, 14, { fill: C.track, rx: 2 });
            s += R(mx, my, mw * occ, 14, { fill: occ > 0.9 ? C.rose : C.sky, fo: 0.75, rx: 2 });
            if (!N) s += T(mx + mw, my + 34, Math.round(occ * 100) + "% full", { size: 12.5, anchor: "end", fill: occ > 0.9 ? C.rose : C.faint });
          }
        });
        if (i === 2) s += T(N ? bx + bw - 10 : bx + 300, N ? ty(0) + 46 : ty(0) - 2 + 0, "", {});
        if (i === 2) {
          if (!N) s += T(bx + bw - 14, ty(0) + 68, "memory pressure alert", { size: 13.5, anchor: "end", fill: C.rose, weight: 600 });
        }
        // movement arrow on the left
        if (mv) {
          var down = mv[1] > mv[0], ax = N ? 22 : 170;
          var y1 = down ? ty(mv[0]) + th * 0.65 : ty(mv[0]) + th * 0.35, y2 = down ? ty(mv[1]) + th * 0.35 : ty(mv[1]) + th * 0.65;
          s += AP([[bx - 2, y1], [ax, y1], [ax, y2], [bx - 6, y2]], C.amber, { sw: 1.8 });
          if (!N) s += T(ax - 10, (y1 + y2) / 2 + 5, mv[2], { size: 14, anchor: "end", fill: C.amber, weight: 600 });
        }
        if (N) {
          var ly = ty(4) - 2;
          var note = mv ? "arrow: " + mv[2] : i === 8 ? "down: cheaper to hold, dearer to reach" : i === 9 ? "the policy is what you page out" : i === 2 ? "memory pressure: window nearly full" : i === 1 ? "steps accumulate in the window" : "smallest and dearest at the top";
          s += T(bx, ly + 4, note, { size: 13.5, fill: C.amber });
        }
        if (i === 8 && !N) {
          s += AL(40, ty(0) + 10, 40, ty(3) + th - 10, C.mint, { sw: 1.6 });
          s += T(52, ty(0) + 24, "cheaper", { size: 13, fill: C.mint });
          s += T(52, ty(0) + 42, "to hold", { size: 13, fill: C.mint });
          s += AL(130, ty(0) + 10, 130, ty(3) + th - 10, C.rose, { sw: 1.6 });
          s += T(124, ty(3) + 30, "dearer", { size: 13, anchor: "end", fill: C.rose });
          s += T(124, ty(3) + 48, "to reach", { size: 13, anchor: "end", fill: C.rose });
        }
        if (i === 9 && !N) {
          s += tw(20, ty(1) + 20, "what to page out decides what the agent will find hard to think about", 150, 19, { size: 14, fill: C.amber });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 13 - the poisoning fixed point (lab)
     ===================================================================== */
  (function () {
    function eStar(rho, phi, eps) {
      var k = rho - 1, c = (1 - phi) * eps;
      if (Math.abs(k) < 1e-6) return eps;
      var Bq = 1 - phi * rho - c * k, disc = Math.max(0, Bq * Bq + 4 * k * c);
      var e = (-Bq + Math.sqrt(disc)) / (2 * k);
      if (!isFinite(e) || e < 0 || e > 1) { var e2 = (-Bq - Math.sqrt(disc)) / (2 * k); e = isFinite(e2) && e2 >= 0 && e2 <= 1 ? e2 : clamp(e, 0, 1); }
      return clamp(e, 0, 1);
    }
    var LO = Math.log(0.06), HI = Math.log(12);
    var EQ = [
      ["φ", "chance the output copies a retrieved record"],
      ["ρ = α / β", "how often the gate keeps wrong vs right"],
      ["w(e) = ρe / (ρe + 1 − e)", "wrong share of the store"],
      ["e = φ·w(e) + (1 − φ)·ε₀", "error at the fixed point"]
    ];
    reg("fig-poison", {
      size: function (N) { return N ? [360, 600] : [960, 400]; },
      lab: function (r, box) {
        r.state.phi = 0.8; r.state.eps = 0.15;
        MF.slider(box, { id: "poison-phi", label: "φ, experience-following", min: 0, max: 100, step: 5, value: 80, fmt: function (v) { return (v / 100).toFixed(2); } }, function (v) { r.state.phi = v / 100; r.lastOut = null; r.render(); });
        MF.slider(box, { id: "poison-eps", label: "ε₀, base error rate", min: 2, max: 45, step: 1, value: 15, fmt: function (v) { return (v / 100).toFixed(2); } }, function (v) { r.state.eps = v / 100; r.lastOut = null; r.render(); });
      },
      stages: [
        { t: "The closed loop", c: "The agent produces outputs, a gate decides which become records, and later inputs retrieve them. Unlike a document corpus, this store is downstream of the agent’s own behaviour." },
        { t: "Experience-following", c: "When a task closely matches a stored record, the output closely matches that record’s output. φ is how strongly that happens: a property of the model, not of your system." },
        { t: "The write gate", c: "The gate keeps correct episodes with probability β and incorrect ones with probability α. Their ratio ρ = α/β is the one number that says how discriminating it is." },
        { t: "What is in the store", c: "At steady state the wrong share of records is w(e) = ρe / (ρe + 1 − e). At ρ = 1 that is just e: the store mirrors the agent exactly." },
        { t: "The fixed point", c: "The agent’s error mixes following memory and reasoning afresh, and memory’s quality depends on the agent’s error. Solving the loop gives a quadratic." },
        { t: "ρ = 1, no gate", c: "Storing everything leaves the error rate where it started, whatever φ is. You pay storage, dilution and retrieval cost for no change in accuracy." },
        { t: "ρ < 1, a real gate", c: "Filter better than chance and the store becomes cleaner than the agent that wrote it, so following it pulls the error below the base rate." },
        { t: "ρ > 1, inverted", c: "A gate that prefers confident but wrong outputs runs the same machinery in reverse. Nothing about retrieval changed." },
        { t: "φ is a gain term", c: "Experience-following is neither virtue nor vice. It multiplies your write policy in whichever direction that policy points, which is why selective addition beats any retrieval improvement." }
      ],
      frame: function (i, N, r) {
        var phi = r.state.phi, eps = r.state.eps, s = "";
        var g = N ? [50, 290, 290, 220] : [480, 40, 440, 280];
        function X(rho) { return g[0] + (Math.log(rho) - LO) / (HI - LO) * g[2]; }
        function Y(e) { return g[1] + g[3] - clamp(e, 0, 1) * g[3]; }
        // left / top panel
        var px = N ? 10 : 20, py = N ? 16 : 30;
        if (i === 0) {
          s += lab(px, py, "the loop");
          var steps = ["agent output", "write gate keeps some", "store", "retrieved for a similar task", "next output follows it"];
          steps.forEach(function (st, k) {
            var y = py + 22 + k * (N ? 40 : 54);
            s += R(px, y, N ? 250 : 300, N ? 30 : 36, { fill: C.card, stroke: C.line });
            s += T(px + 12, y + (N ? 20 : 23), st, { size: 14 });
            if (k < 4) s += AL(px + 30, y + (N ? 30 : 36) + 1, px + 30, y + (N ? 40 : 54) - 1, C.faint, { sw: 1.2, hs: 5 });
          });
          s += AP([[px + (N ? 250 : 300) + 2, py + 22 + 4 * (N ? 40 : 54) + 15], [px + (N ? 290 : 350), py + 22 + 4 * (N ? 40 : 54) + 15], [px + (N ? 290 : 350), py + 37], [px + (N ? 252 : 302), py + 37]], C.amber, { sw: 1.6 });
        } else {
          s += lab(px, py, "the model of the mechanism");
          EQ.forEach(function (eq, k) {
            var y = py + 34 + k * (N ? 50 : 62), on = (i >= 1 && i <= 4 && k === i - 1) || (i >= 5 && k === 3);
            s += T(px, y, eq[0], { size: N ? 14 : 16, mono: true, fill: on ? C.txt : C.faint, weight: on ? 600 : 400 });
            s += T(px, y + (N ? 20 : 24), eq[1], { size: 13, fill: on ? C.dim : C.faint });
          });
        }
        // chart
        s += L(g[0], g[1], g[0], g[1] + g[3], { stroke: C.faint }) + L(g[0], g[1] + g[3], g[0] + g[2], g[1] + g[3], { stroke: C.faint });
        s += T(g[0], g[1] - 12, "error at the fixed point, e*", { size: 13, fill: C.dim });
        s += T(g[0] - 8, g[1] + 5, "1", { size: 12, anchor: "end", fill: C.faint });
        s += T(g[0] - 8, g[1] + g[3], "0", { size: 12, anchor: "end", fill: C.faint });
        [0.1, 1, 10].forEach(function (v) {
          s += L(X(v), g[1] + g[3], X(v), g[1] + g[3] + 5, { stroke: C.faint });
          s += T(X(v), g[1] + g[3] + 20, String(v), { size: 12, anchor: "middle", fill: C.faint });
        });
        s += T(g[0] + g[2], g[1] + g[3] + 38, "gate leakage ρ (log scale)", { size: 12.5, anchor: "end", fill: C.dim });
        s += L(g[0], Y(eps), g[0] + g[2], Y(eps), { stroke: C.faint, dash: "3 4", sw: 1 });
        s += T(g[0] + 6, Y(eps) - 6, "ε₀ = " + eps.toFixed(2), { size: 12.5, fill: C.faint });
        if (i === 6) s += R(g[0], g[1], X(1) - g[0], g[3], { fill: C.mint, fo: 0.08, rx: 0 });
        if (i === 7) s += R(X(1), g[1], g[0] + g[2] - X(1), g[3], { fill: C.rose, fo: 0.08, rx: 0 });
        function curve(ph, col, o) {
          var d = "";
          for (var q = 0; q <= 90; q++) { var rho = Math.exp(LO + (HI - LO) * q / 90); d += (q ? " L" : "M") + n1(X(rho)) + " " + n1(Y(eStar(rho, ph, eps))); }
          return P(d, { stroke: col, sw: (o && o.sw) || 2.2, dash: o && o.dash });
        }
        if (i === 8) {
          [0.2, 0.5].forEach(function (ph) { s += curve(ph, C.faint, { sw: 1.4, dash: "4 4" }); });
          s += T(X(10), Y(eStar(10, 0.2, eps)) + 18, "φ = 0.2", { size: 12.5, anchor: "middle", fill: C.faint });
        }
        s += curve(phi, C.sky);
        var pts = i === 5 ? [1] : i === 6 ? [0.25] : i === 7 ? [4] : i >= 4 ? [0.25, 1, 4] : [];
        pts.forEach(function (rho) {
          var e = eStar(rho, phi, eps), x = X(rho), y = Y(e);
          var col = rho < 1 ? C.mint : rho > 1 ? C.rose : C.amber;
          s += Ci(x, y, 6, { fill: col });
          var lx = rho > 1 ? x - 8 : x + 8, anc = rho > 1 ? "end" : null, ly = rho < 1 ? y - 10 : rho > 1 ? y + 20 : y - 12;
          if (pts.length === 1 || rho !== 1) s += T(lx, ly, "ρ = " + rho + ": e* = " + e.toFixed(2), { size: 13, anchor: anc, fill: col, weight: 600 });
        });
        s += T(g[0] + g[2], g[1] + 14, "φ = " + phi.toFixed(2), { size: 13, anchor: "end", fill: C.sky });
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 14 - the ablation ladder
     ===================================================================== */
  (function () {
    var CO = [
      { n: "1  no memory", v: 0.62, col: C.faint, d: "weights plus the current turn: the floor" },
      { n: "2  random memories", v: 0.54, col: C.rose, d: "same tokens and format, irrelevant content" },
      { n: "3  retrieved memories", v: 0.74, col: C.sky, d: "the system you shipped" },
      { n: "4  oracle memories", v: 0.86, col: C.mint, d: "the gold set, same budget and format" },
      { n: "5  full history", v: 0.79, col: C.violet, d: "everything in context, budget permitting" }
    ];
    var GAPS = [["distraction cost", "A₂ − A₁", -8, C.rose], ["delivered lift", "A₃ − A₁", 12, C.sky], ["retrieval headroom", "A₄ − A₃", 12, C.mint], ["compression loss", "A₅ − A₄", -7, C.violet]];
    reg("fig-ablation", {
      size: function (N) { return N ? [360, 560] : [960, 430]; },
      stages: [
        { t: "The naive comparison", c: "With memory, 74%. Without, 62%. Twelve points, and on its own that number localises nothing." },
        { t: "Condition 1, no memory", c: "The floor: whatever the model manages from its weights plus the current turn." },
        { t: "Condition 2, random memories", c: "Same token budget, same delimiters, irrelevant content. It lands below the floor, and the gap is the price of a bad retrieval." },
        { t: "Condition 3, retrieved", c: "Your system: twelve points above the floor and twenty above random, which is the more honest comparison." },
        { t: "Condition 4, oracle", c: "The right memories, picked by hand, in the same format and budget. Anything between this and condition 3 is retrieval headroom." },
        { t: "Condition 5, full history", c: "Everything in context. Here it lands below oracle, which is direct evidence that curation beats capacity. Above it would mean your representation destroys information." },
        { t: "The four gaps", c: "Each gap localises a different team’s work: distraction cost, delivered lift, retrieval headroom and compression loss." },
        { t: "The cheap control", c: "Re-ask the questions your system got right, with memory removed and everything else identical. Whatever it still gets right was never a memory win." }
      ],
      frame: function (i, N) {
        var s = "", x0 = N ? 10 : 20;
        var vis = i === 0 ? [0, 2] : i <= 5 ? [0, 1, 2, 3, 4].slice(0, i) : [0, 1, 2, 3, 4];
        if (i === 0) vis = [0, 2];
        var bx = N ? x0 : 330, bw = N ? 280 : 520, rh = N ? 66 : 54, y0 = N ? 30 : 40;
        s += lab(x0, 20, "task accuracy (illustrative)");
        CO.forEach(function (c, k) {
          var y = y0 + k * rh, on = vis.indexOf(k) >= 0, cur = i >= 1 && i <= 5 && k === i - 1;
          s += T(x0, y + 16, c.n, { size: 14.5, weight: cur ? 600 : 400, fill: on ? C.txt : C.faint });
          if (!N) s += T(x0, y + 35, c.d, { size: 12.5, fill: C.faint });
          var yb = N ? y + 26 : y + 4;
          s += R(bx, yb, bw, 18, { fill: C.track, rx: 2 });
          if (on) {
            s += R(bx, yb, bw * c.v, 18, { fill: c.col, fo: cur ? 0.9 : 0.6, rx: 2 });
            s += T(bx + bw + 8, yb + 14, Math.round(c.v * 100) + "%", { size: 13.5, mono: true, fill: C.dim });
          }
          if (N) s += T(x0, yb + 36, c.d, { size: 12, fill: C.faint });
        });
        var py = y0 + 5 * rh + (N ? 18 : 10), pw = N ? 340 : 920;
        if (i === 6) {
          GAPS.forEach(function (g, k) {
            var x = N ? x0 : x0 + k * 232, y = N ? py + Math.floor(k / 2) * 60 : py, gx = N ? x0 + (k % 2) * 172 : x;
            s += R(gx, y, N ? 166 : 220, N ? 54 : 74, { fill: C.card, stroke: g[3], sw: 1.4 });
            s += T(gx + 12, y + 22, g[0], { size: 13.5, fill: C.dim });
            s += T(gx + 12, y + (N ? 44 : 54), (g[2] > 0 ? "+" : "−") + Math.abs(g[2]) + " pts", { size: N ? 16 : 19, weight: 600, fill: g[3] });
            if (!N) s += T(gx + 208, y + 54, g[1], { size: 13, mono: true, anchor: "end", fill: C.faint });
          });
        } else if (i === 7) {
          s += R(x0, py, pw, N ? 110 : 70, { fill: C.card, stroke: C.amber, sw: 1.4 });
          s += tw(x0 + 14, py + 26, "control: same questions, memory removed. Still right means it was never a memory win.", pw - 28, 20, { size: 14 });
        } else if (i === 0) {
          s += tw(x0, py + 20, "74% with memory and 62% without, but which part of the system earned the 12 points?", pw, 20, { size: 14, fill: C.dim });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 15 - the whole machine
     ===================================================================== */
  (function () {
    var BOX = [
      { id: "env", n: "User and environment", sub: "", col: C.sky },
      { id: "run", n: "Agent runtime", sub: "observations, events", col: C.sky },
      { id: "gate", n: "Memory writer", sub: "salience · novelty · outcome gate · privacy", col: C.amber },
      { id: "ep", n: "Episodic", sub: "(s, a, o, r, t) with outcomes", col: C.amber },
      { id: "sem", n: "Semantic", sub: "facts, provenance, validity", col: C.mint },
      { id: "proc", n: "Procedural", sub: "skills, runbooks, reflections", col: C.violet },
      { id: "cons", n: "Consolidation and management", sub: "merge · supersede · expire · delete", col: C.mint },
      { id: "ret", n: "Retrieval layer", sub: "query construction · semantic · temporal · entity · graph", col: C.violet },
      { id: "rank", n: "Rank and threshold", sub: "multi-signal · dedupe · abstain", col: C.violet },
      { id: "ctx", n: "Context engineer", sub: "select under budget · order · compress · label", col: C.teal },
      { id: "llm", n: "LLM", sub: "decides and acts", col: C.sky }
    ];
    var WG = {
      env: [360, 14, 240, 40], run: [360, 78, 240, 52], gate: [300, 154, 360, 56],
      ep: [60, 236, 260, 60], sem: [350, 236, 260, 60], proc: [640, 236, 260, 60],
      cons: [300, 322, 360, 56], ret: [240, 404, 480, 56], rank: [300, 486, 360, 56], ctx: [240, 568, 480, 56], llm: [760, 568, 180, 56]
    };
    var NG = {
      env: [10, 8, 340, 34], run: [10, 58, 340, 48], gate: [10, 122, 340, 62],
      ep: [10, 200, 108, 38], sem: [126, 200, 108, 38], proc: [242, 200, 108, 38],
      cons: [10, 254, 340, 62], ret: [10, 332, 340, 76], rank: [10, 424, 340, 62], ctx: [10, 502, 340, 62], llm: [10, 580, 340, 48]
    };
    var REVEAL = [["env", "llm"], ["run"], ["gate"], ["ep", "sem", "proc"], ["cons"], ["ret"], ["rank"], ["ctx"], [], [], []];
    var STEPS = ["Keep the raw transcript archive", "Add session compaction, with a test that it still answers", "Extract facts with provenance, timestamps and scope", "Add supersession with validity intervals", "Gate writes on outcome", "Multi-signal retrieval with a calibrated threshold", "Add deletion and expiry", "Add consolidation and reflection", "Add a graph only when a multi-hop query needs it"];
    function shownAt(i) {
      var set = {};
      for (var k = 0; k <= Math.min(i, 7); k++) REVEAL[k].forEach(function (id) { set[id] = 1; });
      return set;
    }
    reg("fig-architecture", {
      size: function (N) { return N ? [360, 640] : [960, 640]; },
      stages: [
        { t: "Start from the loop", c: "Everything below has been argued for one piece at a time. Assembled, the dependencies become obvious, and so does how little of it a vector database covers." },
        { t: "Runtime and observations", c: "The agent runs, and the environment emits far more than is worth keeping. This is where the funnel starts, and it should narrow hard." },
        { t: "The writer", c: "One component with four jobs: judge salience, check novelty, gate on outcome, and refuse anything that must not persist. Outcome gating is the highest-leverage line in the diagram." },
        { t: "Three stores", c: "Separated because they differ in write trigger, lifetime and how they are found again." },
        { t: "Consolidation and management", c: "Episodes become facts, repeated facts become rules, superseded assertions are closed, expired ones dropped. The tier most systems never build." },
        { t: "Retrieval", c: "It begins with query construction, because “can we do it like last time?” is not a query. Then hybrid search across the indexes that suit each part of it." },
        { t: "Rank and threshold", c: "Combine the signals, penalise redundancy, and allow the system to return nothing: the retrieval-side prerequisite for abstention." },
        { t: "Context construction", c: "Select under budget by marginal gain, order for both cache and attention, compress what must be compressed, and label every memory with where it came from." },
        { t: "And only now, the model", c: "The model sees the output of every component above. Its behaviour is bounded by each of those decisions." },
        { t: "The loop closes", c: "The action changes the environment, which produces the next observation, which enters the writer. The store is downstream of behaviour it also causes." },
        { t: "What a vector database covers", c: "Part of one box. Useful, necessary, and nowhere near sufficient: the other decisions remain yours to make." },
        { t: "Build it in this order", c: "Archive, compaction, structured facts, supersession, outcome-gated writes, thresholded retrieval, deletion, then consolidation. The graph comes last, when a query demands it." }
      ],
      frame: function (i, N) {
        var s = "", G = N ? NG : WG;
        if (i === 11) {
          s += lab(N ? 10 : 200, 26, "a defensible order of construction");
          STEPS.forEach(function (st, k) {
            var y = 44 + k * (N ? 64 : 62);
            s += R(N ? 10 : 200, y, N ? 340 : 560, N ? 54 : 50, { fill: C.card, stroke: k === 4 ? C.amber : C.line, sw: k === 4 ? 1.6 : 1 });
            s += T(N ? 24 : 220, y + (N ? 22 : 31), String(k + 1), { size: 16, weight: 600, fill: C.mint });
            s += tw(N ? 48 : 250, y + (N ? 22 : 31), st, N ? 290 : 490, 18, { size: 14 });
          });
          return s;
        }
        var show = shownAt(i);
        function c(id) { var b = G[id]; return [b[0] + b[2] / 2, b[1], b[1] + b[3]]; }
        // flow arrows
        var flows = [["env", "run"], ["run", "gate"], ["gate", "ep"], ["gate", "sem"], ["gate", "proc"], ["ep", "cons"], ["sem", "cons"], ["proc", "cons"], ["cons", "ret"], ["ret", "rank"], ["rank", "ctx"]];
        flows.forEach(function (f) {
          if (!show[f[0]] || !show[f[1]]) return;
          var a = c(f[0]), b = c(f[1]);
          s += AL(a[0], a[2] + 2, b[0], b[1] - 3, C.faint, { sw: 1.3, hs: 6 });
        });
        if (show.ctx && i >= 8) {
          var cx = G.ctx, lx = G.llm;
          if (N) s += AL(180, cx[1] + cx[3] + 2, 180, lx[1] - 3, C.sky, { sw: 1.5, hs: 6 });
          else s += AL(cx[0] + cx[2] + 2, cx[1] + cx[3] / 2, lx[0] - 3, lx[1] + lx[3] / 2, C.sky, { sw: 1.5, hs: 6 });
        }
        if (i >= 9) {
          var e = G.env, l = G.llm;
          if (N) s += AP([[l[0] + l[2] - 20, l[1] + l[3] + 2], [l[0] + l[2] - 20, l[1] + l[3] + 8], [355, l[1] + l[3] + 8], [355, e[1] + e[3] / 2], [e[0] + e[2] + 2, e[1] + e[3] / 2]], C.amber, { sw: 1.6 });
          else s += AP([[l[0] + l[2] / 2, l[1] - 2], [l[0] + l[2] / 2, e[1] + e[3] / 2], [e[0] + e[2] + 3, e[1] + e[3] / 2]], C.amber, { sw: 1.6 });
          if (!N) s += T(l[0] + l[2] / 2 - 8, 150, "action changes the world", { size: 13, anchor: "end", fill: C.amber });
        }
        BOX.forEach(function (bx) {
          if (!show[bx.id]) return;
          var b = G[bx.id], cur = REVEAL[Math.min(i, 7)].indexOf(bx.id) >= 0 && i <= 7 && i > 0;
          if (i === 8 && bx.id === "llm") cur = true;
          var vdb = i === 10 && bx.id === "ret";
          s += R(b[0], b[1], b[2], b[3], { fill: C.card, stroke: vdb ? C.amber : cur ? bx.col : C.line, sw: cur || vdb ? 1.8 : 1, dash: vdb ? "5 3" : null });
          var small = N && (bx.id === "ep" || bx.id === "sem" || bx.id === "proc");
          var ny = b[1] + (bx.sub && !small ? 22 : b[3] / 2 + 5);
          s += T(b[0] + b[2] / 2, ny, bx.n, { size: small ? 13 : 14.5, weight: 600, anchor: "middle", fill: bx.col });
          if (bx.sub && !small) {
            if (N) s += tw(b[0] + 14, b[1] + 42, bx.sub, b[2] - 28, 17, { size: 12.5, fill: C.dim });
            else s += T(b[0] + b[2] / 2, b[1] + 42, bx.sub, { size: 12.5, anchor: "middle", fill: C.dim });
          }
        });
        if (i === 10) {
          var rb = G.ret;
          if (N) s += T(rb[0] + rb[2] - 10, rb[1] + 22, "vector DB", { size: 12.5, anchor: "end", fill: C.amber });
          else s += T(rb[0] - 14, rb[1] + 24, "a vector database:", { size: 13, anchor: "end", fill: C.amber }) +
            T(rb[0] - 14, rb[1] + 42, "part of this box", { size: 13, anchor: "end", fill: C.amber });
        }
        return s;
      }
    });
  })();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", MF.boot);
  else MF.boot();
})();
