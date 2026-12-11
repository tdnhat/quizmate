/* DOM probe for unslop-anything. One pass over a rendered page, one JSON result.
   Browser: window.unslopProbe(options). Node with a DOM: module.exports is the same function.
   options: root   CSS selector to measure (default: the open dialog, else the body)
            vocab  project words that should not appear in product copy (strings)
            minTarget  smallest pointer target in px (default 24)
   It reads the page and changes nothing. A hit is a lead: confirm it on the screen. */
(function (g) {
  var CONTROLS = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[tabindex]:not([tabindex='-1'])";
  var SEMANTIC = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION)$/;
  var VOCAB = /\bQ-\d+\b|\bTBD\b|\bTODO\b|lorem ipsum|\bassumption\b|mock-?up\)/i;

  function probe(options) {
    var o = options || {};
    var doc = g.document;
    var root = (o.root && doc.querySelector(o.root)) || doc.querySelector("dialog[open]") || doc.body;
    var min = o.minTarget || 24;
    var words = (o.vocab || []).map(function (w) { return String(w).toLowerCase(); });
    var cs = function (e) { return g.getComputedStyle(e); };
    var box = function (e) { return e.getBoundingClientRect(); };
    var vis = function (e) { var r = box(e), s = cs(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    var all = function (sel) { return [].slice.call(root.querySelectorAll(sel)).filter(vis); };
    var label = function (e) { return e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : ""); };
    var name = function (e) {
      var l = e.getAttribute("aria-labelledby"), t = l && doc.getElementById(l.split(" ")[0]);
      return (e.getAttribute("aria-label") || (t && t.textContent) || e.textContent || e.value || e.getAttribute("title") || (e.labels && e.labels[0] && e.labels[0].textContent) || "").trim();
    };

    var controls = all(CONTROLS);
    var R = { viewport: [g.innerWidth, g.innerHeight], controls: controls.length };
    R.noName = controls.filter(function (e) { return !name(e); }).map(function (e) { return e.outerHTML.slice(0, 100); });
    R.small = controls.filter(function (e) { var r = box(e); return r.width < min || r.height < min; })
      .map(function (e) { var r = box(e); return name(e).slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height); });
    R.positiveTabindex = all("[tabindex]").filter(function (e) { return parseInt(e.getAttribute("tabindex"), 10) > 0; }).length;
    R.imgNoAlt = all("img").filter(function (e) { return e.getAttribute("alt") === null; }).length;
    R.h1 = all("h1").length;
    var seen = {};
    controls.forEach(function (e) { if (/^(BUTTON|A)$/.test(e.tagName)) { var k = e.tagName + ":" + name(e); seen[k] = (seen[k] || 0) + 1; } });
    R.dupNames = Object.keys(seen).filter(function (k) { return seen[k] > 1; }).map(function (k) { return k + " x" + seen[k]; }).slice(0, 8);
    R.clickableNonControls = all("*").filter(function (e) {
      return !SEMANTIC.test(e.tagName) && !e.getAttribute("role") && cs(e).cursor === "pointer" && !e.closest("button,a,summary,label,[role=button]") &&
        !(e.parentElement && cs(e.parentElement).cursor === "pointer");
    }).map(label).slice(0, 8);
    R.clipped = all("*").filter(function (e) {
      return !e.children.length && e.textContent.trim() && cs(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && !e.getAttribute("title");
    }).map(function (e) { return e.textContent.trim().slice(0, 40); }).slice(0, 8);

    // overflow: what pushes the page wider than the window
    var W = g.innerWidth;
    R.pageOverflow = doc.documentElement.scrollWidth - W;
    R.overflowOffenders = [].slice.call(doc.body.querySelectorAll("*")).filter(function (e) { var r = box(e); return r.width > 0 && r.right > W + 0.5; })
      .slice(0, 8).map(function (e) { return label(e) + " right=" + Math.round(box(e).right) + " " + cs(e).position + (e.closest("[style*='overflow']") ? " in-scroller?" : ""); });

    // meaning by color alone: aria-hidden groups of empty, equal boxes with different fills
    R.meaningAlone = all("[aria-hidden=true]").filter(function (e) {
      var k = [].slice.call(e.children);
      if (k.length < 3 || e.textContent.trim()) return false;
      var fills = {};
      k.forEach(function (c) { fills[cs(c).backgroundColor] = 1; });
      return Object.keys(fills).length > 1;
    }).map(label).slice(0, 5);
    var tips = all("[data-tip],[data-tooltip]");
    R.tooltips = {
      total: tips.length,
      onControl: tips.filter(function (e) { return e.matches(CONTROLS); }).length,
      insideControl: tips.filter(function (e) { return !e.matches(CONTROLS) && e.closest(CONTROLS); }).length
    };

    // text: sizes, contrast, project words, questions in the copy
    var P = function (s) {
      var m = s.match(/rgba?\(([^)]+)\)/), a;
      if (m) { a = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; }
      m = s.match(/color\(srgb ([^)]+)\)/);
      if (m) { a = m[1].split(/[ /]+/).filter(Boolean).map(parseFloat); return [a[0] * 255, a[1] * 255, a[2] * 255, a.length > 3 ? a[3] : 1]; }
      return null;
    };
    var over = function (f, b) { var a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
    var bgOf = function (e) {
      var L = [], n, s, c, b = [255, 255, 255, 1], i;
      for (n = e; n; n = n.parentElement) {
        s = cs(n);
        if (s.backgroundImage && s.backgroundImage !== "none") return null;
        c = P(s.backgroundColor);
        if (c && c[3] > 0) { L.push(c); if (c[3] >= 0.99) break; }
      }
      for (i = L.length - 1; i >= 0; i--) b = over(L[i], b);
      return b;
    };
    var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var opacity = function (e) { var v = 1; for (; e; e = e.parentElement) v *= parseFloat(cs(e).opacity); return v; };

    var fails = {}, sizes = {}, copy = [], questions = [], unchecked = 0, smallText = 0;
    var walker = doc.createTreeWalker(root, 4);
    for (var n; (n = walker.nextNode());) {
      var t = n.nodeValue.trim(), e = n.parentElement;
      if (!t || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vis(e) || e.closest("[disabled],[aria-disabled=true]")) continue;
      var s = cs(e), fs = parseFloat(s.fontSize);
      sizes[fs] = (sizes[fs] || 0) + 1;
      if (fs < 12) smallText++;
      var fg = P(s.color), bg = bgOf(e);
      if (!fg || !bg) { unchecked++; }
      else {
        fg[3] *= opacity(e);
        var rt = ratio(over(fg, bg), bg), big = fs >= 24 || (fs >= 18.66 && parseInt(s.fontWeight, 10) >= 700);
        if (rt < (big ? 3 : 4.5)) {
          var key = s.color + "|" + bg.map(Math.round).join(",") + "|" + fs;
          (fails[key] = fails[key] || { n: 0, ratio: +rt.toFixed(2), size: fs, color: s.color, bg: bg.map(Math.round).join(","), sample: t.slice(0, 34) }).n++;
        }
      }
      var low = t.toLowerCase();
      if (VOCAB.test(t) || words.some(function (w) { return low.indexOf(w) >= 0; })) copy.push(t.slice(0, 80));
      if (/\?$/.test(t) && t.length <= 120 && !e.closest("h1,h2,h3,h4,h5,h6,button,a,summary,label,legend")) questions.push(t.slice(0, 80));
    }
    R.sizes = sizes;
    R.smallText = smallText;
    R.contrastFailTotal = Object.keys(fails).reduce(function (a, k) { return a + fails[k].n; }, 0);
    R.contrastFails = Object.keys(fails).map(function (k) { return fails[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    R.contrastUnchecked = unchecked;
    R.copy = copy.slice(0, 12);
    R.questionsInCopy = questions.slice(0, 10);
    return R;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = probe;
  else g.unslopProbe = probe;
})(typeof window !== "undefined" ? window : globalThis);
