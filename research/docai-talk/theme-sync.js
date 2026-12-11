/* docai-talk theme sync
   --------------------------------------------------------------------------
   Lets the talk's live demo pages follow the site's light / dark theme.

   Where the theme comes from, first match wins:
     1. ?theme=dark | ?theme=light in the page URL
     2. the embedding page (same origin): dark when its <html> or <body> has
        the class "dark-mode"; watched live, so the site's toggle carries over
     3. opened on its own: the site's localStorage key "darkMode"
        ("enabled" / "disabled"), else prefers-color-scheme
   Everything is wrapped in try/catch, so a cross-origin parent or blocked
   storage just falls through to the next source.

   The page gets html.theme-dark while dark. Pages listen with
   DocaiTheme.on(fn) and can hand their hard-coded colours to
   DocaiTheme.recolor(opts), which, in dark mode only, rewrites colour values
   in the page's own stylesheets and in fill / stroke / style attributes:
   light surfaces go dark, dark text goes light, hairlines go subtle, and
   saturated mid-tones are left alone. Anything inside [data-paper] (drawn
   documents) and all images are never touched. Light mode removes every
   change, so the light page is exactly the original.
   -------------------------------------------------------------------------- */
(function () {
  "use strict";
  var root = document.documentElement;
  var listeners = [];
  var dark = null;

  /* ------------------------------ theme source ---------------------------- */
  function fromParam() {
    try {
      var t = new URLSearchParams(location.search).get("theme");
      if (t === "dark" || t === "light") return t === "dark";
    } catch (e) {}
    return null;
  }
  function parentDoc() {
    try {
      if (window.parent && window.parent !== window) {
        var d = window.parent.document;
        if (d && d.documentElement) return d;
      }
    } catch (e) {}
    return null;
  }
  function parentDark(d) {
    try {
      return d.documentElement.classList.contains("dark-mode") ||
        !!(d.body && d.body.classList.contains("dark-mode"));
    } catch (e) { return false; }
  }
  var mq = null;
  try { mq = window.matchMedia("(prefers-color-scheme: dark)"); } catch (e) {}
  function standaloneDark() {
    try {
      var v = localStorage.getItem("darkMode");
      if (v === "enabled") return true;
      if (v === "disabled") return false;
    } catch (e) {}
    return !!(mq && mq.matches);
  }

  function set(d) {
    d = !!d;
    if (d === dark) return;
    dark = d;
    root.classList.toggle("theme-dark", d);
    if (d) root.style.colorScheme = "dark"; else root.style.removeProperty("color-scheme");
    listeners.slice().forEach(function (fn) {
      try { fn(d); } catch (e) { setTimeout(function () { throw e; }); }
    });
  }

  (function init() {
    var p = fromParam();
    if (p !== null) { set(p); return; }
    var pd = parentDoc();
    if (pd) {
      set(parentDark(pd));
      try {
        var mo = new window.parent.MutationObserver(function () { set(parentDark(pd)); });
        mo.observe(pd.documentElement, { attributes: true, attributeFilter: ["class"] });
        if (pd.body) mo.observe(pd.body, { attributes: true, attributeFilter: ["class"] });
        window.addEventListener("pagehide", function () { try { mo.disconnect(); } catch (e) {} });
      } catch (e) {}
      return;
    }
    set(standaloneDark());
    try { window.addEventListener("storage", function (e) { if (e.key === "darkMode") set(standaloneDark()); }); } catch (e) {}
    try {
      if (mq && mq.addEventListener) mq.addEventListener("change", function () { set(standaloneDark()); });
      else if (mq && mq.addListener) mq.addListener(function () { set(standaloneDark()); });
    } catch (e) {}
  })();

  /* ------------------------------ colour maths ---------------------------- */
  var NAMED = { white: [255, 255, 255], black: [0, 0, 0], gray: [128, 128, 128], grey: [128, 128, 128],
    silver: [192, 192, 192], whitesmoke: [245, 245, 245], gainsboro: [220, 220, 220],
    lightgray: [211, 211, 211], lightgrey: [211, 211, 211], darkgray: [169, 169, 169], darkgrey: [169, 169, 169],
    dimgray: [105, 105, 105], dimgrey: [105, 105, 105] };
  function parse(s) {
    s = s.trim().toLowerCase();
    var m;
    if (s.charAt(0) === "#") {
      var h = s.slice(1);
      if (h.length === 3 || h.length === 4) h = h.split("").map(function (c) { return c + c; }).join("");
      if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return null;
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16),
        h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s))) {
      var a = m[4] === undefined ? 1 : (m[4].slice(-1) === "%" ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      return [+m[1], +m[2], +m[3], a];
    }
    if (NAMED[s]) return NAMED[s].concat(1);
    return null;
  }
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function delin(c) { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return c * 255; }
  function toLch(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.sqrt(A * A + B * B), Math.atan2(B, A)];
  }
  function fromLab(L, A, B) {
    var l = L + 0.3963377774 * A + 0.2158037573 * B;
    var m = L - 0.1055613458 * A - 0.0638541728 * B;
    var s = L - 0.0894841775 * A - 1.2914855480 * B;
    l = l * l * l; m = m * m * m; s = s * s * s;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function fromLch(L, C, h) {
    /* reduce chroma until the colour fits in sRGB */
    var lo = 0, hi = C, rgb = fromLab(L, C * Math.cos(h), C * Math.sin(h));
    function ok(v) { return v.every(function (x) { return x >= -0.0005 && x <= 1.0005; }); }
    if (!ok(rgb)) {
      for (var i = 0; i < 18; i++) {
        var mid = (lo + hi) / 2, t = fromLab(L, mid * Math.cos(h), mid * Math.sin(h));
        if (ok(t)) lo = mid; else hi = mid;
      }
      rgb = fromLab(L, lo * Math.cos(h), lo * Math.sin(h));
    }
    return rgb.map(function (v) { return Math.round(Math.max(0, Math.min(255, delin(Math.max(0, Math.min(1, v)))))); });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* role: "text" (foreground), "fill" (surfaces), "stroke" (lines and borders) */
  function mapRgb(role, c) {
    var lch = toLch(c[0], c[1], c[2]), L = lch[0], C = lch[1], L2 = L, C2 = C;
    if (role === "text") {
      if (L >= 0.62) return null;
      L2 = clamp(0.95 - 0.6 * (L - 0.2), 0.7, 0.95);
    } else if (role === "stroke") {
      if (L >= 0.75) { L2 = 0.3 + (1 - L) * 0.5; C2 = C * 0.8; }
      else if (L < 0.5) L2 = clamp(0.86 - 0.45 * (L - 0.2), 0.72, 0.9);
      else return null;
    } else {
      if (L >= 0.86) { L2 = 0.2 + (1 - L) * 0.6; C2 = C * 0.9; }
      else if (L >= 0.6) { L2 = 0.6 + (L - 0.6) / 0.26 * (0.284 - 0.6); C2 = C * 0.9; }
      else return null;
    }
    var o = fromLch(L2, C2, lch[2]);
    return c[3] >= 1 ? "rgb(" + o.join(", ") + ")" : "rgba(" + o.join(", ") + ", " + (+c[3].toFixed(3)) + ")";
  }
  var COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black|gr[ae]y|silver|whitesmoke|gainsboro|lightgr[ae]y|darkgr[ae]y|dimgr[ae]y)\b/g;
  var cache = {};
  function mapValue(role, v) {
    if (!v || /url\(/i.test(v)) return v;
    var k = role + "|" + v;
    if (k in cache) return cache[k];
    var out = v.replace(COLOR_RE, function (tok) {
      var c = parse(tok);
      if (!c) return tok;
      return mapRgb(role, c) || tok;
    });
    cache[k] = out;
    return out;
  }

  /* ------------------------------ recolour engine ------------------------- */
  var opts = null, sheetEl = null, touched = new Set(), mo = null, started = false;
  var ATTRS = ["fill", "stroke", "stop-color", "flood-color", "color"];
  var STYLE_PROPS = ["color", "background-color", "background-image", "border-top-color", "border-right-color",
    "border-bottom-color", "border-left-color", "outline-color", "fill", "stroke", "stop-color",
    "text-decoration-color", "column-rule-color"];
  var TEXT_TAGS = { text: 1, tspan: 1, textPath: 1 };
  var SHAPES = "rect,circle,ellipse,path,polygon,polyline,line,use";

  function roleFor(el, prop) {
    if (prop === "stroke" || /border|outline|rule/.test(prop)) return "stroke";
    if (prop === "color" || prop === "text-decoration-color") return "text";
    if (prop === "fill") {
      if (TEXT_TAGS[el.localName]) return "text";
      if ((el.localName === "g" || el.localName === "svg" || el.localName === "a") && !el.querySelector(SHAPES)) return "text";
      return "fill";
    }
    if (prop.slice(0, 2) === "--") return (opts.vars && opts.vars[prop]) || null;
    return "fill";
  }
  function skipped(el) {
    return !!(el.closest && el.closest("[data-paper]")) || (opts.skip && el.closest && el.closest(opts.skip));
  }
  function store(el) { if (!el.__dt) el.__dt = { a: {}, s: {} }; touched.add(el); return el.__dt; }

  function doEl(el) {
    if (el.nodeType !== 1 || skipped(el)) return;
    var i, name, cur, rec, mapped;
    for (i = 0; i < ATTRS.length; i++) {
      name = ATTRS[i];
      if (!el.hasAttribute(name)) continue;
      cur = el.getAttribute(name);
      rec = el.__dt && el.__dt.a[name];
      if (rec && cur === rec[1]) continue;
      var role = name === "stroke" ? "stroke" : name === "color" ? "text" : name === "fill" ? roleFor(el, "fill") : "fill";
      mapped = mapValue(role, cur);
      if (mapped !== cur) { store(el).a[name] = [cur, mapped]; el.setAttribute(name, mapped); }
      else if (rec) delete el.__dt.a[name];
    }
    var st = el.style;
    if (!st || !el.hasAttribute("style")) return;
    var props = STYLE_PROPS;
    if (opts.vars) props = props.concat(Object.keys(opts.vars));
    for (i = 0; i < props.length; i++) {
      name = props[i];
      cur = st.getPropertyValue(name);
      if (!cur) continue;
      rec = el.__dt && el.__dt.s[name];
      if (rec && cur === rec[2]) continue;
      var r = roleFor(el, name);
      if (!r) continue;
      mapped = mapValue(r, cur);
      if (mapped === cur) { if (rec) delete el.__dt.s[name]; continue; }
      var pri = st.getPropertyPriority(name);
      st.setProperty(name, mapped, pri);
      store(el).s[name] = [cur, pri, st.getPropertyValue(name)];
    }
  }
  function doTree(node) {
    if (node.nodeType !== 1) return;
    doEl(node);
    var all = node.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) doEl(all[i]);
  }
  function restoreAll() {
    touched.forEach(function (el) {
      var d = el.__dt; if (!d) return;
      Object.keys(d.a).forEach(function (n) { if (el.getAttribute(n) === d.a[n][1]) el.setAttribute(n, d.a[n][0]); });
      Object.keys(d.s).forEach(function (n) {
        if (el.style.getPropertyValue(n) === d.s[n][2]) el.style.setProperty(n, d.s[n][0], d.s[n][1]);
      });
      el.__dt = null;
    });
    touched.clear();
  }

  function buildSheet() {
    var out = [];
    function walk(rules, into) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.type === 1) {
          var sel = r.selectorText || "";
          if (sel.indexOf("theme-dark") >= 0 || sel.indexOf("data-theme") >= 0) continue;
          var decl = [], s = r.style;
          for (var j = 0; j < s.length; j++) {
            var p = s[j], v = s.getPropertyValue(p);
            var role;
            if (p.slice(0, 2) === "--") role = opts.vars && opts.vars[p];
            else if (p === "fill") role = /(^|[\s>+~,.#])(text|tspan)\b|lbl|label|title|\.wt\b|kicker/i.test(sel) ? "text" : "fill";
            else if (STYLE_PROPS.indexOf(p) >= 0) role = roleFor({ localName: "" }, p);
            else continue;
            if (!role) continue;
            var m = mapValue(role, v);
            if (m !== v) decl.push(p + ":" + m + (s.getPropertyPriority(p) ? " !important" : ""));
          }
          if (decl.length) into.push(sel + "{" + decl.join(";") + "}");
        } else if (r.type === 4) {
          var inner = [];
          walk(r.cssRules, inner);
          if (inner.length) into.push("@media " + r.conditionText + "{" + inner.join("") + "}");
        }
      }
    }
    for (var k = 0; k < document.styleSheets.length; k++) {
      var sh = document.styleSheets[k];
      if (sh.ownerNode && (sh.ownerNode === sheetEl || sh.ownerNode.hasAttribute("data-theme-skip"))) continue;
      try { walk(sh.cssRules, out); } catch (e) { /* cross-origin sheet: fonts, icons */ }
    }
    return out.join("\n");
  }

  function on() {
    if (!sheetEl) { sheetEl = document.createElement("style"); sheetEl.setAttribute("data-theme-generated", ""); }
    sheetEl.textContent = "";
    sheetEl.textContent = buildSheet();
    (document.head || root).appendChild(sheetEl);
    doTree(document.body);
    if (!mo) {
      mo = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (m.type === "attributes") doEl(m.target);
          else for (var j = 0; j < m.addedNodes.length; j++) doTree(m.addedNodes[j]);
        }
      });
    }
    mo.observe(document.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ATTRS.concat(["style"]) });
  }
  function off() {
    if (mo) mo.disconnect();
    if (sheetEl && sheetEl.parentNode) sheetEl.parentNode.removeChild(sheetEl);
    restoreAll();
  }
  function sync() { if (!started) return; if (dark) on(); else off(); }

  window.DocaiTheme = {
    get dark() { return !!dark; },
    on: function (fn) { listeners.push(fn); },
    set: set,
    /* opts: { skip: "css selector never recoloured", vars: { "--name": "fill" | "text" | "stroke" } } */
    recolor: function (o) {
      opts = o || {};
      listeners.push(sync);
      function go() { started = true; sync(); }
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
      else go();
    },
    mapColor: function (role, v) { return mapValue(role, v); }
  };
})();
