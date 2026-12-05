/* SKF ürünleri için montaj yöntemleri: değerler SKF Rolling bearings (PUB BU/P1 17000) ve SKF bearing maintenance handbook */
(function (root) {
  "use strict";
  var C = root.CORE_SKF, K = root.SKFT, BASE = root.METHODS;

  function nz(s) { return /^-0(,0+)?$/.test(s) ? s.slice(1) : s; }
  function sg(v) { return (v > 0 ? "+" : "") + nz(Number(v).toLocaleString(window.I18N.loc(), { maximumFractionDigits: 1 })); }
  function f(v, n) { return nz(Number(v).toLocaleString(window.I18N.loc(), { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 })); }
  var tempOf = BASE.tempOf, numOf = BASE.numOf;
  var LIST = Object.assign({}, BASE.list, {
    driveup: { name: "SKF Drive-up yöntemi", sub: "Hidrolik somun, başlangıç basıncı ve eksenel yol" },
    ysa: { name: "Germe manşonlu Y rulman", sub: "Kanca anahtarı ve somun sıkma açısı" },
    concentra: { name: "SKF ConCentra montajı", sub: "Set vidalarıyla eş merkezli sabitleme" }
  });

  var SRC_FITS = "SKF 17000, s. 154-175 (mil ve muhafaza toleransları), s. 38-40 (rulman toleransları)";
  var SRC_HOT = "SKF 17000, s. 203 (ısıtarak montaj); SKF bakım el kitabı, s. 68-69";
  var SRC_COLD = "SKF bakım el kitabı, s. 46, 49, 53 (soğuk montaj)";
  var SRC_TAPER = "SKF 17000, s. 204-205; SKF bakım el kitabı, s. 58, 63";

  function insertTorque(it) {
    var m = /^(YARAG|YAR|YAT|YELAG|YEL|YET) \d(\d{2})/.exec(String(it.code).toUpperCase());
    if (!m) return null;
    var grp = m[1] === "YAT" ? "T" : (m[1] === "YAR" || m[1] === "YARAG") ? "A" : "E";
    var inch = /inch/i.test(it.cls), t = K.INSERT[grp][inch ? "i" : "m"][m[2]];
    return t ? { key: t[0], ma: t[1], inch: inch, size: m[2], series: m[1] } : null;
  }
  function concentra(it) {
    var m = /^YSP(?:AG)? \d(\d{2})/.exec(String(it.code).toUpperCase());
    if (!m) return null;
    var n = +m[1];
    for (var i = 0; i < K.CONCENTRA.length; i++) { var r = K.CONCENTRA[i]; if (n >= r[0] && n <= r[1]) return { screw: r[2], key: r[3], ma: r[4], size: m[1] }; }
    return null;
  }
  function duSeats(it) {
    var L = [{ v: "konik mil", n: 1 }];
    if (!it.k30 && it.d1 > 0) L.push({ v: "germe manşonu", n: 1 });
    if (it.fam !== "sabb") L.push({ v: "çekme manşonu", n: 2 });
    return L;
  }
  // Konik oturmada sıkılığın kontrol yöntemi (SKF bakım el kitabı s. 54-57; SKF 17000 s. 205)
  var CT_RED = "radyal boşluk azalması (sentil)", CT_AX = "eksenel sürme yolu (komparatör)", CT_ANG = "somun sıkma açısı", CT_DU = "SKF Drive-up (başlangıç basıncı ve eksenel yol)";
  function ctrlList(mid, it) {
    var td = C.taperData(it.fam, it.d, it.k30 ? 30 : 12, "sleeve", it.p.clearance === "C2" ? "N" : it.p.clearance);
    var L = [];
    if (td && !td.sabb && td.red) L.push(CT_RED);
    if (td) L.push(CT_AX);
    if (td && td.angle != null) L.push(CT_ANG);
    if (it.du && it.du.length >= 7 && (mid !== "adapter" || it.d1 > 0) && !(mid === "withdrawal" && it.fam === "sabb")) L.push(CT_DU);
    if (td && td.sabb && L.indexOf(CT_ANG) > 0) { L.splice(L.indexOf(CT_ANG), 1); L.unshift(CT_ANG); }
    return L;
  }
  var NUT_SMALL = "somun dişi rulman deliğinden küçük", NUT_EQ = "somun dişi rulman deliğine eşit", NUT_OTHER = "diğer (piston alanını girin)";
  var PM_L = ["0,35 ‰", "0,45 ‰", "0,50 ‰", "0,60 ‰", "0,75 ‰"], PM_X = "diğer oran";
  var PV_L = ["0-1", "2", "3", "4", "5", "6 veya daha fazla"];
  var MT_ST = "çelik", MT_NI = "küresel grafitli dökme demir", MT_CI = "dökme demir", MT_OT = "diğer malzeme";
  function pmDef(it) { return it.fam === "sabb" ? PM_L[0] : PM_L[1]; }
  function duCondOpts(o, it, opt) {
    o.push({ id: "pm", label: _t("Boşluk azalması Δr/d"), type: "select", options: PM_L.concat([PM_X]), def: pmDef(it) });
    if (opt && opt.pm === PM_X) o.push({ id: "pmx", label: _t("Oran (‰), 0,30 ile 1,00 arası"), type: "number", min: 0.3, max: 1, step: 0.01, def: "0.55" });
    o.push({ id: "prev", label: _t("Önceki montaj sayısı (aynı mil veya manşonda)"), type: "select", options: PV_L, def: PV_L[0] });
    o.push({ id: "mat", label: _t("Mil malzemesi"), type: "select", options: [MT_ST, MT_NI, MT_CI, MT_OT], def: MT_ST });
    if (opt && opt.mat === MT_OT) {
      o.push({ id: "emod", label: _t("Elastisite modülü E (N/mm²)"), type: "number", min: 10000, max: 400000, step: 1000, def: "", allowEmpty: true });
      o.push({ id: "pois", label: _t("Poisson oranı ν"), type: "number", min: 0.1, max: 0.5, step: 0.01, def: "", allowEmpty: true });
    }
    o.push({ id: "hbore", label: _t("Mil deliği çapı (mm), dolu mil: 0"), type: "number", min: 0, max: Math.max(1, (it.d || 1) - 1), step: 1, def: "0" });
  }
  function studTorque(it) {
    if (!/^Cam followers/.test(it.cls)) return null;
    var g = K.STUD_THREAD[Math.round(it.D)];
    return g ? { g: g, ma: K.NUT_TORQUE[g] } : null;
  }

  function methodsFor(it) {
    var fam = it.fam, d = it.d || 0, Kt = it.k12, K30 = it.k30, cls = it.cls;
    var L = [];
    function add(id, rec, note) { L.push({ id: id, rec: !!rec, note: note || "" }); }
    var small = _t("SKF: küçük rulman, d ≤ 80 mm");
    switch (fam) {
      case "dgbb": add("press", d <= 80, small); add("heat", d > 80); add("housing"); break;
      case "sabb": if (Kt) { add("adapter", true); add("taper"); } else { add("press", d <= 80, small); add("heat", d > 80); add("housing"); } break;
      case "crb": add("heat", true, "İç bilezik ayrı ısıtılır"); add("press", false, "Küçük iç bilezikler"); add("housing"); break;
      case "srb": case "carb":
        if (K30) { add("withdrawal", true); add("taper"); if (d >= 140) add("oilinj"); }
        else if (Kt) { add("adapter", d <= 200); add("withdrawal"); add("taper", d > 200); if (d >= 140) add("oilinj"); }
        else { add("heat", true); add("press", false, small); add("housing"); }
        break;
      case "trb":
        if (/Matched|Double row/.test(cls)) { add("heat", true); add("housing"); }
        else { add("adjust", true, "Çiftli yataklama"); add("heat", false, "Konik iç bilezik (koni)"); add("housing", false, "Dış bilezik (kap)"); }
        break;
      case "acbb":
        if (/Four-point|Double row|Capped double/.test(cls)) { add("heat", d > 80); add("press", d <= 80, small); add("housing"); }
        else { add("adjust", true, "Çift / takım halinde"); add("heat"); add("press", false, "Küçük rulmanlar"); }
        break;
      case "thrust": add("thrust", true); break;
      case "needle":
        if (/without an inner ring|thrust bearing with a cage|full complement thrust bearing|cylindrical roller thrust/.test(cls)) add("housing", true);
        else { add("housing", true); add("heat", false, "İç bilezik"); add("press", false, "İç bilezik"); }
        break;
      case "drawncup": add("drawncup", true); break;
      case "insert":
        if (/^YSA /.test(it.code)) add("ysa", true);
        else if (/ConCentra/.test(cls)) add("concentra", true);
        else if (/eccentric/i.test(cls)) add("eccentric", true); else add("grub", true);
        break;
      case "track": if (/^Cam followers/.test(cls)) add("stud", true); else add("yoke", true); break;
    }
    L = L.filter(function (m) { return usable(it, m.id); });
    if (L.length === 1) L[0].rec = true;
    return L;
  }

  // Yalnız SKF kaynaklı değeri olan yöntemler gösterilir
  function usable(it, id) {
    var fam = it.fam, d = it.d || 0, D = it.D || 0;
    var needD = { housing: 1, drawncup: 1 };
    var needFit = { heat: 1, press: 1, yoke: 1 };
    if (needFit[id] && !fitGroups(root.TBL.SHAFT_FITS, d).length) return false;
    if (needD[id] && !fitGroups(root.TBL.HOUSING_FITS, D).length) return false;
    if (needD[id] && !(D > 0)) return false;
    var needTol = { heat: "bore", press: "bore", yoke: "bore", housing: "od" }[id];
    if (needTol) { var bt = C.bearingTol(it); if (!bt || !bt[needTol]) return false; }
    if (!needD[id] && id !== "stud" && !(d > 0)) return false;
    if (id === "stud") return !!studTorque(it);
    if (id === "grub" || id === "eccentric") return !!insertTorque(it);
    if (id === "driveup") return !!(it.du && it.du.length >= 7);
    if (id === "ysa") return !!(K.YSA[it.sleeve] && it.d1 > 0);
    if (id === "concentra") return !!concentra(it);
    if (id === "adapter" || id === "withdrawal" || id === "taper" || id === "oilinj") {
      if (fam === "sabb" && id !== "adapter" && id !== "taper") return false;
      if (fam !== "sabb" && fam !== "srb" && fam !== "carb") return false;
      if (id === "adapter" && !(it.d1 > 0)) return false;
      return ctrlList(id, it).length > 0;
    }
    return true;
  }
  function fitGroups(groups, size) {
    return groups.map(function (g) { return { label: g.label, fits: g.fits.filter(function (x) { return root.TBL.iso(x, size) != null; }) }; }).filter(function (g) { return g.fits.length; });
  }
  function fitDef(def, size, hole) {
    if (root.TBL.iso(def, size)) return def;
    var alt = hole ? def.replace(/^J(\d)$/, "JS$1") : def.replace(/^j(\d)$/, "js$1");
    if (root.TBL.iso(alt, size)) return alt;
    var all = fitGroups(hole ? root.TBL.HOUSING_FITS : root.TBL.SHAFT_FITS, size).reduce(function (a, g) { return a.concat(g.fits); }, []);
    var same = all.filter(function (x) { return x[0] === def[0]; });
    return same.length ? same[same.length - 1] : all[0];
  }

  // SKF 17000 eksenel rulman türü
  function axKind(it) {
    var c = String(it.code).toUpperCase(), cls = it.cls || "";
    if (/thrust ball bearings/.test(cls)) return "ball";
    if (/^AXK/.test(c)) return "needle";
    if (/Cylindrical roller thrust/.test(cls)) return "cyl";
    if (/Spherical roller thrust/.test(cls)) return "sph";
    return null;
  }
  function optionsFor(mid, it, opt) {
    var o = [];
    if (mid === "thrust") {
      if (axKind(it) === "sph") {
        o.push({ id: "sload", label: _t("Mil bileziği"), type: "select", options: ["noktasal yük", "çevresel yük"], def: "noktasal yük" });
        o.push({ id: "hload", label: _t("Gövde bileziği"), type: "select", options: ["yalnız eksenel yük", "bileşik yük, noktasal", "bileşik yük, çevresel"], def: "yalnız eksenel yük" });
      }
      return o;
    }
    var SF = fitGroups(root.TBL.SHAFT_FITS, it.d), HF = fitGroups(root.TBL.HOUSING_FITS, it.D);
    if (mid === "heat" || mid === "press" || mid === "yoke") o.push({ id: "fit", label: _t("Mil toleransı (ISO 286)"), type: "select", groups: SF, def: fitDef(C.defaultFit(it.fam, it.d), it.d, false) });
    if (mid === "heat") o.push({ id: "tamb", label: _t("Mil / ortam sıcaklığı (°C)"), type: "number", min: -30, max: 110, step: 1, def: "20" });
    if (mid === "press") o.push({ id: "ring", label: _t("Montaj kovanının bastığı bilezik"), type: "select", options: ["iç bilezik", "dış bilezik", "iki bilezik birlikte"], def: "iç bilezik" });
    if (mid === "housing" || mid === "drawncup") o.push({ id: "hfit", label: _t("Muhafaza toleransı (ISO 286)"), type: "select", groups: HF, def: mid === "drawncup" ? "N6" : fitDef(C.FAMILY[it.fam] && C.FAMILY[it.fam].separable ? "K7" : "J7", it.D, true) });
    if (mid === "adapter" || mid === "withdrawal" || mid === "taper" || mid === "oilinj") {
      var cl = ctrlList(mid, it);
      if (cl.length) o.push({ id: "ctrl", label: _t("Sıkılığın kontrol yöntemi"), type: "select", options: cl, def: cl[0] });
      var ct = cl.indexOf(opt && opt.ctrl) >= 0 ? opt.ctrl : cl[0];
      if (ct === CT_DU) {
        if (mid !== "adapter") o.push({ id: "nutsz", label: _t("Hidrolik somunun yeri"), type: "select", options: [NUT_EQ, NUT_SMALL], def: NUT_EQ });
        o.push({ id: "nut", label: _t("Kullanılan hidrolik somun"), type: "select", options: K.HMV_E.map(function (x) { return x[0]; }).concat([NUT_OTHER]), def: it.du[5].replace(/\s+E$/, "E") });
        if (opt && opt.nut === NUT_OTHER) o.push({ id: "areq", label: _t("Kullanılan somunun piston alanı (mm²)"), type: "number", min: 1, max: 200000, step: 1, def: "", allowEmpty: true });
        duCondOpts(o, it, opt);
        return o;
      }
      if (it.fam !== "sabb") {
        o.push({ id: "clr", label: _t("Radyal iç boşluk grubu"), type: "select", options: ["C2", "N", "C3", "C4", "C5"], def: it.p.clearance });
        o.push({ id: "smeas0", label: _t("Ölçülen montaj öncesi boşluk (µm), boş bırakılabilir"), type: "number", min: 1, max: 5000, step: 1, def: "", allowEmpty: true });
      }
      if (mid === "adapter") {
        o.push({ id: "stol", label: _t("Mil toleransı"), type: "select", groups: fitGroups(root.TBL.SHAFT_FITS, it.d1), def: "h9" });
        o.push({ id: "smeas", label: _t("Manşonun oturduğu milin ölçülen çapı (mm), nominal Ø") + it.d1 + _t("; boş: tolerans ortası"), type: "number", min: 1, max: 5000, step: 0.001, def: "", allowEmpty: true });
      }
    }
    if (mid === "driveup") {
      var ss = duSeats(it);
      o.push({ id: "seat", label: _t("Oturma"), type: "select", options: ss.map(function (x) { return x.v; }), def: it.d1 > 0 && !it.k30 ? "germe manşonu" : ss[ss.length - 1].v });
      o.push({ id: "areq", label: _t("Kullanılan hidrolik somunun piston alanı (mm²); boş: tablodaki somun (") + it.du[5] + ")", type: "number", min: 1, max: 200000, step: 1, def: "", allowEmpty: true });
      duCondOpts(o, it, opt);
    }
    if (mid === "adjust") {
      o.push({ id: "arr", label: _t("Düzen"), type: "select", options: ["O düzeni", "X düzeni"], def: "O düzeni" });
      o.push({ id: "tmin", label: _t("Hedef eksenel boşluk, alt (µm; ön yük için eksi)"), type: "number", min: -500, max: 1000, step: 1, def: "", allowEmpty: true });
      o.push({ id: "tmax", label: _t("Hedef eksenel boşluk, üst (µm)"), type: "number", min: -500, max: 1000, step: 1, def: "", allowEmpty: true });
    }
    return o;
  }

  function steps(mid, it, opt) {
    var baseMid = mid;
    if ((mid === "adapter" || mid === "withdrawal" || mid === "taper" || mid === "oilinj")) {
      var cl0 = ctrlList(mid, it);
      if (cl0.length && cl0.indexOf(opt.ctrl) < 0) opt.ctrl = cl0[0];
      if (opt.ctrl === CT_DU) mid = "driveup";
    }
    var d = it.d, D = it.D, fam = it.fam, tamb = tempOf(opt);
    var out = { steps: [], values: [], warn: [], tools: [], sources: [] };
    var limit = C.heatLimit(it.p);
    var S = function (t, x, st, ctl) { out.steps.push({ t: t, d: x, st: st || {}, ctl: ctl || null }); };
    var V = function (k, v, u, note) { out.values.push({ k: k, v: v, u: u || "", note: note || "" }); };
    var src = function (x) { if (out.sources.indexOf(x) < 0) out.sources.push(x); };
    var sep = C.FAMILY[fam] && C.FAMILY[fam].separable;

    if (mid === "heat" || mid === "press") {
      var bt = C.bearingTol(it), fit = opt.fit, h = C.heatCalc(d, fit, tamb, limit, bt.bore), sd = C.shaftDev(fit, d);
      src(SRC_FITS);
      V(_t("Mil ölçüsü"), "Ø" + f(d) + " " + fit + (sd.missing ? _t(" (tabloda yok)") : " (" + sg(sd.hi) + " / " + sg(sd.lo) + " µm)"));
      V(_t("Rulman deliği (") + bt.cls + ")", sg(h.fit.bore[1]) + " / " + sg(h.fit.bore[0]), "µm"); src(bt.src);
      V(_t("Geçme (iç bilezik)"), f(h.fit.min, h.fit.min % 1 ? 1 : 0) + " … " + f(h.fit.max, h.fit.max % 1 ? 1 : 0), "µm", h.fit.max <= 0 ? _t("boşluklu geçme") : h.fit.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
      out.calc = { heat: h };
    }

    if (mid === "heat") {
      var hc = out.calc.heat;
      src(SRC_HOT); src(_t("SKF 17000, s. 851 (çelik için α = 12·10⁻⁶ /°C)"));
      if (hc.loose) V(_t("Isıtma"), _t("gerekmez"), "", _t("boşluklu geçme"));
      else {
        V(_t("Sıkılığı gidermek için sıcaklık farkı"), f(hc.dTfit), "K", _t("en büyük sıkılık / (12·10⁻⁶ · d)"));
        V(_t("En düşük ısıtma sıcaklığı"), f(hc.temp), "°C", _t("mil ") + f(tamb) + " °C + " + f(hc.dTfit) + " K");
      }
      V(_t("Üst sınır"), f(limit), "°C", it.p.sealed ? _t("sızdırmaz / kapaklı rulman") : _t("açık rulman"));
      if (!hc.loose && hc.over) out.warn.push(_t("Sıkılığı gidermek için gereken sıcaklık (") + f(hc.temp) + _t(" °C) SKF'nin ") + f(limit) + _t(" °C sınırını aşıyor. Rulmanı bu sınırın üstüne ısıtmayın; geçmeyi ve yöntemi gözden geçirin."));
      out.warn.push(_t("SKF, gereken sıcaklık farkının sıkılığa ve oturma çapına bağlı olduğunu belirtir ve ayrıca bir emniyet payı vermez. Değer, SKF'nin verdiği genleşme katsayısıyla hesaplanmış en düşük sıcaklıktır."));
      if (it.p.sealed) out.warn.push(_t("SKF, sızdırmaz veya kapaklı rulmanları 80 °C'nin üstüne ısıtmayı önermez; daha yüksek sıcaklık gerekiyorsa conta ve gresin izin verdiği sıcaklık aşılmamalıdır."));
      out.tools = [_t("Endüktif ısıtıcı"), _t("Sıcaklık ölçer"), _t("Koruyucu eldiven"), _t("Mikrometre")];
      var T1 = hc.loose ? tamb : Math.min(hc.temp, limit);
      if (!hc.loose && hc.over) {
        S(_t("Isıtarak montaj uygun değil"), _t("Seçilen geçmede sıkılığı gidermek için en az ") + f(hc.temp) + _t(" °C gerekir; bu rulman en fazla ") + f(limit) + _t(" °C'ye ısıtılabilir. ") + f(limit) + _t(" °C'ye ısıtılan rulman mile tam oturmadan sıkışır. Rulmanı bu yöntemle takmayın: mil toleransını kontrol edin") + (d <= 80 ? _t(" veya mekanik montaj yöntemini kullanın.") : "."), { bx: 300, shaftEnd: 520, tools: [], hl: ["shaft"] });
        return out;
      }
      S(_t("Mili ve rulmanı kontrol edin"), _t("Mil oturma çapını ölçün: Ø") + f(d) + " " + fit + _t(". Sıkı geçmeli oturma yüzeyine ince bir kat hafif yağ sürün (SKF el kitabı s. 49)."), { bx: 300, shaftEnd: 520, tools: ["micrometer"], hl: ["shaft"] });
      S(sep ? _t("İç bileziği ısıtıcıya yerleştirin") : _t("Rulmanı ısıtıcıya yerleştirin"), _t("SKF rulmanların endüktif ısıtıcıyla ısıtılmasını önerir; açık alevle ısıtmayın. Yerel aşırı ısınmadan kaçının. Sıcak plaka kullanılırsa rulmanı birkaç kez çevirin; sızdırmaz rulman plakaya doğrudan değmemeli."), { bx: 300, shaftEnd: 520, heater: 1, temp: tamb, hl: ["ir"], tools: ["heater"] });
      S(_t("Hedef sıcaklığa ısıtın"), hc.loose ? _t("Boşluklu geçmede ısıtma gerekmez.") : f(T1) + _t(" °C'de sıkılık ancak tam giderilir; rulman taşınırken soğuyacağından ısıtıcıyı bu değerin üstüne, en fazla ") + f(limit) + _t(" °C'ye ayarlayın. ") + _t("Endüktif ısıtma rulmanı mıknatıslar; ısıtma sonunda demanyetize edin. Kaydırıcıyla sıcaklığı değiştirip genişlemeyi izleyin."), { bx: 300, shaftEnd: 520, heater: 1, temp: T1, hl: ["ir"], tools: ["heater"] }, hc.loose ? null : "temp");
      S(_t("Rulmanı mile itin"), _t("Rulmanı hızlıca dayama yüzeyine kadar itin. Rulmana sert bir cisimle vurmayın ve montaj kuvvetini yuvarlanma elemanlarından geçirmeyin."), { bx: 0, shaftEnd: 700, temp: T1, hl: ["ir"], tools: ["gloves"] });
      S(_t("Soğuyana kadar dayamaya bastırın"), _t("Rulmanı dayama yüzeyine karşı tutun ve soğuyana kadar baskı altında tutun."), { bx: 0, shaftEnd: 700, temp: (T1 + tamb) / 2, tools: ["sleeveTool", "forceL"], hl: ["ir"] });
      S(_t("Sabitleyin ve kontrol edin"), _t("Soğuyunca eksenel sabitlemeyi tamamlayın. ") + (sep ? _t("Dış bileziği muhafazaya ayrıca takın. ") : "") + _t("Rulman elle takılmadan dönmeli."), { bx: 0, shaftEnd: 700, temp: tamb, tools: ["nutR"], hl: [] });
    }

    if (mid === "press") {
      src(SRC_COLD);
      if (d > 80) out.warn.push(_t("SKF el kitabı (s. 46, 53): mekanik montaj küçük rulmanlar (d ≤ 80 mm) için kullanılır. Bu rulmanı ısıtarak takın."));
      var ring = opt.ring;
      if (ring !== "iç bilezik" && !sep) out.warn.push(_t("SKF: montaj kuvveti yuvarlanma elemanlarından geçirilmemelidir. Mile geçen rulmanda kuvvet sıkı geçmeli bileziğe verilir."));
      out.tools = [_t("Montaj kovanı / montaj halkası"), _t("Mekanik veya hidrolik pres")];
      S(_t("Mili kontrol edin"), _t("Oturma çapını ölçün (Ø") + f(d) + " " + opt.fit + _t("). Sıkı geçmeli oturmaya ince bir kat hafif yağ sürün (SKF el kitabı s. 49)."), { bx: 230, tools: ["micrometer"], hl: ["shaft"] });
      S(_t("Rulmanı mile dik yerleştirin"), _t("Rulmanı mile dik olarak ağzına yerleştirin."), { bx: 160, tools: [], hl: ["shaft"] });
      S(_t("Montaj kovanını yerleştirin"), _t("Kovan yalnızca ") + (ring === "iç bilezik" ? _t("iç bileziğe") : ring === "dış bilezik" ? _t("dış bileziğe") : _t("iki bileziğe birden")) + _t(" temas eder."), { bx: 160, tools: ["sleeveTool"], ring: ring, hl: ring === "iç bilezik" ? ["ir"] : ring === "dış bilezik" ? ["or"] : ["ir", "or"] });
      S(_t("Presle sürün"), _t("Rulmanı dayama yüzeyine kadar sürün. Rulmana çekiç gibi sert bir cisimle doğrudan vurmayın. Kaydırıcıyla presleme yolunu izleyin."), { bx: 0, tools: ["sleeveTool", "forceL"], ring: ring, hl: ["ir"] }, "stroke");
      S(_t("Oturmayı kontrol edin"), _t("Bilezik alnı dayamaya tam oturmalı; rulman elle takılmadan dönmeli."), { bx: 0, tools: ["feelerSide"], hl: ["ir"] });
    }

    if (mid === "housing") {
      var ht = C.bearingTol(it), hf = C.outerFit(opt.hfit, D, ht.od);
      src(SRC_FITS); src(SRC_COLD);
      V(_t("Muhafaza deliği"), "Ø" + f(D) + " " + opt.hfit + (hf.missing ? _t(" (tabloda yok)") : " (" + sg(hf.hous.hi) + " / " + sg(hf.hous.lo) + " µm)"));
      V(_t("Rulman dış çapı (") + ht.cls + ")", sg(hf.od[1]) + " / " + sg(hf.od[0]), "µm"); src(ht.src);
      V(_t("Geçme (dış bilezik)"), f(hf.min, hf.min % 1 ? 1 : 0) + " … " + f(hf.max, hf.max % 1 ? 1 : 0), "µm", hf.max <= 0 ? _t("boşluklu") : hf.min < 0 ? _t("geçiş") : _t("sıkı"));
      if (hf.max > 0) out.warn.push(_t("SKF el kitabı (s. 68): muhafazalarda 20-50 °C'lik bir sıcaklık artışı genellikle yeterlidir."));
      if (fam === "drawncup" || /without an inner ring/.test(it.cls)) out.warn.push(_t("İç bileziksiz kullanımda mil yüzeyi yuvarlanma yolu olarak hazırlanmalıdır."));
      out.tools = [_t("Montaj kovanı (dış bileziğe basan)"), _t("Pres veya muhafaza ısıtma")];
      S(_t("Muhafaza deliğini kontrol edin"), _t("Delik Ø") + f(D) + " " + opt.hfit + _t(" ölçüsünü kontrol edin. Sıkı geçmede yüzeye ince bir kat hafif yağ, boşluklu geçmede SKF anti-fretting maddesi sürün (SKF el kitabı s. 49)."), { housing: 1, orx: 260, bx: 0, hl: ["housing"], only: "or" });
      S(_t("Dış bileziği hizalayın"), _t("Dış bileziği deliğe dik yerleştirin."), { housing: 1, orx: 140, only: "or", tools: [], hl: ["or"] });
      S(_t("Dış bilezikten presleyin"), _t("Kuvveti yalnızca dış bileziğe veren kovanla presleyin; kuvvet yuvarlanma elemanlarından geçmemeli."), { housing: 1, orx: 0, only: "or", tools: ["sleeveToolO", "forceL"], hl: ["or"] }, "stroke");
      S(_t("Birleştirin ve döndürün"), (sep ? _t("İç bileziği ve makara grubunu çizmeden yerleştirin. ") : "") + _t("Rulman elle serbest dönmeli."), { housing: 1, orx: 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "adapter" || mid === "withdrawal" || mid === "taper" || mid === "oilinj") {
      var taper = it.k30 ? 30 : 12;
      var td = C.taperData(fam, d, taper, "sleeve", opt.clr);
      var seatSt = mid === "adapter" ? "adapter" : mid === "withdrawal" ? "withdrawal" : "taper";
      out.calc = { taper: td, taperRatio: taper, shaftGap: 0 };
      src(td.source); src(SRC_TAPER);
      var big = d > 160;
      var m0 = numOf(opt.smeas0), ct = opt.ctrl;
      V(_t("Koni"), "1:" + taper);
      V(_t("Kontrol yöntemi"), _t(ct));
      if (td.sabb) {
        if (ct === CT_AX) V(_t("Eksenel sürme yolu s"), f(td.sMin, 2), "mm", "d = " + f(d) + _t(" mm; SKF Drive-up yöntemi için geçerli değil"));
        if (ct === CT_ANG) V(_t("Somun sıkma açısı α"), f(td.angle), "°");
        out.warn.push(_t("SKF 17000 s. 448: değerler yalnız dolu çelik miller ve genel uygulamalar için yol gösterici niteliktedir; başlangıç konumu tam belirlenemediğinden kesin değildir. Eksenel sürme yolu rulman serilerine göre biraz farklılık gösterir."));
        out.warn.push(_t("SKF 17000 s. 447: oynak bilyalı rulmanlarda boşluk azalması dış bilezik döndürülüp yana oynatılarak elle de hissedilebilir."));
      } else {
        V(_t("Tablo satırı"), _t("d ") + f(td.row[0]) + "–" + f(td.row[1]) + " mm", "", td.source);
        if (td.c0 && ct === CT_RED) { src(td.clrSource); V(_t("Montaj öncesi radyal boşluk (") + opt.clr + ")", f(td.c0[0] * 1000) + " … " + f(td.c0[1] * 1000), "µm", td.clrSource); }
        if (ct === CT_RED) V(_t("Radyal boşluk azalması"), f(td.red[0] * 1000) + " … " + f(td.red[1] * 1000), "µm");
        if (ct === CT_AX) V(_t("Eksenel sürme yolu"), f(td.sMin, 2) + " … " + f(td.sMax, 2), "mm", _t("SKF Drive-up yöntemi için geçerli değil"));
        if (ct === CT_ANG) V(_t("Somun sıkma açısı α"), f(td.angle), "°", _t("koni 1:12, d ≤ 120 mm"));
        if (m0 != null && td.c0 && ct === CT_RED) {
          if (m0 < td.c0[0] * 1000 || m0 > td.c0[1] * 1000) out.warn.push(_t("Ölçülen boşluk (") + f(m0) + " µm) " + opt.clr + _t(" grubunun aralığı dışında; boşluk grubunu ve ölçümü kontrol edin."));
          V(_t("Ölçülene göre kalan boşluk"), f(m0 - td.red[1] * 1000) + " … " + f(m0 - td.red[0] * 1000), "µm", _t("ölçülen boşluk eksi azalma"));
        }
        out.warn.push(_t("SKF: değerler yalnız dolu çelik miller ve genel uygulamalar için yol gösterici niteliktedir; başlangıç konumu tam belirlenemediğinden kesin değildir. Önerilen değerler iç bileziğin kaymasını önler ancak çalışmadaki radyal boşluğu tek başına garanti etmez; muhafaza geçmesi ve sıcaklık farkı ayrıca değerlendirilmelidir."));
        if (td.angle == null && taper === 12 && d <= 120) out.warn.push(_t("Somun sıkma açısı yöntemi SKF'ye göre d ≤ 120 mm için kullanılır (17000 s. 205); bu rulman için tabloda açı yok."));
      }
      if (mid === "adapter") {
        var d1 = it.d1, sdv = C.shaftDev(opt.stol || "h9", d1), mv = numOf(opt.smeas);
        if (mv != null && Math.abs(mv - d1) > 1) { out.warn.push(_t("Girilen mil çapı (") + f(mv, 3) + _t(" mm) manşon deliği Ø") + f(d1) + _t(" mm ile uyuşmuyor; hesapta tolerans ortası kullanıldı. Rulman deliği (d = ") + f(d) + _t(" mm) değil, manşonun oturduğu mil ölçülmelidir.")); mv = null; }
        var meas = mv != null && mv > 0 ? mv : d1 + (sdv.hi + sdv.lo) / 2000;
        var gap = Math.max(0, Math.round((d1 - meas) * 1000));
        out.calc.shaftGap = gap;
        V(_t("Manşon deliği d1"), "Ø" + f(d1), "mm", _t("SKF germe manşonu"));
        V(_t("Mil"), "Ø" + f(d1) + " " + (opt.stol || "h9") + (sdv.missing ? _t(" (tabloda yok)") : " (" + sg(sdv.hi) + " / " + sg(sdv.lo) + " µm)"), "", _t("hesapta kullanılan çap ") + f(meas, 3) + " mm");
        V(_t("Mil ile manşon arası boşluk"), f(gap), "µm", _t("manşon mili kavrayana kadar ≈ ") + f(12 * gap / 1000, 2) + _t(" mm ek yol (koni 1:12)"));
      }
      out.tools = [_t("Sentil (yaprak) takımı"), _t("Komparatör (eksenel yol için)"), big || mid !== "adapter" ? _t("SKF hidrolik somun ve pompa") : _t("Kilit somunu anahtarı (") + C.nutName(d) + ")"];
      if (mid === "oilinj") out.tools.push(_t("Yağ enjektörü / pompa"));
      if (!td.sabb && ct === CT_RED) S(_t("Montaj öncesi boşluğu ölçün"), _t("Bilezikleri ve makaraları ortalamak için iç veya dış bileziği birkaç tur döndürün. Sentille dış bilezik ile en üstteki makara arasını ölçün. Büyük rulmanlarda gerçek boşluk: saat 12'de c, 9'da a ve 3'te b ölçülür; boşluk ≈ 0,5 (a + b + c) (SKF 17000 s. 205).") + (td.c0 ? _t(" Beklenen (") + opt.clr + "): " + f(td.c0[0] * 1000) + "–" + f(td.c0[1] * 1000) + " µm." : ""), { seat: seatSt, bx: 200, drive: 0, tools: ["feeler"], hl: ["or"] });
      S(_t("Yüzeyleri hazırlayın"), _t("Temas yüzeylerine ince bir kat hafif yağ sürün. Kilit somunuyla sürülecekse manşon dişine ve somunun rulmana bakan yüzüne molibden disülfür macunu sürün (SKF el kitabı s. 63)."), { seat: seatSt, bx: 120, drive: 0, tools: [], hl: [mid === "taper" || mid === "oilinj" ? "shaft" : "sleeve"] });
      if (mid === "withdrawal") S(_t("Rulmanı ve manşonu yerleştirin"), _t("Rulmanı mil üzerinde ortalayıp dayamaya yaslayın, manşonu mil boyunca rulman deliğine itin. Hidrolik somunu pistonu dışa bakacak şekilde, en az sürme yolu kadar boşluk bırakarak takın; mil ucunda piston için bir dayama sağlayın (SKF el kitabı s. 63)."), { seat: seatSt, bx: 0, drive: 0, sleeveX: 0, tools: ["hydnut", "pump", "dial"], hl: ["sleeve"] });
      else S(_t("Başlangıç konumuna getirin"), (mid === "adapter" ? _t("Manşonu yerine kaydırın ve rulmanı manşona takın. ") : _t("Rulmanı oturmasına itin. ")) + _t("Somunu veya hidrolik somunu rulman yerine sıkıca oturana kadar sıkın. Bu başlangıç konumudur (SKF 17000 s. 205; el kitabı s. 63)."), { seat: seatSt, bx: 0, drive: 0, zero: 1, tools: big || mid !== "adapter" ? ["hydnut", "pump", "dial"] : ["nut", "dial"], hl: ["ir"] });
      if (mid === "oilinj") S(_t("Yağ enjekte edin"), _t("Yağ, kanallar ve dağıtım oluklarından oturma yüzeyleri arasına yüksek basınçla basılır; oluşan yağ filmi sürtünmeyi büyük ölçüde azaltır (SKF 17000 s. 204)."), { seat: seatSt, bx: 0, drive: 0.05, oil: 1, tools: ["oil", "hydnut", "pump", "dial"], hl: ["shaft"] });
      var tlD = big || mid !== "adapter" ? ["hydnut", "pump", "dial"] : ["nut", "dial"], oilD = mid === "oilinj" ? 1 : 0;
      if (ct === CT_RED) {
        S(_t("Sentille ölçerek sürün"), _t("Rulmanı kademeli sürün ve her kademede sentille ölçün; rulmanın iç tasarımına göre iç veya dış bilezik ile en alttaki makara arası ölçülür. Radyal boşluk ") + f(td.red[0] * 1000) + "–" + f(td.red[1] * 1000) + _t(" µm azaldığında durun (SKF 17000 s. 205). Kaydırıcıyla sürme yolunu değiştirin."), { seat: seatSt, bx: 0, drive: 1, sleeveX: 0, oil: oilD, tools: big || mid !== "adapter" ? ["hydnut", "pump", "feeler"] : ["nut", "feeler"], hl: ["ir"] }, "drive");
        S(_t("Kalan boşluğu kontrol edin"), _t("Kalan radyal boşluğu sentille ölçüp kaydedin (SKF 17000 s. 205)."), { seat: seatSt, bx: 0, drive: 1, tools: ["feeler"], hl: ["or"] });
      } else if (ct === CT_ANG) {
        S(_t("Somunu döndürün"), _tf("Rulman başlangıç konumunda sıkıca otururken somunu {0}° döndürün; rulman koni üzerinde gereken yolu sürülmüş olur ve iç bilezik gereken sıkılığa ulaşır (el kitabı s. 55). Kaydırıcıyla sürme yolunu değiştirin.", f(td.angle)), { seat: seatSt, bx: 0, drive: 1, sleeveX: 0, tools: ["nut"], hl: ["nut"] }, "drive");
        S(_t("Kontrol edin"), td.sabb ? _t("Dış bileziği döndürüp yana oynatarak serbestçe döndüğünü kontrol edin (SKF 17000 s. 447).") : _t("Mümkünse kalan radyal boşluğu kontrol edin (SKF 17000 s. 205)."), { seat: seatSt, bx: 0, drive: 1, tools: td.sabb ? ["rotate"] : ["feeler"], hl: ["or"] });
      } else {
        S(_t("Komparatörü sıfırlayın"), _t("Komparatörü rulman veya somun alnına dayayın ve başlangıç konumunda sıfırlayın. Başlangıç konumu tam belirlenemediği için bu yöntem çok hassas değildir (el kitabı s. 56)."), { seat: seatSt, bx: 0, drive: 0, zero: 1, tools: ["dial"], hl: ["ir"] });
        S(_t("Eksenel yolu sürün"), _t("Rulmanı ") + (td.sabb ? f(td.sMin, 2) : f(td.sMin, 2) + "–" + f(td.sMax, 2)) + _t(" mm eksenel olarak sürün. Kaydırıcıyla sürme yolunu değiştirin."), { seat: seatSt, bx: 0, drive: 1, sleeveX: 0, oil: oilD, tools: tlD, hl: ["ir"] }, "drive");
        S(_t("Kontrol edin"), td.sabb ? _t("Dış bileziği döndürüp yana oynatarak serbestçe döndüğünü kontrol edin (SKF 17000 s. 447).") : _t("Mümkünse kalan radyal boşluğu kontrol edin (SKF 17000 s. 205)."), { seat: seatSt, bx: 0, drive: 1, tools: td.sabb ? ["rotate"] : ["feeler"], hl: ["or"] });
      }
      S(_t("Sabitleyin"), (mid === "oilinj" ? _t("Yağ basıncını boşaltın. ") : "") + (big || mid !== "adapter" ? _t("Hidrolik somunu sökün, kilit somununu ve emniyet elemanını takın. ") : _t("Kilit somununu emniyet pulu ile sabitleyin. ")) + _t("Değerleri montaj kaydına yazın."), { seat: seatSt, bx: 0, drive: 1, washer: 1, tools: ["nut"], hl: ["nut"] });
    }

    if (mid === "driveup") {
      var du = it.du;
      var seatSel = baseMid === "adapter" ? "germe manşonu" : baseMid === "withdrawal" ? "çekme manşonu" : baseMid === "driveup" ? (opt.seat || "konik mil") : "konik mil";
      var small2 = seatSel !== "germe manşonu" && opt.nutsz === NUT_SMALL;
      var dcase = seatSel === "germe manşonu" ? 3 : seatSel === "çekme manşonu" ? (small2 ? 5 : 4) : (small2 ? 2 : 1);
      var nS = dcase >= 4 ? 2 : 1;
      var P0 = nS === 2 ? du[1] : du[0], sS = nS === 2 ? du[3] : du[2], dr = du[4];
      var refNut = du[5].replace(/\s+E$/, "E"), Aref = du[6];
      var nutSel = opt.nut || refNut, Areq = null;
      if (nutSel === NUT_OTHER) Areq = numOf(opt.areq);
      else { var nr = K.HMV_E.filter(function (x) { return x[0] === nutSel; })[0]; Areq = nr ? nr[1] : Aref; }
      var useAreq = Areq != null && Areq > 0 && Areq !== Aref;
      var Preq = useAreq ? P0 * Aref / Areq : P0;
      var pmBase = it.fam === "sabb" ? 0.35 : 0.45, isRB = it.fam !== "sabb", pmv = pmBase;
      var pmSel = opt.pm || pmDef(it);
      if (pmSel === PM_X) { var px = numOf(opt.pmx); pmv = px != null && px >= 0.3 && px <= 1 ? px : 0.55; }
      else if (PM_L.indexOf(pmSel) >= 0) pmv = parseFloat(pmSel.replace(",", "."));
      var prev = opt.prev || PV_L[0], mat = opt.mat || MT_ST, hb = numOf(opt.hbore); if (!(hb > 0)) hb = 0;
      var noTbl = mat !== MT_ST || hb > 0, noSs = noTbl || Math.abs(pmv - pmBase) > 1e-9 || prev !== PV_L[0];
      var seatSt2 = seatSel === "germe manşonu" ? "adapter" : seatSel === "çekme manşonu" ? "withdrawal" : "taper";
      var caseTxt = { 1: "konik mil, somun mil dişinde; somun dişi rulman deliğine eşit", 2: "konik mil, somun mil dişinde; somun dişi rulman deliğinden küçük", 3: "germe manşonu, somun manşon dişinde", 4: "çekme manşonu, somun manşon dişinde; somun dişi rulman deliğine eşit", 5: "çekme manşonu, somun mil dişinde; somun dişi rulman deliğinden küçük" }[dcase];
      out.calc = { taper: { sMin: sS, sMax: sS, sNom: sS, red: [dr, dr], ratio: dr / sS, c0: null, resMin: null, angle: null }, taperRatio: it.k30 ? 30 : 12, shaftGap: 0 };
      src(_t("SKF bakım el kitabı, s. ") + du[7] + _t(" (Ek H, ") + du[8] + ")"); src(_t("SKF bakım el kitabı, s. 57-61 (SKF Drive-up yöntemi)"));
      src(_t("SKF Drive-up Method programı v04.10, yardım: Clearance reduction, Starting position, Axial drive-up from the starting position, Previous mountings"));
      if (isRB) src(_t("SKF Pulp & Paper Practices, cilt 1 sayı 3 (Ağustos 2011), s. 6-9"));
      V(_t("Montaj düzeni"), _t("durum ") + dcase, "", _t(caseTxt) + _t(" (el kitabı s. 58-59, şekil 22)"));
      V(_t("Kayan yüzey sayısı"), f(nS), "");
      V(_t("Referans hidrolik somun"), du[5], "", _t("piston alanı ") + f(Aref) + " mm²; " + _t("inç dişli HMVC ..E somunun piston alanı aynıdır"));
      var why = noTbl ? (hb > 0 ? _t("tablo değerleri dolu mil içindir") : _t("tablo değerleri çelik mil içindir")) : "";
      if (noTbl) V(_t("Başlangıç basıncı"), _t("SKF Drive-up Method programında hesaplanır"), "", why);
      else {
        V(_t("Referans somunla başlangıç basıncı Pref"), f(P0, 2), "MPa");
        V(_t("Başlangıç konumu kuvveti"), f(Math.round(P0 * Aref)), "N", _t("F = Pref · Aref = ") + f(P0, 2) + " · " + f(Aref));
      }
      if (useAreq && !noTbl) {
        V(_t("Kullanılan somun"), nutSel === NUT_OTHER ? _t("diğer") : nutSel, "", _t("piston alanı ") + f(Areq) + " mm²");
        V(_t("Başlangıç basıncı Preq"), f(Preq, 2), "MPa", _t("Preq = Pref · Aref / Areq = ") + f(P0, 2) + " · " + f(Aref) + " / " + f(Areq));
      }
      if (noSs) V(_t("Başlangıçtan eksenel yol ss"), _t("SKF Drive-up Method programında hesaplanır"), "", noTbl ? why : (prev !== PV_L[0] ? _t("tablo değerleri 0-1 önceki montaj içindir") : _t("tablo değerleri ") + f(pmBase, 2) + _t(" ‰ boşluk azalması içindir")));
      else V(_t("Başlangıçtan eksenel yol ss"), f(sS, 2), "mm");
      V(_t("Boşluk azalması oranı Δr/d"), f(pmv, 2), "‰", Math.abs(pmv - pmBase) < 1e-9 ? _t("tablo değerlerinin karşılığı (SKF Drive-up programı yardımı)") : _t("seçilen hedef"));
      var same = Math.abs(pmv - pmBase) < 1e-9;
      V(same ? _t("Radyal boşluk azalması Δr") : _t("Hedef radyal boşluk azalması Δr"), f(same ? dr * 1000 : Math.round(pmv * d)), "µm", same ? _t("sıfır konumundan") : _t("Δr = oran · d = ") + f(pmv, 2) + " ‰ · " + f(d) + " mm");
      V(_t("Mil"), (mat === MT_ST ? _t("çelik, E = 210 000 N/mm², ν = 0,3") : mat === MT_NI ? _t("küresel grafitli dökme demir, E = 170 000 N/mm²") : mat === MT_CI ? _t("dökme demir, E = 85 000-105 000 N/mm², ν = 0,25") : _t("diğer") + (numOf(opt.emod) ? ", E = " + f(numOf(opt.emod)) + " N/mm²" : "") + (numOf(opt.pois) ? ", ν = " + f(numOf(opt.pois), 2) : "")) + (hb > 0 ? _t("; delikli, delik çapı ") + f(hb) + " mm" : _t("; dolu")), "", _t("E ve ν değerleri: SKF Drive-up programı, sembol listesi"));
      if (!noSs) V(_t("Tablo varsayımı"), _t("çelik ve dolu mil, 0-1 önceki montaj, yeni SKF parçaları, mil yüzeyi Ra 1,6 µm"), "", _t("SKF Drive-up programı yardımı"));
      if (du[8] !== it.code) out.warn.push(_t("Değerler el kitabında ") + du[8] + _t(" tanımıyla verilmiştir; bu ürün aynı rulmanın güncel katalog tanımıdır."));
      if ((dcase === 2 || dcase === 5) && !useAreq) out.warn.push(_t("Bu düzende somun dişi rulman deliğinden küçüktür; tablodaki somundan küçük bir somun kullanılır. Kullandığınız somunu seçin; başlangıç basıncı Preq = Pref · Aref / Areq ile düzeltilir (el kitabı s. 58)."));
      if (nutSel === NUT_OTHER && !(Areq > 0)) out.warn.push(_t("Kullanılan somunun piston alanını girin."));
      if (hb > 0) out.warn.push(_t("Delikli milde aynı sıkılık için daha büyük eksenel yol gerekir; tablo değerleri dolu mil içindir. SKF bu düzeltme için tablo veya formül yayımlamaz: mil delik çapını SKF Drive-up Method programına girerek başlangıç basıncını ve eksenel yolu hesaplayın. Delik çapı çok büyükse SKF daha büyük boşluk azalması önerir (program yardımı: Clearance reduction)."));
      if (mat !== MT_ST) out.warn.push(_t("Tablo değerleri çelik mil içindir. SKF farklı mil malzemesi için tablo veya formül yayımlamaz: malzemeyi SKF Drive-up Method programında seçerek başlangıç basıncını ve eksenel yolu hesaplayın."));
      if (prev !== PV_L[0]) out.warn.push(_t("Tablodaki eksenel yol, yeni SKF parçaları ve Ra 1,6 µm mil yüzeyi için yüzey düzleşmesi payı içerir. Rulman aynı mil veya manşona daha önce birkaç kez monte edilmişse bu pay farklıdır; etkisi özellikle küçük rulmanlarda önemlidir, büyük rulmanlarda çoğunlukla ihmal edilebilir. Doğru değer için önceki montaj sayısını SKF Drive-up Method programında seçin."));
      if (!same) {
        out.warn.push(isRB ? _t("SKF en küçük yeterli boşluk azalmasını önerir: oynak makaralı ve CARB rulmanlarda tercihen 0,45-0,50 ‰. Kağıt makinelerinde 0,50 ‰ önerilir. Sıkılık arttıkça rulman yorulma ömrü kısalır; normalden büyük boşluk azalmasında C3 veya C4 boşluk gerekip gerekmediğini kontrol edin. Bu oran için eksenel yolu SKF Drive-up Method programında hesaplayın.") : _t("SKF en küçük yeterli boşluk azalmasını önerir: oynak bilyalı rulmanlarda tercihen 0,35-0,39 ‰. Sıkılık arttıkça rulman yorulma ömrü kısalır; normalden büyük boşluk azalmasında C3 veya C4 boşluk gerekip gerekmediğini kontrol edin. Bu oran için eksenel yolu SKF Drive-up Method programında hesaplayın."));
        if (isRB && pmv > 0.7) out.warn.push(_t("İç bileziğin çatlama riskine karşı standart SKF oynak makaralı rulmanlarda boşluk azalması 0,70 ‰ değerini aşmamalıdır. Daha sıkı geçme gerekiyorsa sementasyonla sertleştirilmiş iç bilezikli HA3 rulman düşünülmelidir; HA3 rulmanlarda 0,90 ‰ ve bazen daha fazlası kabul edilebilir."));
        if (pmv < pmBase) out.warn.push(_t("Seçilen oran SKF'nin iç bileziğin gevşemesini önlemek için yeterli kabul ettiği değerin altındadır (") + f(pmBase, 2) + " ‰).");
      }
      if (!noSs) out.warn.push(_t("Ek H değerleri kılavuz değerlerdir; rulmana özel değerler SKF Drive-up Method programında hesaplanır (SKF 17000)."));
      out.warn.push(_t("SKF Drive-up yöntemi orta ve büyük boy rulmanlar için önerilir (el kitabı s. 57)."));
      if (baseMid === "oilinj") out.warn.push(_t("Yağ enjeksiyonu da kullanılıyorsa başlangıç konumuna ulaşmadan temas yüzeylerine yağ basmayın; eksenel yol sürüldükten sonra yağ enjeksiyonu pompasının boşaltma vanasını açın ve yağın en az 20 dakika akmasını bekleyin (el kitabı s. 61)."));
      out.tools = [_t("SKF HMV ..E hidrolik somun"), _t("Hidrolik pompa"), _t("Manometre"), _t("Komparatör")];
      var tl = ["hydnut", "pump", "dial"];
      S(_t("Hazırlık"), _t("Montaj öncesi hazırlıkları yapın. Bu düzende ") + f(nS) + (nS === 2 ? _t(" yüzey kayar (çekme manşonu: rulman ile manşon ve manşon ile mil arası).") : _t(" yüzey kayar.")) + (dcase === 2 || dcase === 5 ? _t(" Somun dişi rulman deliğinden küçük olduğu için başlangıç basıncı düzeltilir.") : _t(" Somun dişi rulman deliğine eşittir; tablodaki basınç doğrudan kullanılır.")) + _t(" (el kitabı s. 58-59)"), { seat: seatSt2, bx: 200, drive: 0, tools: [], hl: [seatSt2 === "taper" ? "shaft" : "sleeve"] });
      S(_t("Yüzeyleri yağlayın, rulmanı yerleştirin"), _t("Kayan yüzeylere ince bir kat hafif yağ sürün ve rulmanı konik mile veya manşona yerleştirin (el kitabı s. 58)."), { seat: seatSt2, bx: 60, drive: 0, tools: [], hl: ["ir"] });
      S(_t("Hidrolik somunu takın"), _t("Hidrolik somunu mil veya manşon dişine, rulmana ya da çekme manşonuna dayanacak şekilde vidalayın (el kitabı s. 58)."), { seat: seatSt2, bx: 0, drive: 0, tools: tl, hl: ["nut"] });
      S(_t("Başlangıç konumuna sürün"), noTbl ? _t("Pompayı somuna bağlayın ve SKF Drive-up Method programının verdiği başlangıç basıncına ulaşana kadar yağ basın; basıncı bırakmayın.") : _t("Pompayı somuna bağlayın ve ") + f(Preq, 2) + _t(" MPa'ya ulaşana kadar yağ basın; basıncı bırakmayın."), { seat: seatSt2, bx: 0, drive: 0, zero: 1, tools: tl, hl: ["ir"] });
      if (noSs) S(_t("Eksenel yolu sürün"), _t("Komparatörü somuna bağlayın ve SKF Drive-up Method programının verdiği eksenel yola ayarlayın. Komparatör sıfırı gösterene kadar yağ basmaya devam edin."), { seat: seatSt2, bx: 0, drive: 1, tools: tl, hl: ["ir"] });
      else S(_t("Eksenel yolu sürün"), _t("Komparatörü somuna bağlayın ve ") + f(sS, 2) + _t(" mm'ye ayarlayın. Komparatör sıfırı gösterene kadar yağ basmaya devam edin. Kaydırıcıyla sürme yolunu değiştirin."), { seat: seatSt2, bx: 0, drive: 1, tools: tl, hl: ["ir"] }, "drive");
      S(_t("Basıncı boşaltın, yağı alın"), _t("Pompanın boşaltma vanasını açın. Yağı almak için somunu dişte ilerleterek pistonu ilk konumuna getirin (el kitabı s. 61)."), { seat: seatSt2, bx: 0, drive: 1, tools: ["hydnut"], hl: ["nut"] });
      S(_t("Somunu sökün ve sabitleyin"), _t("Pompayı ayırıp somunu sökün; rulman gevşemez. Rulmanı uygun emniyet elemanıyla sabitleyin (el kitabı s. 61)."), { seat: seatSt2, bx: 0, drive: 1, washer: 1, tools: ["nut"], hl: ["nut"] });
    }

    if (mid === "ysa") {
      var ya = K.YSA[it.sleeve];
      src(_t("SKF 17000, s. 361 (tablo 14)")); src(_t("SKF 17000, s. 378"));
      V(_t("Rulman + manşon"), it.code + " + " + it.sleeve, "", _t("mil Ø") + f(it.d1) + " mm");
      V(_t("Kanca anahtarı"), ya[0]);
      V(_t("Somun sıkma açısı α"), f(ya[1]), "°");
      out.warn.push(_t("SKF 17000 s. 361: değerler başlangıç konumu tam belirlenemediğinden yalnız yol gösterici niteliktedir."));
      out.tools = [_t("Kanca anahtarı ") + ya[0]];
      S(_t("Manşonu ve rulmanı yerleştirin"), _t("Germe manşonunu Ø") + f(it.d1) + _t(" mm mile kaydırın, rulmanı manşona takın."), { insert: 1, bx: 120, tools: [], hl: ["ir"] });
      S(_t("Başlangıç konumu"), _t("Somunu rulman manşona sıkıca oturana kadar elle sıkın."), { insert: 1, bx: 0, tools: ["nut"], hl: ["nut"] });
      S(_t("Somunu açıyla sıkın"), _tf("Somunu {0} kanca anahtarıyla {1}° daha döndürün.", ya[0], f(ya[1])), { insert: 1, bx: 0, tools: ["nut", "rotate"], hl: ["nut"] });
      S(_t("Sabitleyin ve kontrol edin"), _t("Emniyet elemanını takın ve mili elle döndürün."), { insert: 1, bx: 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "concentra") {
      var cc = concentra(it);
      src(_t("SKF 17000, s. 362 (tablo 15)"));
      V(_t("Set vidası"), cc.screw, "", _t("anahtar ağzı ") + f(cc.key, 1) + " mm");
      V(_t("Sıkma momenti"), f(cc.ma, 1), "Nm", _t("boyut ") + cc.size);
      out.tools = [_t("Altıgen anahtar / tork anahtarı")];
      S(_t("Mili hazırlayın"), _t("Mil oturma yerini temizleyin ve ölçün."), { insert: 1, bx: 220, tools: ["micrometer"], hl: ["shaft"] });
      S(_t("Rulmanı mile geçirin"), _t("Rulmanı mile itin."), { insert: 1, bx: 0, tools: [], hl: ["ir"] });
      S(_t("Set vidalarını sıkın"), _t("Set vidalarını ") + f(cc.ma, 1) + _t(" Nm ile sıkın."), { insert: 1, bx: 0, tools: ["grub"], hl: ["ir"] });
      S(_t("Döndürerek kontrol edin"), _t("Mili elle döndürün: sıkışma olmamalı."), { insert: 1, bx: 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "adjust") {
      var tmin = numOf(opt.tmin), tmax = numOf(opt.tmax), hasTarget = tmin != null && tmax != null && tmax >= tmin;
      out.calc = { adjust: { target: hasTarget ? [tmin / 1000, tmax / 1000] : null, start: 0.25 } };
      src(_t("SKF 17000, s. 203 (ayarlı yataklamaların montajı)"));
      V(_t("Hedef eksenel boşluk"), hasTarget ? (f(tmin) + " … " + f(tmax)) : _t("girilmedi"), hasTarget ? "µm" : "", _t("rulman boyutu, düzeni ve çalışma koşullarına göre belirlenir"));
      out.tools = [_t("Endüktif ısıtıcı (iç bilezikler)"), _t("Pres ve montaj kovanı (dış bilezikler)"), _t("Komparatör"), _t("Ayar somunu / ara halkası")];
      out.warn.push(_t("SKF 17000 s. 203: eğik bilyalı ve konik makaralı rulmanlarda boşluk ancak karşı rulmana göre ayarlanınca oluşur; radyal ve eksenel boşluk arasında belirli bir ilişki olduğundan genellikle eksenel boşluğu belirlemek yeterlidir. Değer rulman boyutu, düzeni ve çalışma koşullarına bağlıdır; simülatör bir hedef önermez."));
      S(_t("Dış bilezikleri muhafazaya takın"), _t("Dış bilezikleri dayamalarına kadar, kuvveti dış bileziğe vererek presleyin. ") + _t(opt.arr) + _t(" seçildi."), { pair: 1, arr: opt.arr, housing: 1, bx: 0, axial: 0.25, tools: ["sleeveToolO"], hl: ["or"] });
      S(_t("İç bilezikleri mile takın"), _t("İç bilezikleri ısıtarak mile takın. Açık rulmanlar en fazla 120 °C, sızdırmaz veya kapaklı rulmanlar en fazla 80 °C'ye ısıtılır (SKF 17000 s. 203). Soğuyana kadar dayamaya bastırın."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.25, temp: 90, tools: [], hl: ["ir"] });
      S(_t("Komparatörü yerleştirin"), _t("Komparatörü göbeğe veya mil alnına bağlayın. Ölçüm sırasında mili birkaç tur döndürün (SKF 17000 s. 203)."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.25, tools: ["dial", "nut"], hl: ["shaft"] });
      S(_t("Ayarlayın"), _t("Mil üzerindeki somunu veya muhafazadaki dişli halkayı ayarlayarak ya da bilezikle dayama arasına ara pul koyarak hedef boşluğa getirin. Kaydırıcıyla somun ilerlemesini değiştirin."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.04, tools: ["dial", "nut", "rotate"], hl: ["nut"] }, "axial");
      S(_t("Sabitleyin ve doğrulayın"), _t("Ayar elemanını emniyete alın ve boşluğu yeniden ölçün."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.04, washer: 1, tools: ["nut"], hl: [] });
    }

    if (mid === "thrust") {
      out.tools = [_t("Montaj kovanı"), _t("Komparatör")];
      src(SRC_COLD);
      var ak = axKind(it);
      if (ak) {
        var sf, hf, sp;
        if (ak === "ball") { sf = "h6"; hf = "H8"; sp = _t("SKF 17000, s. 150 (tablo 7) ve s. 152 (tablo 9)"); }
        else if (ak === "cyl") { sf = "h8"; hf = "H9"; sp = _t("SKF 17000, s. 885 (tablo 4)"); }
        else if (ak === "needle") { sf = "h8"; hf = null; sp = _t("SKF 17000, s. 903 (tablo 4)"); }
        else {
          sf = opt.sload === "çevresel yük" ? (d <= 200 ? "k6" : d <= 400 ? "m6" : "n6") : "j6";
          hf = { "bileşik yük, noktasal": "H7", "bileşik yük, çevresel": "M7" }[opt.hload] || null;
          sp = _t("SKF 17000, s. 150 (tablo 7) ve s. 152 (tablo 9)");
        }
        src(sp);
        var sdv = C.shaftDev(sf, d);
        V(_t("Mil toleransı"), "Ø" + f(d) + " " + sf + (sdv.missing ? _t(" (tabloda yok)") : " (" + sg(sdv.hi) + " / " + sg(sdv.lo) + " µm)"), "", ak === "needle" ? _t("mil merkezli kafes") : _t("mil bileziği"));
        if (ak !== "needle") {
          src(_t("SKF 17000, s. 46 (tablo 10)"));
          var wb = root.TBL.dev(K.AX_BORE, d), wo = root.TBL.dev(K.AX_OD, D);
          if (wb) {
            V(_t("Mil bileziği deliği"), sg(wb.hi) + " / " + sg(wb.lo), "µm", _t("tolerans sınıfı Normal"));
            if (!sdv.missing) { var xf = C.innerFit(sf, d, wb); V(_t("Geçme (mil bileziği)"), f(xf.min) + " … " + f(xf.max), "µm", xf.max <= 0 ? _t("boşluklu geçme") : xf.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme")); }
          }
          if (hf && D) {
            var hdv = C.housingDev(hf, D);
            V(_t("Muhafaza toleransı"), "Ø" + f(D) + " " + hf + (hdv.missing ? _t(" (tabloda yok)") : " (" + sg(hdv.hi) + " / " + sg(hdv.lo) + " µm)"), "", _t("gövde bileziği"));
            if (wo) {
              V(_t("Gövde bileziği dış çapı"), sg(wo.hi) + " / " + sg(wo.lo), "µm", _t("tolerans sınıfı Normal"));
              if (!hdv.missing) { var yf = C.outerFit(hf, D, wo); V(_t("Geçme (gövde bileziği)"), f(yf.min) + " … " + f(yf.max), "µm", yf.max <= 0 ? _t("boşluklu") : yf.min < 0 ? _t("geçiş") : _t("sıkı")); }
            }
          } else if (ak === "sph") {
            V(_t("Muhafaza"), _t("radyal boşluklu"), "", _t("radyal yataklama ayrı rulmanlarla; gövde bileziğine radyal yük gelmemeli"));
          }
          if (ak === "ball") out.warn.push(_t("SKF 17000 s. 152: daha az hassas yataklamalarda gövde bileziğinde 0,001 D'ye kadar radyal boşluk olabilir."));
        } else {
          out.warn.push(_t("Kafes grubu bileziksiz çalışıyorsa mil ve muhafazadaki yuvarlanma yolları rulman bileziği sertliğinde, yüzey kalitesinde ve eksenel salgısında olmalıdır (SKF 17000 s. 903)."));
        }
      }
      if (ak === "needle") {
        S(_t("Mili kontrol edin"), _t("Kafesi kılavuzlayan mil yüzeyini ölçün (Ø") + f(d) + " h8)" + _t("; yüzey taşlanmış olmalıdır."), { thrustOpen: 0.6, tools: ["micrometer"], hl: ["shaft"] });
        S(_t("Kafes grubunu yerleştirin"), _t("Kafes grubunu mil üzerinde merkezleyerek temiz olarak yerleştirin."), { thrustOpen: 0.3, tools: [], hl: ["el"] });
        S(_t("Karşı yüzeyi kapatın"), _t("Bilezikleri veya yuvarlanma yolu olarak işlenmiş karşı parçaları yerleştirin ve sabitleyin."), { thrustOpen: 0, housing: 1, tools: [], hl: ["or"] });
        S(_t("Döndürün"), _t("Mili döndürerek serbest dönmeyi kontrol edin."), { thrustOpen: 0, housing: 1, tools: ["rotate"], hl: [] });
        return out;
      }
      out.warn.push(_t("Mil bileziği (küçük delikli) mile, gövde bileziği muhafazaya oturur; ters takılırsa bilezik mile sürtünür."));
      S(_t("Bilezikleri tanıyın"), _t("Mil bileziğinin deliği d = ") + f(d) + _t(" mm; gövde bileziğinin deliği daha büyüktür."), { thrustOpen: 1, tools: [], hl: ["ir", "or"] });
      S(_t("Mil bileziğini takın"), _t("Mil bileziğini dayamaya kadar itin veya presleyin; kuvveti yuvarlanma elemanlarından geçirmeyin."), { thrustOpen: 0.6, tools: ["sleeveTool"], hl: ["ir"] });
      S(_t("Kafes ve yuvarlanma elemanlarını yerleştirin"), _t("Kafes grubunu temiz olarak yerleştirin."), { thrustOpen: 0.3, tools: [], hl: ["el"] });
      S(_t("Gövde bileziğini yerleştirin"), _t("Gövde bileziğini muhafazaya yerleştirin."), { thrustOpen: 0, housing: 1, tools: [], hl: ["or"] });
      S(_t("Kapatın ve döndürün"), _t("Sabitleyin; mili döndürerek kontrol edin."), { thrustOpen: 0, housing: 1, tools: ["rotate", "dial"], hl: [] });
    }

    if (mid === "drawncup") {
      var hd = C.outerFit(opt.hfit, D);
      src(_t("SKF 17000, s. 610 (kovanlı iğneli rulmanlar için tolerans sınıfları)")); src(SRC_FITS);
      V(_t("Muhafaza deliği"), "Ø" + f(D) + " " + opt.hfit + (hd.missing ? _t(" (tabloda yok)") : " (" + sg(hd.hous.hi) + " / " + sg(hd.hous.lo) + " µm)"));
      V(_t("SKF tolerans sınıfları"), _t("muhafaza N6 (çelik, dökme demir), R6 (hafif alaşım)"), "", _t("mil h5 veya k5"));
      out.tools = [_t("Montaj mandreli"), _t("Pres")];
      out.warn.push(_t("Kovan ince cidarlıdır; doğrudan vurmayın, mandrelle presleyin."));
      S(_t("Muhafazayı hazırlayın"), _t("Delik Ø") + f(D) + " " + opt.hfit + _t(" ölçüsünü ve temizliği kontrol edin."), { housing: 1, orx: 260, only: "or", tools: [], hl: ["housing"] });
      S(_t("Rulmanı mandrele takın"), _t("Rulmanı mandrele takın."), { housing: 1, orx: 170, only: "or", tools: ["mandrel"], hl: ["or"] });
      S(_t("Presleyin"), _t("Presle tek hareketle yerine sürün. Kaydırıcıyla presleme yolunu izleyin."), { housing: 1, orx: 0, only: "or", tools: ["mandrel", "forceL"], hl: ["or"] }, "stroke");
      S(_t("Mili takın"), _t("İç bileziksiz kullanımda mil yüzeyi yuvarlanma yolu olarak hazırlanmalıdır. Mili döndürerek takın."), { housing: 1, orx: 0, tools: ["rotate"], hl: ["shaft"] });
    }

    if (mid === "eccentric" || mid === "grub") {
      var it2 = insertTorque(it);
      src(_t("SKF 17000, s. 360 (tablo 13)"));
      V(_t("Set vidası anahtar ağzı"), it2.inch ? it2.key + " in" : f(it2.key) + " mm", "", it2.series + _t(" 2 serisi, boyut ") + it2.size);
      V(_t("Sıkma momenti"), f(it2.ma, it2.ma % 1 ? 1 : 0), "Nm");
      out.tools = [_t("Altıgen anahtar / tork anahtarı")];
      if (mid === "eccentric") out.warn.push(_t("Eksantrik bilezik mil dönüş yönünde çevrilerek kilitlenir."));
      S(_t("Mili hazırlayın"), _t("Mil oturma yerini temizleyin ve ölçün."), { insert: 1, bx: 220, tools: ["micrometer"], hl: ["shaft"] });
      S(_t("Rulmanı mile geçirin"), _t("Rulmanı mile itin."), { insert: 1, bx: 0, tools: [], hl: ["ir"] });
      if (mid === "eccentric") {
        S(_t("Eksantrik bileziği çevirin"), _t("Bileziği iç bilezik uzantısına takın ve mil dönüş yönünde çevirerek kilitleyin."), { insert: 1, bx: 0, collar: 1, tools: ["collar", "rotate"], hl: ["collar"] });
        S(_t("Set vidasını sıkın"), _t("Bilezikteki set vidasını ") + f(it2.ma, it2.ma % 1 ? 1 : 0) + _t(" Nm ile sıkın."), { insert: 1, bx: 0, collar: 1, tools: ["collar", "grub"], hl: ["collar"] });
      } else {
        S(_t("Set vidalarını sıkın"), _t("İç bilezikteki set vidalarını ") + f(it2.ma, it2.ma % 1 ? 1 : 0) + _t(" Nm ile sıkın."), { insert: 1, bx: 0, tools: ["grub"], hl: ["ir"] });
      }
      S(_t("Döndürerek kontrol edin"), _t("Mili elle döndürün: sıkışma olmamalı."), { insert: 1, bx: 0, collar: mid === "eccentric" ? 1 : 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "stud" || mid === "yoke") {
      out.tools = mid === "stud" ? [_t("Tork anahtarı, altıgen anahtar"), _t("Gres pompası")] : [_t("Montaj kovanı / pres"), _t("Eksenel sabitleme elemanları")];
      if (mid === "stud") {
        var st = studTorque(it);
        src(_t("SKF 17000, s. 970 (tablo 3), s. 974, s. 978-985"));
        V(_t("Saplama dişi"), st.g, "", _t("ürün tablosu"));
        V(_t("Somun sıkma momenti"), f(st.ma), "Nm");
        out.warn.push(_t("SKF 17000 s. 974: saplama veya eksantrik bilezik deliği H7 toleransında işlenmelidir. Somun momenti uygulanamıyorsa veya ani yükler varsa saplama sıkı geçmeyle takılmalıdır. Giriş pahı en fazla 0,5 × 45° olmalıdır."));
        S(_t("Bağlantı deliğini hazırlayın"), _t("Deliği H7 toleransında işleyin; flanş halkası tüm alnıyla desteklenmelidir."), { track: "stud", bx: 200, tools: [], hl: ["housing"] });
        S(_t("Makarayı yerleştirin"), _t("Saplamayı deliğe takın."), { track: "stud", bx: 0, tools: [], hl: ["ir"] });
        S(_t("Eksantrik ayarı (varsa)"), _t("Eksantrik saplamada makarayı ray temasına göre döndürerek ayarlayın."), { track: "stud", bx: 0, tools: ["rotate"], hl: ["ir"] });
        S(_t("Somunu sıkın"), _tf("Somunu {0} Nm ile sıkın; saplamayı karşı tutun.", f(st.ma)), { track: "stud", bx: 0, tools: ["nutL"], hl: ["nut"] });
        S(_t("Yağlayın ve döndürün"), _t("İlk yağlamayı yapın ve makarayı elle döndürün."), { track: "stud", bx: 0, tools: ["rotate"], hl: [] });
      } else {
        var yt = C.bearingTol(it), yf = C.innerFit(opt.fit, d, yt.bore), ysd = C.shaftDev(opt.fit, d); src(yt.src);
        src(SRC_FITS);
        V(_t("Pim / mil"), "Ø" + f(d) + " " + opt.fit + (ysd.missing ? _t(" (tabloda yok)") : " (" + sg(ysd.hi) + " / " + sg(ysd.lo) + " µm)"));
        V(_t("Geçme (iç bilezik)"), f(yf.min, yf.min % 1 ? 1 : 0) + " … " + f(yf.max, yf.max % 1 ? 1 : 0), "µm");
        S(_t("Mili / pimi kontrol edin"), _t("Pim Ø") + f(d) + " " + opt.fit + _t(" ölçüsünü kontrol edin."), { track: "yoke", bx: 220, tools: ["micrometer"], hl: ["shaft"] });
        S(_t("Makarayı mile geçirin"), _t("Kuvveti iç bileziğe veren kovanla presleyin."), { track: "yoke", bx: 0, tools: ["sleeveTool", "forceL"], ring: "iç bilezik", hl: ["ir"] }, "stroke");
        S(_t("Eksenel sabitleyin"), _t("İç bileziği eksenel olarak sabitleyin."), { track: "yoke", bx: 0, tools: ["nutR"], hl: ["ir"] });
        S(_t("Döndürerek kontrol edin"), _t("Makara elle serbest dönmeli."), { track: "yoke", bx: 0, tools: ["rotate"], hl: [] });
      }
    }
    return out;
  }

  root.METHODS_SKF = { tempOf: tempOf, numOf: numOf, list: LIST, methodsFor: methodsFor, optionsFor: optionsFor, steps: steps, fmt: f };
})(typeof window !== "undefined" ? window : globalThis);
