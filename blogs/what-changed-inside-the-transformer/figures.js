/* ==========================================================================
   What Changed Inside the Transformer? Figures.
   Same contract as the series' other posts: one Reel engine drives every
   animated figure (Previous / Play-Pause / Next, 0.5x-1x-2x, a stage counter,
   autoplay only while on screen, a gentle resume after manual stepping,
   prefers-reduced-motion honoured). Every stage is a complete frame; the hand-off
   to the next stage is a cross-fade over the last 18% of the stage.
   Colours are --fx-* custom properties written into inline styles, so the
   figures re-theme live with the site toggle. Narrow layouts below 600px.
   ========================================================================== */
(() => {
  "use strict";
  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const easeIO = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));
  const seg = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1));

  /* ---------- theme-aware palette ---------- */
  const V = n => "var(--fx-" + n + ")";
  const C = {
    ink: V("txt"), dim: V("dim"), faint: V("faint"), line: V("axis"), grid: V("grid"),
    accent: V("mint"), warm: V("amber"), cool: V("sky"), red: V("rose"), violet: V("violet"),
    box: V("card"), boxLine: V("card-line"), off: V("empty"), bg: "var(--pm-bg, " + V("deep") + ")"
  };
  const SANS = "Geist, sans-serif", MONO = "Geist Mono, monospace";

  /* ---------- SVG string helpers (paint goes through style so var() resolves) ---------- */
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const paint = o => {
    let s = "";
    if (o.fill) s += "fill:" + o.fill + ";";
    if (o.stroke) s += "stroke:" + o.stroke + ";";
    if (o.fo != null) s += "fill-opacity:" + o.fo + ";";
    return ' style="' + s + '"';
  };
  const chw = (size, mono) => size * (mono ? 0.6 : 0.52);
  function lines(s, maxW, size, mono) {
    if (!maxW) return [String(s)];
    const out = []; let cur = "";
    String(s).split(" ").forEach(w => {
      const t = cur ? cur + " " + w : w;
      if (cur && t.length * chw(size, mono) > maxW) { out.push(cur); cur = w; } else cur = t;
    });
    if (cur) out.push(cur);
    return out;
  }
  /* text: o = { s size, w weight, c colour, a anchor, m mono, ls, op, maxW, lh } */
  function T(x, y, s, o) {
    o = o || {};
    const size = o.s || 12.5, a = o.a === "middle" ? "middle" : o.a === "end" ? "end" : "start";
    let h = '<text x="' + x + '" y="' + y + '" font-family="' + (o.m ? MONO : SANS) + '" font-size="' + size +
      '" font-weight="' + (o.w || 400) + '" text-anchor="' + a + '"' + (o.ls ? ' letter-spacing="' + o.ls + '"' : "") +
      (o.op != null ? ' opacity="' + o.op + '"' : "") + paint({ fill: o.c || C.ink }) + ">";
    const ls = lines(s, o.maxW, size, o.m);
    if (ls.length === 1) h += esc(ls[0]);
    else { const lh = o.lh || Math.round(size * 1.45); ls.forEach((l, i) => { h += '<tspan x="' + x + '" dy="' + (i ? lh : 0) + '">' + esc(l) + "</tspan>"; }); }
    return h + "</text>";
  }
  const nLines = (s, maxW, size, mono) => lines(s, maxW, size, mono).length;
  /* rect: o = { fill, stroke, sw, r, op, dash, tint } */
  function R(x, y, w, h, o) {
    o = o || {};
    let fill = o.fill || "none", stroke = o.stroke || "none", fo = null;
    if (o.tint) { fill = o.tint; stroke = o.stroke || o.tint; fo = o.fo != null ? o.fo : 0.13; }
    else if (o.fo != null) fo = o.fo;
    return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + Math.max(0, h) + '" rx="' + (o.r == null ? 3 : o.r) +
      '" stroke-width="' + (o.sw || 1) + '"' + (o.op != null ? ' opacity="' + o.op + '"' : "") + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") +
      paint({ fill, stroke, fo }) + "/>";
  }
  function L(x1, y1, x2, y2, o) {
    o = o || {};
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke-width="' + (o.sw || 1) + '"' +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + (o.op != null ? ' opacity="' + o.op + '"' : "") +
      (o.cap ? ' stroke-linecap="' + o.cap + '"' : "") + paint({ stroke: o.c || C.line }) + "/>";
  }
  function P(d, o) {
    o = o || {};
    return '<path d="' + d + '" stroke-width="' + (o.sw || 1) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") +
      (o.op != null ? ' opacity="' + o.op + '"' : "") + (o.cap ? ' stroke-linecap="' + o.cap + '"' : "") +
      ' stroke-linejoin="round"' + paint({ fill: o.fill || "none", stroke: o.c || C.line, fo: o.fo }) + "/>";
  }
  function O(cx, cy, r, o) {
    o = o || {};
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke-width="' + (o.sw || 1) + '"' +
      (o.op != null ? ' opacity="' + o.op + '"' : "") + paint({ fill: o.fill || "none", stroke: o.stroke || "none", fo: o.fo }) + "/>";
  }
  const arrowHead = (x, y, dir, col, s) => { s = s || 6; // dir: "r", "l", "u", "d"
    const d = dir === "r" ? [[x - s, y - s * 0.7], [x - s, y + s * 0.7]] : dir === "l" ? [[x + s, y - s * 0.7], [x + s, y + s * 0.7]]
      : dir === "u" ? [[x - s * 0.7, y + s], [x + s * 0.7, y + s]] : [[x - s * 0.7, y - s], [x + s * 0.7, y - s]];
    return P("M " + d[0][0] + " " + d[0][1] + " L " + x + " " + y + " L " + d[1][0] + " " + d[1][1] + " Z", { c: col, fill: col });
  };
  function fmtBytes(b) {
    const u = ["B", "KiB", "MiB", "GiB", "TiB"]; let i = 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return (b >= 100 ? b.toFixed(0) : b >= 10 ? b.toFixed(1) : b.toFixed(2)) + " " + u[i];
  }
  function fmtNum(n) {
    if (n >= 1e12) return (n / 1e12).toFixed(2) + "T";
    if (n >= 1e9) return (n / 1e9).toFixed(n / 1e9 >= 100 ? 0 : 2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
    return String(Math.round(n));
  }
  const fmtTok = s => (s >= 1048576 ? s / 1048576 + "M" : s >= 1024 ? s / 1024 + "k" : String(s));

  /* ==========================================================================
     Reel engine for SVG-string figures
     spec = { stages: [labels], dwell, size: N => [W, H], draw: (i, N) => svg children,
              note: i => html (optional), variants: { attr, initial } (optional) }
     ========================================================================== */
  const reels = [];
  class Reel {
    constructor(host, spec) {
      this.host = host; this.spec = spec; this.n = spec.stages.length;
      this.dwell = spec.dwell || 4200; this.phase = 0; this.speed = 1;
      this.wantPlay = !REDUCE; this.onScreen = false; this.tween = null; this.resumeAt = 0;
      this.lastTxt = ""; this.lastW = 0; this.cache = new Map(); this.keyA = ""; this.keyB = ""; this.noteOn = -1;
      this.stageEl = host.querySelector(".animation-stage");
      this.stageEl.style.position = "relative";
      this.A = document.createElement("div"); this.B = document.createElement("div");
      this.B.style.cssText = "position:absolute;left:0;top:0;width:100%;pointer-events:none;opacity:0";
      this.A.setAttribute("role", "img"); this.A.setAttribute("aria-label", host.getAttribute("aria-label") || "");
      this.B.setAttribute("aria-hidden", "true");
      this.stageEl.appendChild(this.A); this.stageEl.appendChild(this.B);
      if (spec.note) {
        this.notes = document.createElement("div"); this.notes.className = "fig-notes"; this.notes.setAttribute("aria-live", "polite");
        this.stageEl.insertAdjacentElement("afterend", this.notes);
        this.buildNotes();
      }
      this.layout();
      this.buildControls();
      if (spec.setup) spec.setup(host, this);
      this.render();
      new ResizeObserver(() => { if (this.layout()) this.render(); }).observe(this.stageEl);
      io.observe(host);
      reels.push(this);
    }
    buildNotes() {
      this.notes.innerHTML = "";
      for (let i = 0; i < this.n; i++) { const p = document.createElement("p"); p.innerHTML = this.spec.note(i); this.notes.appendChild(p); }
      this.noteOn = -1;
    }
    layout() {
      const w = this.stageEl.clientWidth || 900;
      if (Math.abs(w - this.lastW) < 0.5) return false;
      this.lastW = w;
      const N = w < 600;
      if (N !== this.narrow) { this.narrow = N; this.flush(); }
      return true;
    }
    flush() { this.cache.clear(); this.keyA = this.keyB = ""; }
    svg(i) {
      const key = i + "|" + (this.narrow ? 1 : 0) + "|" + (this.spec.key ? this.spec.key() : "");
      if (!this.cache.has(key)) {
        const sz = this.spec.size(this.narrow);
        this.cache.set(key, '<svg viewBox="0 0 ' + sz[0] + " " + sz[1] + '" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto;overflow:visible">' +
          this.spec.draw(i, this.narrow) + "</svg>");
      }
      return [key, this.cache.get(key)];
    }
    buildControls() {
      const bar = document.createElement("div");
      bar.className = "animation-controls"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Animation controls");
      const mk = (label, attrs) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; for (const k in attrs) b.setAttribute(k, attrs[k]); bar.appendChild(b); return b; };
      this.prevBtn = mk("Previous", { "data-action": "previous", "aria-label": "Previous stage" });
      this.playBtn = mk(this.wantPlay ? "Pause" : "Play", { "data-action": "play-pause", "aria-label": this.wantPlay ? "Pause animation" : "Play animation", "aria-pressed": String(this.wantPlay) });
      this.nextBtn = mk("Next", { "data-action": "next", "aria-label": "Next stage" });
      this.speedBtns = [0.5, 1, 2].map(s => mk(s + "x", { "data-speed": String(s), "aria-label": "Play at " + s + " times speed", "aria-pressed": String(s === 1) }));
      this.status = document.createElement("span"); this.status.className = "animation-status"; this.status.setAttribute("aria-live", "polite");
      bar.appendChild(this.status);
      this.prevBtn.onclick = () => this.step(-1);
      this.nextBtn.onclick = () => this.step(1);
      this.playBtn.onclick = () => this.setPlay(!this.wantPlay);
      this.speedBtns.forEach(b => b.onclick = () => { this.speed = parseFloat(b.dataset.speed); this.speedBtns.forEach(o => o.setAttribute("aria-pressed", String(o === b))); });
      (this.notes || this.stageEl).insertAdjacentElement("afterend", bar);
    }
    setPlay(v) {
      this.wantPlay = v; this.resumeAt = 0;
      this.playBtn.textContent = v ? "Pause" : "Play";
      this.playBtn.setAttribute("aria-pressed", String(v));
      this.playBtn.setAttribute("aria-label", v ? "Pause animation" : "Play animation");
    }
    pause() { const was = this.wantPlay; this.setPlay(false); if (was) this.resumeAt = performance.now() + 14000; }
    step(dir) {
      this.pause();
      const cur = this.phase, target = dir > 0 ? Math.floor(cur + 1e-6) + 1 : Math.ceil(cur - 1e-6) - 1;
      if (REDUCE) { this.phase = ((target % this.n) + this.n) % this.n; this.tween = null; this.render(); }
      else this.tween = { from: cur, to: target, t: 0, dur: 520 };
    }
    advance(dt) {
      if (this.tween) {
        this.tween.t += dt;
        const k = easeIO(clamp(this.tween.t / this.tween.dur, 0, 1));
        this.phase = lerp(this.tween.from, this.tween.to, k);
        if (k >= 1) { this.phase = ((this.tween.to % this.n) + this.n) % this.n; this.tween = null; }
        this.render(); return;
      }
      if (!(this.wantPlay && this.onScreen)) { if (this.resumeAt && performance.now() > this.resumeAt) this.setPlay(true); return; }
      this.phase += (dt / this.dwell) * this.speed;
      while (this.phase >= this.n) this.phase -= this.n;
      this.render();
    }
    render() {
      const p = ((this.phase % this.n) + this.n) % this.n;
      const i = Math.floor(p), u = p - i, j = (i + 1) % this.n;
      const k = REDUCE ? 0 : seg(u, 0.82, 1);
      const a = this.svg(i);
      if (a[0] !== this.keyA) { this.A.innerHTML = a[1]; this.keyA = a[0]; }
      if (k > 0) {
        const b = this.svg(j);
        if (b[0] !== this.keyB) { this.B.innerHTML = b[1]; this.keyB = b[0]; }
        this.B.style.opacity = k.toFixed(3); this.A.style.opacity = (1 - k).toFixed(3);
      } else if (this.B.style.opacity !== "0") { this.B.style.opacity = "0"; this.A.style.opacity = "1"; }
      const shown = k > 0.5 ? j : i;
      if (this.notes && shown !== this.noteOn) {
        [...this.notes.children].forEach((el, q) => el.classList.toggle("on", q === shown));
        this.noteOn = shown;
      }
      const lab = this.spec.stages[shown];
      const txt = "Stage " + String(shown + 1).padStart(2, "0") + " / " + this.n + (lab ? " · " + lab : "");
      if (txt !== this.lastTxt) { this.status.textContent = txt; this.lastTxt = txt; }
    }
    rerender() { this.flush(); this.render(); }
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    const r = reels.find(x => x.host === e.target); if (r) r.onScreen = e.intersectionRatio > 0.25;
  }), { threshold: [0, 0.25, 0.6] });
  let prev = performance.now();
  (function loop(now) { const dt = Math.min(60, now - prev); prev = now; for (const r of reels) r.advance(dt); requestAnimationFrame(loop); })(prev);

  /* toggles above a figure (normalization placement, model shape) */
  function wireToggles(host, reel, attr, onPick) {
    host.querySelectorAll(".fig-toggles button").forEach(b => b.addEventListener("click", () => {
      host.querySelectorAll(".fig-toggles button").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      onPick(b.getAttribute(attr));
      if (reel.notes) reel.buildNotes();
      reel.rerender();
    }));
  }

  const SPECS = {};

  /* ==========================================================================
     FIG 01: the morph, one edit at a time
     ========================================================================== */
  SPECS.morph = (() => {
    function spec(f) {
      const s = {
        inputLabel: f <= 2 ? "Token embedding + positional embedding" : "Token embedding",
        inputNote: f === 0 ? "sinusoidal, added once at the input" : (f <= 2 ? "added once at the input" : "position now enters inside attention"),
        attn: { norm: f === 0 ? null : (f <= 1 ? "LayerNorm" : "RMSNorm"), streamNorm: f === 0 ? "LayerNorm" : null,
                title: "Multi-head attention", lines: ["8 query heads · 8 KV heads", "dropout p = 0.1", "bias on Q, K, V, O"] },
        ffn: { norm: f === 0 ? null : (f <= 1 ? "LayerNorm" : "RMSNorm"), streamNorm: f === 0 ? "LayerNorm" : null,
               title: "Feed-forward network", lines: ["ReLU · 2 matrices · d_ff = 4d", "dropout p = 0.1"] }
      };
      if (f >= 3) s.attn.lines[0] = "8 query heads · 8 KV heads · RoPE on Q, K";
      if (f >= 4) { s.attn.lines = s.attn.lines.filter(l => l.indexOf("dropout") < 0); s.ffn.lines = s.ffn.lines.filter(l => l.indexOf("dropout") < 0); }
      if (f >= 5) s.attn.lines = s.attn.lines.filter(l => l.indexOf("bias") < 0);
      if (f >= 6) { s.ffn.title = "SwiGLU feed-forward"; s.ffn.lines = ["SiLU gate ⊙ value · 3 matrices", "d_ff = 8d/3"]; }
      if (f >= 7) { s.attn.title = "Grouped-query attention"; s.attn.lines[0] = "32 query heads · 8 KV heads · RoPE"; }
      if (f >= 8) s.attn.lines.push("RMSNorm on Q and K");
      if (f >= 9) s.attn.lines.push("sliding window 4096 in 3 of every 4 layers");
      if (f >= 10) { s.ffn.title = "Mixture of experts"; s.ffn.lines = ["256 SwiGLU experts · top-8 routed", "router: one d × N matrix"]; }
      if (f >= 11) s.ffn.lines.push("+ 1 shared expert, always active");
      if (f >= 12) s.attn.lines.push("output gate σ(·) · attention sink logit");
      return s;
    }
    const META = [
      ["2017 · the original block", null, "<b>The starting point.</b> Position is a sinusoid added to the embedding. Normalization sits <em>after</em> each residual add, on the identity path (red). The feed-forward network is two matrices with ReLU between them, and dropout is everywhere."],
      ["Edit 1 · pre-norm", "norm", "<b>Move normalization onto the branch.</b> The residual path (green) becomes a plain identity, so gradients reach layer 1 without passing through a normalization per layer. GPT-2 already did this in 2019."],
      ["Edit 2 · RMSNorm", "norm", "<b>Delete the mean.</b> RMSNorm keeps the rescaling and drops the re-centring and the shift. One reduction across features instead of two, twice per block, for every token."],
      ["Edit 3 · RoPE", "attn", "<b>Position moves inside attention.</b> Each layer rotates its own queries and keys by an angle proportional to position. The inner product then depends only on the offset."],
      ["Edit 4 · no dropout", "both", "<b>Nothing to overfit.</b> Dropout was built for many passes over small datasets. Pretraining is a single pass over trillions of tokens, so it buys nothing and costs throughput."],
      ["Edit 5 · no biases", "attn", "<b>Drop the bias vectors.</b> After a normalization with its own learned scale, an additive bias is largely redundant. gpt-oss is the notable model that kept them."],
      ["Edit 6 · SwiGLU", "ffn", "<b>The feed-forward network learns to gate.</b> Two matrices become three: a gate path, a value path and an elementwise product. Shrinking d_ff to 8d/3 keeps the parameter count of the old 4d design."],
      ["Edit 7 · grouped-query attention", "attn", "<b>Fewer keys and values than queries.</b> Thirty-two query heads share eight KV heads. The KV cache and the bytes read per decoding step drop fourfold."],
      ["Edit 8 · QK-norm", "attn", "<b>Bound the attention logits.</b> Normalizing q and k per head caps the logit scale, whatever the projections learn."],
      ["Edit 9 · sliding window", "attn", "<b>Most layers stop looking far.</b> Three layers in four attend only to the last 4096 tokens, so their KV cache stops growing. The fourth keeps a global view."],
      ["Edit 10 · mixture of experts", "ffn", "<b>Parameters without FLOPs.</b> One feed-forward network becomes 256, and a router picks eight per token. Capacity scales with the expert count; compute scales with the eight that run."],
      ["Edit 11 · shared expert", "ffn", "<b>One expert every token uses.</b> Some computation is universal. An always-on expert saves the routed experts from each relearning it."],
      ["Edit 12 · gates and sinks", "attn", "<b>Let attention say nothing.</b> Softmax weights must sum to one. A learned sink logit or a sigmoid output gate gives a head with nothing to retrieve a legitimate way to do nothing."],
      ["2026 · a frontier block", null, "<b>Same skeleton.</b> Attention, residual add, feed-forward, residual add: the 2017 control flow. Almost every part inside it has been replaced, mostly for memory, stability or serving cost."]
    ];
    function layout(f, N) {
      const s = spec(f), focus = META[f][1];
      const SP = N ? 22 : 150, BX = N ? 52 : 250, BW = N ? 318 : 560, lineH = N ? 17 : 19, ls = N ? 12 : 12.5;
      let g = "", y;
      g += T(N ? 16 : 40, N ? 22 : 30, META[f][0], { s: 13, w: 600, c: C.dim });
      // stage rail
      for (let i = 0; i < 14; i++) {
        const on = i <= f, cur = i === f;
        const x = N ? 16 + i * 25 : 862, yy = N ? 34 : 54 + i * 22;
        g += R(x, yy, 14, 14, { r: 2, fill: cur ? C.accent : on ? C.accent : C.off, fo: cur ? 1 : on ? 0.35 : 1, stroke: cur ? C.accent : "none" });
      }
      if (!N) g += T(869, 54 + 14 * 22 + 6, "edits", { s: 11.5, a: "middle", c: C.dim });
      // input
      const iy = N ? 62 : 52, ix = N ? 8 : BX - 60, iw = N ? 362 : BW + 60;
      g += R(ix, iy, iw, 46, { fill: C.box, stroke: f <= 3 ? C.warm : C.boxLine, sw: f === 3 ? 1.8 : 1 });
      g += T(ix + 14, iy + 20, s.inputLabel, { s: 13.5, w: 600 });
      g += T(ix + 14, iy + 37, s.inputNote, { s: ls, c: f === 3 ? C.warm : C.dim });
      y = iy + 46 + 30;
      g += L(SP, iy + 46, SP, y, { c: C.line, sw: 3 });
      const unit = (u, key) => {
        const isFocus = focus === key || focus === "both", nf = focus === "norm";
        const top = y; let yy = top, out = "";
        const coreLines = []; u.lines.forEach(l => lines("· " + l, BW - 28, ls).forEach(q => coreLines.push(q)));
        if (u.norm) {
          out += R(BX, yy - 17, BW, 34, nf ? { tint: C.accent, sw: 1.8 } : { fill: C.box, stroke: C.boxLine });
          out += T(BX + 14, yy + 5, u.norm, { s: 13, w: 600, c: nf ? C.accent : C.ink });
          out += T(BX + BW - 14, yy + 5, "inside the branch", { s: ls, a: "end", c: C.dim });
          yy += 46;
        }
        const hCore = 32 + coreLines.length * lineH;
        out += R(BX, yy - 17, BW, hCore, isFocus ? { tint: C.cool, sw: 1.8 } : { fill: C.box, stroke: C.boxLine });
        out += T(BX + 14, yy + 4, u.title, { s: 14.5, w: 600, c: isFocus ? C.cool : C.ink });
        coreLines.forEach((l, i) => { out += T(BX + 14, yy + 24 + i * lineH, l, { s: ls, c: isFocus ? C.ink : C.dim }); });
        const coreBot = yy - 17 + hCore, bot = coreBot + 24;
        out += P("M " + SP + " " + top + " H " + (BX - 2), { c: C.line, sw: 1.4 }) + arrowHead(BX - 1, top, "r", C.line, 5);
        if (u.norm) out += L(BX + 30, top + 17, BX + 30, top + 29, { c: C.line, sw: 1.4 });
        out += P("M " + (BX + 30) + " " + coreBot + " V " + bot + " H " + (SP + 14), { c: C.line, sw: 1.4 }) + arrowHead(SP + 14, bot, "l", C.line, 5);
        out += L(SP, top, SP, bot - 13, { c: nf ? C.accent : C.line, sw: nf ? 3.5 : 3 });
        out += O(SP, bot, 13, { fill: C.bg, stroke: C.line, sw: 1.6 }) + T(SP, bot + 5, "+", { s: 16, a: "middle", w: 600 });
        y = bot + 13;
        if (u.streamNorm) {
          const bx = N ? 4 : SP - 140, bw = N ? 250 : 280;
          out += L(SP, y, SP, y + 12, { c: C.red, sw: 3 });
          out += R(bx, y + 12, bw, 32, { tint: C.red, sw: 1.4 });
          out += T(bx + bw / 2, y + 33, u.streamNorm + " on the residual path", { s: ls, a: "middle", w: 600, c: C.red });
          y += 44;
        }
        y += 28;
        return out;
      };
      g += unit(s.attn, "attn");
      g += L(SP, y - 28, SP, y, { c: C.line, sw: 3 });
      g += unit(s.ffn, "ffn");
      g += L(SP, y - 28, SP, y - 6, { c: C.line, sw: 3 }) + arrowHead(SP, y - 2, "d", C.line, 6);
      g += T(SP + 16, y - 6, "to the next block · " + (f >= 9 ? "64" : f >= 6 ? "32" : "12") + " layers", { s: ls, c: C.dim });
      return { g, h: y + 12 };
    }
    const HN = {};
    const height = N => { if (!HN[N]) { let m = 0; for (let f = 0; f < 14; f++) m = Math.max(m, layout(f, N).h); HN[N] = m; } return HN[N]; };
    return {
      stages: META.map(m => m[0]), dwell: 4600,
      size: N => [N ? 380 : 900, height(N)],
      draw: (i, N) => layout(i, N).g,
      note: i => META[i][2]
    };
  })();

  /* ==========================================================================
     FIG 02: the residual stream under three placements
     ========================================================================== */
  SPECS.stream = (() => {
    const NL = 24;
    const MODEL = {
      post: { name: "Post-LN (2017)", norm: () => 1, grad: l => Math.pow(0.86, NL - l), col: C.red,
              blurb: "The norm sits on the identity path. The stream is renormalized every layer, so its scale stays flat, but the backward pass goes through one normalization per layer and the gradient reaching early layers shrinks." },
      pre: { name: "Pre-LN (GPT-2 onward)", norm: l => Math.sqrt(1 + l * 0.62), grad: () => 1, col: C.accent,
             blurb: "The norm moves onto the branch. Gradients travel a pure identity path, so depth is cheap, but the residual norm grows like √ℓ and later layers have less relative influence." },
      sandwich: { name: "Pre + post norm on the branch", norm: l => Math.sqrt(1 + l * 0.17), grad: () => 1, col: C.cool,
                  blurb: "Normalize the sublayer's input and its output, both inside the branch. The identity path stays clean and each delta is scale-controlled, so the stream grows far more slowly. Gemma 3 and Olmo 2 and 3 sit in this family." }
    };
    let variant = "pre";
    const stages = []; for (let f = 0; f < 13; f++) stages.push(f === 0 ? "setup" : f < 12 ? "layer " + Math.round((f / 11) * NL) : "all 24 layers");
    function schematic(ox, oy, w, N) {
      const post = variant === "post", ls = N ? 12 : 12.5;
      const sx = ox + 22, bx = ox + 66, bw = Math.min(w - 80, 200);
      let g = T(ox, oy, "One block, drawn for this placement", { s: ls, c: C.dim });
      const boxes = post ? [["sublayer F", C.cool]] : variant === "pre" ? [["Norm", C.accent], ["sublayer F", C.cool]] : [["Norm", C.accent], ["sublayer F", C.cool], ["Norm", C.accent]];
      const by0 = oy + 22, top = by0 + 17;
      g += T(sx, oy + 26, "x", { s: 13, w: 600, a: "middle" });
      let yy = by0;
      boxes.forEach((b, i) => {
        g += R(bx, yy, bw, 34, { tint: b[1], sw: 1.4 });
        g += T(bx + bw / 2, yy + 22, b[0], { s: 13, a: "middle", w: 600, c: b[1] });
        if (i) g += L(bx + 24, yy - 10, bx + 24, yy, { c: C.line, sw: 1.4 });
        yy += 44;
      });
      const lastBot = yy - 10, addY = lastBot + 24;
      g += P("M " + sx + " " + top + " H " + (bx - 2), { c: C.line, sw: 1.4 }) + arrowHead(bx - 1, top, "r", C.line, 5);
      g += P("M " + (bx + 24) + " " + lastBot + " V " + addY + " H " + (sx + 13), { c: C.line, sw: 1.4 }) + arrowHead(sx + 13, addY, "l", C.line, 5);
      g += L(sx, oy + 32, sx, addY - 12, { c: post ? C.line : C.accent, sw: 3.5 });
      g += O(sx, addY, 12, { fill: C.bg, stroke: C.line, sw: 1.5 }) + T(sx, addY + 5, "+", { s: 15, a: "middle" });
      let end = addY + 12;
      if (post) {
        g += L(sx, end, sx, end + 12, { c: C.red, sw: 3.5 });
        g += R(ox, end + 12, 160, 32, { tint: C.red, sw: 1.4 }) + T(ox + 80, end + 33, "LayerNorm", { s: 13, a: "middle", w: 600, c: C.red });
        g += L(sx, end + 44, sx, end + 60, { c: C.red, sw: 3.5 });
        end += 60;
      } else { g += L(sx, end, sx, end + 16, { c: C.accent, sw: 3.5 }); end += 16; }
      g += T(ox, end + 26, post ? "The norm sits on the residual path, so every backward pass goes through it." :
        "The identity path is untouched, so the gradient reaches layer 1 without passing through a norm.", { s: ls, c: post ? C.red : C.accent, maxW: w });
      return g;
    }
    function draw(f, N) {
      const M = MODEL[variant];
      const shown = f >= 12 ? NL : Math.min(NL, Math.round((f / 11) * NL));
      const x0 = N ? 44 : 64, x1 = N ? 362 : 520, yt = N ? 74 : 84, yb = N ? 250 : 320, maxN = 4.2, ls = N ? 12 : 12.5;
      let g = T(N ? 16 : x0 - 30, yt - 46, "‖x‖ of the residual stream across depth", { s: 13.5, w: 600 });
      g += T(N ? 16 : x0 - 30, yt - 26, M.name + " · schematic", { s: ls, c: M.col, w: 600 });
      g += L(x0, yb, x1, yb, { c: C.line }) + L(x0, yt, x0, yb, { c: C.line });
      for (let t = 1; t <= 4; t++) {
        const yy = yb - (t / maxN) * (yb - yt);
        g += L(x0, yy, x1, yy, { c: C.grid, dash: "2 5" }) + T(x0 - 8, yy + 4, t + "×", { s: 12, a: "end", c: C.faint, m: true });
      }
      const X = l => x0 + (l / NL) * (x1 - x0), Y = v => yb - (v / maxN) * (yb - yt);
      for (let l = 1; l <= shown; l++) g += L(X(l), Y(M.norm(l - 1)), X(l), Y(M.norm(l)), { c: M.col, sw: 5, op: 0.35, cap: "round" });
      if (shown > 0) {
        let d = "M " + X(0) + " " + Y(M.norm(0)), d2 = "M " + X(0) + " " + Y(M.grad(0));
        for (let l = 1; l <= shown; l++) { d += " L " + X(l).toFixed(1) + " " + Y(M.norm(l)).toFixed(1); d2 += " L " + X(l).toFixed(1) + " " + Y(M.grad(l)).toFixed(1); }
        g += P(d, { c: M.col, sw: 2.4 }) + P(d2, { c: C.warm, sw: 2, dash: "5 4" });
        if (f < 12) {
          const px = X(shown), py = Y(M.norm(shown)), right = px > (x0 + x1) / 2;
          g += O(px, py, 5.5, { fill: M.col });
          g += T(px + (right ? -10 : 10), py - 12, "layer " + shown + " writes its delta", { s: ls, a: right ? "end" : "start", c: M.col, w: 600 });
        }
      }
      g += T((x0 + x1) / 2, yb + 22, "layer ℓ, 0 to 24", { s: 12, a: "middle", c: C.dim });
      const ly = yb + 46;
      g += L(x0, ly - 4, x0 + 22, ly - 4, { c: M.col, sw: 2.4 }) + T(x0 + 30, ly, "residual norm ‖x‖", { s: ls, c: C.dim });
      const lx2 = N ? x0 : x0 + 190, ly2 = N ? ly + 20 : ly;
      g += L(lx2, ly2 - 4, lx2 + 22, ly2 - 4, { c: C.warm, sw: 2, dash: "5 4" }) + T(lx2 + 30, ly2, "gradient reaching layer ℓ", { s: ls, c: C.dim });
      g += N ? schematic(16, 350, 350, N) : schematic(600, 50, 280, N);
      return g;
    }
    return {
      stages, dwell: 2400,
      size: N => (N ? [380, 640] : [900, 420]),
      key: () => variant,
      draw,
      note: f => (f === 0 ? "<b>Setup.</b> Every sublayer reads the stream, computes a delta and adds it back. Nothing is overwritten. Watch the size of the stream as the deltas pile up."
        : f < 12 ? "<b>Layer " + Math.round((f / 11) * NL) + " of 24.</b> " + MODEL[variant].blurb
          : "<b>All 24 layers.</b> " + MODEL[variant].blurb + " Switch placements above to compare: the two curves trade against each other."),
      setup(host, reel) { wireToggles(host, reel, "data-variant", v => { variant = v; }); }
    };
  })();

  /* ==========================================================================
     FIG 03: rotary position embeddings
     ========================================================================== */
  SPECS.rope = (() => {
    const META = [
      ["The problem", "<b>Attention cannot see order.</b> Shuffle the tokens and the outputs shuffle with them. Nothing in the mechanism tells the third token from the tenth."],
      ["Add a vector", "<b>Absolute embeddings.</b> Add a position vector to each token, once, at the input. Row <em>m</em> does not exist past the trained maximum, and the signal must survive every later layer."],
      ["The requirement", "<b>State what we want.</b> The logit between a query at <em>m</em> and a key at <em>n</em> should depend on the two vectors and on <em>m − n</em> alone."],
      ["Rotation, m = 0", "<b>Two dimensions at a time.</b> Rotate a coordinate pair by an angle proportional to position. At position 0 nothing moves."],
      ["Rotation, m = 3", "<b>Position becomes an angle.</b> The query at position 3 is rotated by 3θ. Its length is unchanged, so no information is lost and no scale is added."],
      ["The inner product", "<b>Absolute positions cancel.</b> Because R(a)ᵀR(b) = R(b − a), the dot product depends only on (n − m)θ and the vectors themselves."],
      ["Shift both", "<b>Translation invariance.</b> Move both tokens four positions later. Both dials advance, the angle between them is the same, and so is the logit."],
      ["Many frequencies", "<b>A clock with many hands.</b> Pair <em>i</em> gets its own frequency θᵢ = b^(−2i/d). Fast pairs resolve nearby offsets; slow pairs carry coarse long-range structure."],
      ["Logit against offset", "<b>What the model sees.</b> Summed over many pairs, the logit oscillates inside an envelope that decays with distance. The decay falls out of the geometric spacing."],
      ["The base sets the range", "<b>Why the base kept growing.</b> The slowest wavelength is close to 2πb tokens. Past it, offsets alias. Llama 2 used 10⁴, Llama 3 uses 5×10⁵, Qwen3 uses 10⁶."],
      ["YaRN", "<b>Stretch only what fails.</b> Fast pairs complete many periods in training and extrapolate fine. YaRN interpolates the slow pairs and leaves the fast ones alone."],
      ["NoPE", "<b>Or remove it.</b> The causal mask already breaks the symmetry. SmolLM3 and Trinity Large drop RoPE in their global layers and keep it in the local ones."]
    ];
    const theta = 0.42;
    function dial(cx, cy, r, ang, col, label, sw, N) {
      const x = cx + r * Math.cos(ang), y = cy - r * Math.sin(ang), right = Math.cos(ang) >= 0;
      let o = O(cx, cy, r, { stroke: C.grid, sw: 1 }) + L(cx, cy, x, y, { c: col, sw: sw || 2.4, cap: "round" }) + O(x, y, 4.5, { fill: col });
      if (label) o += T(x + (right ? 10 : -10), y - 8, label, { s: N ? 12 : 12.5, c: col, a: right ? "start" : "end", w: 600 });
      return o;
    }
    function draw(f, N) {
      const W = N ? 380 : 900, ls = N ? 12 : 12.5, mx = N ? 16 : 50, tw = W - 2 * mx;
      let g = T(mx, 30, META[f][0], { s: 13, w: 600, c: C.dim });
      if (f <= 1) {
        const toks = ["the", "cat", "sat", "on", "mat"], bw = N ? 60 : 96, st = N ? 72 : 120, bx = N ? 16 : 70;
        for (let i = 0; i < 5; i++) {
          g += R(bx + i * st, 60, bw, 40, { fill: C.box, stroke: C.boxLine }) + T(bx + i * st + bw / 2, 85, toks[i], { s: 14, a: "middle", w: 600 });
          if (f === 1) g += L(bx + i * st + bw / 2, 100, bx + i * st + bw / 2, 118, { c: C.warm, sw: 1.4 }) +
            R(bx + i * st, 118, bw, 30, { tint: C.warm }) + T(bx + i * st + bw / 2, 138, "p" + i, { s: 13, a: "middle", w: 600, c: C.warm, m: true });
        }
        if (f === 0) {
          const sh = [3, 0, 4, 1, 2];
          for (let j = 0; j < 5; j++) {
            g += R(bx + j * st, 190, bw, 40, { fill: C.box, stroke: C.boxLine }) + T(bx + j * st + bw / 2, 215, toks[sh[j]], { s: 14, a: "middle", w: 600, c: C.dim });
            const xa = bx + sh[j] * st + bw / 2, xb = bx + j * st + bw / 2;
            g += P("M " + xa + " 104 C " + xa + " 150, " + xb + " 140, " + xb + " 186", { c: C.red, sw: 1.3, op: 0.7 });
          }
          g += T(mx, 270, "Shuffle the input and the attention outputs shuffle the same way. The mechanism has no notion of third or tenth.", { s: ls + 0.5, c: C.red, maxW: tw });
          g += T(mx, N ? 330 : 312, "softmax(QKᵀ)V is equivariant under any permutation of the sequence", { s: ls, c: C.dim, maxW: tw, m: true });
        } else {
          const y0 = 178;
          g += R(mx, y0, tw, N ? 230 : 110, { tint: C.red });
          let yy = y0 + 28;
          ["Failure 1: row m does not exist for m ≥ S_max. GPT-2 could not read a 1025th token.",
           "Failure 2: position enters once, additively, and must survive every layer of mixing."].forEach(t => {
            g += T(mx + 16, yy, t, { s: ls + 0.5, c: C.red, maxW: tw - 32 }); yy += nLines(t, tw - 32, ls + 0.5) * 19 + 10; });
          g += T(mx + 16, yy, "And attention needs the offset m − n, not m and n separately.", { s: ls + 0.5, c: C.ink, maxW: tw - 32 });
        }
      } else if (f === 2) {
        g += R(mx, 56, tw, N ? 330 : 230, { fill: C.box, stroke: C.boxLine });
        g += T(mx + 20, 104, "⟨f(q, m), f(k, n)⟩ = g(q, k, m − n)", { s: N ? 16.5 : 26, w: 600, c: C.accent });
        let yy = N ? 150 : 152;
        [["Find an f whose inner product forgets absolute position.", C.ink], ["f must preserve norms, or the logit scale would change with position.", C.dim],
         ["f must act on each token separately, so it fuses into the projections.", C.dim], ["In 2D, the norm-preserving family is the rotations.", C.warm]].forEach((r, k) => {
          g += T(mx + 20, yy, r[0], { s: ls + 1, c: r[1], w: k === 3 ? 600 : 400, maxW: tw - 40 }); yy += nLines(r[0], tw - 40, ls + 1) * 19 + 10; });
      } else if (f >= 3 && f <= 6) {
        const m = f === 3 ? 0 : f === 4 ? 3 : f === 5 ? 5 : 9, n = f <= 4 ? null : f === 5 ? 2 : 6;
        const qa = 0.9, ka = 0.15, cx = N ? 170 : 230, cy = N ? 180 : 235, r = N ? 105 : 150;
        g += dial(cx, cy, r, qa, C.faint, "", 1.4, N);
        g += dial(cx, cy, r, qa + m * theta, C.accent, "q at m=" + m, 2.4, N);
        if (n != null) {
          g += dial(cx, cy, r, ka + n * theta, C.cool, "k at n=" + n, 2.4, N);
          const a1 = qa + m * theta, a2 = ka + n * theta, lo = Math.min(a1, a2), hi = Math.max(a1, a2), rr = N ? 46 : 66;
          g += P("M " + (cx + rr * Math.cos(lo)) + " " + (cy - rr * Math.sin(lo)) + " A " + rr + " " + rr + " 0 " + (hi - lo > Math.PI ? 1 : 0) + " 0 " + (cx + rr * Math.cos(hi)) + " " + (cy - rr * Math.sin(hi)), { c: C.warm, sw: 2.2, dash: "4 3" });
        }
        g += T(cx, cy + r + 26, "one coordinate pair of the head", { s: ls, a: "middle", c: C.dim });
        const px = N ? 16 : 480, py = N ? 345 : 90, pw = N ? 348 : 380;
        g += R(px, py, pw, N ? 200 : 260, { fill: C.box, stroke: C.boxLine });
        const big = N ? 16 : 18, t = (yy, s, o) => T(px + 20, yy, s, Object.assign({ maxW: pw - 40 }, o));
        if (f === 3) {
          g += t(py + 38, "f(q, m) = R(mθ) · q", { s: big, w: 600, c: C.accent, m: true });
          g += t(py + 72, "R(α) = [cos α  −sin α]", { s: ls + 0.5, c: C.dim, m: true }) + t(py + 92, "       [sin α   cos α]", { s: ls + 0.5, c: C.dim, m: true });
          g += t(py + 130, "‖R(α)q‖ = ‖q‖ for every α.", { s: ls + 0.5 }) + t(py + 154, "Position changes direction, never length.", { s: ls + 0.5, c: C.dim });
        } else if (f === 4) {
          g += t(py + 38, "m = 3, so rotate by 3θ", { s: big, w: 600, c: C.accent });
          g += t(py + 76, "Each position advances the dial by a fixed step.", { s: ls + 0.5 });
          g += t(py + 122, "Nothing is added to the vector. It is turned.", { s: ls + 0.5, c: C.dim });
        } else {
          g += t(py + 36, "⟨R(mθ)q, R(nθ)k⟩", { s: N ? 15 : 17, w: 600, m: true });
          g += t(py + 66, "= qᵀ R(mθ)ᵀ R(nθ) k", { s: N ? 14 : 15, c: C.dim, m: true });
          g += t(py + 96, "= qᵀ R((n − m)θ) k", { s: N ? 15 : 17, w: 600, c: C.accent, m: true });
          g += t(py + 136, f === 6 ? "m and n both advanced by 4." : "m and n appear only through their difference.", { s: ls + 0.5 });
          g += t(py + (N ? 176 : 166), f === 6 ? "The angle, and the logit, are unchanged." : "Relative position, for free.", { s: ls + 0.5, c: f === 6 ? C.warm : C.dim, w: f === 6 ? 600 : 400 });
        }
      } else if (f === 7) {
        const pairs = [0, 8, 20, 32, 48, 63], d = 128, b = 10000;
        pairs.forEach((i, k) => {
          const th = Math.pow(b, -2 * i / d), col = k < 2 ? C.accent : k < 4 ? C.cool : C.violet;
          const cx = N ? 66 + (k % 3) * 124 : 110 + k * 136, cy = N ? 110 + Math.floor(k / 3) * 170 : 150, r = N ? 42 : 50;
          g += dial(cx, cy, r, (16 * th * 6) % (2 * Math.PI), col, "", 2.2, N);
          g += T(cx, cy + r + 24, "pair " + i, { s: 12.5, a: "middle", w: 600 });
          g += T(cx, cy + r + 42, "λ ≈ " + fmtNum(2 * Math.PI / th) + " tokens", { s: 12, a: "middle", c: C.dim });
        });
        const y0 = N ? 430 : 300;
        const t7 = "θᵢ = b^(−2i/d) with b = 10,000 and d = 128. Pair 0 turns a full circle about every 6 tokens; pair 63 needs about 54,000.";
        g += T(mx, y0, t7, { s: ls + 0.5, maxW: tw });
        g += T(mx, y0 + nLines(t7, tw, ls + 0.5) * Math.round((ls + 0.5) * 1.45) + 10, "Together they encode position the way clock hands encode time: redundantly, at many scales.", { s: ls, c: C.dim, maxW: tw });
      } else if (f === 8) {
        const ax = N ? 30 : 70, ay = N ? 300 : 300, aw = N ? 330 : 780, ah = N ? 200 : 210;
        g += L(ax, ay, ax + aw, ay, { c: C.line }) + L(ax, ay - ah, ax, ay + 40, { c: C.line });
        let d = "";
        for (let o = 0; o <= 400; o++) {
          let v = 0; for (let i = 0; i < 16; i++) v += Math.cos(o * Math.pow(10000, -2 * (i * 4) / 128)) / 16;
          d += (o ? " L " : "M ") + (ax + (o / 400) * aw).toFixed(1) + " " + (ay - v * ah * 0.9).toFixed(1);
        }
        g += P(d, { c: C.accent, sw: 2 });
        g += T(mx, 62, "RoPE's contribution to the logit, averaged over 16 pairs, against the offset", { s: 13, w: 600, maxW: tw });
        g += T(ax, ay + 24, "0", { s: 12, c: C.dim, m: true }) + T(ax + aw, ay + 24, "offset m − n, up to 400", { s: 12, a: "end", c: C.dim });
        g += T(ax + 16, ay - ah + (N ? 14 : 6), "strong and oscillating near zero offset", { s: ls, c: C.accent, w: 600 });
        g += T(ax + aw, ay + 46, "the envelope decays with distance", { s: ls, a: "end", c: C.warm, w: 600 });
      } else if (f === 9) {
        const bases = [[10000, "Llama 2", C.dim], [500000, "Llama 3", C.cool], [1000000, "Qwen3", C.accent]];
        const maxw = 2 * Math.PI * 1000000, bx0 = N ? 16 : 180, bwMax = N ? 340 : 640, sc = w => bwMax * Math.pow(w / maxw, 0.42);
        bases.forEach((bb, k) => {
          const w = 2 * Math.PI * bb[0], yy = (N ? 80 : 84) + k * (N ? 82 : 66);
          if (N) {
            g += T(bx0, yy, bb[1] + " · b = " + fmtNum(bb[0]), { s: 13, w: 600, c: bb[2] });
            g += R(bx0, yy + 10, sc(w), 22, { tint: bb[2], fo: 0.25 }) + T(bx0, yy + 52, "slowest wavelength ≈ " + fmtNum(w) + " tokens", { s: 12, c: C.dim });
          } else {
            g += T(50, yy + 18, bb[1], { s: 13.5, w: 600, c: bb[2] });
            g += R(bx0, yy, sc(w), 28, { tint: bb[2], fo: 0.25 }) + T(bx0 + 10, yy + 19, "b = " + fmtNum(bb[0]) + " · slowest wavelength ≈ " + fmtNum(w) + " tokens", { s: 12.5, w: 600 });
          }
        });
        const cx = bx0 + sc(2 * Math.PI * 20860), yTop = N ? 64 : 70, yBot = N ? 320 : 280;
        g += L(cx, yTop, cx, yBot, { c: C.red, dash: "4 4", sw: 1.6 }) + T(cx + 6, yBot + 4, "131k context", { s: 12.5, c: C.red, w: 600 });
        g += T(mx, N ? 370 : 330, "A model whose context exceeds its slowest wavelength must tell apart offsets its slowest dial never completed a period for. That is the cliff at the training length.", { s: ls + 0.5, maxW: tw });
      } else if (f === 10) {
        let yy = 66;
        const put = (s, o) => { g += T(mx, yy, s, Object.assign({ maxW: tw }, o)); yy += nLines(s, tw, o.s) * Math.round(o.s * 1.45) + (o.gap || 8); };
        put("Fast pairs (small i)", { s: 14, w: 600, c: C.accent, gap: 4 });
        put("Complete thousands of periods inside the training window. Already calibrated. Leave them alone.", { s: ls + 0.5, c: C.dim, gap: 22 });
        put("Slow pairs (large i)", { s: 14, w: 600, c: C.warm, gap: 4 });
        put("Never complete one period. Every long offset maps to an angle the model never saw.", { s: ls + 0.5, c: C.dim, gap: 6 });
        put("Interpolate these: divide the position by a scale factor so the trained range of angles covers the new context.", { s: ls + 0.5, c: C.dim, gap: 22 });
        const h = (nLines("YaRN = per-pair interpolation + a temperature on the attention logits", tw - 40, 14) + nLines("Uniform rescaling (position interpolation) also stretches the fast pairs, which did not need it.", tw - 40, ls)) * 20 + 30;
        g += R(mx, yy - 10, tw, h, { tint: C.warm });
        yy += 16;
        g += T(mx + 20, yy, "YaRN = per-pair interpolation + a temperature on the attention logits", { s: 14, w: 600, c: C.warm, maxW: tw - 40 });
        yy += nLines("YaRN = per-pair interpolation + a temperature on the attention logits", tw - 40, 14) * 20 + 4;
        g += T(mx + 20, yy, "Uniform rescaling (position interpolation) also stretches the fast pairs, which did not need it.", { s: ls, c: C.dim, maxW: tw - 40 });
      } else {
        const n5 = 6, cs = N ? 34 : 40, gx = N ? 16 : 60, gy = 72;
        g += T(gx, gy - 14, "causal mask", { s: 12, c: C.dim });
        for (let i = 0; i < n5; i++) {
          for (let j = 0; j < n5; j++) g += R(gx + j * cs, gy + i * cs, cs - 6, cs - 6, j <= i ? { tint: C.accent, fo: 0.45, stroke: "none", r: 2 } : { fill: C.off, r: 2 });
          g += T(gx + n5 * cs + 10, gy + i * cs + cs / 2 + 1, "token " + i + " sees " + (i + 1), { s: 12, c: C.dim });
        }
        const px = N ? 16 : 520, py = N ? 300 : 90, pw = N ? 348 : 360;
        g += R(px, py, pw, N ? 250 : 220, { tint: C.accent, fo: 0.07 });
        let yy = py + 34;
        [["The mask already encodes order.", 15, C.accent, 600], ["The number of visible tokens is the position, and a model can read it off its attention pattern.", ls + 0.5, C.ink, 400],
         ["So: RoPE in the local layers, where offsets are short, and nothing in the global ones.", ls + 0.5, C.warm, 600]].forEach(r => {
          g += T(px + 20, yy, r[0], { s: r[1], c: r[2], w: r[3], maxW: pw - 40 }); yy += nLines(r[0], pw - 40, r[1]) * 19 + 14; });
      }
      return g;
    }
    return { stages: META.map(m => m[0]), dwell: 4400, size: N => (N ? [380, 560] : [900, 400]), draw, note: i => META[i][1] };
  })();

  /* ==========================================================================
     FIG 04: normalization placement, forward then backward
     ========================================================================== */
  SPECS.norm = (() => {
    const VAR = [
      { key: "post", name: "Post-LN · 2017", n1: "Post-LN", n2: "2017", col: C.red, onStream: true },
      { key: "pre", name: "Pre-LN · GPT-2 on", n1: "Pre-LN", n2: "GPT-2 on", col: C.accent, onStream: false },
      { key: "sand", name: "Pre + post · Gemma 3, Olmo 2", n1: "Pre + post", n2: "Gemma 3, Olmo 2", col: C.cool, onStream: false }
    ];
    const NOTES = [
      "<b>Three placements.</b> Same attention, same feed-forward, same parameters. Only the position of the normalization changes.",
      "<b>Forward, step 1.</b> The stream arrives. Post-LN feeds it straight into the sublayer; the other two normalize first.",
      "<b>Forward, step 2.</b> The sublayer computes its delta. Under pre-norm its input is scale-controlled, so it never sees the stream's growth directly.",
      "<b>Forward, step 3.</b> The delta is added back. Post-LN then normalizes the <em>sum</em>, and that normalization is now part of the identity path.",
      "<b>Forward complete.</b> Post-LN emits a unit-scale stream. Pre-LN emits a stream that has grown. The sandwich sits in between, because its second norm bounds what the branch writes.",
      "<b>Twenty-four layers later.</b> Post-LN holds the scale flat. Pre-LN has grown by roughly √L. The sandwich grows far more slowly.",
      "<b>Backward, step 1.</b> Now run the chain rule. The gradient enters at the top of the block and must reach the bottom.",
      "<b>Backward, step 2.</b> In Post-LN the gradient passes through the normalization's Jacobian before the residual junction. In the other two the junction is a plain addition, so one branch passes untouched.",
      "<b>Backward, step 3.</b> A residual add has Jacobian I + ∂F. Stack L of them under pre-norm and the identity dominates. Stack L normalization Jacobians under post-norm and it does not.",
      "<b>Backward complete.</b> This is why Post-LN Transformers need learning-rate warmup and get harder to train with depth, and why models after GPT-2 moved the norm onto the branch.",
      "<b>The trade.</b> Post-norm controls scale and hurts gradient flow. Pre-norm keeps gradient flow and lets scale drift. The sandwich and Olmo's branch-output norm try to have both."
    ];
    const LABELS = ["three placements", "forward 1", "forward 2", "forward 3", "forward done", "24 layers", "backward 1", "backward 2", "backward 3", "backward done", "the trade"];
    function draw(f, N) {
      const colW = N ? 118 : 270, gap = N ? 7 : 25, x0 = N ? 4 : 30, ls = N ? 12 : 12.5;
      const fwd = f >= 1 && f <= 4 ? f : f === 5 ? 4 : 0, bwd = f >= 6 && f <= 9 ? f - 5 : 0;
      let g = T(N ? 8 : 30, 24, f >= 6 ? "Backward pass" : "Forward pass", { s: 13, w: 600, c: f >= 6 ? C.warm : C.dim });
      g += T(N ? 372 : 870, 24, "schematic values", { s: 12, a: "end", c: C.dim });
      VAR.forEach((Vr, k) => {
        const X = x0 + k * (colW + gap), Y = 44;
        g += R(X, Y, colW, N ? 470 : 410, { fill: C.box, stroke: C.boxLine, fo: 0.5 });
        if (N) g += T(X + 8, Y + 20, Vr.n1, { s: 13, w: 600, c: Vr.col }) + T(X + 8, Y + 37, Vr.n2, { s: 12, c: C.dim });
        else g += T(X + 14, Y + 22, Vr.name, { s: 13, w: 600, c: Vr.col });
        const sx = X + (N ? 16 : 34), top = Y + (N ? 56 : 46), bx = X + (N ? 30 : 70), bw = N ? 80 : 160, bh = N ? 36 : 40;
        const boxes = Vr.key === "post" ? [["sublayer F", C.cool]] : Vr.key === "pre" ? [["Norm", Vr.col], ["sublayer F", C.cool]] : [["Norm", Vr.col], ["sublayer F", C.cool], ["Norm", Vr.col]];
        let by = top + 10;
        boxes.forEach((b, i) => {
          const act = fwd >= i + 1 && fwd <= 4;
          g += R(bx, by, bw, bh, act ? { tint: C.warm, sw: 2 } : { tint: b[1], sw: 1.2, fo: 0.08 });
          g += T(bx + bw / 2, by + bh / 2 + 4.5, b[0], { s: N ? 12 : 13, a: "middle", w: 600, c: act ? C.warm : b[1] });
          if (i) g += L(bx + 14, by - (N ? 12 : 14), bx + 14, by, { c: C.line, sw: 1.3 });
          by += bh + (N ? 12 : 14);
        });
        const lastBot = by - (N ? 12 : 14), bot = (N ? 56 : 46) + Y + 214;
        const spineCol = bwd >= 2 ? (Vr.onStream ? C.red : C.accent) : C.line;
        g += L(sx, top, sx, bot - 12, { c: spineCol, sw: bwd >= 2 ? 4 : 3 });
        g += P("M " + sx + " " + (top + 10 + bh / 2) + " H " + (bx - 2), { c: C.line, sw: 1.3 });
        g += P("M " + (bx + 14) + " " + lastBot + " V " + bot + " H " + (sx + 12), { c: C.line, sw: 1.3 });
        g += O(sx, bot, 12, { fill: C.bg, stroke: fwd >= 3 ? C.warm : C.line, sw: fwd >= 3 ? 2 : 1.4 }) + T(sx, bot + 5, "+", { s: 15, a: "middle" });
        let below = bot + 12;
        if (Vr.onStream) {
          const act = fwd >= 4 || bwd >= 2;
          g += L(sx, below, sx, below + 10, { c: spineCol, sw: bwd >= 2 ? 4 : 3 });
          g += R(X + 6, below + 10, N ? colW - 12 : 160, 32, { tint: C.red, sw: act ? 2 : 1.2 });
          g += T(X + 6 + (N ? colW - 12 : 160) / 2, below + 31, "LayerNorm", { s: N ? 12 : 13, a: "middle", w: 600, c: C.red });
          if (bwd >= 2) g += T(N ? X + colW / 2 : X + 176, N ? below + 60 : below + 31, "× J_LN", { s: 12.5, a: N ? "middle" : "start", w: 600, c: C.red, m: true });
          below += 42;
        }
        if (bwd >= 1) {
          const gx = sx - (N ? 10 : 20), gy0 = Vr.onStream ? below + (N ? 26 : 4) : below + 8, gc = Vr.onStream ? C.red : C.accent;
          g += L(gx, gy0, gx, top + 4, { c: gc, sw: 2.4, dash: bwd >= 3 ? null : "5 4" }) + arrowHead(gx, top, "u", gc, 5);
        }
        const norm24 = Vr.key === "post" ? 1 : Vr.key === "pre" ? Math.sqrt(1 + 24 * 0.62) : Math.sqrt(1 + 24 * 0.17);
        const grad = Vr.key === "post" ? Math.pow(0.86, 24) : 1;
        const ry = Y + (N ? 370 : 334);
        if (f >= 5) g += N ? T(X + 8, ry, "‖x‖ at 24:", { s: 12, c: C.dim }) + T(X + 8, ry + 17, norm24.toFixed(2) + "×", { s: 13, w: 600, c: Vr.col, m: true })
          : T(X + 14, ry, "‖x‖ after 24 layers: " + norm24.toFixed(2) + "×", { s: 12.5, w: 600, c: Vr.col });
        if (f >= 9) {
          const gc = grad < 0.5 ? C.red : C.accent, gs = (grad < 0.1 ? grad.toFixed(3) : grad.toFixed(2)) + "×";
          g += N ? T(X + 8, ry + 40, "grad at layer 1:", { s: 12, c: C.dim }) + T(X + 8, ry + 57, gs, { s: 13, w: 600, c: gc, m: true })
            : T(X + 14, ry + 22, "gradient at layer 1: " + gs, { s: 12.5, w: 600, c: gc });
        }
        if (f === 10) {
          const v = Vr.key === "post" ? ["scale held", "gradient decays"] : Vr.key === "pre" ? ["scale drifts", "gradient kept"] : ["scale bounded", "gradient kept"];
          if (N) g += T(X + 8, ry + 80, v[0], { s: 12, w: 600, c: Vr.col }) + T(X + 8, ry + 96, v[1], { s: 12, w: 600, c: Vr.col });
          else g += R(X + 12, ry + 32, colW - 24, 28, { tint: Vr.col }) + T(X + colW / 2, ry + 51, v[0] + " · " + v[1], { s: 12.5, a: "middle", w: 600, c: Vr.col });
        }
      });
      if (f >= 8) {
        const by = N ? 528 : 462;
        g += R(N ? 4 : 30, by, N ? 372 : 840, N ? 64 : 40, { fill: C.box, stroke: C.boxLine });
        if (N) g += T(14, by + 24, "pre-norm: ∂xₗ₊₁/∂xₗ = I + ∂F/∂x", { s: 12.5, w: 600, m: true }) + T(14, by + 47, "post-norm: J_LN · (I + ∂F/∂x)", { s: 12.5, w: 600, m: true, c: C.red });
        else g += T(50, by + 25, "pre-norm: ∂xₗ₊₁/∂xₗ = I + ∂F/∂x", { s: 13.5, w: 600, m: true }) + T(480, by + 25, "post-norm: J_LN · (I + ∂F/∂x)", { s: 13.5, w: 600, m: true, c: C.red });
      }
      return g;
    }
    return { stages: LABELS, dwell: 3800, size: N => (N ? [380, 600] : [900, 510]), draw, note: i => NOTES[i] };
  })();

  /* ==========================================================================
     FIG 05: from a two-matrix FFN to SwiGLU
     ========================================================================== */
  SPECS.swiglu = (() => {
    const NOTES = [
      "<b>The 2017 feed-forward network.</b> Project up by 4×, apply a pointwise nonlinearity, project back down. Two matrices and 8d² parameters.",
      "<b>One path only.</b> Every feature takes the same route: linear map, elementwise squash, linear map. Features can only interact additively, inside the matrices.",
      "<b>Split the up-projection in two.</b> Same input, two independent linear maps. Still linear so far.",
      "<b>Squash one branch only.</b> The gate path gets SiLU, z·σ(z). The value path stays linear.",
      "<b>Multiply them.</b> The output is now a product of two learned projections of the same input, per channel. A plain MLP needs extra width or depth to approximate this.",
      "<b>Project down.</b> Three matrices in total, each of shape d × d_ff.",
      "<b>The parameter accounting.</b> With three matrices, d_ff must shrink to keep the budget. Setting 3·d·d_ff = 8d² gives d_ff = 8d/3.",
      "<b>What the gate buys.</b> Fix the value input and change the gate. The same channel passes, is damped, or is flipped, depending on a different feature.",
      "<b>In production.</b> 8/3 is a parity convention, not a law. Llama 2 follows it, Llama 3 deliberately overspends, and MoE experts are far narrower because there are many of them."
    ];
    const LABELS = ["classic FFN", "one path", "split", "gate", "multiply", "project down", "8/3 accounting", "what gating buys", "in production"];
    function mat(x, y, w, h, label, sub, col, on) {
      return R(x, y, w, h, on ? { tint: col, sw: 2 } : { fill: C.box, stroke: C.boxLine }) +
        T(x + w / 2, y + h / 2 + (sub ? -2 : 5), label, { s: 14, a: "middle", w: 600, c: on ? col : C.ink }) +
        (sub ? T(x + w / 2, y + h / 2 + 16, sub, { s: 12, a: "middle", c: C.dim, m: true }) : "");
    }
    function draw(f, N) {
      const W = N ? 380 : 900, mx = N ? 16 : 50, tw = W - 2 * mx, ls = N ? 12 : 12.5;
      let g = "";
      if (f <= 5) {
        if (!N) {
          const cx = 60, cy = 190;
          g += O(cx, cy, 8, { fill: C.warm }) + T(cx, cy - 18, "x", { s: 15, a: "middle", w: 600, c: C.warm }) + T(cx, cy + 30, "d", { s: 12, a: "middle", c: C.dim, m: true });
          if (f <= 1) {
            g += L(cx + 9, cy, 150, cy, { sw: 1.6 }) + mat(150, cy - 34, 140, 68, "W₁", "d → 4d", C.cool, f === 1);
            g += L(290, cy, 350, cy, { sw: 1.6 }) + mat(350, cy - 34, 140, 68, "GELU", "pointwise", C.violet, f === 1);
            g += L(490, cy, 550, cy, { sw: 1.6 }) + mat(550, cy - 34, 140, 68, "W₂", "4d → d", C.cool, f === 1);
            g += L(690, cy, 750, cy, { sw: 1.6 }) + O(760, cy, 8, { fill: C.accent }) + T(760, cy - 18, "y", { s: 15, a: "middle", w: 600, c: C.accent });
            g += T(150, cy + 100, "parameters = d·4d + 4d·d = 8d²", { s: 15, w: 600, m: true });
            if (f === 1) g += T(150, cy + 130, "Every channel takes the same route. Feature interaction is additive, inside the weights.", { s: 13, c: C.dim });
          } else {
            const yG = cy - 80, yV = cy + 80;
            g += P("M " + (cx + 9) + " " + cy + " H 120 V " + yG + " H 148", { sw: 1.6 }) + P("M 120 " + cy + " V " + yV + " H 148", { sw: 1.6 });
            g += mat(150, yG - 28, 150, 56, "W_gate", "d → d_ff", C.accent, f === 2 || f === 3);
            g += mat(150, yV - 28, 150, 56, "W_value", "d → d_ff", C.cool, f === 2);
            if (f >= 3) g += L(300, yG, 350, yG, { sw: 1.6 }) + mat(350, yG - 28, 130, 56, "SiLU", "z·σ(z)", C.violet, f === 3);
            if (f >= 4) {
              g += P("M 480 " + yG + " H 540 V " + (cy - 22), { sw: 1.6 }) + P("M 300 " + yV + " H 540 V " + (cy + 22), { sw: 1.6 });
              g += O(540, cy, 21, f === 4 ? { fill: C.warm, fo: 0.15, stroke: C.warm, sw: 2.2 } : { fill: C.box, stroke: C.line, sw: 1.4 });
              g += T(540, cy + 7, "⊙", { s: 20, a: "middle", c: f === 4 ? C.warm : C.ink }) + T(540, cy + 44, "elementwise product", { s: 12, a: "middle", c: f === 4 ? C.warm : C.dim });
            } else g += L(300, yV, 400, yV, { sw: 1.6 });
            if (f >= 5) {
              g += L(561, cy, 610, cy, { sw: 1.6 }) + mat(610, cy - 30, 150, 60, "W_down", "d_ff → d", C.cool, true);
              g += L(760, cy, 810, cy, { sw: 1.6 }) + O(820, cy, 8, { fill: C.accent }) + T(820, cy - 18, "y", { s: 15, a: "middle", w: 600, c: C.accent });
            }
            if (f >= 4) g += T(150, 375, "y = W_down · (SiLU(W_gate x) ⊙ W_value x)", { s: 16, w: 600, c: f === 4 ? C.warm : C.ink, m: true });
          }
        } else {
          const cx = 190;
          g += O(cx, 30, 8, { fill: C.warm }) + T(cx + 16, 35, "x  (width d)", { s: 13, w: 600, c: C.warm });
          if (f <= 1) {
            g += L(cx, 38, cx, 70, { sw: 1.6 }) + mat(cx - 80, 70, 160, 60, "W₁", "d → 4d", C.cool, f === 1);
            g += L(cx, 130, cx, 160, { sw: 1.6 }) + mat(cx - 80, 160, 160, 60, "GELU", "pointwise", C.violet, f === 1);
            g += L(cx, 220, cx, 250, { sw: 1.6 }) + mat(cx - 80, 250, 160, 60, "W₂", "4d → d", C.cool, f === 1);
            g += L(cx, 310, cx, 340, { sw: 1.6 }) + O(cx, 348, 8, { fill: C.accent }) + T(cx + 16, 353, "y", { s: 15, w: 600, c: C.accent });
            g += T(mx, 400, "parameters = d·4d + 4d·d = 8d²", { s: 14, w: 600, m: true });
            if (f === 1) g += T(mx, 430, "Every channel takes the same route. Feature interaction is additive, inside the weights.", { s: 12.5, c: C.dim, maxW: tw });
          } else {
            const gX = 105, vX = 275;
            g += P("M " + cx + " 38 V 56 H " + gX + " V 72", { sw: 1.6 }) + P("M " + cx + " 56 H " + vX + " V 72", { sw: 1.6 });
            g += mat(gX - 75, 72, 150, 56, "W_gate", "d → d_ff", C.accent, f === 2 || f === 3);
            g += mat(vX - 75, 72, 150, 56, "W_value", "d → d_ff", C.cool, f === 2);
            if (f >= 3) g += L(gX, 128, gX, 156, { sw: 1.6 }) + mat(gX - 65, 156, 130, 56, "SiLU", "z·σ(z)", C.violet, f === 3);
            if (f >= 4) {
              g += P("M " + gX + " 212 V 260 H " + (cx - 21), { sw: 1.6 }) + P("M " + vX + " 128 V 260 H " + (cx + 21), { sw: 1.6 });
              g += O(cx, 260, 21, f === 4 ? { fill: C.warm, fo: 0.15, stroke: C.warm, sw: 2.2 } : { fill: C.box, stroke: C.line, sw: 1.4 });
              g += T(cx, 267, "⊙", { s: 20, a: "middle", c: f === 4 ? C.warm : C.ink }) + T(cx, 300, "elementwise product", { s: 12, a: "middle", c: f === 4 ? C.warm : C.dim });
            }
            if (f >= 5) {
              g += L(cx, 281, cx, 288, { sw: 1.6 }) + L(cx, 306, cx, 320, { sw: 1.6 }) + mat(cx - 80, 320, 160, 58, "W_down", "d_ff → d", C.cool, true);
              g += L(cx, 378, cx, 400, { sw: 1.6 }) + O(cx, 408, 8, { fill: C.accent }) + T(cx + 16, 413, "y", { s: 15, w: 600, c: C.accent });
            }
            if (f >= 4) { g += T(mx, 460, "y = W_down ·", { s: 14, w: 600, m: true, c: f === 4 ? C.warm : C.ink }); g += T(mx, 482, "(SiLU(W_gate x) ⊙ W_value x)", { s: 14, w: 600, m: true, c: f === 4 ? C.warm : C.ink }); }
          }
        }
      } else if (f === 6) {
        const big = N ? 18 : 26;
        g += R(mx, 30, tw, N ? 150 : 140, { fill: C.box, stroke: C.boxLine });
        g += T(mx + 20, N ? 70 : 78, "3 · d · d_ff = 8d²", { s: big, w: 600, m: true });
        g += T(mx + 20, N ? 108 : 122, "d_ff = 8d/3 ≈ 2.667 d", { s: big, w: 600, c: C.accent, m: true });
        g += T(mx + 20, N ? 140 : 154, "then rounded up to a multiple of 128 or 256 so the matrix tiles cleanly", { s: ls, c: C.dim, maxW: tw - 40 });
        const rows = [["Llama 2 7B", "d = 4096 · 8d/3 = 10,923", "ships 11,008", C.accent], ["Llama 3 8B", "d = 4096 · 8d/3 = 10,923", "ships 14,336 = 3.5d", C.warm]];
        rows.forEach((r, i) => {
          if (N) {
            const yy = 210 + i * 86;
            g += R(mx, yy, tw, 72, { fill: C.box, stroke: C.boxLine, fo: 0.5 });
            g += T(mx + 14, yy + 22, r[0], { s: 13.5, w: 600, c: r[3] }) + T(mx + 14, yy + 42, r[1], { s: 12, c: C.dim, m: true }) + T(mx + 14, yy + 61, r[2], { s: 12.5, w: 600, c: r[3] });
          } else {
            const yy = 200 + i * 50;
            g += R(mx, yy, tw, 40, { fill: C.box, stroke: C.boxLine, fo: 0.5 });
            g += T(mx + 20, yy + 26, r[0], { s: 13.5, w: 600, c: r[3] }) + T(mx + 170, yy + 26, r[1], { s: 12.5, c: C.dim, m: true }) + T(mx + 500, yy + 26, r[2], { s: 13.5, w: 600, c: r[3] });
          }
        });
        g += T(mx, N ? 410 : 330, "The rule keeps the parameter count of the old 4d design. Teams break it on purpose when they judge the extra FFN capacity worth the compute.", { s: ls + 0.5, c: C.dim, maxW: tw });
      } else if (f === 7) {
        const ax = N ? 40 : 80, ay = N ? 260 : 330, aw = N ? 320 : 380, ah = N ? 210 : 260;
        g += L(ax, ay, ax + aw, ay) + L(ax, ay, ax, ay - ah) + L(ax, ay - ah / 2, ax + aw, ay - ah / 2, { c: C.grid, dash: "3 4" });
        const G3 = [[-2, C.red, "gate −2: damped and flipped"], [0.5, C.warm, "gate 0.5: damped"], [3, C.accent, "gate 3: passes"]];
        G3.forEach(gc => {
          const gv = gc[0] / (1 + Math.exp(-gc[0])); let d = "";
          for (let i = 0; i <= 60; i++) { const v = -2 + (i / 60) * 4; d += (i ? " L " : "M ") + (ax + (i / 60) * aw).toFixed(1) + " " + (ay - ah / 2 - gv * v * ah * 0.085).toFixed(1); }
          g += P(d, { c: gc[1], sw: 2.2 });
        });
        g += T(N ? 16 : ax, ay - ah - 14, "Output channel against the value input, for three gate inputs", { s: 13, w: 600, maxW: N ? 348 : 420 });
        g += T(ax + aw / 2, ay + 22, "W_value x", { s: 12, a: "middle", c: C.dim, m: true });
        const lx = N ? 16 : 540, ly = N ? 310 : 80;
        G3.forEach((gc, i) => { g += R(lx, ly + i * 24, 12, 12, { fill: gc[1], r: 2 }) + T(lx + 20, ly + 11 + i * 24, gc[2], { s: 12.5, c: C.dim }); });
        let yy = ly + 100;
        [["One channel, three behaviours, chosen by a different feature.", C.accent, 600], ["A plain MLP can approximate this, but it needs extra width or depth. The gated form gets it in one product, at no extra parameter cost.", C.dim, 400]].forEach(r => {
          g += T(lx, yy, r[0], { s: ls + 1, w: r[2], c: r[1], maxW: N ? 348 : 330 }); yy += nLines(r[0], N ? 348 : 330, ls + 1) * 20 + 12; });
      } else {
        const cfg = [["Llama 2 7B", 4096, 11008, "dense · 8d/3 exactly", C.accent], ["Llama 3 8B", 4096, 14336, "dense · 3.5d, deliberate", C.warm],
          ["Qwen3 8B", 4096, 12288, "dense · 3.0d", C.cool], ["Olmo 3 32B", 5120, 27648, "dense · 5.4d", C.cool],
          ["Qwen3-235B expert", 4096, 1536, "MoE · 128 experts", C.violet], ["DeepSeek-V3 expert", 7168, 2048, "MoE · 256 + 1 shared", C.violet]];
        if (N) {
          g += T(mx, 26, "d_ff per model (bar), with d_model", { s: 12.5, c: C.dim });
          cfg.forEach((r, i) => {
            const yy = 52 + i * 70, bw = 4 + 250 * (r[2] / 28000);
            g += T(mx, yy, r[0] + " · d = " + r[1], { s: 13, w: 600 });
            g += R(mx, yy + 8, bw, 20, { tint: r[4], fo: 0.3 }) + T(mx + bw + 8, yy + 23, String(r[2]), { s: 12.5, w: 600, c: r[4], m: true });
            g += T(mx, yy + 45, r[3], { s: 12, c: C.dim });
          });
          g += T(mx, 490, "MoE experts are narrow on purpose: capacity comes from having many of them, not from each being wide.", { s: 12.5, c: C.dim, maxW: tw });
        } else {
          g += T(70, 40, "model", { s: 12, c: C.dim }) + T(250, 40, "d_model", { s: 12, c: C.dim, a: "end" }) + T(290, 40, "d_ff", { s: 12, c: C.dim });
          cfg.forEach((r, i) => {
            const yy = 60 + i * 46, bw = 4 + 360 * (r[2] / 28000);
            g += T(70, yy + 20, r[0], { s: 13.5, w: 600 }) + T(250, yy + 20, String(r[1]), { s: 12.5, a: "end", c: C.dim, m: true });
            g += R(290, yy + 4, bw, 24, { tint: r[4], fo: 0.3 }) + T(290 + bw + 10, yy + 21, r[2] + " · " + r[3], { s: 12.5, c: C.ink });
          });
          g += T(70, 360, "MoE experts are narrow on purpose: capacity comes from having many of them, not from each being wide.", { s: 13, c: C.dim });
        }
      }
      return g;
    }
    return { stages: LABELS, dwell: 4000, size: N => (N ? [380, 560] : [900, 400]), draw, note: i => NOTES[i] };
  })();

  /* ==========================================================================
     FIG 06: KV cache size against sequence length
     ========================================================================== */
  SPECS.kv = (() => {
    const PRESETS = {
      llama8b: { name: "Llama 3 8B shape", L: 32, nq: 32, nkv: 8, dh: 128, weights: 16 * 1073741824, win: 4096, ratio: 4, asym: false },
      olmo32b: { name: "Olmo 3 32B shape", L: 64, nq: 40, nkv: 8, dh: 128, weights: 64 * 1073741824, win: 4096, ratio: 4, asym: false },
      dsv3: { name: "DeepSeek-V3 shape", L: 61, nq: 128, nkv: 128, dh: 128, weights: 671e9, win: 4096, ratio: 4, asym: true }
    };
    let preset = "llama8b";
    function bytes(p, s) {
      const mha = p.asym ? p.L * p.nq * ((p.dh + 64) + p.dh) * 2 * s : 2 * p.L * p.nq * p.dh * 2 * s;
      const gqa = 2 * p.L * (p.asym ? 8 : p.nkv) * p.dh * 2 * s, mqa = 2 * p.L * p.dh * 2 * s, mla = p.L * (512 + 64) * 2 * s;
      const per = 2 * (p.asym ? 8 : p.nkv) * p.dh * 2, nG = Math.round(p.L / p.ratio), nL = p.L - nG;
      return { mha, gqa, mqa, mla, swa: nG * s * per + nL * Math.min(s, p.win) * per };
    }
    const NOTE = f => {
      const s = fmtTok(1024 * Math.pow(2, f)) + " tokens.";
      if (f <= 2) return "<b>" + s + "</b> At short context the cache is small next to the weights, and every variant looks alike. Nobody worried about this in 2020.";
      if (f <= 5) return "<b>" + s + "</b> The cache is now the same order of magnitude as the weights. The axis is logarithmic, so full multi-head attention is already far above grouped-query.";
      if (f <= 7) return "<b>" + s + "</b> Full multi-head attention no longer fits on one 80 GB device for a single sequence, before any batching. This is where GQA became the default.";
      if (f <= 9) return "<b>" + s + "</b> Only the latent and sliding-window variants are still comfortable. The sliding-window bar has nearly stopped growing: three quarters of its layers are capped at 4096 tokens.";
      return "<b>" + s + "</b> One million tokens. The bottom panel explains why bytes are what matter: with one KV head per query head, decode attention does about one FLOP per byte read, far below what the GPU needs to stay busy.";
    };
    function draw(f, N) {
      const p = PRESETS[preset], s = 1024 * Math.pow(2, f), b = bytes(p, s);
      const lo = Math.log(1048576), hi = Math.log(2199023255552);
      const X0 = N ? 16 : 250, XW = N ? 340 : 560, bw = v => Math.max(2, XW * (Math.log(Math.max(v, 1048576)) - lo) / (hi - lo));
      let g = T(N ? 16 : 40, 28, "KV cache for one sequence · " + p.name, { s: 13, w: 600, c: C.dim });
      g += T(N ? 16 : 40, N ? 58 : 62, fmtTok(s) + " tokens", { s: N ? 22 : 24, w: 600, c: C.accent });
      const bars = [["MHA: every head its own K, V", b.mha, C.red], [preset === "dsv3" ? "GQA: hypothetical 128 : 8" : "GQA: " + p.nq + " Q heads : " + p.nkv + " KV heads", b.gqa, C.warm],
        ["MQA: one shared KV head", b.mqa, C.cool], ["MLA: latent r = 512 (+64 RoPE)", b.mla, C.violet], ["GQA + sliding window, 3 : 1", b.swa, C.accent]];
      const top = N ? 86 : 96, step = N ? 52 : 44, barH = N ? 18 : 26, gBot = top + bars.length * step + (N ? 30 : 30);
      [[1048576, "1 MiB"], [1073741824, "1 GiB"], [10 * 1073741824, "10 GiB"], [100 * 1073741824, "100 GiB"], [1099511627776, "1 TiB"]].forEach((mk, q) => {
        const x = X0 + bw(mk[0]);
        g += L(x, top - 8, x, gBot, { c: C.grid, dash: "2 5" });
        if (!(N && (q === 2 || q === 4))) g += T(x, gBot + 16, mk[1], { s: 12, a: q === 0 ? "start" : q === 4 && N ? "end" : "middle", c: C.dim, m: true });
      });
      const hbm = X0 + bw(80 * 1073741824);
      g += L(hbm, top - 12, hbm, gBot, { c: C.red, sw: 1.6, dash: "6 4" }) + T(hbm - 6, top - 16, "80 GB HBM", { s: 12, a: "end", c: C.red, w: 600 });
      bars.forEach((r, i) => {
        const y = top + i * step + (N ? 18 : 0), w = bw(r[1]), inside = w > (N ? 110 : 130);
        if (N) g += T(X0, y - 6, r[0], { s: 12, c: C.dim });
        else g += T(X0 - 12, y + 18, r[0], { s: 12.5, a: "end", c: C.dim });
        g += R(X0, y, w, barH, { tint: r[2], fo: 0.3 });
        g += T(inside ? X0 + w - 8 : X0 + w + 8, y + barH / 2 + 4.5, fmtBytes(r[1]), { s: 12.5, a: inside ? "end" : "start", w: 600, c: inside ? C.ink : r[2], m: true });
      });
      const wy = top + bars.length * step + (N ? 8 : 6);
      g += R(X0, wy, bw(p.weights), 10, { fill: C.faint, fo: 0.5, r: 2 });
      g += N ? T(X0 + bw(p.weights) + 8, wy + 9, "model weights", { s: 12, c: C.dim }) : T(X0 - 12, wy + 9, "model weights", { s: 12.5, a: "end", c: C.dim });
      const py = gBot + (N ? 40 : 38), ints = [["MHA", 1], ["GQA " + p.nq + ":" + p.nkv, p.nq / p.nkv], ["MQA", p.nq]];
      g += R(N ? 8 : 40, py, N ? 364 : 820, N ? 150 : 62, { fill: C.box, stroke: C.boxLine });
      g += T(N ? 20 : 56, py + 22, "Arithmetic intensity at decode = n_q / n_kv FLOPs per byte", { s: 12.5, w: 600, c: C.dim, maxW: N ? 340 : 760 });
      ints.forEach((r, i) => {
        const x = N ? 20 : 56 + i * 200, y = N ? py + 66 + i * 20 : py + 46;
        g += T(x, y, r[0], { s: 12.5, c: C.dim }) + T(x + (N ? 120 : 100), y, r[1].toFixed(0) + " F/B", { s: 13, w: 600, c: r[1] > 8 ? C.accent : C.red, m: true });
      });
      g += T(N ? 20 : 660, N ? py + 136 : py + 46, "H100 ridge point ≈ 295 F/B", { s: 12.5, w: 600, c: C.warm });
      return g;
    }
    const stages = []; for (let f = 0; f < 11; f++) stages.push(fmtTok(1024 * Math.pow(2, f)) + " tokens");
    return {
      stages, dwell: 2800, size: N => (N ? [380, 570] : [900, 462]), key: () => preset, draw, note: NOTE,
      setup(host, reel) { wireToggles(host, reel, "data-kvmodel", v => { preset = v; }); }
    };
  })();

  /* ==========================================================================
     FIG 07: attention masks and receptive fields
     ========================================================================== */
  SPECS.mask = (() => {
    const F = [
      ["full", 0, "Full causal attention", "<b>Every query sees every earlier key.</b> The mask is a lower triangle. Cost per layer is O(s²) in FLOPs, and the KV cache holds all s tokens."],
      ["full", 0, "The cost", "<b>Both terms scale badly.</b> FLOPs grow quadratically and the cache grows linearly without bound. At 65k tokens the cache dominates memory."],
      ["full", 1, "Receptive field", "<b>One layer is enough.</b> With full attention, position 0 reaches the last position in a single hop. That is what we are about to trade away."],
      ["swa", 0, "Sliding window", "<b>Punch holes in the mask.</b> Each query sees only the last w keys. FLOPs drop to O(s·w), and this layer's KV cache is capped at w tokens."],
      ["swa", 0, "The cache stops growing", "<b>A bounded cache.</b> Once s exceeds w, this layer's cache is constant. Olmo 3 uses w = 4096, Gemma 3 uses 1024, gpt-oss uses 128."],
      ["swa", 1, "Reach after layer 1", "<b>Now information must hop.</b> After one local layer, a position knows about the w tokens behind it and nothing else."],
      ["swa", 2, "Reach after layer 2", "<b>The cone widens.</b> Layer 2 reads positions that already summarized their own windows, so the reach is 2w, as with stacked convolutions."],
      ["swa", 3, "Reach after layer 3", "<b>Reach grows linearly with depth.</b> L local layers reach L·w tokens. Sixty-four layers at w = 4096 reach 262,144 tokens."],
      ["mix", 0, "Interleaving", "<b>Nobody relies on hops alone.</b> Production designs put a full-attention layer every few local ones, so long-range information has a direct path."],
      ["mix", 1, "The global hop", "<b>One layer restores full reach.</b> The global layer sees everything. Sixteen of Olmo 3's sixty-four layers do this."],
      ["mix", 2, "What it saves", "<b>Olmo 3 32B at 65,536 tokens.</b> Sixteen global layers keep a full cache; forty-eight local layers are capped at 4096. The total falls from 16 GiB to 4.75 GiB."],
      ["mix", 3, "No agreement on numbers", "<b>Windows from 128 to 4096, ratios from 1:1 to 5:1.</b> The spread across serious labs suggests the exact values matter little, as long as some global path exists."]
    ];
    function draw(f, N) {
      const M = F[f], n = 22, w = 6, cell = N ? 12 : 14, gx = N ? 58 : 40, gy = N ? 62 : 70, ls = N ? 12 : 12.5;
      let g = T(N ? 16 : 40, 26, M[2], { s: 13, w: 600, c: C.dim });
      g += T(gx, gy - 12, "mask: query row i, key column j", { s: 12, c: C.dim });
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let vis = j <= i;
        if (M[0] === "swa" || (M[0] === "mix" && i % 4 !== 3)) vis = vis && i - j < w;
        g += R(gx + j * cell, gy + i * cell, cell - 2, cell - 2, vis ? { fill: M[0] === "full" ? C.cool : (M[0] === "mix" && i % 4 === 3 ? C.violet : C.accent), fo: 0.55, r: 1 } : { fill: C.off, r: 1 });
      }
      if (M[0] !== "full") {
        g += P("M " + gx + " " + (gy + w * cell) + " L " + (gx + (n - w) * cell) + " " + (gy + n * cell), { c: C.warm, sw: 1.6, dash: "4 3" });
        g += T(gx, gy + n * cell + 18, "dashed: window edge, w = " + w + (M[0] === "mix" ? " · violet rows: a global layer" : ""), { s: 12, c: C.warm, maxW: N ? 300 : 330 });
      }
      const px = N ? 16 : 430, py = N ? 400 : 70, pw = N ? 348 : 440;
      if (f <= 1) {
        g += R(px, py, pw, 130, { fill: C.box, stroke: C.boxLine });
        g += T(px + 20, py + 40, "FLOPs per layer ∝ s²", { s: N ? 15 : 17, w: 600, c: C.red, m: true }) + T(px + 20, py + 74, "KV cache per layer ∝ s", { s: N ? 15 : 17, w: 600, c: C.red, m: true });
        g += T(px + 20, py + 108, "Both unbounded in context length.", { s: ls + 0.5, c: C.dim });
        if (f === 1) {
          g += R(px, py + 150, pw, 106, { tint: C.red });
          g += T(px + 20, py + 180, "Olmo 3 32B at 65k tokens:", { s: 13.5, w: 600 });
          g += T(px + 20, py + 206, "64 × 65,536 × 4 KiB = 16 GiB", { s: N ? 13.5 : 15, w: 600, c: C.red, m: true });
          g += T(px + 20, py + 232, "per sequence, before batching", { s: ls, c: C.dim });
        }
      } else if (f === 2 || (f >= 5 && f <= 7) || f === 9) {
        const sp = N ? 12 : 13, cx0 = N ? 214 : px + 270, base = py + (N ? 250 : 270), rowH = N ? 50 : 56, isMix = M[0] === "mix";
        for (let l = 0; l <= 4; l++) {
          const yy = base - l * rowH;
          let reach = M[0] === "full" ? 12 : Math.min(12, l * 2);
          if (isMix && l >= 1) reach = 12;
          for (let t = -12; t <= 12; t++) {
            const on = l <= M[1] && Math.abs(t) <= reach && l > 0, src = l === 0 && t === 0;
            g += R(cx0 + t * sp - 5, yy - 5, 10, 10, src ? { fill: C.warm, r: 2 } : on ? { fill: isMix && l === 1 ? C.violet : C.accent, fo: 0.75, r: 2 } : { fill: C.off, r: 2 });
          }
          const lab = l === 0 ? "input" : isMix && l === 1 ? "global" : (N ? "local " + l : "local layer " + l);
          g += T(cx0 - 12 * sp - 12, yy + 4, lab, { s: 12, a: "end", c: l <= M[1] ? C.ink : C.dim });
        }
        g += T(cx0, base + 30, "one token's influence, spreading upward", { s: 12, a: "middle", c: C.dim });
        if (f === 7) g += T(N ? 16 : px, base + 58, "reach = L × w = 64 × 4096 = 262,144 tokens", { s: N ? 13 : 14, w: 600, c: C.accent, maxW: pw });
        if (f === 9) g += T(N ? 16 : px, base + 58, "one global layer restores full reach in a single hop", { s: N ? 13 : 14, w: 600, c: C.violet, maxW: pw });
      } else if (f === 3 || f === 4) {
        g += R(px, py, pw, 130, { tint: C.accent, fo: 0.07 });
        g += T(px + 20, py + 40, "FLOPs per layer ∝ s · w", { s: N ? 15 : 17, w: 600, c: C.accent, m: true }) + T(px + 20, py + 74, "KV cache per layer = min(s, w)", { s: N ? 15 : 17, w: 600, c: C.accent, m: true });
        g += T(px + 20, py + 108, "Bounded. The cache stops growing at s = w.", { s: ls + 0.5, c: C.dim });
        if (f === 4) [[128, "gpt-oss"], [1024, "Gemma 3"], [4096, "Olmo 3, Mistral, Trinity"]].forEach((r, i) => {
          const yy = py + 156 + i * 34, bw = (N ? 170 : 240) * Math.pow(r[0] / 4096, 0.4);
          g += R(px, yy, bw, 24, { tint: C.accent, fo: 0.25 }) + T(px + 8, yy + 17, "w = " + r[0], { s: 12.5, w: 600, m: true }) + T(px + (N ? 180 : 256), yy + 17, r[1], { s: 12.5, c: C.dim });
        });
      } else if (f === 8) {
        g += T(px, py - 8, "layer stack, 3 local : 1 global", { s: 12, c: C.dim });
        for (let l = 0; l < 12; l++) {
          const glob = l % 4 === 3;
          g += R(px, py + 4 + l * 22, glob ? (N ? 220 : 300) : (N ? 110 : 150), 16, { fill: glob ? C.violet : C.accent, fo: 0.5, r: 2 });
          g += T(px + (N ? 232 : 316), py + 17 + l * 22, glob ? "global" : "local, w = 4096", { s: 12, c: glob ? C.violet : C.dim });
        }
        g += T(px, py + 300, "Olmo 3 and Trinity use 3:1. Gemma 3 uses 5:1. GPT-3 and gpt-oss use 1:1.", { s: ls + 0.5, c: C.dim, maxW: pw });
      } else if (f === 10) {
        g += T(px, py + 8, "Olmo 3 32B · 65,536 tokens · bf16", { s: 13.5, w: 600 });
        [["full attention, 64 layers", 16, C.red], ["3 : 1 sliding window", 4.75, C.accent]].forEach((r, i) => {
          const yy = py + 30 + i * 64, bw = (N ? 330 : 420) * (r[1] / 16);
          g += R(px, yy, bw, 34, { tint: r[2], fo: 0.3 }) + T(px + 10, yy + 23, r[1] + " GiB", { s: 15, w: 600, m: true }) + T(px, yy + 52, r[0], { s: 12.5, c: C.dim });
        });
        g += T(px, py + 172, "16 global × 65,536 × 4 KiB = 4.00 GiB", { s: N ? 12 : 13, c: C.dim, m: true });
        g += T(px, py + 194, "48 local × 4,096 × 4 KiB = 0.75 GiB", { s: N ? 12 : 13, c: C.dim, m: true });
        g += T(px, py + 224, "3.4× smaller, and 75% of the layers no longer grow", { s: 13.5, w: 600, c: C.accent, maxW: pw });
      } else {
        const tbl = [["GPT-3", "1:1", "banded"], ["Mistral 7B", "all local", "4096"], ["Gemma 2", "1:1", "4096"], ["Gemma 3", "5:1", "1024"], ["gpt-oss", "1:1", "128"], ["Olmo 3", "3:1", "4096"], ["Trinity Large", "3:1", "4096"]];
        const c2 = N ? 150 : 200, c3 = N ? 260 : 330;
        g += T(px, py + 4, "model", { s: 12, c: C.dim }) + T(px + c2, py + 4, "local : global", { s: 12, c: C.dim }) + T(px + c3, py + 4, "window", { s: 12, c: C.dim });
        tbl.forEach((r, i) => {
          const yy = py + 32 + i * (N ? 26 : 30);
          g += T(px, yy, r[0], { s: 13, w: 600 }) + T(px + c2, yy, r[1], { s: 13, c: C.accent, m: true }) + T(px + c3, yy, r[2], { s: 13, c: C.dim, m: true });
        });
      }
      return g;
    }
    return { stages: F.map(m => m[2]), dwell: 3800, size: N => (N ? [380, 744] : [900, 420]), draw, note: i => F[i][3] };
  })();

  /* ==========================================================================
     FIG 08: mixture of experts
     ========================================================================== */
  SPECS.moe = (() => {
    const NOTES = [
      "<b>The dense baseline.</b> One feed-forward network, and every token goes through all of it. Adding capacity means adding compute for every token.",
      "<b>Make many copies.</b> Replace the single network with N independent ones. Nothing has changed yet: eight networks side by side.",
      "<b>Add a router.</b> One d × N matrix scores every expert for this token. It is the cheapest part of the layer and it decides the layer's behaviour.",
      "<b>Keep the top k.</b> Run only the two highest-scoring experts and combine their outputs, weighted by the renormalized scores. The other six are never touched.",
      "<b>Different tokens, different experts.</b> Routing is per token and learned end to end. Over a batch every expert gets work; the question is whether it gets a fair share.",
      "<b>The link is cut.</b> Total parameters scale with N. FLOPs per token scale with k. That is the whole proposition.",
      "<b>Granularity.</b> Same parameters, same FLOPs. Few large experts give 28 routing combinations; many small ones give about 4.1 × 10¹⁴. This is DeepSeekMoE's central argument.",
      "<b>Sparsity keeps increasing.</b> Mixtral activated 27.6% of its parameters per token. Kimi K2.5 activates 3.2%.",
      "<b>The shared expert.</b> One expert every token always uses, next to its routed top-k, so that universal computation is learned once. Adoption is split.",
      "<b>Routing collapses on its own.</b> An expert that is slightly better early gets more tokens, trains faster, and gets more tokens still. Left alone, a few absorb everything.",
      "<b>Two ways to fix it.</b> An auxiliary load-balancing loss works but pulls against the real objective. DeepSeek-V3 instead nudges a per-expert bias used only for top-k selection.",
      "<b>What it costs the cluster.</b> Experts are spread across devices, so every MoE layer needs two all-to-all exchanges: dispatch tokens to their experts, then gather the results."
    ];
    const LABELS = ["dense", "copies", "router", "top-k", "per token", "the trade", "granularity", "sparsity", "shared expert", "collapse", "balancing", "all-to-all"];
    const tokens = ["the", "∫", "def", "の"], routes = [[1, 4], [6, 2], [0, 5], [3, 6]], tc = [C.warm, C.cool, C.accent, C.violet];
    function draw(f, N) {
      const W = N ? 380 : 900, mx = N ? 16 : 40, tw = W - 2 * mx, ls = N ? 12 : 12.5;
      let g = "";
      if (f <= 5 || f === 8) {
        const tx = N ? 10 : 40, tW = N ? 56 : 80, tH = N ? 40 : 46, tStep = N ? 58 : 74, tTop = N ? 110 : 100;
        const ex0 = N ? 250 : 380, exW = N ? 120 : 120, exH = N ? 34 : 38, exGap = N ? 8 : 10, eTop = 40;
        g += T(tx, eTop - 14 + (N ? 0 : 0), "tokens", { s: 12, c: C.dim });
        const tY = i => tTop + i * tStep;
        tokens.forEach((t, i) => {
          const on = (f <= 3 && i === 0) || f >= 4;
          g += R(tx, tY(i), tW, tH, on ? { tint: C.warm, sw: 1.6 } : { fill: C.box, stroke: C.boxLine });
          g += T(tx + tW / 2, tY(i) + tH / 2 + 6, t, { s: 16, a: "middle", w: 600, c: on ? C.warm : C.dim });
        });
        const tOut = i => [tx + tW, tY(i) + tH / 2];
        if (f === 0) {
          const bx = N ? 140 : 380, bw = N ? 220 : 320, by = N ? 170 : 160, bh = 120;
          g += R(bx, by, bw, bh, { tint: C.cool, sw: 1.6 });
          g += T(bx + bw / 2, by + 52, "feed-forward network", { s: 15, a: "middle", w: 600, c: C.cool });
          g += T(bx + bw / 2, by + 78, "3·d·d_ff parameters, all used", { s: ls, a: "middle", c: C.dim, maxW: bw - 20 });
          tokens.forEach((t, i) => { const o = tOut(i); g += P("M " + o[0] + " " + o[1] + " C " + (o[0] + 60) + " " + o[1] + ", " + (bx - 60) + " " + (by + bh / 2) + ", " + bx + " " + (by + bh / 2), { c: C.warm, sw: 1.3, op: 0.7 }); });
        } else {
          const rx = N ? 88 : 200, rw = N ? 62 : 100, ry = N ? 190 : 200, rh = 80;
          if (f >= 2) g += R(rx, ry, rw, rh, { tint: C.violet, sw: 1.6 }) + T(rx + rw / 2, ry + 36, "router", { s: 12.5, a: "middle", w: 600, c: C.violet }) + T(rx + rw / 2, ry + 56, "d × N", { s: 12, a: "middle", c: C.dim, m: true });
          const eY = e => eTop + e * (exH + exGap);
          for (let e = 0; e < 8; e++) {
            let chosen = false;
            if (f === 3) chosen = routes[0].indexOf(e) >= 0;
            if (f >= 4) chosen = routes.some(r => r.indexOf(e) >= 0);
            const sc = [0.04, 0.31, 0.19, 0.03, 0.28, 0.05, 0.07, 0.03][e];
            g += R(ex0, eY(e), exW, exH, chosen ? { tint: C.accent, sw: 1.8 } : { fill: C.box, stroke: C.boxLine });
            g += T(ex0 + (f === 2 && N ? 10 : exW / 2), eY(e) + exH / 2 + 4.5, "expert " + e, { s: 12.5, a: f === 2 && N ? "start" : "middle", w: 600, c: chosen ? C.accent : C.dim });
            if (f === 2) {
              if (N) g += T(ex0 + exW - 8, eY(e) + exH / 2 + 4.5, sc.toFixed(2), { s: 12.5, a: "end", w: 600, c: C.violet, m: true });
              else g += R(ex0 + exW + 14, eY(e) + 8, 300 * sc, exH - 16, { fill: C.violet, fo: 0.35, r: 2 }) + T(ex0 + exW + 22 + 300 * sc, eY(e) + exH / 2 + 4.5, sc.toFixed(2), { s: 12.5, w: 600, c: C.violet, m: true });
            }
          }
          if (f >= 3) (f === 3 ? [0] : [0, 1, 2, 3]).forEach(ti => routes[ti].forEach(e => {
            const o = tOut(ti), ey = eY(e) + exH / 2;
            g += P("M " + o[0] + " " + o[1] + " C " + (o[0] + (N ? 80 : 120)) + " " + o[1] + ", " + (ex0 - (N ? 80 : 120)) + " " + ey + ", " + ex0 + " " + ey, { c: tc[ti], sw: 1.6, op: 0.85 });
          }));
          if (f === 8) {
            const sy = eY(8) + 6;
            g += R(ex0, sy, exW, exH, { tint: C.warm, sw: 1.8 }) + T(ex0 + exW / 2, sy + exH / 2 + 4.5, "shared", { s: 12.5, a: "middle", w: 600, c: C.warm });
            tokens.forEach((t, i) => { const o = tOut(i); g += P("M " + o[0] + " " + o[1] + " C " + (o[0] + 100) + " " + o[1] + ", " + (ex0 - 100) + " " + (sy + exH / 2) + ", " + ex0 + " " + (sy + exH / 2), { c: C.warm, sw: 1.1, dash: "3 3", op: 0.8 }); });
            const ny = N ? sy + exH + 30 : 100, nx = N ? mx : ex0 + exW + 30, nw = N ? tw : 330;
            g += T(nx, ny, "Always active, for every token.", { s: 13, w: 600, c: C.warm, maxW: nw });
            g += T(nx, ny + 24, "Used by DeepSeek, Kimi, GLM and Qwen3-Next. Not by the Qwen3 main line or gpt-oss.", { s: ls, c: C.dim, maxW: nw });
          }
          if (f === 5) {
            const bx = N ? mx : 560, by = N ? 440 : 110, bw = N ? tw : 300;
            g += R(bx, by, bw, N ? 150 : 200, { fill: C.box, stroke: C.boxLine });
            g += T(bx + 18, by + 32, "total FFN params ∝ N", { s: 15, w: 600, c: C.accent, m: true }) + T(bx + 18, by + 60, "FLOPs per token ∝ k", { s: 15, w: 600, c: C.warm, m: true });
            g += T(bx + 18, by + 94, "N = 256, k = 8: 32× the capacity at the same cost", { s: 13, maxW: bw - 36 });
            g += T(bx + 18, by + (N ? 134 : 150), "The router is one d × N matrix: negligible.", { s: 12.5, c: C.dim, maxW: bw - 36 });
          }
        }
      } else if (f === 6) {
        [[8, 2, "8 experts, top-2", "28", C.warm], [256, 8, "256 experts, top-8", "4.1 × 10¹⁴", C.accent]].forEach((cfg, k) => {
          const X = N ? mx : 60 + k * 440, Y = N ? 40 + k * 250 : 60;
          g += T(X, Y, cfg[2], { s: 14, w: 600, c: cfg[4] });
          const small = cfg[0] === 256, cols = small ? 16 : 4, sz = small ? (N ? 12 : 13) : (N ? 70 : 80), sh = small ? sz : sz / 2, gp = small ? 3 : 8;
          for (let e = 0; e < cfg[0]; e++) {
            const r = Math.floor(e / cols), c = e % cols;
            g += R(X + c * (sz + gp), Y + 14 + r * (sh + gp), sz, sh, e < cfg[1] ? { fill: cfg[4], fo: 0.65, r: 2 } : { fill: C.off, r: 2 });
          }
          const by = Y + 14 + (cfg[0] / cols) * (sh + gp) + 22;
          g += T(X, by, "routing combinations", { s: 12, c: C.dim }) + T(X, by + 30, cfg[3], { s: 26, w: 600, c: cfg[4] });
          g += T(X, by + 52, "same parameters · same FLOPs", { s: 12.5, c: C.dim });
        });
        if (!N) g += T(60, 470, "Finer granularity also lowers the pressure on any single expert to be a generalist.", { s: 13, c: C.dim });
      } else if (f === 7) {
        const models = [["Mixtral 8×7B", 27.6, C.red], ["Qwen3-235B-A22B", 9.4, C.warm], ["DeepSeek-V3", 5.5, C.cool], ["gpt-oss-120b", 4.4, C.cool], ["Qwen3-Coder-Next", 3.8, C.accent], ["Kimi K2.5", 3.2, C.accent]];
        g += T(mx, 32, "active parameters as a share of total", { s: 12.5, c: C.dim });
        models.forEach((r, i) => {
          if (N) {
            const yy = 66 + i * 64, bw = 260 * (r[1] / 30);
            g += T(mx, yy, r[0], { s: 13, w: 600 }) + R(mx, yy + 10, bw, 22, { tint: r[2], fo: 0.3 }) + T(mx + bw + 8, yy + 26, r[1] + "%", { s: 13, w: 600, c: r[2], m: true });
          } else {
            const yy = 56 + i * 52, bw = 520 * (r[1] / 30);
            g += T(mx + 20, yy + 22, r[0], { s: 13.5, w: 600 }) + R(280, yy, bw, 30, { tint: r[2], fo: 0.3 }) + T(280 + bw + 10, yy + 21, r[1] + "%", { s: 13.5, w: 600, c: r[2], m: true });
          }
        });
        g += T(mx, N ? 470 : 400, "Ordered from the densest to the sparsest. Total size grew; the share you pay for per token shrank.", { s: ls + 0.5, c: C.dim, maxW: tw });
      } else if (f === 9 || f === 10) {
        const load = f === 9 ? [0.41, 0.03, 0.28, 0.01, 0.02, 0.19, 0.02, 0.04] : [0.14, 0.11, 0.13, 0.12, 0.13, 0.12, 0.12, 0.13];
        const bx0 = N ? 22 : 120, bw0 = N ? 36 : 80, gp = N ? 7 : 14, base0 = N ? 380 : 370, sc = N ? 520 : 560;
        g += T(mx, 32, f === 9 ? "Share of tokens routed to each expert: collapsed" : "Share of tokens routed to each expert: balanced", { s: 13.5, w: 600, c: f === 9 ? C.red : C.accent, maxW: tw });
        load.forEach((v, i) => {
          const h = v * sc, col = f === 9 ? (v > 0.15 ? C.red : C.faint) : C.accent, x = bx0 + i * (bw0 + gp);
          g += R(x, base0 - h, bw0, h, { fill: col, fo: 0.5, r: 2 }) + T(x + bw0 / 2, base0 + 18, "e" + i, { s: 12, a: "middle", c: C.dim, m: true });
          g += T(x + bw0 / 2, base0 - h - 8, (v * 100).toFixed(0) + "%", { s: 12, a: "middle", w: 600, c: col });
        });
        g += L(bx0 - 10, base0, bx0 + 8 * (bw0 + gp), base0);
        const ty = N ? 84 : 62;
        if (f === 9) g += T(mx, ty, "Three experts take 88% of the traffic. The other five are dead parameters and idle devices.", { s: ls, c: C.dim, maxW: tw });
        else {
          g += T(mx, ty, "Auxiliary loss: add α · N · Σ fᵢPᵢ to the objective.", { s: ls, c: C.dim, maxW: tw });
          g += T(mx, ty + (N ? 40 : 22), "Loss-free: keep a bias bᵢ used only for top-k selection, and raise it when expert i is starved.", { s: ls, c: C.dim, maxW: tw });
        }
      } else {
        const dw = N ? 84 : 180, gp = N ? 6 : 30, dx0 = N ? 12 : 45, dy = 40, dh = N ? 200 : 210;
        for (let d = 0; d < 4; d++) {
          const X = dx0 + d * (dw + gp);
          g += R(X, dy, dw, dh, { fill: C.box, stroke: C.boxLine }) + T(X + dw / 2, dy + 24, "GPU " + d, { s: 12.5, a: "middle", w: 600, c: C.dim });
          for (let e = 0; e < 4; e++) g += R(X + 8, dy + 40 + e * 40, dw - 16, 30, { tint: C.accent, sw: 0.8 }) + T(X + dw / 2, dy + 60 + e * 40, (N ? "e" : "expert ") + (d * 4 + e), { s: 12, a: "middle", c: C.accent, m: N });
        }
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) {
          const xa = dx0 + a * (dw + gp) + dw / 2, xb = dx0 + b * (dw + gp) + dw / 2, y0 = dy + dh + 8;
          g += P("M " + xa + " " + y0 + " C " + xa + " " + (y0 + 60) + ", " + xb + " " + (y0 + 60) + ", " + xb + " " + y0, { c: C.violet, sw: 1, op: 0.5 });
        }
        const ty = dy + dh + 100;
        g += T(mx, ty, "dispatch all-to-all → expert compute → combine all-to-all", { s: N ? 13 : 14, w: 600, c: C.violet, maxW: tw });
        g += T(mx, ty + (N ? 50 : 26), "Twice per MoE layer, across 58 MoE layers in DeepSeek-V3. Load imbalance becomes a straggler that every device waits on.", { s: ls, c: C.dim, maxW: tw });
      }
      return g;
    }
    return { stages: LABELS, dwell: 4000, size: N => (N ? [380, 640] : [900, 500]), draw, note: i => NOTES[i] };
  })();

  /* ==========================================================================
     FIG 09: from a growing cache to a fixed state
     ========================================================================== */
  SPECS.linear = (() => {
    const NOTES = [
      "<b>Softmax attention keeps everything.</b> Every key and value stays in the cache, because any of them might be the one the next query needs.",
      "<b>Two bad scalings.</b> Compute grows quadratically with sequence length and the cache grows linearly, forever.",
      "<b>Rewrite the score as a kernel.</b> Replace exp(qᵀk) with φ(q)ᵀφ(k) for some feature map φ. The exponential is what forces every pair to be computed separately.",
      "<b>Reassociate.</b> Matrix products are associative, so compute φ(q)(φ(K)ᵀV) instead of (φ(q)φ(K)ᵀ)V. The s × s matrix never appears.",
      "<b>The cache becomes a state.</b> Σ φ(kₙ)vₙᵀ is a fixed d × d matrix updated in place. Constant memory and constant work per token.",
      "<b>Watch them diverge.</b> The cache grows with every token. The state does not.",
      "<b>What you gave up.</b> exp is sharp: it can put almost all its weight on one key, which exact retrieval needs. A summed state superposes everything, and interference grows.",
      "<b>The delta rule.</b> Erase before you write: remove the state's current prediction for this key, then write the new association, with learned gates for decay and write strength.",
      "<b>Nobody ships it alone.</b> Qwen3-Next, Qwen3-Coder-Next and Qwen3.5 use three Gated DeltaNet blocks per gated-attention block.",
      "<b>Where this stands.</b> No public controlled comparison exists at frontier scale. Qwen moving hybrids into its main line is a strong signal, not a result."
    ];
    const LABELS = ["growing cache", "two scalings", "kernel", "reassociate", "fixed state", "diverge", "the catch", "delta rule", "hybrids", "evidence"];
    function draw(f, N) {
      const W = N ? 380 : 900, mx = N ? 16 : 50, tw = W - 2 * mx, ls = N ? 12 : 12.5;
      let g = "";
      if (f === 0 || f === 4 || f === 5) {
        const shown = f === 5 ? 20 : 8, sz = N ? 13 : 28, st = N ? 17 : 34;
        g += T(mx, 34, "Softmax attention: a growing KV cache", { s: 13.5, w: 600, c: C.red });
        for (let i = 0; i < shown; i++) g += R(mx + i * st, 50, sz, sz, { fill: C.red, fo: 0.4, r: 2 }) + R(mx + i * st, 54 + sz, sz, sz, { fill: C.warm, fo: 0.4, r: 2 });
        g += T(mx, 80 + 2 * sz, "K and V for every token so far: " + shown + " entries and counting", { s: ls, c: C.dim, maxW: tw });
        if (f >= 4) {
          const y0 = N ? 160 : 190;
          g += T(mx, y0, "Linear attention: a fixed state", { s: 13.5, w: 600, c: C.accent });
          for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) g += R(mx + c * 24, y0 + 14 + r * 24, 20, 20, { fill: C.accent, fo: (0.15 + 0.5 * Math.abs(Math.sin(r * 1.7 + c * 2.3 + shown))).toFixed(2), r: 1 });
          const sx = N ? mx + 164 : mx + 180;
          g += T(sx, y0 + 46, "S = Σ φ(kₙ) vₙᵀ", { s: N ? 15 : 20, w: 600, c: C.accent, m: true });
          g += T(sx, y0 + 76, "one d × d matrix, updated in place", { s: ls, c: C.dim, maxW: W - sx - 10 });
          g += T(sx, y0 + (N ? 116 : 102), "after " + shown + " tokens: same size as after 1", { s: ls, w: 600, c: C.accent, maxW: W - sx - 10 });
        }
        if (f === 5) {
          const bx = N ? mx : 560, bw = N ? tw : 290, b1 = N ? 340 : 190, b2 = N ? 440 : 290;
          g += R(bx, b1, bw, 80, { tint: C.red }) + T(bx + 18, b1 + 28, "cache at 256k tokens", { s: ls, c: C.dim }) + T(bx + 18, b1 + 58, "grows without bound", { s: 17, w: 600, c: C.red });
          g += R(bx, b2, bw, 80, { tint: C.accent }) + T(bx + 18, b2 + 28, "state at 256k tokens", { s: ls, c: C.dim }) + T(bx + 18, b2 + 58, "exactly d × d", { s: 17, w: 600, c: C.accent });
        }
      } else if (f === 1) {
        const ax = N ? 30 : 90, ay = N ? 400 : 370, aw = N ? 330 : 760, ah = N ? 330 : 310;
        g += L(ax, ay, ax + aw, ay) + L(ax, ay, ax, ay - ah);
        let d1 = "", d2 = "";
        for (let i = 0; i <= 100; i++) { const t = i / 100; d1 += (i ? " L " : "M ") + (ax + t * aw).toFixed(1) + " " + (ay - t * t * ah * 0.95).toFixed(1); d2 += (i ? " L " : "M ") + (ax + t * aw).toFixed(1) + " " + (ay - t * ah * 0.42).toFixed(1); }
        g += P(d1, { c: C.red, sw: 2.4 }) + P(d2, { c: C.warm, sw: 2.4 }) + L(ax, ay - 8, ax + aw, ay - 8, { c: C.accent, sw: 2.4 });
        g += T(ax + aw * 0.62, ay - ah * 0.9, "FLOPs O(s²)", { s: 13, w: 600, a: "end", c: C.red });
        g += T(ax + aw - 4, ay - ah * 0.42 - 12, "KV cache O(s)", { s: 13, w: 600, a: "end", c: C.warm });
        g += T(ax + aw - 4, ay - 20, "linear-attention state O(1)", { s: 13, w: 600, a: "end", c: C.accent });
        g += T(ax + aw / 2, ay + 24, "sequence length", { s: 12, a: "middle", c: C.dim });
      } else if (f === 2 || f === 3) {
        g += R(mx, 30, tw, 74, { fill: C.box, stroke: C.boxLine });
        g += T(mx + 20, 78, "exp(qᵀk)  →  φ(q)ᵀφ(k)", { s: N ? 18 : 26, w: 600, c: f === 2 ? C.accent : C.dim, m: true });
        if (f === 3) {
          const bw = N ? tw : 380, b2x = N ? mx : mx + 420, b2y = N ? 300 : 130;
          g += R(mx, 130, bw, 150, { tint: C.red });
          g += T(mx + 18, 164, "(φ(q) φ(K)ᵀ) V", { s: 18, w: 600, c: C.red, m: true }) + T(mx + 18, 196, "builds an s × s matrix first", { s: ls + 0.5, c: C.dim }) + T(mx + 18, 222, "memory O(s²), compute O(s²d)", { s: ls + 0.5, c: C.dim });
          g += R(b2x, b2y, bw, 150, { tint: C.accent });
          g += T(b2x + 18, b2y + 34, "φ(q) (φ(K)ᵀ V)", { s: 18, w: 600, c: C.accent, m: true }) + T(b2x + 18, b2y + 66, "builds a d × d matrix instead", { s: ls + 0.5, c: C.dim });
          g += T(b2x + 18, b2y + 92, "memory O(d²), compute O(sd²)", { s: ls + 0.5, c: C.dim }) + T(b2x + 18, b2y + 124, "and d² does not depend on s", { s: ls + 0.5, w: 600, c: C.accent });
        } else {
          let yy = 146;
          [["exp(qᵀk) cannot be written as a product of a function of q and a function of k, so every pair must be computed.", C.ink],
           ["Replace it with a feature map and the score becomes a plain inner product. Inner products live inside matrix products, which are associative.", C.dim]].forEach(r => {
            g += T(mx, yy, r[0], { s: ls + 1, c: r[1], maxW: tw }); yy += nLines(r[0], tw, ls + 1) * 20 + 18; });
        }
      } else if (f === 6) {
        const cx = N ? 190 : 230, cy = N ? 150 : 200, r = N ? 110 : 130;
        for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; g += L(cx, cy, cx + r * Math.cos(a), cy - r * Math.sin(a), { c: C.accent, sw: 1.6, op: 0.4 }); }
        g += O(cx, cy, 24, { fill: C.accent, fo: 0.15, stroke: C.accent, sw: 1.6 }) + T(cx, cy + 6, "S", { s: 16, a: "middle", w: 600, c: C.accent, m: true });
        g += T(cx, cy + r + 30, "nine associations superposed in one state", { s: 12.5, a: "middle", c: C.dim });
        const px = N ? mx : 470, py = N ? 330 : 80, pw = N ? tw : 380;
        g += R(px, py, pw, N ? 210 : 240, { fill: C.box, stroke: C.boxLine });
        let yy = py + 34;
        [["Softmax can concentrate.", 15, C.ink, 600, 4], ["One key can get 0.98 of the weight.", ls + 0.5, C.dim, 400, 22], ["A summed state cannot.", 15, C.red, 600, 4],
         ["Reading it back returns the target plus interference from everything else written into the same matrix.", ls + 0.5, C.dim, 400, 0]].forEach(r => {
          g += T(px + 20, yy, r[0], { s: r[1], c: r[2], w: r[3], maxW: pw - 40 }); yy += nLines(r[0], pw - 40, r[1]) * 19 + r[4] + 4; });
      } else if (f === 7) {
        g += R(mx, 30, tw, N ? 70 : 80, { tint: C.accent, fo: 0.07 });
        g += T(mx + (N ? 12 : 24), N ? 72 : 80, "Sₘ = Sₘ₋₁(αₘI − βₘkₘkₘᵀ) + βₘvₘkₘᵀ", { s: N ? 14 : 24, w: 600, c: C.accent, m: true });
        const terms = [["αₘ", "decay: how fast old memories fade", C.warm], ["βₘkₘkₘᵀ", "erase: remove the state's current prediction for this key", C.red], ["βₘvₘkₘᵀ", "write: install the new association", C.accent]];
        terms.forEach((r, i) => {
          if (N) {
            const yy = 120 + i * 90;
            g += R(mx, yy, tw, 80, { fill: C.box, stroke: C.boxLine, fo: 0.5 }) + T(mx + 14, yy + 24, r[0], { s: 15, w: 600, c: r[2], m: true }) + T(mx + 14, yy + 48, r[1], { s: 12.5, c: C.dim, maxW: tw - 28 });
          } else {
            const yy = 136 + i * 60;
            g += R(mx, yy, tw, 48, { fill: C.box, stroke: C.boxLine, fo: 0.5 }) + T(mx + 24, yy + 30, r[0], { s: 15, w: 600, c: r[2], m: true }) + T(mx + 200, yy + 30, r[1], { s: 13 });
          }
        });
        g += T(mx, N ? 420 : 345, "Pure accumulation only adds. The delta rule makes the state a memory you can overwrite.", { s: ls + 0.5, maxW: tw });
      } else if (f === 8) {
        g += T(mx, 30, "Qwen3-Next and Qwen3.5 layer pattern, 3 : 1", { s: 12.5, c: C.dim, maxW: tw });
        for (let l = 0; l < 12; l++) {
          const at = l % 4 === 3, y = 46 + l * 26;
          g += T(mx + 16, y + 14, String(l), { s: 12, a: "end", c: C.dim, m: true });
          g += R(mx + 24, y, at ? (N ? 160 : 420) : (N ? 90 : 240), 18, { fill: at ? C.violet : C.accent, fo: 0.5, r: 2 });
          g += T(mx + (N ? 194 : 460), y + 14, at ? (N ? "gated attention" : "gated attention: exact retrieval") : (N ? "Gated DeltaNet" : "Gated DeltaNet: fixed state"), { s: 12.5, c: at ? C.violet : C.dim });
        }
        g += T(mx, 380, "Ling 2.5 uses the same shape with Lightning Attention and MLA. GLM-5 keeps full attention and adds sparse selection.", { s: ls, c: C.dim, maxW: tw });
      } else {
        g += T(mx, 34, "What is established", { s: 16, w: 600 });
        const pts = [["Linear attention has a fixed state and fixed per-token cost. This is arithmetic, not an empirical claim.", C.accent],
          ["Pure linear attention is worse at exact retrieval. This is well established, and it is why nobody ships it alone.", C.accent],
          ["Hybrids match full attention at the scales their authors tested. Reported by the authors, not independently replicated.", C.warm],
          ["No public apples-to-apples comparison exists at frontier scale with data and post-training held fixed.", C.warm]];
        let yy = 70;
        pts.forEach(p => { g += O(mx + 5, yy - 4, 4, { fill: p[1] }) + T(mx + 20, yy, p[0], { s: ls + 0.5, maxW: tw - 20 }); yy += nLines(p[0], tw - 20, ls + 0.5) * 19 + 14; });
        g += T(mx, yy + 10, "Qwen moving hybrid attention into its main line is a strong signal. It is not an ablation.", { s: ls + 0.5, w: 600, c: C.warm, maxW: tw });
      }
      return g;
    }
    return { stages: LABELS, dwell: 4000, size: N => (N ? [380, 560] : [900, 420]), draw, note: i => NOTES[i] };
  })();

  /* ---------- mount the reels ---------- */
  const live = [];
  document.querySelectorAll("figure.fig[data-fig]").forEach(host => {
    const spec = SPECS[host.dataset.fig];
    if (spec) live.push(new Reel(host, spec));
  });

  /* ==========================================================================
     FIG 10: interactive architecture calculator (HTML, themed through CSS)
     ========================================================================== */
  const CALC_PRESETS = {
    gpt2xl: { d: 1600, L: 48, nq: 25, nkv: 25, dh: 64, V: 50257, tied: 1, moe: 0, glu: 0, dff: 6400, N: 0, k: 0, de: 0, shared: 0, denseLayers: 0, attn: "gqa", s: 1024 },
    llama2: { d: 4096, L: 32, nq: 32, nkv: 32, dh: 128, V: 32000, tied: 0, moe: 0, glu: 1, dff: 11008, N: 0, k: 0, de: 0, shared: 0, denseLayers: 0, attn: "gqa", s: 4096 },
    llama3: { d: 4096, L: 32, nq: 32, nkv: 8, dh: 128, V: 128256, tied: 0, moe: 0, glu: 1, dff: 14336, N: 0, k: 0, de: 0, shared: 0, denseLayers: 0, attn: "gqa", s: 8192 },
    olmo3: { d: 5120, L: 64, nq: 40, nkv: 8, dh: 128, V: 100352, tied: 0, moe: 0, glu: 1, dff: 27648, N: 0, k: 0, de: 0, shared: 0, denseLayers: 0, attn: "gqa", s: 65536 },
    qwen3: { d: 4096, L: 94, nq: 64, nkv: 4, dh: 128, V: 151936, tied: 0, moe: 1, glu: 1, dff: 12288, N: 128, k: 8, de: 1536, shared: 0, denseLayers: 0, attn: "gqa", s: 32768 },
    gptoss: { d: 2880, L: 36, nq: 64, nkv: 8, dh: 64, V: 201088, tied: 0, moe: 1, glu: 1, dff: 2880, N: 128, k: 4, de: 2880, shared: 0, denseLayers: 0, attn: "gqa", s: 131072 },
    dsv3: { d: 7168, L: 61, nq: 128, nkv: 128, dh: 128, V: 129280, tied: 0, moe: 1, glu: 1, dff: 18432, N: 256, k: 8, de: 2048, shared: 1, denseLayers: 3, attn: "mla", s: 131072 }
  };
  const MLA = { r: 512, rope: 64, qlora: 1536, nope: 128, vh: 128 };
  function calcModel(c) {
    const emb = c.V * c.d * (c.tied ? 1 : 2);
    let attn, kvPerTok;
    if (c.attn === "mla") {
      const per = c.d * MLA.qlora + MLA.qlora * c.nq * (MLA.nope + MLA.rope) + c.d * (MLA.r + MLA.rope) + MLA.r * c.nq * (MLA.nope + MLA.vh) + c.nq * MLA.vh * c.d;
      attn = per * c.L; kvPerTok = c.L * (MLA.r + MLA.rope) * 2;
    } else { attn = 2 * c.L * c.d * c.dh * (c.nq + c.nkv); kvPerTok = 2 * c.L * c.nkv * c.dh * 2; }
    let ffnTotal, ffnActive;
    if (c.moe) {
      const Lm = c.L - c.denseLayers;
      ffnTotal = 3 * Lm * c.d * c.de * (c.N + c.shared) + 3 * c.denseLayers * c.d * c.dff + Lm * c.d * c.N;
      ffnActive = 3 * Lm * c.d * c.de * (c.k + c.shared) + 3 * c.denseLayers * c.d * c.dff;
    } else { ffnTotal = ffnActive = (c.glu ? 3 : 2) * c.L * c.d * c.dff; }
    const total = emb + attn + ffnTotal, active = attn + ffnActive + c.V * c.d;
    const attnFlops = 4 * c.L * c.nq * c.dh * c.s, mmFlops = 2 * active;
    return { total, active, emb, attn, ffnTotal, frac: active / total, kvPerTok, kvAtS: kvPerTok * c.s, flops: mmFlops + attnFlops, attnShare: attnFlops / (mmFlops + attnFlops), wBytes: total * 2 };
  }
  (function initCalc() {
    const root = document.getElementById("fig-calc");
    if (!root) return;
    const ctrls = root.querySelector("#calc-controls"), out = root.querySelector("#calc-readout");
    let cfg = Object.assign({}, CALC_PRESETS.llama3);
    const SEQS = [1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288, 1048576];
    const FIELDS = [
      { k: "d", label: "d_model", min: 512, max: 8192, step: 128 },
      { k: "L", label: "layers", min: 4, max: 128, step: 1 },
      { k: "nq", label: "query heads", min: 4, max: 128, step: 4 },
      { k: "nkv", label: "KV heads", min: 1, max: 128, step: 1, hideIf: () => cfg.attn === "mla" },
      { k: "dh", label: "head dim", min: 32, max: 256, step: 32 },
      { k: "V", label: "vocabulary", min: 16000, max: 262144, step: 2048 },
      { k: "dff", label: "dense d_ff", min: 512, max: 32768, step: 256, hideIf: () => !!cfg.moe && cfg.denseLayers === 0 },
      { k: "N", label: "experts", min: 0, max: 512, step: 1, showIf: () => !!cfg.moe },
      { k: "k", label: "top-k routed", min: 1, max: 32, step: 1, showIf: () => !!cfg.moe },
      { k: "de", label: "expert d_ff", min: 128, max: 8192, step: 128, showIf: () => !!cfg.moe },
      { k: "shared", label: "shared experts", min: 0, max: 4, step: 1, showIf: () => !!cfg.moe }
    ];
    function buildControls() {
      let h = '<div class="calc-field"><label for="calc-ffn">feed-forward</label><select id="calc-ffn"><option value="classic">classic FFN, 2 matrices, GELU</option>' +
        '<option value="swiglu">dense SwiGLU, 3 matrices</option><option value="moe">mixture of experts</option></select></div>';
      h += '<div class="calc-field"><label for="calc-attn">attention</label><select id="calc-attn"><option value="gqa">MHA / GQA / MQA</option><option value="mla">multi-head latent (r = 512)</option></select></div>';
      FIELDS.forEach(f => {
        if ((f.showIf && !f.showIf()) || (f.hideIf && f.hideIf())) return;
        h += '<div class="calc-field"><label for="cf-' + f.k + '">' + f.label + ' <b id="cv-' + f.k + '">' + cfg[f.k] + '</b></label><input type="range" id="cf-' + f.k + '" min="' + f.min +
          '" max="' + f.max + '" step="' + f.step + '" value="' + cfg[f.k] + '" aria-label="' + f.label + '"></div>';
      });
      let si = SEQS.indexOf(cfg.s); if (si < 0) si = 3;
      h += '<div class="calc-field"><label for="cf-s">sequence length <b id="cv-s">' + fmtTok(cfg.s) + '</b></label><input type="range" id="cf-s" min="0" max="' + (SEQS.length - 1) + '" step="1" value="' + si + '" aria-label="sequence length"></div>';
      h += '<div class="calc-field"><label for="cf-tied">tied embeddings <b id="cv-tied">' + (cfg.tied ? "yes" : "no") + '</b></label><input type="range" id="cf-tied" min="0" max="1" step="1" value="' + cfg.tied + '" aria-label="tied embeddings"></div>';
      ctrls.innerHTML = h;
      ctrls.querySelector("#calc-ffn").value = cfg.moe ? "moe" : cfg.glu ? "swiglu" : "classic";
      ctrls.querySelector("#calc-attn").value = cfg.attn;
      ctrls.querySelector("#calc-ffn").addEventListener("change", e => {
        const v = e.target.value; cfg.moe = v === "moe" ? 1 : 0; cfg.glu = v === "classic" ? 0 : 1;
        if (cfg.moe && !cfg.N) { cfg.N = 64; cfg.k = 8; cfg.de = 1536; }
        buildControls(); render();
      });
      ctrls.querySelector("#calc-attn").addEventListener("change", e => { cfg.attn = e.target.value; buildControls(); render(); });
      FIELDS.forEach(f => {
        const el = ctrls.querySelector("#cf-" + f.k); if (!el) return;
        el.addEventListener("input", () => {
          cfg[f.k] = parseInt(el.value, 10);
          if (f.k === "nq" && cfg.nkv > cfg.nq) cfg.nkv = cfg.nq;
          if (f.k === "k" && cfg.k > cfg.N) cfg.k = cfg.N;
          const vb = ctrls.querySelector("#cv-" + f.k); if (vb) vb.textContent = cfg[f.k];
          render();
        });
      });
      ctrls.querySelector("#cf-s").addEventListener("input", e => { cfg.s = SEQS[parseInt(e.target.value, 10)]; ctrls.querySelector("#cv-s").textContent = fmtTok(cfg.s); render(); });
      ctrls.querySelector("#cf-tied").addEventListener("input", e => { cfg.tied = parseInt(e.target.value, 10); ctrls.querySelector("#cv-tied").textContent = cfg.tied ? "yes" : "no"; render(); });
    }
    const bar = (label, frac, col) => '<div class="bar-row"><span>' + esc(label) + '</span><span class="bar-track"><span class="bar-fill" style="width:' +
      Math.min(100, frac * 100).toFixed(1) + "%;background:" + col + '"></span></span><span class="bar-pct">' + (frac * 100).toFixed(1) + "%</span></div>";
    function render() {
      const m = calcModel(cfg);
      let h = '<dl class="readout"><dt>total parameters</dt><dd>' + fmtNum(m.total) + "<small>" + fmtBytes(m.wBytes) + " of weights in bf16</small></dd></dl>";
      h += '<dl class="readout"><dt>active parameters per token</dt><dd>' + fmtNum(m.active) + "<small>" + (m.frac * 100).toFixed(1) + "% of total" + (cfg.moe ? " · sparse" : " · dense") + "</small></dd></dl>";
      h += '<dl class="readout"><dt>KV cache</dt><dd>' + fmtBytes(m.kvPerTok) + " per token<small>" + fmtBytes(m.kvAtS) + " at " + fmtTok(cfg.s) + " tokens, one sequence</small></dd></dl>";
      h += '<dl class="readout"><dt>forward FLOPs per token</dt><dd>' + fmtNum(m.flops) + "<small>attention scores and value mixing are " + (m.attnShare * 100).toFixed(1) + "% of it at this length</small></dd></dl>";
      h += '<div class="bars">' + bar("embeddings", m.emb / m.total, C.violet) + bar("attention", m.attn / m.total, C.cool) + bar(cfg.moe ? "experts" : "feed-forward", m.ffnTotal / m.total, C.accent) + "</div>";
      h += '<p class="fig-note">Training costs roughly 6 × active parameters FLOPs per token, so ' + fmtNum(6 * m.active) + " per token for forward and backward combined.</p>";
      out.innerHTML = h;
    }
    root.querySelectorAll(".fig-toggles button").forEach(b => b.addEventListener("click", () => {
      root.querySelectorAll(".fig-toggles button").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      cfg = Object.assign({}, CALC_PRESETS[b.getAttribute("data-preset")]);
      buildControls(); render();
    }));
    buildControls(); render();
  })();

  /* ---------- live re-theme: CSS variables resolve on their own; re-render to be safe ---------- */
  const rerender = () => live.forEach(r => r.rerender());
  const mo = new MutationObserver(rerender);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
