// Görüntüleme birimi: µm (varsayılan), mm veya inç.
// Hesaplar her zaman mm ve µm ile yapılır; çeviri yalnız ekrandaki metinde uygulanır.
(function (root) {
  "use strict";
  var KEY = "birim", MODES = ["um", "mm", "in"], mode = "um", subs = [];
  try { var s = root.localStorage.getItem(KEY); if (MODES.indexOf(s) >= 0) mode = s; } catch (e) { /* depolama yok */ }

  function loc() { return root.I18N ? root.I18N.loc() : "tr-TR"; }
  function seps() {
    var t = (1234.5).toLocaleString(loc());
    return { group: t.charAt(1), dec: t.charAt(5) };
  }
  function parse(str, sp) {
    var neg = /^[-−–]/.test(str), plus = str.charAt(0) === "+";
    var body = str.replace(/^[-+−–]/, "").split(sp.group).join("").replace(sp.dec, ".");
    var v = parseFloat(body);
    return { v: neg ? -v : v, plus: plus, minus: neg ? str.charAt(0) : "" };
  }
  function fmt(n, dec, sign) {
    if (n === 0) return "0";
    var a = Math.abs(n);
    var t = a.toLocaleString(loc(), { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (/^0([.,]0+)?$/.test(t)) return t;
    if (n < 0) return (sign.minus || "-") + t;
    return (sign.plus ? "+" : "") + t;
  }
  // µm → seçili birim
  function fromUm(v) {
    if (mode === "mm") return [v / 1000, Math.abs(v) % 1 ? 4 : 3, "mm"];
    if (mode === "in") return [v / 25400, 5, "in"];
    return null;
  }
  // mm → seçili birim (µm modunda mm kalır)
  function fromMm(v, dec) {
    if (mode === "in") return [v / 25.4, Math.max(3, dec + 2), "in"];
    return null;
  }

  var NUM = "[+\\-\\u2212\\u2013]?\\d[\\d.,]*\\d|[+\\-\\u2212\\u2013]?\\d";
  var GRP = new RegExp("((?:" + NUM + ")(?:\\s*(?:/|\\u2026|\\u2013|-|\\u00d7|\\.\\.\\.)\\s*(?:" + NUM + "))*)(\\s*)(\\u00b5m|mm)(?![a-zA-Z\\u00c0-\\u024f])", "g");
  var DIA = new RegExp("\\u00d8(" + NUM + ")(?!\\s*(?:\\u00b5m|mm|in)\\b)", "g");
  var ONE = new RegExp(NUM, "g");

  function decOf(s, sp) { var i = s.lastIndexOf(sp.dec); return i < 0 ? 0 : s.length - i - 1; }

  function conv(text) {
    if (mode === "um" || text == null) return text;
    text = String(text);
    var sp = seps();
    text = text.replace(GRP, function (all, grp, ws, unit) {
      var out = null, u = null;
      var res = grp.replace(ONE, function (n) {
        var p = parse(n, sp);
        if (isNaN(p.v)) return n;
        var r = unit === "µm" ? fromUm(p.v) : fromMm(p.v, decOf(n, sp));
        if (!r) return n;
        u = r[2];
        return fmt(r[0], r[1], p);
      });
      out = u ? res + " " + u : all;
      return out;
    });
    if (mode === "in") {
      text = text.replace(DIA, function (all, n) {
        var p = parse(n, sp);
        if (isNaN(p.v)) return all;
        return "Ø" + fmt(p.v / 25.4, 4, p) + " in";
      });
    }
    return text;
  }

  function set(m) {
    if (MODES.indexOf(m) < 0 || m === mode) return;
    mode = m;
    try { root.localStorage.setItem(KEY, m); } catch (e) { /* depolama yok */ }
    mark();
    subs.forEach(function (fn) { fn(m); });
  }
  function mark() {
    if (!root.document) return;
    Array.prototype.forEach.call(root.document.querySelectorAll("[data-unit-set]"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-unit-set") === mode ? "true" : "false");
    });
  }
  if (root.document) {
    root.document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-unit-set]");
      if (b) set(b.getAttribute("data-unit-set"));
    });
    if (root.document.readyState !== "loading") mark();
    else root.document.addEventListener("DOMContentLoaded", mark);
  }

  root.UNITS = { conv: conv, set: set, mode: function () { return mode; }, on: function (fn) { subs.push(fn); } };
})(typeof window !== "undefined" ? window : globalThis);
