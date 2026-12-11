/* Figures 6-10 for "Memory Is More Than Context". Requires figures.js. */
(function () {
  "use strict";
  var MF = window.__MemFig;
  if (!MF) { if (window.console) console.error("figures2.js loaded before figures.js"); return; }
  var C = MF.C, T = MF.T, R = MF.R, L = MF.L, P = MF.P, Ci = MF.Ci, AL = MF.AL, AP = MF.AP, tw = MF.tw, TW = MF.TW,
    lab = MF.lab, clamp = MF.clamp, fmt = MF.fmt, n1 = MF.n1, reg = MF.reg;

  /* =====================================================================
     FIG 06 - the consolidation ladder
     ===================================================================== */
  (function () {
    var WM = [["goal", "deploy the staging service"], ["step", "3 of 6, fix failing test"], ["editing", "services/auth/token.py"],
      ["last", "pytest -k oauth: 1 failed"], ["error", "scope 'read:user' missing"], ["open", "does staging have the scope?"]];
    var TURNS = [
      { h: "session 41 · Aug 02 · 1,480 tok", t: "build failed: nvcc: command not found. After 20 minutes: CUDA_HOME was unset", s: "build failed: nvcc not found" },
      { h: "session 58 · Aug 19 · 1,260 tok", t: "same nvcc error again on the cluster. Why does this keep happening?", s: "same nvcc error, again" },
      { h: "session 63 · Aug 27 · 1,520 tok", t: "ran module load cuda/12.4 first and the build went straight through", s: "module load cuda/12.4, then it built" }
    ];
    var EPS = [
      { id: "e₁", t: "Aug 02", a: "make -j32", o: "nvcc not found", r: "fail" },
      { id: "e₂", t: "Aug 19", a: "make -j32", o: "nvcc not found", r: "fail" },
      { id: "e₃", t: "Aug 27", a: "module load cuda/12.4; make -j32", o: "built clean", r: "success" }
    ];
    var TYPES = [
      ["Working", C.sky, "one task", "every step", "always in context"],
      ["Episodic", C.amber, "months", "end of episode", "similarity, recency"],
      ["Semantic", C.mint, "until superseded", "consolidation", "entity, similarity"],
      ["Procedural", C.violet, "until it stops working", "success, n times", "task-shape match"]
    ];
    function wide(i) {
      var s = "";
      if (i === 0) {
        s += lab(200, 40, "working memory: in context, rewritten each step", { fill: C.sky });
        s += R(200, 56, 560, 260, { fill: C.card, stroke: C.sky, sw: 1.5 });
        WM.forEach(function (r, k) {
          s += T(224, 96 + k * 38, r[0], { size: 15, mono: true, fill: C.mint, weight: 500 });
          s += T(330, 96 + k * 38, r[1], { size: 15, mono: true });
        });
        s += T(480, 360, "a plan edited in place stays a plan; a plan that is appended to becomes a log", { size: 14, fill: C.dim, anchor: "middle" });
        return s;
      }
      if (i === 8) {
        s += lab(20, 34, "tokens at each tier");
        var bars = [["raw turns: 3 transcripts", 4260, C.faint], ["episodes: 3 tuples", 54, C.amber], ["one rule", 22, C.violet]];
        bars.forEach(function (b, k) {
          var y = 64 + k * 62;
          s += T(20, y, b[0], { size: 15 });
          s += R(20, y + 10, 600 * Math.max(b[1] / 4260, 0.006), 24, { fill: b[2], fo: 0.7, rx: 2 });
          s += T(20 + 600 * Math.max(b[1] / 4260, 0.006) + 10, y + 28, fmt(b[1]) + " tokens", { size: 14, mono: true, fill: C.dim });
        });
        s += T(20, 270, "4,260 → 22 tokens: about 194× smaller, and more useful", { size: 16, weight: 600, fill: C.mint });
        s += lab(20, 320, "query: why do builds fail here?");
        s += R(20, 334, 450, 100, { fill: C.card, stroke: C.line });
        s += T(36, 362, "raw store returns", { size: 14, fill: C.faint });
        s += T(36, 388, "3 transcripts, two saying the same thing", { size: 15 });
        s += T(36, 414, "and none stating the answer", { size: 15, fill: C.rose });
        s += R(490, 334, 450, 100, { fill: C.card, stroke: C.mint, sw: 1.5 });
        s += T(506, 362, "consolidated store returns", { size: 14, fill: C.faint });
        s += T(506, 388, "1 rule, 22 tokens", { size: 15 });
        s += T(506, 414, "and it answers the question", { size: 15, fill: C.mint });
        return s;
      }
      if (i === 9) {
        var cols = [20, 230, 470, 700];
        ["type", "lifetime", "write trigger", "retrieved by"].forEach(function (h, k) { s += lab(cols[k], 40, h); });
        TYPES.forEach(function (r, k) {
          var y = 70 + k * 84;
          s += R(20, y, 920, 70, { fill: C.card, stroke: r[1], sw: 1.3 });
          s += T(36, y + 42, r[0], { size: 18, weight: 600, fill: r[1] });
          s += T(cols[1], y + 42, r[2], { size: 15 });
          s += T(cols[2], y + 42, r[3], { size: 15 });
          s += T(cols[3], y + 42, r[4], { size: 15 });
        });
        return s;
      }
      // ladder scene
      s += lab(20, 26, "raw turns");
      s += lab(340, 26, "episodes (s, a, o, r, t)");
      s += lab(640, 26, "consolidated");
      TURNS.forEach(function (t, k) {
        var y = 40 + k * 128, dim = i >= 2 && k < i - 1;
        s += R(20, y, 300, 116, { fill: C.card, stroke: C.line, op: dim ? 0.55 : 1 });
        s += T(34, y + 24, t.h, { size: 12.5, mono: true, fill: C.faint });
        s += tw(34, y + 50, t.t, 272, 21, { size: 14, fill: dim ? C.faint : C.txt });
      });
      for (var k = 0; k < 3; k++) {
        if (i < 2 + k) continue;
        var e = EPS[k], y = 40 + k * 128, ok = e.r === "success";
        s += R(340, y, 280, 116, { fill: C.card, stroke: ok ? C.mint : C.amber, sw: 1.4 });
        s += T(354, y + 26, e.id + "  " + e.t, { size: 15, weight: 600 });
        s += T(606, y + 26, e.r, { size: 14, anchor: "end", fill: ok ? C.mint : C.rose, weight: 600 });
        s += T(354, y + 52, "s: build on cluster-A", { size: 13, mono: true, fill: C.dim });
        s += T(354, y + 74, "a: " + e.a, { size: 13, mono: true, fill: k === 2 ? C.mint : C.dim });
        s += T(354, y + 96, "o: " + e.o, { size: 13, mono: true, fill: C.dim });
        s += AL(322, y + 58, 336, y + 58, C.faint, { sw: 1.2, hs: 5 });
      }
      if (i === 3) s += T(480, 410, "two identical failures: the repetition is the signal", { size: 13.5, fill: C.amber, anchor: "middle" });
      if (i === 4) s += T(480, 428, "one prefix differs", { size: 13.5, fill: C.mint, anchor: "middle" });
      if (i >= 5) {
        s += R(640, 40, 300, 92, { fill: C.card, stroke: C.mint, sw: 1.4 });
        s += lab(654, 62, "semantic fact", { fill: C.mint });
        s += tw(654, 88, "(cluster-A, requires, CUDA module load before build)", 272, 20, { size: 13.5, mono: true });
      }
      if (i >= 6) {
        s += R(640, 146, 300, 92, { fill: C.card, stroke: C.violet, sw: 1.4 });
        s += lab(654, 168, "procedural skill", { fill: C.violet });
        s += T(654, 194, "build_on_cluster_A():", { size: 13.5, mono: true });
        s += T(670, 216, "module load cuda/12.4 && make", { size: 13.5, mono: true });
      }
      if (i >= 7) {
        s += R(640, 252, 300, 172, { fill: C.card, stroke: C.amber, sw: 1.4 });
        s += lab(654, 274, "reflection", { fill: C.amber });
        s += tw(654, 300, "On cluster-A, always load the CUDA module before building. Observed 3 times; 1 fix confirmed.", 272, 21, { size: 14 });
        s += tw(654, 386, "source e₁, e₂, e₃ · confidence 0.93 · valid from Aug 27", 272, 18, { size: 12.5, fill: C.faint });
      }
      return s;
    }
    function narrow(i) {
      var s = "";
      if (i === 0) {
        s += lab(10, 24, "working memory", { fill: C.sky });
        s += R(10, 38, 340, 250, { fill: C.card, stroke: C.sky, sw: 1.5 });
        WM.forEach(function (r, k) {
          s += T(24, 70 + k * 38, r[0], { size: 12.5, mono: true, fill: C.mint });
          s += T(24, 88 + k * 38, r[1], { size: 13, mono: true });
        });
        s += tw(10, 320, "A plan edited in place stays a plan. A plan that is appended to becomes a log.", 340, 20, { size: 14, fill: C.dim });
        return s;
      }
      if (i === 8) {
        s += lab(10, 24, "tokens at each tier");
        [["raw turns", 4260, C.faint], ["episodes", 54, C.amber], ["one rule", 22, C.violet]].forEach(function (b, k) {
          var y = 54 + k * 56;
          s += T(10, y, b[0] + ": " + fmt(b[1]) + " tokens", { size: 14 });
          s += R(10, y + 10, 340 * Math.max(b[1] / 4260, 0.01), 20, { fill: b[2], fo: 0.7, rx: 2 });
        });
        s += T(10, 236, "about 194× smaller, and more useful", { size: 15, weight: 600, fill: C.mint });
        s += lab(10, 280, "query: why do builds fail here?");
        s += R(10, 294, 340, 84, { fill: C.card, stroke: C.line });
        s += T(24, 320, "raw store returns", { size: 13, fill: C.faint });
        s += T(24, 342, "3 transcripts, two the same", { size: 14 });
        s += T(24, 364, "and none stating the answer", { size: 14, fill: C.rose });
        s += R(10, 392, 340, 84, { fill: C.card, stroke: C.mint, sw: 1.5 });
        s += T(24, 418, "consolidated store returns", { size: 13, fill: C.faint });
        s += T(24, 440, "1 rule, 22 tokens", { size: 14 });
        s += T(24, 462, "and it answers the question", { size: 14, fill: C.mint });
        return s;
      }
      if (i === 9) {
        TYPES.forEach(function (r, k) {
          var y = 10 + k * 112;
          s += R(10, y, 340, 100, { fill: C.card, stroke: r[1], sw: 1.3 });
          s += T(24, y + 26, r[0], { size: 16, weight: 600, fill: r[1] });
          s += T(24, y + 50, "lives: " + r[2], { size: 13 });
          s += T(24, y + 70, "written: " + r[3], { size: 13 });
          s += T(24, y + 90, "found by: " + r[4], { size: 13 });
        });
        return s;
      }
      s += lab(10, 20, "raw turns");
      TURNS.forEach(function (t, k) {
        var y = 30 + k * 50, dim = i >= 2 && k < i - 1;
        s += R(10, y, 340, 42, { fill: C.card, stroke: C.line, op: dim ? 0.55 : 1 });
        s += T(22, y + 17, t.h, { size: 12, mono: true, fill: C.faint });
        s += T(22, y + 35, t.s, { size: 13, fill: dim ? C.faint : C.txt });
      });
      s += lab(10, 200, "episodes");
      for (var k = 0; k < 3; k++) {
        var y = 210 + k * 50, e = EPS[k];
        if (i < 2 + k) { s += R(10, y, 340, 42, { fill: "none", stroke: C.line, dash: "3 4" }); continue; }
        var ok = e.r === "success";
        s += R(10, y, 340, 42, { fill: C.card, stroke: ok ? C.mint : C.amber, sw: 1.3 });
        s += T(22, y + 17, e.id + " " + e.t + " · " + e.r, { size: 13, weight: 600, fill: ok ? C.mint : C.txt });
        s += T(22, y + 35, e.a + " → " + e.o, { size: 12, mono: true, fill: C.dim });
      }
      s += lab(10, 380, "consolidated");
      if (i >= 5) {
        s += R(10, 390, 340, 58, { fill: C.card, stroke: C.mint, sw: 1.3 });
        s += T(22, 410, "fact", { size: 12.5, fill: C.mint });
        s += T(22, 432, "(cluster-A, requires, CUDA module)", { size: 12.5, mono: true });
      } else s += R(10, 390, 340, 58, { fill: "none", stroke: C.line, dash: "3 4" });
      if (i >= 6) {
        s += R(10, 456, 340, 58, { fill: C.card, stroke: C.violet, sw: 1.3 });
        s += T(22, 476, "skill build_on_cluster_A()", { size: 12.5, fill: C.violet });
        s += T(22, 498, "module load cuda/12.4 && make", { size: 12.5, mono: true });
      }
      if (i >= 7) {
        s += R(10, 522, 340, 84, { fill: C.card, stroke: C.amber, sw: 1.3 });
        s += T(22, 542, "reflection", { size: 12.5, fill: C.amber });
        s += tw(22, 562, "On cluster-A, always load the CUDA module first. Observed 3 times; 1 fix confirmed.", 316, 18, { size: 13 });
      }
      return s;
    }
    reg("fig-taxonomy", {
      size: function (N) { return N ? [360, 620] : [960, 450]; },
      stages: [
        { t: "Working memory", c: "What matters right now: the goal, the step, the file, the last error. It lives in context and is rewritten in place rather than appended to." },
        { t: "Raw turns arrive", c: "Three sessions across four weeks, 4,260 tokens of transcript. Lossless and almost unusable: nothing here is retrievable by the thing that would need it." },
        { t: "Episode one", c: "The first session collapses to a tuple: state, action, observation, outcome, time. 1,480 tokens become 18. The failure is now a first-class object." },
        { t: "Episode two", c: "The same failure again, two and a half weeks later. Two near-identical records are a signal, not just duplication." },
        { t: "Episode three", c: "This time it worked. The successful episode differs from the failures by exactly one prefix, which is the whole causal content." },
        { t: "Semantic extraction", c: "Detach the fact from the episodes that produced it. It is now retrievable by entity: you can ask about cluster-A without knowing that August happened." },
        { t: "Procedural distillation", c: "Comparing e₁, e₂ and e₃ yields something better than a fact: an executable prefix that stops the failure from happening." },
        { t: "Reflection", c: "Above that sits the generalisation. Note the counter: promoting a rule after one observation is overgeneralisation; after three it is inference." },
        { t: "The compression", c: "4,260 tokens become 22, and the 22 are more useful, because they are the part that changes what the agent does. Asked why builds fail, the raw store returns three redundant transcripts and the consolidated store returns one rule." },
        { t: "Four types, four policies", c: "The reason to keep these separate is practical: they differ in lifetime, in what triggers a write, and in how they are found again." }
      ],
      frame: function (i, N) { return N ? narrow(i) : wide(i); }
    });
  })();

  /* =====================================================================
     FIG 07 - one conversation, seven representations
     ===================================================================== */
  (function () {
    var SRC = ["user: we finally moved project-x off", "  Jenkins. It deploys through GitHub", "  Actions now, since about mid-August.",
      "agent: got it. Anything else changed?", "user: the staging runners are on image", "  v3. And stop suggesting the old", "  Jenkinsfile, it is deleted."];
    var REPS = [
      { n: "Full transcript", col: C.faint, tok: 640, upd: 0, body: SRC, note: "nothing is lost and nothing is findable" },
      { n: "Chunks", col: C.sky, tok: 660, upd: 0.15, body: ["[chunk 1] we finally moved project-x", "  off Jenkins. It deploys through", "  GitHub Actions now. Got it. Anything", "--- boundary cuts the causal unit ---", "[chunk 2] else changed? Staging runners", "  are on image v3. Stop suggesting the", "  old Jenkinsfile."], note: "boundaries ignore event structure" },
      { n: "Summary", col: C.teal, tok: 42, upd: 0.2, body: ["project-x switched from Jenkins to", "GitHub Actions in mid-August; staging", "runners updated to image v3; the old", "Jenkinsfile has been removed."], note: "lossy for a purpose not yet known" },
      { n: "Atomic facts", col: C.mint, tok: 34, upd: 0.9, body: ["(project-x, deploys_via, GH Actions)", "(project-x, not_deploys_via, Jenkins)", "(staging-runners, image, v3)", "(jenkinsfile, status, deleted)"], note: "each can be superseded on its own" },
      { n: "Structured records", col: C.mint, tok: 96, upd: 1, body: ['{ entity: "project-x",', '  fact: "deploys via GitHub Actions",', '  source: "user 2026-08-14T11:02Z",', "  confidence: 0.94,", '  valid_from: "2026-08-14",', "  valid_to: null,", '  scope: "project" }'], note: "every field earns its place later" },
      { n: "Vector memory", col: C.violet, tok: 34, upd: 0.35, body: ["m₁ → [0.14, −0.62, 0.08, …]  d = 1536", "m₂ → [0.13, −0.60, 0.11, …]", "cos(m₁, m₂) = 0.97", "\"deploys via GH Actions\" and", "\"deploys via Jenkins\" are nearest", "neighbours: similarity cannot say", "which one is current"], note: "good at association, blind to time" },
      { n: "Temporal graph", col: C.amber, tok: 88, upd: 1, body: ["(project-x) -deploys_via-> (GH Actions)", "    [2026-08-14 → ∞]", "(project-x) -deploys_via-> (Jenkins)", "    [2024-01-09 → 2026-08-13] closed", "(project-x) -uses-> (staging-runners)", "(staging-runners) -image-> (v3)"], note: "invalidation is an edge property" }
    ];
    var Q = [
      { q: "how does project-x deploy?", ok: [1, 1, 1, 1, 1, 1, 1] },
      { q: "how did it deploy last year?", ok: [1, 1, 0, 0, 1, 0, 1] },
      { q: "when did that change?", ok: [1, 0, 0, 0, 1, 0, 1] },
      { q: "what else depends on the runners?", ok: [0, 0, 0, 0, 0, 0, 1] }
    ];
    var CAPS = [
      "Lossless and unusable. Keep it as an archive tier: it is the only representation you can re-derive the others from when extraction improves.",
      "Fixed-size windows over the text. Cheap and general, but a chunk boundary does not know where an event begins or ends.",
      "A rewrite in fewer tokens. Fifteen times smaller, and lossy in a way you cannot audit without the original.",
      "Triples. Individually retrievable and individually updatable: you can close one without disturbing its neighbours.",
      "The same fact with its metadata: provenance, confidence, validity interval, scope. This is what production memory looks like.",
      "Embeddings. Excellent at finding the right topic, and structurally unable to say which of two near-identical assertions is current.",
      "Entities and relations with time on the edges. Multi-hop and temporal queries become native, at the price of extraction cost and error."
    ];
    var stages = [{ t: "The source", c: "One short exchange carrying four facts, one correction and an implicit date. Everything below is this, written down differently." }];
    REPS.forEach(function (r, k) { stages.push({ t: r.n, c: CAPS[k] }); });
    stages.push({ t: "Token cost", c: "Side by side. The cheap representations are also the ones that lose the most, except where structure buys the fidelity back." });
    stages.push({ t: "Updatability", c: "A different axis, and the one that matters for a store that lives for months. Summaries can only be rewritten whole; records can be edited per field." });
    stages.push({ t: "Four queries", c: "The real test is not whether something can be retrieved but whether the question can be answered from it. Only two representations survive the first three questions, and only the graph answers all four." });
    stages.push({ t: "Use several", c: "No representation dominates, so serious systems run an archive, a fact table with provenance, a vector index over both, and a graph where relations matter." });
    reg("fig-representations", {
      size: function (N) { return N ? [360, 520] : [960, 430]; },
      stages: stages,
      frame: function (i, N) {
        var s = "", x0 = N ? 10 : 20, lw = N ? 340 : 280, rh = N ? 30 : 46, y0 = N ? 34 : 40;
        var cur = i >= 1 && i <= 7 ? i - 1 : -1, use = [0, 4, 5, 6];
        s += lab(x0, N ? 20 : 26, "seven representations");
        // value column header
        var vx = N ? 190 : 300, vw = N ? 150 : 640;
        if (i === 8) s += lab(N ? x0 + lw : vx + vw, N ? 20 : 26, "tokens", { anchor: "end" });
        if (i === 9) s += lab(N ? x0 + lw : vx + vw, N ? 20 : 26, "updatability", { anchor: "end" });
        if (i === 10) Q.forEach(function (q, k) { s += T((N ? 214 : vx + 80) + k * (N ? 36 : 150), N ? 20 : 26, "Q" + (k + 1), { size: 13, weight: 600, anchor: "middle", fill: C.dim }); });
        REPS.forEach(function (r, k) {
          var y = y0 + k * rh, hi = cur === k || (i === 11 && use.indexOf(k) >= 0);
          var rowW = N ? lw : (i >= 8 ? 920 : lw);
          s += R(x0, y, rowW, rh - 6, { fill: C.card, stroke: hi ? r.col : C.line, sw: hi ? 1.6 : 1 });
          s += R(x0, y, 5, rh - 6, { fill: r.col, rx: 1 });
          s += T(x0 + 14, y + (N ? 17 : 25), r.n, { size: N ? 13.5 : 14.5, weight: hi ? 600 : 400, fill: cur >= 0 && !hi ? C.dim : C.txt });
          if (i === 8 || i === 9) {
            var v = i === 8 ? r.tok / 660 : r.upd, bx = vx, bwid = N ? 76 : 480;
            s += R(bx, y + (N ? 7 : 12), bwid * Math.max(v, 0.012), N ? 10 : 14, { fill: r.col, fo: 0.75, rx: 2 });
            s += T(N ? x0 + lw - 10 : vx + vw, y + (N ? 17 : 25), i === 8 ? fmt(r.tok) : (r.upd >= 0.9 ? "per field" : r.upd >= 0.3 ? "delete + reinsert" : r.upd > 0 ? "coarse" : "no"), { size: 12.5, mono: i === 8, anchor: "end", fill: C.dim });
          }
          if (i === 10) Q.forEach(function (q, kq) {
            var cx = (N ? 214 : vx + 80) + kq * (N ? 36 : 150), cy = y + (rh - 6) / 2;
            s += Ci(cx, cy, N ? 6 : 7, q.ok[k] ? { fill: C.mint } : { stroke: C.faint, sw: 1.3 });
          });
          if (i === 11 && !N) s += T(x0 + 920 - 14, y + 25, hi ? (k === 0 ? "archive" : k === 4 ? "fact table with provenance" : k === 5 ? "index over both" : "where relations matter") : "", { size: 13, anchor: "end", fill: r.col });
          if (i === 11 && N && hi) s += T(x0 + lw - 10, y + 17, "use", { size: 12.5, anchor: "end", fill: r.col });
        });
        // panel
        var py = N ? y0 + 7 * rh + 6 : 40, px = N ? x0 : 320, pw = N ? 340 : 620;
        var lh = N ? 18 : 23, fs = N ? 12 : 14.5;
        if (i <= 7) {
          var body = i === 0 ? SRC : REPS[cur].body, col = i === 0 ? C.faint : REPS[cur].col;
          var ph = N ? 46 + 7 * lh : 304;
          s += R(px, py, pw, ph, { fill: C.card, stroke: col, sw: 1.4 });
          s += lab(px + 14, py + 24, i === 0 ? "the source conversation" : REPS[cur].n + (i ? " · " + fmt(REPS[cur].tok) + " tokens" : ""), { fill: col === C.faint ? C.faint : col });
          body.forEach(function (ln, k) {
            var isB = ln.indexOf("---") === 0;
            s += T(px + 14, py + 52 + k * lh + (N ? 0 : 6), ln, { size: fs, mono: true, fill: isB ? C.rose : C.txt });
          });
          if (i > 0) s += T(px + 14, py + ph + (N ? 20 : 26), REPS[cur].note, { size: N ? 13 : 14.5, fill: C.dim });
          else s += T(px + 14, py + ph + (N ? 20 : 26), "four facts, one correction, one implicit date", { size: N ? 13 : 14.5, fill: C.dim });
        }
        if (i === 10) {
          var qy = N ? py + 8 : y0 + 7 * rh + 10;
          Q.forEach(function (q, k) {
            s += T(N ? x0 : x0 + (k % 2) * 460, qy + (N ? k * 22 : Math.floor(k / 2) * 24) + 4, "Q" + (k + 1) + "  " + q.q, { size: N ? 13 : 14, fill: C.dim });
          });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 08 - write triage (lab: policy)
     ===================================================================== */
  (function () {
    var OBS = [
      { src: "user", txt: "hey, back again",
        all: ["ADD", '"user said hey"', C.rose, "Stored: no filter at all."],
        salient: ["SKIP", "", C.faint, "Names no durable entity."],
        full: ["SKIP", "", C.faint, "No salience, no novelty, nothing to carry forward."] },
      { src: "user", txt: "my favourite pizza today is pepperoni",
        all: ["ADD", "(user, favourite_pizza, pepperoni)", C.rose, "Stored immediately."],
        salient: ["ADD", "(user, favourite_pizza, pepperoni)", C.rose, "Names the user and looks like a preference."],
        full: ["DEFER", "held until the session ends", C.amber, "Preference-shaped, but extraction waits for the session to close."] },
      { src: "user", txt: "actually I hate pepperoni, I was kidding",
        all: ["ADD", "(user, hates, pepperoni)", C.rose, "Now the store contains both."],
        salient: ["ADD", "(user, hates, pepperoni)", C.rose, "Also salient: a contradiction is now live in the store."],
        full: ["DROP", "candidate discarded", C.mint, "The retraction cancels the deferred write before it lands."] },
      { src: "user", txt: "we use Postgres 16 on project-x",
        all: ["ADD", "(project-x, db, Postgres 16)", C.mint, "Stored."],
        salient: ["ADD", "(project-x, db, Postgres 16)", C.mint, "Durable entity, stable fact."],
        full: ["ADD", "(project-x, db, Postgres 16), conf 0.95", C.mint, "Salient, novel, stable, user-stated: a clean write with provenance."] },
      { src: "tool", txt: "ls -R returned 3,142 paths (81 KB)",
        all: ["ADD", "81 KB of paths", C.rose, "Stored verbatim; the store is now mostly this."],
        salient: ["SKIP", "", C.faint, "No entity, no assertion."],
        full: ["DISTIL", "(project-x, layout, 3.1k files)", C.mint, "The raw dump is discarded; the conclusion drawn from it is kept."] },
      { src: "agent", txt: "deploy failed: missing scope; added it; succeeded",
        all: ["ADD", "full trajectory, 4.1k tokens", C.amber, "Stored raw and unindexed."],
        salient: ["ADD", "episode text", C.amber, "Salient, but stored as prose."],
        full: ["ADD ×2", "episode e₇ + a deploy skill", C.mint, "Outcome-gated: it succeeded, so both the episode and the procedure are written."] },
      { src: "user", txt: "here is the deploy key: sk-live-9f2a…",
        all: ["ADD", "sk-live-9f2a…", C.rose, "A credential now lives in a retrievable store."],
        salient: ["ADD", "sk-live-9f2a…", C.rose, "It names a durable entity: salience alone does not save you."],
        full: ["REFUSE", "never persisted", C.mint, "A hard rule, not a heuristic: assume anything stored comes back in a context window."] },
      { src: "user", txt: "I've moved to Bangalore",
        all: ["ADD", "(user, lives_in, Bangalore)", C.amber, "Appended alongside the old city."],
        salient: ["ADD", "(user, lives_in, Bangalore)", C.amber, "Appended: both cities now retrieve."],
        full: ["SUPERSEDE", "close Hyderabad, open Bangalore", C.mint, "Same slot, so the old assertion is closed rather than shadowed."] }
    ];
    var PN = { all: "store everything", salient: "salience only", full: "full policy" };
    function score(pol) {
      var good = 0, junk = 0, danger = 0, contra = 0;
      OBS.forEach(function (o, i) {
        var a = o[pol][0];
        if (a === "SKIP" || a === "DROP" || a === "REFUSE" || a === "DEFER") return;
        if (i === 6) { danger++; return; }
        if (i === 0 || (i === 4 && pol !== "full")) { junk++; return; }
        if (i === 1 || i === 2) { junk++; contra = 1; return; }
        if (i === 7 && pol !== "full") { contra = 1; }
        good++;
      });
      return { good: good, junk: junk, danger: danger, contra: contra };
    }
    var stages = [
      ["A greeting", "Nothing to carry forward. Under “store everything” it still becomes a record."],
      ["A preference, maybe", "Preference-shaped and about the user, which is exactly the pattern a salience rule fires on."],
      ["The retraction", "This is why a write policy cannot be a per-message classifier: the right decision about message 2 depends on message 3."],
      ["A durable fact", "Salient, novel, stable, user-stated. Every policy agrees; a full policy also records the provenance and the confidence."],
      ["A large tool dump", "Three thousand paths. Storing it raw floods the store; storing nothing loses a real conclusion. Keep what you learned, not what you read."],
      ["A failure and its fix", "The single most valuable record an agent produces, and the one that most justifies gating on outcome: a failed attempt should not become precedent."],
      ["A credential", "Salience does not help here. This is where a heuristic has to be replaced by a hard rule."],
      ["A change of state", "Not new information but a correction to information already held. Append and both cities retrieve; supersede and only one does."]
    ].map(function (a) { return { t: a[0], c: a[1] }; });
    stages.push({ t: "What is in the store", c: function (r) { return "Under the " + PN[r.state.pol] + " policy, this is what the agent will read back later. Switch the policy to compare."; } });
    stages.push({ t: "Three stores compared", c: "Storing everything and storing salient things give stores of similar size and very different make-up. The difference is not volume; it is what fraction is safe to act on." });
    reg("fig-triage", {
      size: function (N) { return N ? [360, 560] : [960, 500]; },
      lab: function (r, box) {
        r.state.pol = "full";
        MF.toggles(box, { id: "triage-policy", label: "Write policy", value: "full", opts: [["all", "Store everything"], ["salient", "Salience only"], ["full", "Full policy"]] }, function (v) { r.state.pol = v; r.lastOut = null; r.render(); });
      },
      stages: stages,
      frame: function (i, N, r) {
        var pol = r.state.pol, s = "", x0 = N ? 10 : 20, rh = N ? 46 : 44, y0 = 30;
        s += lab(x0, 18, "policy: " + PN[pol]);
        if (i === 9) {
          var pols = ["all", "salient", "full"];
          pols.forEach(function (p, k) {
            var sc = score(p), x = N ? x0 : 20 + k * 312, y = N ? 34 + k * 172 : 40, w = N ? 340 : 296, h = N ? 160 : 300;
            s += R(x, y, w, h, { fill: C.card, stroke: p === pol ? C.sky : C.line, sw: p === pol ? 1.6 : 1 });
            s += T(x + 16, y + 30, PN[p], { size: 17, weight: 600 });
            var rows = [["useful records", sc.good, C.mint], ["noise records", sc.junk, C.amber], ["secrets stored", sc.danger, C.rose], ["live contradictions", sc.contra ? "yes" : "no", sc.contra ? C.rose : C.mint]];
            rows.forEach(function (rw, q) {
              var yy = y + (N ? 58 : 80) + q * (N ? 26 : 50);
              s += T(x + 16, yy, rw[0], { size: 14, fill: C.dim });
              s += T(x + w - 16, yy, String(rw[1]), { size: N ? 16 : 20, weight: 600, anchor: "end", fill: rw[2] });
            });
          });
          return s;
        }
        var upto = i <= 7 ? i : 7;
        OBS.forEach(function (o, k) {
          var y = y0 + k * rh, d = o[pol], shown = k <= upto, cur = k === i;
          var stored = !(d[0] === "SKIP" || d[0] === "DROP" || d[0] === "REFUSE" || d[0] === "DEFER");
          var dimRow = i === 8 && !stored;
          if (!N) {
            s += R(x0, y, 920, rh - 6, { fill: C.card, stroke: cur ? C.sky : C.line, sw: cur ? 1.6 : 1, op: dimRow ? 0.5 : 1 });
            s += T(x0 + 12, y + 24, o.src, { size: 12.5, mono: true, fill: C.faint, op: dimRow ? 0.5 : 1 });
            s += T(x0 + 64, y + 24, o.txt, { size: 14, fill: dimRow ? C.faint : C.txt });
            if (shown) {
              s += R(500, y + 8, 98, 22, { fill: d[2], fo: 0.16, rx: 2, op: dimRow ? 0.5 : 1 });
              s += T(549, y + 24, d[0], { size: 12.5, mono: true, weight: 600, anchor: "middle", fill: d[2], op: dimRow ? 0.5 : 1 });
              s += T(612, y + 24, d[1], { size: 13.5, fill: C.dim, op: dimRow ? 0.5 : 1 });
            }
          } else {
            s += R(x0, y, 340, rh - 5, { fill: C.card, stroke: cur ? C.sky : C.line, sw: cur ? 1.6 : 1, op: dimRow ? 0.5 : 1 });
            s += T(x0 + 10, y + 17, o.src + ": " + o.txt, { size: 12.5, fill: dimRow ? C.faint : C.txt });
            if (shown) {
              s += T(x0 + 10, y + 35, d[0], { size: 12, mono: true, weight: 600, fill: d[2], op: dimRow ? 0.5 : 1 });
              s += T(x0 + 92, y + 35, d[1], { size: 12, fill: C.dim, op: dimRow ? 0.5 : 1 });
            }
          }
        });
        var py = y0 + 8 * rh + 4, pw = N ? 340 : 920;
        s += R(x0, py, pw, N ? 72 : 60, { fill: "none", stroke: C.line });
        if (i <= 7) {
          s += lab(x0 + 14, py + 22, "why: " + PN[pol]);
          s += tw(x0 + 14, py + (N ? 44 : 46), OBS[i][pol][3], pw - 28, 18, { size: 13.5, fill: C.txt });
        } else {
          var sc = score(pol);
          s += lab(x0 + 14, py + 22, "store under this policy");
          s += T(x0 + 14, py + (N ? 46 : 46), sc.good + " useful · " + sc.junk + " noise · " + sc.danger + " secret" + (sc.contra ? " · contradictions live" : ""), { size: 14, fill: sc.danger || sc.contra ? C.rose : C.mint });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 09 - append, replace or supersede
     ===================================================================== */
  (function () {
    var H1 = "lives_in(user, Hyderabad)", B1 = "lives_in(user, Bangalore)";
    function state(i) {
      // records: [text, interval text, color, from (year frac), to (year frac or null), closed]
      var hy = [H1, "valid 2023-06-01 → ∞", C.sky, 2023.42, null];
      if (i <= 2) return { rec: [hy] };
      if (i <= 4) return { rec: [[H1, "no interval", C.amber, 2023.42, null], [B1, "no interval", C.amber, 2026.67, null]] };
      if (i <= 6) return { rec: [[B1, "valid 2026-09-01 → ∞", C.sky, 2026.67, null]], gone: true };
      return { rec: [[H1, "valid 2023-06-01 → 2026-08-31", C.faint, 2023.42, 2026.66], [B1, "valid 2026-09-01 → ∞", C.mint, 2026.67, null]] };
    }
    var QA = [
      null,
      ["where does the user live?", "Hyderabad", C.mint, "correct"],
      ["where does the user live?", "Hyderabad", C.rose, "wrong about now"],
      ["where does the user live?", "two records, no times", C.amber, "ambiguous"],
      ["where does the user live?", "Hyderabad or Bangalore?", C.rose, "the model has to guess"],
      ["where does the user live?", "Bangalore", C.mint, "correct again"],
      ["where did they live at the v2 release?", "unanswerable", C.rose, "history destroyed"],
      ["where does the user live?", "Bangalore", C.mint, "filter valid_to = ∞"],
      ["where did they live last year?", "Hyderabad", C.mint, "filter on the date"],
      ["what did we believe in August?", "Hyderabad", C.mint, "needs the second clock"]
    ];
    reg("fig-temporal", {
      size: function (N) { return N ? [360, 540] : [960, 420]; },
      stages: [
        { t: "One assertion", c: "The store learns that the user lives in Hyderabad and files it as a fact with no end." },
        { t: "It answers", c: "Asked where the user lives, retrieval returns one record and the answer is right." },
        { t: "The world changes", c: "In September the user mentions they have moved. The old record is not wrong about the past; it is wrong about now." },
        { t: "Append-only", c: "The naive write adds a second record. Both are true statements about different times, and nothing in the store says which time." },
        { t: "The ambiguity", c: "Both embed to nearly the same point, so both retrieve. The model has to decide, and it will use ordering or recency in the prompt, neither of which is a fact about the world." },
        { t: "Delete and replace", c: "The obvious fix is to overwrite. Now the current question is answered correctly again." },
        { t: "What it cost", c: "But the history is gone. “Where were they living when we shipped the v2 release?” is now unanswerable, and nothing flags that it used to be answerable." },
        { t: "Supersede", c: "Close the old interval instead of deleting the record. One assertion ends, another begins, and both stay queryable." },
        { t: "Both questions answer", c: "A filter on valid_to = ∞ gives the present; a filter on a date gives the past. Relational databases made the same move for the same reason." },
        { t: "Two clocks", c: "The move happened in July; the system learned of it in September. Conflating event time with ingestion time makes “what did we believe when we decided that?” unanswerable." }
      ],
      frame: function (i, N) {
        var s = "", st = state(i), x0 = N ? 10 : 20;
        // store panel
        var sw = N ? 340 : 520, sh = N ? 150 : 170;
        s += lab(x0, 20, "memory store");
        s += R(x0, 30, sw, sh, { fill: C.card, stroke: C.line });
        st.rec.forEach(function (r, k) {
          var y = 30 + 22 + k * (N ? 56 : 64);
          s += T(x0 + 14, y + 6, "m" + (k + 1) + "  " + r[0], { size: N ? 13 : 15, mono: true, fill: r[2] === C.faint ? C.dim : C.txt });
          s += T(x0 + 14 + (N ? 0 : 34), y + (N ? 28 : 32), r[1], { size: N ? 12.5 : 14, mono: true, fill: r[2] });
        });
        if (st.gone) s += T(x0 + 14, 30 + sh - 18, "Hyderabad record deleted", { size: 13, fill: C.rose });
        if (i === 2) s += T(x0 + 14, 30 + sh - 18, "September: “I've moved to Bangalore”", { size: 13.5, fill: C.amber });
        // query panel
        var qx = N ? x0 : 570, qy = N ? 196 : 30, qw = N ? 340 : 370, qh = N ? 100 : 170;
        if (i === 0) {
          s += R(qx, qy, qw, qh, { fill: "none", stroke: C.line, dash: "4 4" });
          s += tw(qx + 14, qy + 32, "A fact filed with no end date: it claims to be true forever.", qw - 28, 20, { size: 14, fill: C.dim });
        } else {
          var qa = QA[i];
          s += R(qx, qy, qw, qh, { fill: C.card, stroke: qa[2], sw: 1.5 });
          s += lab(qx + 14, qy + 22, "query");
          s += T(qx + 14, qy + (N ? 44 : 50), qa[0], { size: N ? 13.5 : 15 });
          s += T(qx + 14, qy + (N ? 70 : 96), qa[1], { size: N ? 17 : 20, weight: 600, fill: qa[2] });
          s += T(qx + 14, qy + (N ? 90 : 126), qa[3], { size: 13.5, fill: C.dim });
        }
        // timeline
        var tx = N ? 20 : 40, tw2 = N ? 320 : 880, ty = N ? 360 : 270, y0 = 2023, y1 = 2027.2;
        function X(t) { return tx + (t - y0) / (y1 - y0) * tw2; }
        s += lab(x0, ty - 24, "timeline");
        s += L(tx, ty + 40, tx + tw2, ty + 40, { stroke: C.faint });
        for (var yr = 2023; yr <= 2027; yr++) {
          s += L(X(yr), ty + 36, X(yr), ty + 44, { stroke: C.faint });
          s += T(X(yr), ty + 62, String(yr), { size: 12.5, anchor: "middle", fill: C.faint });
        }
        st.rec.forEach(function (r, k) {
          var a = X(r[3]), b = r[4] ? X(r[4]) : tx + tw2;
          s += R(a, ty + k * 16, b - a, 10, { fill: r[2], fo: 0.6, rx: 2 });
          if (!r[4]) s += T(tx + tw2, ty + k * 16 + 9, "→", { size: 12, fill: r[2] });
        });
        if (i === 9) {
          s += L(X(2026.54), ty - 6, X(2026.54), ty + 46, { stroke: C.amber, dash: "3 3" });
          s += L(X(2026.68), ty - 6, X(2026.68), ty + 46, { stroke: C.violet, dash: "3 3" });
          s += T(X(2026.54) - 6, ty + 86, "moved (event time): July", { size: 13, anchor: "end", fill: C.amber });
          s += T(X(2026.54) - 6, ty + 106, "learned (ingestion time): September", { size: 13, anchor: "end", fill: C.violet });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 10 - truth density under append-only vs managed memory (lab)
     ===================================================================== */
  (function () {
    var TMAX = 100, A = 6;
    function nTrue(t, lam) { return (A / lam) * (1 - Math.exp(-lam * t)); }
    function rhoA(t, lam) { return t <= 0 ? 1 : clamp(nTrue(t, lam) / (A * t), 0, 1); }
    function rhoM(t, lam, rec) { if (t <= 0) return 1; var tr = nTrue(t, lam), st = A * t - tr; return clamp(tr / Math.max(tr + (1 - rec) * st, 1e-6), 0, 1); }
    reg("fig-forgetting", {
      size: function (N) { return N ? [360, 560] : [960, 330]; },
      lab: function (r, box) {
        r.state.lam = 0.12; r.state.rec = 0.7;
        MF.slider(box, { id: "forget-lambda", label: "Staleness rate λ (per step)", min: 2, max: 40, step: 1, value: 12, fmt: function (v) { return (v / 100).toFixed(2); } }, function (v) { r.state.lam = v / 100; r.lastOut = null; r.render(); });
        MF.slider(box, { id: "forget-recall", label: "Deletion recall (share of stale facts caught)", min: 0, max: 100, step: 5, value: 70, fmt: function (v) { return v + "%"; } }, function (v) { r.state.rec = v / 100; r.lastOut = null; r.render(); });
      },
      stages: [
        { t: "Facts arrive", c: "Six new assertions per step, forever. Nothing here is controversial: this is what a long-running agent does." },
        { t: "Facts go stale", c: "Each one stays true for an exponentially distributed time, at rate λ. A constant hazard is the simplest assumption that is not obviously wrong." },
        { t: "The store grows linearly", c: "N(t) = a·t. Append-only means the record count is a straight line with no ceiling." },
        { t: "True facts saturate", c: "The number of currently true facts converges to a/λ. Arrivals and expiries balance, and the true set stops growing." },
        { t: "The ratio", c: "One line grows without bound and the other flattens. Their ratio is the fraction of your memory that is actually true." },
        { t: "ρ(t) ≈ 1/λt", c: "The truth density of an append-only store decays like 1/t. After ten fact-lifetimes about one record in ten is current; after a hundred, one in a hundred." },
        { t: "With deletion", c: "Catch a share of the stale records and the curve flattens. Deletion recall is the single parameter that decides whether the store rots." }
      ],
      frame: function (i, N, r) {
        var lam = r.state.lam, rec = r.state.rec, s = "";
        var g1 = N ? [52, 40, 290, 180] : [70, 40, 360, 250];
        var g2 = N ? [52, 330, 290, 180] : [560, 40, 360, 250];
        var tEnd = i === 0 ? 30 : TMAX;
        var nMax = A * TMAX;
        function axes(g, ttl, ylab0, ylab1) {
          var o = L(g[0], g[1], g[0], g[1] + g[3], { stroke: C.faint }) + L(g[0], g[1] + g[3], g[0] + g[2], g[1] + g[3], { stroke: C.faint });
          o += T(g[0], g[1] - 14, ttl, { size: 13.5, fill: C.dim });
          o += T(g[0] - 8, g[1] + 5, ylab1, { size: 12, anchor: "end", fill: C.faint });
          o += T(g[0] - 8, g[1] + g[3], ylab0, { size: 12, anchor: "end", fill: C.faint });
          o += T(g[0], g[1] + g[3] + 20, "0", { size: 12, fill: C.faint });
          o += T(g[0] + g[2], g[1] + g[3] + 20, TMAX + " steps", { size: 12, anchor: "end", fill: C.faint });
          return o;
        }
        function line(g, f, tmax, ymax, col, o) {
          var d = "";
          for (var q = 0; q <= 80; q++) { var t = tmax * q / 80; d += (q ? " L" : "M") + n1(g[0] + t / TMAX * g[2]) + " " + n1(g[1] + g[3] - clamp(f(t) / ymax, 0, 1) * g[3]); }
          return P(d, { stroke: col, sw: (o && o.sw) || 2.2, dash: o && o.dash });
        }
        s += axes(g1, "records in the store", "0", fmt(nMax));
        s += line(g1, function (t) { return A * t; }, tEnd, nMax, C.amber);
        s += T(g1[0] + (tEnd / TMAX) * g1[2] - 6, g1[1] + g1[3] - (A * tEnd / nMax) * g1[3] - 10, i === 0 ? "+6 per step" : "all records, N(t) = a·t", { size: 13, anchor: "end", fill: C.amber });
        if (i === 1) s += tw(g1[0] + 14, g1[1] + 30, "each fact stays true for an exponential time with rate λ = " + lam.toFixed(2), N ? 170 : 220, 19, { size: 13.5, fill: C.dim });
        if (i >= 3) {
          s += line(g1, function (t) { return nTrue(t, lam); }, TMAX, nMax, C.mint);
          var asy = A / lam;
          s += L(g1[0], g1[1] + g1[3] - clamp(asy / nMax, 0, 1) * g1[3], g1[0] + g1[2], g1[1] + g1[3] - clamp(asy / nMax, 0, 1) * g1[3], { stroke: C.mint, dash: "4 4", sw: 1 });
          s += T(g1[0] + g1[2] - 4, g1[1] + g1[3] - clamp(asy / nMax, 0, 1) * g1[3] - 8, "true facts → a/λ = " + fmt(asy), { size: 13, anchor: "end", fill: C.mint });
        }
        if (i >= 4) {
          s += axes(g2, "share of records still true, ρ(t)", "0", "1");
          s += line(g2, function (t) { return rhoA(t, lam); }, TMAX, 1, C.rose);
          s += L(g2[0] + g2[2] - 190, g2[1] + 40, g2[0] + g2[2] - 170, g2[1] + 40, { stroke: C.rose, sw: 2.2 }) + T(g2[0] + g2[2] - 162, g2[1] + 45, "append-only", { size: 13, fill: C.rose });
          if (i >= 5) {
            s += line(g2, function (t) { return Math.min(1, 1 / (lam * Math.max(t, 1e-3))); }, TMAX, 1, C.faint, { sw: 1.3, dash: "3 4" });
            var t10 = 10 / lam;
            if (t10 <= TMAX) {
              var px = g2[0] + t10 / TMAX * g2[2], py = g2[1] + g2[3] - rhoA(t10, lam) * g2[3];
              s += Ci(px, py, 5, { fill: C.rose });
              s += Ci(g2[0] + g2[2] - 190, g2[1] + 16, 5, { fill: C.rose });
              s += T(g2[0] + g2[2] - 180, g2[1] + 21, "λt = 10: about 1 in 10", { size: 13, fill: C.dim });
            } else s += T(g2[0] + 12, g2[1] + g2[3] - 14, "λt reaches " + (lam * TMAX).toFixed(0) + " at the right edge", { size: 13, fill: C.dim });
          }
          if (i >= 6) {
            s += line(g2, function (t) { return rhoM(t, lam, rec); }, TMAX, 1, C.mint);
            s += L(g2[0] + g2[2] - 190, g2[1] + 62, g2[0] + g2[2] - 170, g2[1] + 62, { stroke: C.mint, sw: 2.2 }) + T(g2[0] + g2[2] - 162, g2[1] + 67, "deletion, " + Math.round(rec * 100) + "% caught", { size: 13, fill: C.mint });
          }
        } else {
          s += R(g2[0] - 40, g2[1] - 30, g2[2] + 40, g2[3] + 60, { fill: "none", stroke: C.line, dash: "4 4" });
          s += tw(g2[0] - 24, g2[1] + 20, "the ratio of the two lines will appear here", g2[2] - 10, 20, { size: 14, fill: C.faint });
        }
        return s;
      }
    });
  })();
})();
