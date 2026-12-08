/* Arayüz: arama, yöntem seçimi, adım oynatıcı */
(function () {
  "use strict";
  var BR = { fag: { C: window.CORE, M: window.METHODS, start: "1213-K-TVH-C3", ex: ["1213-K-TVH-C3", "22220-E1-XL-K-C3", "6310-2Z", "NU2210-E-XL-M1-C3", "32210-A", "HK2010-B"], ph: "ör. 22313-E1-XL-K-C3, 6205-2RSR, 1213-K-TVH-C3" },
    skf: { C: window.CORE_SKF, M: window.METHODS_SKF, start: "22220 EK", ex: ["1213 EKTN9", "22220 EK", "6310-2Z", "NU 2210 ECP", "32210", "C 3040 K"], ph: "ör. 22220 EK, 6205-2RSH, 1213 EKTN9" } };
  var API = "https://mainmap-api.kkarabogaerdi.workers.dev";
  var brand = "fag", CACHE = {}, SCACHE = {};
  try { if (localStorage.getItem("marka") === "skf") brand = "skf"; } catch (e) {}
  var bq = /[?&]brand=(fag|skf)\b/.exec(location.search);
  var hq = /^#(fag|skf)-p-\d+$/.exec(location.hash);
  if (bq) brand = bq[1]; else if (hq) brand = hq[1];
  var TOPIC = {"tr": {"konik": "/bilgi-merkezi/montaj-bilgileri/konik-delikli-rulmanlar/", "bosluk": "/bilgi-merkezi/montaj-bilgileri/radyal-bosluk-azalmasi/", "eksenel": "/bilgi-merkezi/montaj-bilgileri/eksenel-surme-yolu/", "aci": "/bilgi-merkezi/montaj-bilgileri/somun-sikma-acisi/", "driveup": "/bilgi-merkezi/montaj-bilgileri/skf-drive-up-yontemi/", "yag": "/bilgi-merkezi/montaj-bilgileri/yag-enjeksiyonu-yontemi/", "isitma": "/bilgi-merkezi/montaj-bilgileri/isitarak-montaj/", "somun": "/bilgi-merkezi/montaj-bilgileri/hidrolik-somunlar/", "manson": "/bilgi-merkezi/montaj-bilgileri/germe-ve-cekme-mansonlari/", "pompa": "/bilgi-merkezi/montaj-bilgileri/pompalar-enjektorler-ve-manometreler/"}, "en": {"konik": "/en/knowledge-centre/mounting-guide/tapered-bore-bearings/", "bosluk": "/en/knowledge-centre/mounting-guide/clearance-reduction/", "eksenel": "/en/knowledge-centre/mounting-guide/axial-drive-up/", "aci": "/en/knowledge-centre/mounting-guide/lock-nut-tightening-angle/", "driveup": "/en/knowledge-centre/mounting-guide/skf-drive-up-method/", "yag": "/en/knowledge-centre/mounting-guide/oil-injection-method/", "isitma": "/en/knowledge-centre/mounting-guide/heat-mounting/", "somun": "/en/knowledge-centre/mounting-guide/hydraulic-nuts/", "manson": "/en/knowledge-centre/mounting-guide/adapter-and-withdrawal-sleeves/", "pompa": "/en/knowledge-centre/mounting-guide/pumps-injectors-and-pressure-gauges/"}, "de": {"konik": "/de/wissen/montagehinweise/lager-mit-kegeliger-bohrung/", "bosluk": "/de/wissen/montagehinweise/lagerluftverminderung/", "eksenel": "/de/wissen/montagehinweise/axialer-verschiebeweg/", "aci": "/de/wissen/montagehinweise/anziehwinkel-der-mutter/", "driveup": "/de/wissen/montagehinweise/skf-drive-up-verfahren/", "yag": "/de/wissen/montagehinweise/druckoelverfahren/", "isitma": "/de/wissen/montagehinweise/warmmontage/", "somun": "/de/wissen/montagehinweise/hydraulikmuttern/", "manson": "/de/wissen/montagehinweise/spann-und-abziehhuelsen/", "pompa": "/de/wissen/montagehinweise/pumpen-injektoren-und-manometer/"}};
  var C = BR[brand].C, M = BR[brand].M, RD = window.RENDER, f = M.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var UC = function (t) { return window.UNITS ? window.UNITS.conv(t) : t; };
  var QRX = /(^|[^\w.,\/])([\u2212+]?\d{1,3}(?:[ .,]\d{3})+(?:[.,]\d+)?|[\u2212+]?\d+(?:[.,]\d+)?)(?:\s?([-\u2013])\s?(\d+(?:[.,]\d+)?))?\s?(\u2030|%|\u00b5m|mm|\u00b0C|\u00b0|N\/mm\u00b2|MPa|bar|kN|kg|min)(?![\w\u00b2])/g;
  var QF = function (h) {
    return String(h).split(/(<[^>]+>)/).map(function (part) {
      if (part.charAt(0) === "<") return part;
      return part.replace(QRX, function (m, pre, a, op, b, u) {
        return pre + '<span class="q">' + a + (b ? "\u2013" + b : "") + (u === "\u00b0" ? "" : "\u202f") + u + "</span>";
      });
    }).join("");
  };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DB = null, SEQ = 0;
  var S = { it: null, mid: null, opt: {}, plan: null, step: 0, cur: {}, live: {}, raf: null, play: null };
  var NUMKEYS = ["bx", "orx", "temp", "drive", "sleeveX", "axial", "thrustOpen"];

  function norm(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function api(path, cb, fail) {
    fetch(API + path).then(function (r) {
      if (r.status === 429) throw { rate: true };
      if (!r.ok) throw {};
      return r.json();
    }).then(cb).catch(function (e) {
      if (e && e.rate) $("stepTitle").textContent = _t("Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin.");
      if (fail) fail(e);
    });
  }
  function store(i, row) { if (DB && row) DB.rows[i] = row; }

  function itemFrom(i) {
    var r = DB.rows[i], fam = DB.fam[r[1]], cls = DB.cls[r[2]];
    var d = r[3] || 0, inferred = false;
    var est = false;
    if (!d && fam !== "slew" && fam !== "track") { d = C.inferBore(r[0]); inferred = !!d; }
    if (!d) est = true;
    return { idx: i, code: r[0], fam: fam, cls: cls, d: d, D: r[4] || 0, B: r[5] || 0, runout: !!(r[6] & 1), k12: !!(r[6] & 2) && !(r[6] & 4), k30: !!(r[6] & 4), medias: brand === "fag" ? (r[7] || 0) : 0, page: brand === "skf" ? (r[7] || 0) : 0, d1: r[8] || 0, du: Array.isArray(r[9]) ? r[9] : null, sleeve: typeof r[9] === "string" ? r[9] : "", brand: brand, explorer: brand === "skf" && !!(r[6] & 8), dInferred: inferred, dEst: est, p: C.parse(r[0]) };
  }

  // Arama
  function search(q, cb) {
    var nq = norm(q), b = brand, my = ++SEQ;
    if (nq.length < 2) { cb([]); return; }
    var key = b + ":" + nq;
    var finish = function (items) {
      if (my !== SEQ || b !== brand) return;
      cb(items.map(function (x) { store(x[0], x[1]); return x[0]; }));
    };
    if (SCACHE[key]) { finish(SCACHE[key]); return; }
    api("/search?b=" + b + "&q=" + encodeURIComponent(q), function (d) { SCACHE[key] = d.items || []; finish(SCACHE[key]); }, function () { finish([]); });
  }
  var sel = -1;
  function showResults(list) {
    var box = $("results");
    if (!list.length) { box.innerHTML = $("q").value.trim() ? _t('<div class="empty">Bu tanımla eşleşen rulman bulunamadı. Tanımı tire ve boşluk olmadan da yazabilirsiniz (örnek: 22313E1K).</div>') : ""; box.hidden = !$("q").value.trim(); return; }
    box.innerHTML = UC(list.map(function (i, j) {
      var r = DB.rows[i];
      var full = r[3] && r[4] && r[5], perUnit = window.UNITS && window.UNITS.mode() === "in";
      var dims = full ? f(r[3], r[3] % 1 ? 1 : 0) + " × " + f(r[4], r[4] % 1 ? 1 : 0) + " × " + f(r[5], r[5] % 1 ? 1 : 0) + " mm"
        : [["d", r[3]], ["D", r[4]], ["B", r[5]]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + " " + f(x[1], x[1] % 1 ? 1 : 0) + (perUnit ? " mm" : ""); }).join(" · ") + (!perUnit && (r[3] || r[4] || r[5]) ? " mm" : "");
      return '<button type="button" role="option" class="res' + (j === sel ? " on" : "") + '" data-i="' + i + '"><span class="rc">' + esc(r[0]) + '</span><span class="rt">' + esc(_t(C.classTr(DB.cls[r[2]]))) + '</span><span class="rd">' + dims + (r[6] & 1 ? _t(' <em>üretimden kalkıyor</em>') : "") + "</span></button>";
    }).join(""));
    box.hidden = false;
  }

  function pick(i) {
    if (!DB.rows[i]) {
      var b = brand;
      api("/item?b=" + b + "&i=" + i, function (d) { if (b !== brand) return; store(d.i, d.row); pick(d.i); });
      return;
    }
    $("results").hidden = true;
    S.it = itemFrom(i);
    $("q").value = S.it.code;
    try { history.replaceState(null, "", location.pathname + "?brand=" + brand + "&bearing=" + encodeURIComponent(S.it.code).replace(/%20/g, "+")); } catch (e) {}
    var ms = M.methodsFor(S.it);
    S.mid = (ms.filter(function (m) { return m.rec; })[0] || ms[0] || {}).id;
    renderItem(); renderMethods(); buildPlan();
  }

  function renderItem() {
    var it = S.it, fm = C.FAMILY[it.fam];
    var dims = [["d", it.d], ["D", it.D], [it.fam === "thrust" ? "H" : "B", it.B]].filter(function (x) { return x[1]; });
    var bore = it.k30 ? _t("Konik 1:30 (K30)") : it.k12 ? _t("Konik 1:12 (K)") : _t("Silindirik");
    var h = '<div class="code">' + esc(it.code) + '</div>' +
      '<div class="type">' + esc(_t(C.classTr(it.cls))) + '</div>' +
      (dims.length ? '<div class="dims">' + dims.map(function (x) {
        var vu = /^(.*?)\s*(mm|in|µm)$/.exec(UC(f(x[1], x[1] % 1 ? 2 : 0) + " mm")) || ["", f(x[1], x[1] % 1 ? 2 : 0), "mm"];
        return "<div><var>" + x[0] + "</var><b>" + vu[1] + "</b><small>" + vu[2] + "</small>" + (x[0] === "d" && it.dInferred ? '<span class="inf">' + _t(' <span class="muted">(tanımdan)</span>') + "</span>" : "") + "</div>";
      }).join("") + "</div>" : "") +
      '<dl class="spec">' +
      _t("<dt>Delik</dt><dd>") + bore + "</dd>" +
      _t("<dt>İç boşluk</dt><dd>") + (it.p.clearance === "N" ? _t("Normal (CN)") : it.p.clearance) + "</dd>" +
      (it.p.sealed ? _t("<dt>Sızdırmazlık</dt><dd>Contalı / kapaklı, gresli</dd>") : "") +
      (it.p.precision ? _t("<dt>Hassasiyet</dt><dd>Hassas tolerans sınıfı</dd>") : "") +
      "</dl>" +
      (it.runout ? _t('<p class="chip warn">Üretimden kalkıyor (runout); halef ürünü kontrol edin.</p>') : "") +
      (it.medias ? '<a class="ext" target="_blank" rel="noopener" href="https://medias.schaeffler.de/link/p/' + it.medias + _t('">Ürün sayfası (Schaeffler medias)</a>') : "") +
      (it.brand === "skf" && C.productUrl ? '<a class="ext" target="_blank" rel="noopener" href="' + esc(C.productUrl(it.code, it.fam, it.cls)) + _t('">Ürün sayfası (skf.com)</a>') : "") +
      (it.page ? _t('<p class="muted small">Ürün tablosu: SKF Rolling bearings (PUB BU/P1 17000), s. ') + it.page + "</p>" : "") +
      _t('<p class="muted small">Aile: ') + esc(_t(fm.name)) + "</p>";
    if (it.dInferred) h += _t('<label class="f" for="dIn">Delik / mil çapı d (mm), tanımdan alındı; kontrol edin<input id="dIn" type="number" min="1" step="0.5" value="') + (it.d || "") + '"></label>';
    $("item").innerHTML = UC(h);
    var dIn = $("dIn");
    if (dIn) dIn.addEventListener("change", function () { S.it.d = +dIn.value || S.it.d; S.it.dEst = false; S.it.dInferred = false; if (!S.it.D || S.it.D <= S.it.d) S.it.D = S.it.d * 1.8; buildPlan(true); });
  }

  function renderMethods() {
    var ms = M.methodsFor(S.it);
    $("methods").innerHTML = ms.map(function (m) {
      var md = M.list[m.id];
      return '<label class="meth' + (m.id === S.mid ? " on" : "") + '"><input type="radio" name="meth" value="' + m.id + '"' + (m.id === S.mid ? " checked" : "") + '><span class="mn">' + _t(md.name) + (m.rec ? _t(' <span class="badge">önerilen</span>') : "") + '</span><span class="ms">' + _t(md.sub) + (m.note ? " · " + esc(_t(m.note)) : "") + "</span></label>";
    }).join("") || _t('<p class="muted">Bu ürün grubu için montaj yöntemi tanımlı değil.</p>');
    Array.prototype.forEach.call(document.querySelectorAll('input[name="meth"]'), function (r) {
      r.addEventListener("change", function () { S.mid = r.value; S.opt = {}; renderMethods(); buildPlan(); });
    });
  }

  function topicFor() {
    var ct = String(S.opt.ctrl || "");
    if (/^radyal/.test(ct)) return "bosluk";
    if (/^eksenel/.test(ct)) return "eksenel";
    if (/açısı/.test(ct)) return "aci";
    if (/Drive-up/.test(ct)) return "driveup";
    return { oilinj: "yag", adapter: "konik", withdrawal: "konik", taper: "konik", heat: "isitma" }[S.mid] || null;
  }
  function renderOptions() {
    var os = M.optionsFor(S.mid, S.it, S.opt);
    os.forEach(function (o) {
      var all = o.groups ? o.groups.reduce(function (a, g) { return a.concat(g.fits); }, []) : o.options;
      if (S.opt[o.id] == null || (all && all.indexOf(S.opt[o.id]) < 0)) S.opt[o.id] = o.def;
    });
    $("opts").innerHTML = os.length ? os.map(function (o) {
      var lab = '<label class="f" for="o_' + o.id + '">' + o.label;
      if (o.type === "number") return lab + '<input id="o_' + o.id + '" type="number" inputmode="decimal" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + esc(S.opt[o.id]) + '"' + (o.allowEmpty && o.id === "smeas" ? _t(' placeholder="ör. ') + f(S.mid === "adapter" ? C.sleeveBore(S.it.d) : S.it.d, 0) + (window.I18N.lang() === "en" ? '.000"' : ',000"') : "") + "></label>";
      if (o.groups) return lab + '<select id="o_' + o.id + '">' + o.groups.map(function (g) {
        return '<optgroup label="' + _t(g.label) + '">' + g.fits.map(function (v) { var dv = devText(v); return '<option value="' + v + '"' + (v === S.opt[o.id] ? " selected" : "") + (dv ? "" : " disabled") + ">" + v + (dv ? "  " + dv : _t("  (bu çapta yok)")) + "</option>"; }).join("") + "</optgroup>";
      }).join("") + "</select>" + (o.id === "fit" || o.id === "hfit" || o.id === "stol" ? '<span class="hint">' + fitHint(o.id) + "</span>" : "") + "</label>";
      return lab + '<select id="o_' + o.id + '">' + o.options.map(function (v) { return '<option value="' + esc(v) + '"' + (v === S.opt[o.id] ? " selected" : "") + ">" + esc(_t(v)) + "</option>"; }).join("") + "</select></label>";
    }).join("") : _t('<p class="muted small">Bu yöntem için ek saha koşulu yok.</p>');
    var tp = topicFor();
    if (tp && TOPIC[window.I18N.lang()][tp]) { $("opts").innerHTML += '<a class="infolink" href="' + TOPIC[window.I18N.lang()][tp] + '">' + _t("Bu yöntem hakkında bilgi") + "</a>"; }
    function sizeFor(v) { return /^[A-Z]/.test(v) ? (S.it.D || S.it.d * 1.8) : (S.mid === "adapter" ? C.sleeveBore(S.it.d) : S.it.d); }
    function devText(v) { var r = window.TBL.iso(v, sizeFor(v)); if (!r) return ""; var g = function (x) { return (x > 0 ? "+" : "") + f(x, x % 1 ? 1 : 0); }; return UC("(" + g(r.hi) + " / " + g(r.lo) + " µm)"); }
    function fitHint(id) {
      if (brand === "skf") {
        if (id === "fit") return _t("Sapmalar SKF 17000 s. 154-164 tablolarından. Varsayılan seçim öneri değildir; geçmeyi yük ve dönme koşullarına göre SKF geçme önerilerinden seçin.");
        if (id === "hfit") return _t("Sapmalar SKF 17000 s. 166-175 tablolarından. Varsayılan seçim öneri değildir; geçmeyi SKF geçme önerilerinden seçin.");
        return _t("SKF 17000 s. 152: manşonlu rulman oturmaları için mil toleransı h9 (silindiriklik IT5/2).");
      }
      if (id === "fit") return _t("Sapmalar Schaeffler tablolarından (STT, MH 1). Varsayılan seçim öneri değildir; geçmeyi yük ve dönme koşullarına göre Schaeffler geçme tablolarından seçin.");
      if (id === "hfit") return _t("Sapmalar Schaeffler tablolarından (STT, MH 1). Varsayılan seçim öneri değildir; geçmeyi Schaeffler geçme tablolarından seçin.");
      return _t("Germe ve çekme manşonlu oturmalar için mil toleranslarını Schaeffler MH 1 geçme tablolarından seçin (h7–h10).");
    }
    os.forEach(function (o) {
      $("o_" + o.id).addEventListener("change", function (e) {
        var v = e.target.value;
        if (o.type === "number") {
          var x = parseFloat(String(v).replace(",", "."));
          if (!isFinite(x)) { if (o.allowEmpty) { S.opt[o.id] = ""; buildPlan(true); return; } x = parseFloat(o.def); }
          x = Math.max(o.min, Math.min(o.max, x));
          v = String(x);
        }
        S.opt[o.id] = v; buildPlan(true);
      });
    });
  }

  function buildPlan(keepStep) {
    if (!S.it || !S.mid) return;
    renderOptions();
    S.plan = M.steps(S.mid, S.it, S.opt);
    if (S.plan.calc && S.plan.calc.bolted) S.plan.steps.forEach(function (s) { s.st._n = S.plan.calc.bolted.n; });
    if (!keepStep) S.step = 0;
    S.step = Math.min(S.step, S.plan.steps.length - 1);
    $("methTitle").textContent = _t(M.list[S.mid].name) + " · " + S.it.code;
    $("vals").innerHTML = (S.plan.values.map(function (v) { return "<tr><th>" + v.k + "</th><td>" + UC(v.v + (v.u ? " " + v.u : "")) + (v.note ? '<span class="nt">' + QF(UC(v.note)) + "</span>" : "") + "</td></tr>"; }).join("") || _t('<tr><td class="muted" colspan="2">Bu yöntemde sayısal değer yok; adımları izleyin.</td></tr>')) +
      (S.plan.sources && S.plan.sources.length ? _t('<tr><th>Kaynak</th><td class="srccell">') + S.plan.sources.map(_t).join("<br>") + "</td></tr>" : "");
    $("warn").innerHTML = S.plan.warn.map(function (w) { return "<li>" + QF(UC(w)) + "</li>"; }).join("");
    $("warnBox").hidden = !S.plan.warn.length;
    $("tools").innerHTML = S.plan.tools.map(function (t) { return "<li>" + _t(t) + "</li>"; }).join("");
    $("stepList").innerHTML = S.plan.steps.map(function (s, i) { return '<li><button type="button" class="sl" data-s="' + i + '"><span class="sn">' + (i + 1) + "</span>" + UC(s.t) + "</button></li>"; }).join("");
    S.cur = {};
    $("pdfBtn").disabled = false;
    go(S.step, true);
  }

  function go(i, instant) {
    if (!S.plan) return;
    S.step = Math.max(0, Math.min(S.plan.steps.length - 1, i));
    var step = S.plan.steps[S.step];
    $("stepNo").textContent = (S.step + 1) + " / " + S.plan.steps.length;
    $("stepTitle").textContent = UC(step.t);
    $("stepText").innerHTML = QF(esc(UC(step.d)));
    Array.prototype.forEach.call(document.querySelectorAll(".sl"), function (b, j) { b.classList.toggle("on", j === S.step); b.classList.toggle("done", j < S.step); });
    $("prev").disabled = S.step === 0; $("next").disabled = S.step === S.plan.steps.length - 1;
    initLive(step);
    tweenTo(step.st, instant || reduce);
  }

  function tweenTo(target, instant) {
    if (S.raf) cancelAnimationFrame(S.raf);
    var from = Object.assign({}, S.cur), to = Object.assign({}, target);
    NUMKEYS.forEach(function (k) { if (from[k] == null) from[k] = to[k] != null ? to[k] : 0; if (to[k] == null) to[k] = 0; });
    if (instant) { S.cur = to; draw(); return; }
    var t0 = null, dur = 650;
    function tick(t) {
      if (t0 === null) t0 = t;
      var u = Math.min(1, (t - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var c = Object.assign({}, to);
      NUMKEYS.forEach(function (k) { c[k] = from[k] + (to[k] - from[k]) * e; });
      S.cur = c; draw();
      if (u < 1) S.raf = requestAnimationFrame(tick); else S.raf = null;
    }
    S.raf = requestAnimationFrame(tick);
  }

  function view3d() { return document.documentElement.getAttribute("data-view") === "3d" && !!window.RENDER3D; }
  window.__redraw = function () { if (S.plan) draw(); };
  function draw() {
    var step = S.plan.steps[S.step], st = Object.assign({}, S.cur);
    if (step.ctl === "stroke" && S.live.stroke != null) {
      if (st.only) st.orx = (1 - S.live.stroke) * 140; else st.bx = (1 - S.live.stroke) * 160;
    }
    var m0 = M.numOf(S.opt.smeas0);
    var ctx = { it: S.it, st: st, live: S.live, calc: S.plan.calc, mid: S.mid, ctl: step.ctl, c0m: m0 != null ? m0 / 1000 : null };
    RD.draw($("stage"), ctx);
    if (view3d()) window.RENDER3D.draw($("stage3d"), ctx);
    updateLive(ctx);
  }

  // Etkileşimli kontrol
  function initLive(step) {
    var box = $("live"), c = step.ctl, calc = S.plan.calc || {};
    S.live = {};
    if (!c) { box.hidden = true; box.innerHTML = ""; return; }
    var h = "";
    if (c === "temp") {
      var hc = calc.heat, lim = C.limitFor(S.it), t0 = M.tempOf(S.opt);
      S.live.temp = Math.max(t0, Math.min(hc.temp, lim));
      h = slider("lv", _t("İç bilezik sıcaklığı"), Math.round(t0), Math.max(lim + 30, Math.round(t0) + 60), 1, Math.round(S.live.temp), "°C");
    } else if (c === "stroke") {
      S.live.stroke = 0;
      h = slider("lv", _t("Presleme yolu"), 0, 100, 1, 0, "%");
    } else if (c === "drive") {
      var td = calc.taper; S.live.drive = td.sNom;
      h = slider("lv", _t("Eksenel sürme yolu"), 0, Math.round(td.sMax * 1.6 * 100) / 100, Math.max(0.01, Math.round(td.sMax / 100 * 100) / 100), td.sNom, "mm");
    } else if (c === "axial") {
      var a = calc.adjust, startUm = Math.round(a.start * 1000);
      var tgt = a.target ? (a.target[0] + a.target[1]) / 2 * 1000 : 0;
      S.live.adv = Math.max(0, startUm - tgt); S.live.axial = (startUm - S.live.adv) / 1000;
      h = slider("lv", _t("Somun ilerlemesi (komparatörde okunan)"), 0, startUm + 150, 1, Math.round(S.live.adv), "µm");
    } else if (c === "bolt") {
      S.live.boltDone = 0;
      h = _t('<div class="btns"><button type="button" id="bNext" class="primary">Sonraki cıvata</button><button type="button" id="bAll">Kademeyi tamamla</button><button type="button" id="bRst">Kademeyi baştan al</button></div>');
    }
    box.innerHTML = h + '<div id="liveOut" class="liveout" role="status"></div>';
    box.hidden = false;
    var lv = $("lv");
    if (lv) lv.addEventListener("input", function () {
      var v = +lv.value; $("lvOut").textContent = UC(f(v, c === "drive" ? 2 : 0) + " " + lv.dataset.u);
      if (c === "temp") S.live.temp = v; else if (c === "stroke") S.live.stroke = v / 100; else if (c === "drive") S.live.drive = v;
      else if (c === "axial") { S.live.adv = v; S.live.axial = calc.adjust.start - v / 1000; }
      draw();
    });
    if (c === "bolt") {
      var n = calc.bolted.n;
      $("bNext").addEventListener("click", function () { S.live.boltDone = Math.min(n, S.live.boltDone + 1); draw(); });
      $("bAll").addEventListener("click", function () { S.live.boltDone = n; draw(); });
      $("bRst").addEventListener("click", function () { S.live.boltDone = 0; draw(); });
    }
  }
  function slider(id, label, min, max, step, val, unit) {
    return '<div class="sl-row"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" data-u="' + unit + '"><output id="lvOut" for="' + id + '">' + UC(f(val, unit === "mm" ? 2 : 0) + " " + unit) + "</output></div>";
  }
  function stat(cls, title, msg) { return '<div class="status ' + cls + '"><b>' + title + "</b><span>" + msg + "</span></div>"; }
  function kv(list) { return '<div class="kv">' + list.map(function (x) { return '<div><span class="k">' + x[0] + '</span><span class="v">' + x[1] + "</span></div>"; }).join("") + "</div>"; }

  function updateLive(ctx) {
    var out = $("liveOut"), step = S.plan.steps[S.step];
    if (!out || !step.ctl) return;
    var c = step.ctl, calc = S.plan.calc || {}, h = "";
    if (c === "temp") {
      var hc = calc.heat, T0 = M.tempOf(S.opt), T = S.live.temp, lim = C.limitFor(S.it);
      var dT = T - T0, need = T0 + hc.dTfit;
      h = kv([[_t("Sıcaklık farkı"), f(dT) + " K"], [_t("Sıkılık için gereken fark"), f(hc.dTfit) + " K"]].concat(hc.margin ? [[_t("Schaeffler hedefi (+30 K)"), f(hc.temp) + " °C"]] : []));
      h += T > lim + 0.5 ? stat("bad", _t("Sınır aşıldı"), _t("Bu rulman için üst sınır ") + lim + " °C.")
        : T < need ? stat("warn", _t("Yetersiz"), _t("Genişleme en büyük sıkılığı karşılamıyor."))
        : T < hc.temp - 0.5 ? (hc.over && T >= lim - 0.5 ? stat("warn", _t("Sınırda"), _t("Sıkılık karşılanıyor; ") + lim + _t(" °C sınırı nedeniyle 30 K emniyet payının tamamı sağlanamıyor.")) : stat("warn", _t("Emniyet payı eksik"), _t("Sıkılık karşılanıyor ancak Schaeffler'in 30 K emniyet payı tamamlanmadı.")))
        : stat("good", _t("Montaja hazır"), _t("Rulmanı tek hareketle, eğmeden dayamaya kadar itin."));
    } else if (c === "stroke") {
      var sv = S.live.stroke;
      var wrong = S.opt.ring && S.opt.ring !== "iç bilezik" && S.mid === "press" && !C.FAMILY[S.it.fam].separable;
      h = kv([[_t("Presleme yolu"), f(sv * 100) + " %"]]);
      h += wrong ? stat("bad", _t("Yanlış bilezik"), _t("Kuvvet yuvarlanma elemanlarından geçiyor; yuvarlanma yolları zarar görür.")) : sv >= 1 ? stat("good", _t("Oturdu"), _t("Bilezik dayama yüzeyine tam temas etti.")) : stat("info", _t("Presleme sürüyor"), _t("Kuvveti eşit ve dik uygulayın."));
    } else if (c === "drive") {
      var td = calc.taper, s = ctx.out ? ctx.out.sdrive : 0, red = td.ratio ? s * td.ratio : null;
      var m0 = M.numOf(S.opt.smeas0), c0 = m0 != null ? m0 / 1000 : td.c0 ? (td.c0[0] + td.c0[1]) / 2 : null, res = red != null && c0 != null ? c0 - red : null;
      var rows = [[_t("Sürme yolu"), f(s, 2) + " mm"]];
      if (red != null) rows.push([_t("Boşluk azalması (yaklaşık)"), f(red * 1000) + " µm"]);
      if (res != null) rows.push([m0 != null ? _t("Kalan boşluk (ölçülene göre)") : _t("Kalan boşluk (grup ortasına göre)"), f(res * 1000) + " µm"]);
      h = kv(rows);
      if (s < td.sMin - 1e-9) h += stat(s < td.sMin * 0.5 ? "bad" : "warn", _t("Eksik sürme"), _t("Tablo: ") + f(td.sMin, 2) + "–" + f(td.sMax, 2) + " mm.");
      else if (td.resMin != null && res != null && res < td.resMin - 1e-9) h += stat("bad", _t("Kalan boşluk sınırın altında"), _t("En küçük kalan boşluk ") + f(td.resMin * 1000) + _t(" µm olmalı."));
      else if (s <= td.sMax + 1e-9) h += stat("good", _t("Tablo aralığında"), td.red ? (td.red[0] === td.red[1] ? _t("Radyal boşluk azalması yaklaşık ") + f(td.red[0] * 1000) + " µm." : _t("Sentille doğrulayın: azalma ") + f(td.red[0] * 1000) + "–" + f(td.red[1] * 1000) + " µm.") : _t("Dış bileziğin serbest döndüğünü kontrol edin."));
      else h += stat("warn", _t("Tablo aralığının üstünde"), _t("Üst sınır ") + f(td.sMax, 2) + " mm.");
    } else if (c === "axial") {
      var a = calc.adjust, ax = S.live.axial;
      h = kv([[_t("Eksenel boşluk (simülasyon)"), ax >= 0 ? f(ax * 1000) + " µm" : _t("ön yük ") + f(-ax * 1000) + " µm"]].concat(a.target ? [[_t("Hedef"), f(a.target[0] * 1000) + " … " + f(a.target[1] * 1000) + " µm"]] : []));
      if (!a.target) h += stat("info", _t("Hedef girilmedi"), _t("Saha koşullarından hedef eksenel boşluğu girin."));
      else h += (ax >= a.target[0] - 1e-9 && ax <= a.target[1] + 1e-9) ? stat("good", _t("Hedefte"), _t("Somunu emniyete alın.")) : ax > a.target[1] ? stat("warn", _t("Boşluk fazla"), _t("Mili döndürmeye devam ederek somunu sıkın.")) : stat("bad", _t("Hedefin altında"), _t("Somunu gevşetip yeniden ayarlayın."));
    } else if (c === "bolt") {
      var n = calc.bolted.n, dn = S.live.boltDone;
      h = kv([[_t("Bu kademede sıkılan"), dn + " / " + n]]) + (dn >= n ? stat("good", _t("Kademe tamam"), _t("Sonraki adıma geçin.")) : stat("info", _t("Sıradaki cıvata"), _t("Çizimde vurgulanan cıvatayı sıkın.")));
    }
    out.innerHTML = UC(h);
  }

  // Olaylar
  var deb;
  $("q").addEventListener("input", function () { clearTimeout(deb); deb = setTimeout(function () { sel = -1; search($("q").value, showResults); }, 200); });
  $("q").addEventListener("keydown", function (e) {
    var items = document.querySelectorAll(".res");
    if (e.key === "ArrowDown") { sel = Math.min(items.length - 1, sel + 1); e.preventDefault(); }
    else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); e.preventDefault(); }
    else if (e.key === "Enter") { var b = items[sel >= 0 ? sel : 0]; if (b) pick(+b.dataset.i); e.preventDefault(); return; }
    else if (e.key === "Escape") { $("results").hidden = true; return; }
    else return;
    Array.prototype.forEach.call(items, function (b, j) { b.classList.toggle("on", j === sel); if (j === sel) b.scrollIntoView({ block: "nearest" }); });
  });
  $("results").addEventListener("click", function (e) { var b = e.target.closest(".res"); if (b) pick(+b.dataset.i); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".searchbox")) $("results").hidden = true; });
  $("prev").addEventListener("click", function () { stopPlay(); go(S.step - 1); });
  $("next").addEventListener("click", function () { stopPlay(); go(S.step + 1); });

  function reportHtml() {
    var it = S.it, md = M.list[S.mid], now = new Date(), pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var no = "MR-" + String(now.getFullYear()).slice(2) + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" + pad(now.getHours()) + pad(now.getMinutes());
    var date = now.toLocaleDateString(window.I18N ? window.I18N.loc() : "tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
    var row = function (k, v) { return "<tr><th>" + k + "</th><td>" + v + "</td></tr>"; };
    var sec = function (n, t, body) { return '<section class="r-sec"><h2><span>' + n + "</span>" + t + "</h2>" + body + "</section>"; };
    var dims = [it.d, it.D, it.B].filter(Boolean).map(function (x) { return f(x, x % 1 ? 2 : 0); }).join(" × ");
    var bore = it.k30 ? _t("Konik 1:30 (K30)") : it.k12 ? _t("Konik 1:12 (K)") : _t("Silindirik");
    var prod = row(_t("Rulman tanımı"), esc(it.code)) + row(_t("Tip"), esc(_t(C.classTr(it.cls)))) +
      row(_t("Marka"), it.brand === "skf" ? "SKF" : "Schaeffler (FAG, INA)") +
      (dims ? row(_t("Ölçüler") + (it.fam === "thrust" ? " d × D × H" : " d × D × B"), UC(dims + " mm")) : "") +
      row(_t("Delik"), bore) + row(_t("İç boşluk"), it.p.clearance === "N" ? _t("Normal (CN)") : esc(it.p.clearance));
    var site = row(_t("Montaj türü"), _t(md.name) + '<span class="nt">' + _t(md.sub) + "</span>");
    Array.prototype.forEach.call(document.querySelectorAll("#opts label.f"), function (l) {
      var c = l.querySelector("select, input"); if (!c) return;
      var k = (l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.textContent : "").trim();
      var v = c.tagName === "SELECT" ? (c.options[c.selectedIndex] ? c.options[c.selectedIndex].text : "") : c.value;
      site += row(esc(k), v ? esc(v.replace(/\s{2,}/g, " ")) : '<span class="r-mut">' + _t("girilmedi") + "</span>");
    });
    var keep = S.step, last = S.plan.steps.length - 1;
    go(last, true);
    var fig = $("stage").cloneNode(true);
    fig.removeAttribute("style"); fig.setAttribute("id", "rstage");
    var svg = fig.outerHTML.replace(/id="(h[A-Z])"/g, 'id="r$1"').replace(/url\(#(h[A-Z])\)/g, "url(#r$1)");
    go(keep, true);
    var steps = S.plan.steps.map(function (st, i) { return '<li><span class="r-n">' + (i + 1) + '.</span><div><b>' + esc(UC(st.t)) + "</b><p>" + QF(esc(UC(st.d))) + "</p></div></li>"; }).join("");
    var tools = S.plan.tools.map(function (t) { return "<li>" + _t(t) + "</li>"; }).join("");
    var warn = S.plan.warn.length ? sec("!", _t("Dikkat"), '<ul class="r-warn">' + S.plan.warn.map(function (w) { return "<li>" + QF(UC(w)) + "</li>"; }).join("") + "</ul>") : "";
    var rec = [_t("Makine / ekipman no"), _t("Pozisyon"), _t("Ölçülen montaj öncesi boşluk"), _t("Ölçülen montaj sonrası boşluk"), _t("Montajı yapan"), _t("Tarih")].map(function (k) { return "<tr><th>" + k + "</th><td></td></tr>"; }).join("");
    var mark = '<svg viewBox="9 9 102 82" width="40" height="32" aria-hidden="true"><polygon points="12,88 12,12 29,12 60,49 91,12 108,12 108,88 91,88 91,41 60,77 29,41 29,88" fill="none" stroke="#fff" stroke-width="6"/></svg>';
    var head = '<div class="r-band"><div class="r-brand">' + mark + '<div><b>MainMap <span>' + _t("Rulman Montaj Simülatörü") + "</span></b><small>MainMap Solutions</small></div></div>" +
      '<div class="r-meta"><b>' + _t("Montaj Raporu") + "</b><small>" + no + " &#160; " + date + "</small></div></div>";
    var foot = '<div class="r-foot">' + _t("Değerler yalnız üreticinin yayınlarından alınmıştır ve yol gösterici niteliktedir. Montajdan önce üreticinin güncel belgelerini kontrol edin.") + "</div>";
    var body = '<div class="r-title"><small>' + _t(md.name) + ", " + (it.brand === "skf" ? "SKF" : "Schaeffler") + "</small><h1>" + esc(it.code) + "</h1></div>" +
      '<div class="r-two">' + sec("1", _t("Ürün"), '<table class="r-kv">' + prod + "</table>") + sec("2", _t("Saha koşulları"), '<table class="r-kv">' + site + "</table>") + "</div>" +
      sec("3", _t("Montaj değerleri"), '<table class="r-vals">' + $("vals").innerHTML + "</table>") +
      sec("4", _t("Montaj şeması"), '<figure class="r-fig">' + svg + "</figure>") +
      sec("5", _t("Montaj adımları"), '<ol class="r-steps">' + steps + "</ol>") + warn +
      sec("6", _t("Gerekli takımlar"), '<ul class="r-tools">' + tools + "</ul>") +
      sec("7", _t("Montaj kaydı"), '<table class="r-rec">' + rec + '</table><div class="r-sign"><div>' + _t("Montajı yapan, imza") + "</div><div>" + _t("Kontrol eden, imza") + "</div></div>");
    return { title: it.code + " " + no, html: '<table class="r-page"><thead><tr><td>' + head + "</td></tr></thead><tfoot><tr><td>" + foot + "</td></tr></tfoot><tbody><tr><td>" + body + "</td></tr></tbody></table>" };
  }
  function printReport() {
    if (!S.plan) return;
    var r = reportHtml(), cap = window.Capacitor;
    $("report").innerHTML = r.html;
    document.body.classList.add("has-report");
    var old = document.title; document.title = r.title;
    var restore = function () { document.title = old; };
    var plug = cap && cap.isNativePlatform && cap.isNativePlatform() && (cap.registerPlugin ? cap.registerPlugin("Yazdir") : cap.Plugins && cap.Plugins.Yazdir);
    if (plug) plug.yazdir({ ad: r.title }).then(restore, function () { window.print(); restore(); });
    else { window.print(); setTimeout(restore, 500); }
  }
  $("pdfBtn").addEventListener("click", printReport);
  $("stepList").addEventListener("click", function (e) { var b = e.target.closest(".sl"); if (b) { stopPlay(); go(+b.dataset.s); } });
  $("play").addEventListener("click", function () {
    if (S.play) { stopPlay(); return; }
    if (S.step >= S.plan.steps.length - 1) go(0);
    $("play").textContent = "Durdur";
    S.play = setInterval(function () { if (S.step >= S.plan.steps.length - 1) { stopPlay(); return; } go(S.step + 1); }, 3200);
  });
  function stopPlay() { if (S.play) { clearInterval(S.play); S.play = null; } $("play").textContent = _t("Otomatik oynat"); }

  function findCode(code, cb) {
    var b = brand;
    api("/find?b=" + b + "&code=" + encodeURIComponent(code), function (d) { if (b !== brand) return; if (d.i >= 0) store(d.i, d.row); cb(d.i); }, function () { cb(-1); });
  }

  var QS = null, QTRIED = false, QFALL = null;
  try { var qm = /[?&](?:bearing|q)=([^&]*)/.exec(location.search); if (qm) QS = decodeURIComponent(qm[1].replace(/\+/g, " ")).trim() || null; } catch (e) {}
  function load(b, keepCode) {
    brand = b; C = BR[b].C; M = BR[b].M; f = M.fmt;
    try { localStorage.setItem("marka", b); } catch (e) {}
    document.documentElement.setAttribute("data-brand", b);
    Array.prototype.forEach.call(document.querySelectorAll("[data-brand-set]"), function (x) { x.setAttribute("aria-checked", x.getAttribute("data-brand-set") === b ? "true" : "false"); });
    $("q").placeholder = _t(BR[b].ph);
    $("exList").innerHTML = BR[b].ex.map(function (c) { return '<button type="button" class="ex" data-code="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
    $("results").hidden = true;
    var done = function (meta) {
      DB = { fam: meta.fam, cls: meta.cls, n: meta.n, rows: CACHE[b] ? CACHE[b].rows : [] };
      CACHE[b] = DB;
      $("count").textContent = f(DB.n);
      S.opt = {};
      var m = keepCode ? /^#(fag|skf)-p-(\d+)$/.exec(location.hash) : null;
      var afterStart = function () {
        if (QS == null) return;
        var qv = QS; QS = null;
        findCode(qv, function (qi) {
          if (qi >= 0) pick(qi);
          else if (!QTRIED) { QTRIED = true; var ob = b === "fag" ? "skf" : "fag"; QS = qv; QFALL = qv; load(ob); }
          else { $("q").value = QFALL || qv; $("q").dispatchEvent(new Event("input", { bubbles: true })); $("q").focus(); }
        });
      };
      if (m && m[1] === b && +m[2] < DB.n) { pick(+m[2]); afterStart(); }
      else findCode(BR[b].start, function (i) { pick(i >= 0 ? i : 0); afterStart(); });
    };
    if (CACHE[b]) { done(CACHE[b]); return; }
    api("/meta?b=" + b, done, function (e) {
      if (!e || !e.rate) $("stepTitle").textContent = _t("Ürün listesi yüklenemedi. Sayfayı yenileyin.");
    });
  }
  document.addEventListener("click", function (e) {
    var x = e.target.closest && e.target.closest("[data-brand-set]");
    if (x && x.getAttribute("data-brand-set") !== brand) load(x.getAttribute("data-brand-set"));
    var ex = e.target.closest && e.target.closest(".ex");
    if (ex) findCode(ex.dataset.code, function (i) { if (i >= 0) pick(i); });
  });
  load(brand, true);
  if (window.UNITS) window.UNITS.on(function () {
    if (S.it) { renderItem(); buildPlan(true); }
  });
  window.I18N.on(function () {
    $("q").placeholder = _t(BR[brand].ph);
    if (DB) $("count").textContent = f(DB.n);
    if (S.it) { renderItem(); renderMethods(); buildPlan(true); }
    $("play").textContent = S.play ? _t("Durdur") : _t("Otomatik oynat");
  });
})();

(function () {
  var root = document.documentElement, THEMES = ["light", "dark", "fag", "skf"];
  function current() { return root.getAttribute("data-theme") || "light"; }
  function apply(t) {
    if (THEMES.indexOf(t) < 0) t = "light";
    if (t === "light") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    try { if (t === "light") localStorage.removeItem("tema"); else localStorage.setItem("tema", t); } catch (e) {}
    mark();
    if (window.__redraw) window.__redraw();
  }
  function mark() {
    var t = current();
    Array.prototype.forEach.call(document.querySelectorAll("[data-theme-set]"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-theme-set") === t ? "true" : "false");
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-theme-set]");
    if (b) apply(b.getAttribute("data-theme-set"));
  });
  mark();
})();

(function () {
  var KEY = "gorunum";
  function get() { try { return localStorage.getItem(KEY) === "3d" ? "3d" : "2d"; } catch (e) { return "2d"; } }
  function ready() { return !!(window.RENDER3D && window.RENDER3D.ok); }
  function apply(v, save) {
    if (v === "3d" && !ready()) v = "2d";
    var is3 = v === "3d";
    document.getElementById("stage").style.display = is3 ? "none" : "";
    document.getElementById("stage3d").hidden = !is3;
    document.getElementById("hint3d").hidden = !is3;
    document.documentElement.setAttribute("data-view", v);
    Array.prototype.forEach.call(document.querySelectorAll("[data-view]"), function (b) {
      if (b.tagName === "BUTTON") b.setAttribute("aria-checked", b.getAttribute("data-view") === v ? "true" : "false");
    });
    if (save) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    if (window.__redraw) window.__redraw();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button[data-view]");
    if (b) apply(b.getAttribute("data-view"), true);
  });
  window.addEventListener("render3d-ready", function () {
    var b3 = document.querySelector('button[data-view="3d"]');
    b3.disabled = !ready();
    if (!ready()) b3.title = _t("Tarayıcı WebGL desteklemiyor");
    apply(get(), false);
  });
  var b3 = document.querySelector('button[data-view="3d"]');
  if (!ready()) b3.disabled = true;
  apply("2d", false);
})();

(function () {
  var cap = window.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="http"]');
    if (!a) return;
    e.preventDefault();
    window.location.href = a.href;
  });
})();

(function () {
  var cap = window.Capacitor;
  if (cap && cap.isNativePlatform && cap.isNativePlatform()) return;
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  });
})();
