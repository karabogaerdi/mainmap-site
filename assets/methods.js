/* Montaj yöntemleri: uygunluk kuralları, seçenekler ve adımlar */
(function (root) {
  "use strict";
  var C = root.CORE;

  function nz(s) { return /^-0(,0+)?$/.test(s) ? s.slice(1) : s; }
  function sg(v) { return (v > 0 ? "+" : "") + nz(Number(v).toLocaleString(window.I18N.loc(), { maximumFractionDigits: 1 })); }
  function fx(v) { return nz(Number(v).toLocaleString(window.I18N.loc(), { maximumFractionDigits: 3 })); }
  function f(v, n) { return nz(Number(v).toLocaleString(window.I18N.loc(), { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 })); }

  var METHODS = {
    heat: { name: "Isıtarak montaj", sub: "Endüktif ısıtıcı ile sıkı geçme" },
    press: { name: "Soğuk montaj", sub: "Montaj kovanı ve pres ile" },
    housing: { name: "Dış bileziği muhafazaya geçirme", sub: "Muhafaza tarafında sıkı geçme" },
    adapter: { name: "Germe manşonu ile", sub: "Silindirik mile konik delikli rulman" },
    withdrawal: { name: "Çekme manşonu ile", sub: "Hidrolik somunla manşon sürme" },
    taper: { name: "Konik mile doğrudan", sub: "Somun / hidrolik somun ile sürme" },
    oilinj: { name: "Yağ enjeksiyonlu hidrolik montaj", sub: "Büyük rulmanlar, yağ kanallı oturma" },
    adjust: { name: "Ayarlı montaj", sub: "Eksenel boşluk veya ön yük ayarı" },
    precision: { name: "Hassas rulman seti", sub: "İş mili, eşleştirilmiş takım" },
    sptaper: { name: "Hassas silindirik makaralı, konik delik", sub: "Zarf daire mastarı veya sürme yolu" },
    thin: { name: "İnce kesitli rulman montajı", sub: "Mil ve muhafaza geçmesi, ısıtma" },
    thrust: { name: "Eksenel rulman montajı", sub: "Mil ve gövde bilezikleri" },
    drawncup: { name: "Montaj mandreliyle presleme", sub: "Kovanlı rulman, muhafazaya" },
    eccentric: { name: "Eksantrik bilezikle sabitleme", sub: "Yataklı rulman / ünite" },
    grub: { name: "Set vidasıyla sabitleme", sub: "Yataklı rulman / ünite" },
    stud: { name: "Saplamalı makara montajı", sub: "Somun ve eksantrik ayar" },
    yoke: { name: "Mil tipi makara montajı", sub: "Pim veya mil üzerine" },
    plainpress: { name: "Kaymalı yatak presleme", sub: "Muhafazaya veya mile geçme" },
    rodend: { name: "Rot başı montajı", sub: "Vida bağlantısı ve kontra somun" },
    bolted: { name: "Cıvatalı bağlantı", sub: "Çapraz sırayla, kademeli sıkma" }
  };

  function methodsFor(it) {
    var fam = it.fam, d = it.d || 0, K = it.k12, K30 = it.k30, cls = it.cls;
    var L = [];
    function add(id, rec, note) { L.push({ id: id, rec: !!rec, note: note || "" }); }
    var sk = C.spKind ? C.spKind(it) : null;
    if (sk) {
      if (sk === "p4s") add("precision", true);
      else if (sk === "spcrb") { if (K) add("sptaper", true); else { add("heat", true, "İç bilezik ayrı ısıtılır"); add("housing"); } }
      else if (sk === "sp2344") add("thrust", true);
      else if (sk === "cs") add("thin", true);
      L = L.filter(function (m) { return usable(it, m.id); });
      if (L.length === 1) L[0].rec = true;
      return L;
    }
    switch (fam) {
      case "dgbb": add("press", d <= 80, "Silindirik oturmada d ≈ 80 mm'ye kadar"); add("heat", d > 80); add("housing"); break;
      case "sabb": if (K) { add("adapter", true); add("taper"); } else { add("press", d <= 80, "Silindirik oturmada d ≈ 80 mm'ye kadar"); add("heat", d > 80); add("housing"); } break;
      case "crb": if (K) { add("taper", true); if (d >= 140) add("oilinj"); } else { add("heat", true, "İç bilezik ayrı ısıtılır"); add("press", false, "Küçük iç bilezikler"); add("housing"); } break;
      case "srb": case "barrel":
        if (K30) { add("withdrawal", true); add("taper"); if (d >= 140) add("oilinj"); }
        else if (K) { add("adapter", d <= 200); add("withdrawal"); add("taper", d > 200); if (d >= 140) add("oilinj"); }
        else { add("heat", true); add("press", false, "Yalnız küçük rulmanlar"); add("housing"); }
        break;
      case "trb": add("adjust", true, "Çiftli yataklama"); add("heat", false, "Konik iç bilezik (koni)"); add("housing", false, "Dış bilezik (kap)"); break;
      case "acbb":
        if (/Four-point/.test(cls)) { add("heat", d > 80); add("press", d <= 80); add("housing"); }
        else { add("adjust", true, "Çift / takım halinde"); add("heat"); add("press", false, "Küçük rulmanlar"); }
        break;
      case "spindle": add("precision", true); add("heat"); break;
      case "thrust": add("thrust", true); break;
      case "needle":
        if (/cage assembly/.test(cls)) add("housing", true, "Kafes grubu, mil ve muhafaza yuvarlanma yüzeyi");
        else { add("housing", true); add("heat", false, "İç bilezik"); add("press", false, "İç bilezik"); }
        break;
      case "drawncup": add("drawncup", true); break;
      case "insert":
        var grub = /^(GAY|GYE|AY|YEL|PAY|PCJ|TCJ|RCJ|FCJ|RAY|TAY|LAY|PSHE|RSHE|TSHE|FLCTE|GSH|PCJT|RCJT|RCJTY)/.test(it.code.toUpperCase());
        add("eccentric", !grub); add("grub", grub); break;
      case "track":
        if (/Stud|Journal|Idler|sprocket/i.test(cls) || /^(KR|PWKR|NUKR|KRE|KRV|LFR)/.test(it.code.toUpperCase())) add("stud", true);
        else add("yoke", true);
        break;
      case "plain": if (/Rod end/.test(cls)) add("rodend", true); else add("plainpress", true); break;
      case "slew": add("bolted", true); break;
    }
    L = L.filter(function (m) { return usable(it, m.id); });
    if (L.length === 1) L[0].rec = true;
    return L;
  }

  // Yalnız Schaeffler kaynaklı değeri olan yöntemler gösterilir
  function usable(it, id) {
    var fam = it.fam, d = it.d || 0, D = it.D || 0, T = root.TBL;
    var needD = { housing: 1, drawncup: 1, plainpress: 1 };
    if (it.dEst && !needD[id] && id !== "stud") return false;
    if (needD[id] && !(D > 0)) return false;
    if (!needD[id] && id !== "stud" && !(d > 0)) return false;
    if (id === "bolted" || id === "rodend" || id === "plainpress") return false;
    var needTol = { heat: "bore", press: "bore", precision: "bore", housing: "od", sptaper: "bore", thin: "bore" }[id];
    if (needTol) { var bt = C.bearingTol(it); if (!bt || !bt[needTol]) return false; }
    if (id === "precision" || id === "sptaper" || id === "thin") { var bt2 = C.bearingTol(it); if (!bt2.od) return false; }
    if (id === "precision" && !root.TBL.dev(root.TBL.SP_E17, d)) return false;
    if (id === "stud") return !!studTorque(it.code);
    if (id === "yoke") return !!yokeFit(it);
    if (id === "adapter" || id === "withdrawal" || id === "taper" || id === "oilinj") {
      if (fam === "sabb") { var bm = /^(\d{4,5})/.exec(it.code); return id === "adapter" && !!(bm && T.BA28_SABB[bm[1]]); }
      if (fam !== "srb" && fam !== "crb") return false;
      if (id === "adapter" && !C.sleeveBore(d)) return false;
      var seat = (id === "adapter" || id === "withdrawal") ? "sleeve" : "shaft";
      return !!C.taperData(fam, d, it.k30 ? 30 : 12, seat, "N");
    }
    return true;
  }
  function fitGroups(groups, size, hole) {
    return groups.map(function (g) {
      return { label: g.label, fits: g.fits.filter(function (f) { return root.TBL.iso(f, size) != null; }) };
    }).filter(function (g) { return g.fits.length; });
  }
  function fitDef(def, size, hole) {
    var dv = hole ? C.housingDev(def, size) : C.shaftDev(def, size);
    if (dv && !dv.missing) return def;
    var alt = hole ? def.replace(/^J(\d)$/, "JS$1") : def.replace(/^j(\d)$/, "js$1");
    return alt;
  }

  // Seçenek tanımları: yönteme göre gösterilen saha koşulları
  function optionsFor(mid, it) {
    var o = [];
    var SF = fitGroups(root.TBL.SHAFT_FITS, it.d, false), HF = fitGroups(root.TBL.HOUSING_FITS, it.D, true);
    if (mid === "precision") {
      o.push({ id: "tamb", label: _t("Mil / ortam sıcaklığı (°C)"), type: "number", min: -30, max: 110, step: 1, def: "20" });
      o.push({ id: "brg", label: _t("Muhafaza tarafı (SP 1 tablo e22)"), type: "select", options: ["sabit yatak", "serbest yatak"], def: "sabit yatak" });
      return o;
    }
    if (mid === "sptaper") {
      o.push({ id: "hollow", label: _t("Delikli mil oranı dB/d'"), type: "select", options: root.TBL.SP_E52.map(hollowLab), def: hollowLab(root.TBL.SP_E52[0]) });
      o.push({ id: "s0", label: _t("Ölçülen montaj öncesi radyal boşluk (µm), boş bırakılabilir"), type: "number", min: -200, max: 500, step: 1, def: "", allowEmpty: true });
      o.push({ id: "s1", label: _t("Hedef radyal boşluk (µm; ön yük için eksi), boş bırakılabilir"), type: "number", min: -200, max: 500, step: 1, def: "", allowEmpty: true });
      return o;
    }
    if (mid === "thin") {
      o.push({ id: "load", label: _t("Yük durumu"), type: "select", options: ["iç bilezikte çevresel yük", "iç bilezikte noktasal yük"], def: "iç bilezikte çevresel yük" });
      o.push({ id: "tamb", label: _t("Mil / ortam sıcaklığı (°C)"), type: "number", min: -30, max: 60, step: 1, def: "20" });
      return o;
    }
    if (mid === "thrust") {
      var ak = axKind(it);
      if (ak === "ball" || ak === "ball2") o.push({ id: "acc", label: _t("Çalışma doğruluğu"), type: "select", options: ["normal", "yüksek"], def: "normal" });
      if (ak === "sph") {
        o.push({ id: "sload", label: _t("Mil bileziği"), type: "select", options: ["noktasal yük", "çevresel yük"], def: "noktasal yük" });
        o.push({ id: "hload", label: _t("Gövde bileziği"), type: "select", options: ["eksenel yük, normal", "eksenel yük, yüksek", "bileşik yük, noktasal", "bileşik yük, çevresel"], def: "eksenel yük, normal" });
      }
      return o;
    }
    if (mid === "heat" || mid === "press" || mid === "yoke") o.push({ id: "fit", label: _t("Mil toleransı (ISO 286)"), type: "select", groups: SF, def: mid === "yoke" && yokeFit(it) ? yokeFit(it)[0] : fitDef(C.defaultFit(it.fam, it.d), it.d, false) });
    if (mid === "heat") o.push({ id: "tamb", label: _t("Mil / ortam sıcaklığı (°C)"), type: "number", min: -30, max: 110, step: 1, def: "20" });
    if (mid === "press") o.push({ id: "ring", label: _t("Montaj kovanının bastığı bilezik"), type: "select", options: ["iç bilezik", "dış bilezik", "iki bilezik birlikte"], def: "iç bilezik" });
    if (mid === "housing" || mid === "drawncup" || mid === "plainpress") o.push({ id: "hfit", label: _t("Muhafaza toleransı (ISO 286)"), type: "select", groups: HF, def: mid === "drawncup" ? "N6" : fitDef(mid === "plainpress" ? "K7" : (C.FAMILY[it.fam] && C.FAMILY[it.fam].separable ? "K7" : "J7"), it.D, true) });
    if (mid === "adapter" || mid === "withdrawal" || mid === "taper" || mid === "oilinj") {
      var cl = ctrlList(mid, it);
      if (cl.length > 1) o.push({ id: "ctrl", label: _t("Sıkılığın kontrol yöntemi"), type: "select", options: cl, def: cl[0] });
      o.push({ id: "clr", label: _t("Radyal iç boşluk grubu"), type: "select", options: ["N", "C3", "C4"], def: it.p.clearance === "C2" ? "N" : it.p.clearance });
      if (mid !== "adapter") o.push({ id: "smeas0", label: _t("Ölçülen montaj öncesi boşluk (µm), boş bırakılabilir"), type: "number", min: 1, max: 5000, step: 1, def: "", allowEmpty: true });
      if (mid === "adapter") {
        o.push({ id: "smeas0", label: _t("Ölçülen montaj öncesi boşluk (µm), boş bırakılabilir"), type: "number", min: 1, max: 5000, step: 1, def: "", allowEmpty: true });
        o.push({ id: "stol", label: _t("Mil toleransı"), type: "select", groups: SF, def: "h9" });
        var d1o = C.sleeveBore(it.d);
        o.push({ id: "smeas", label: _t("Manşonun oturduğu milin ölçülen çapı (mm), nominal Ø") + d1o + _t("; boş: tolerans ortası"), type: "number", min: 1, max: 5000, step: 0.001, def: "", allowEmpty: true });
      }
      else o.push({ id: "hollow", label: _t("Mil tipi"), type: "select", options: ["dolu mil", "delikli mil (delik ≤ d/2)"], def: "dolu mil" });
    }
    if (mid === "adjust") {
      o.push({ id: "arr", label: _t("Düzen"), type: "select", options: ["O düzeni", "X düzeni"], def: "O düzeni" });
      o.push({ id: "tmin", label: _t("Hedef eksenel boşluk, alt (µm; ön yük için eksi)"), type: "number", min: -500, max: 1000, step: 1, def: "", allowEmpty: true });
      o.push({ id: "tmax", label: _t("Hedef eksenel boşluk, üst (µm)"), type: "number", min: -500, max: 1000, step: 1, def: "", allowEmpty: true });
    }
    if (mid === "eccentric" || mid === "grub") {
      var vaO = /VA/.test(it.code.toUpperCase());
      o.push({ id: "grubsz", label: _t("Set vidası dişi (ürün tablosundan)") + (vaO ? _t(", paslanmaz") : ""), type: "select", options: ["Seçin"].concat(GRUB.filter(function (g) { return (vaO ? g[5] : g[4]) != null; }).map(function (g) { return g[0]; })), def: "Seçin" });
    }
    if (mid === "eccentric" || mid === "grub") o.push({ id: "unit", label: _t("Montaj"), type: "select", options: /housing unit/i.test(it.cls) ? ["gövdeli ünite"] : ["yalnız rulman", "gövdeli ünite"], def: /housing unit/i.test(it.cls) ? "gövdeli ünite" : "yalnız rulman" });
    return o;
  }

  // Eksenel rulman türü ve Schaeffler HR 1 mil / muhafaza toleransları
  function axKind(it) {
    var c = String(it.code).toUpperCase(), cls = it.cls || "";
    if (C.spKind && C.spKind(it) === "sp2344") return "sp2344";
    if (root.TBL.AXACB[c]) return "acb";
    if (/^ZKLDF/.test(c) && root.TBL.ZKLDF[it.d]) return "zkldf";
    if (/Axial deep groove ball/.test(cls)) return /^5[24]\d{3}/.test(c) ? "ball2" : "ball";
    if (/^AXK/.test(c)) return "needle";
    if (/cage assy/.test(cls)) return "cylcage";
    if (/Axial cylindrical roller bearing/.test(cls)) return "cyl";
    if (/Axial spherical roller/.test(cls)) return "sph";
    return null;
  }
  // Mil tipi makaralar için HR 1 mil toleransı: makaralı (s. 1433, tablo e13, iç bilezikli, noktasal yük) ve bilyalı LR (s. 1469)
  function yokeFit(it) {
    var c = String(it.code).toUpperCase();
    if (/^LR\d/.test(c)) return ["h6", "1469"];
    if (/^(NATR|NATV|NUTR|PWTR|STO|NNTR)\d/.test(c)) return ["g6", "1433"];
    return null;
  }
  // Konik oturmada sıkılığın kontrol yöntemi (MH 1 s. 73-76; BA 28)
  var CT_RED = "radyal boşluk azalması (sentil)", CT_AX = "eksenel sürme yolu (komparatör)", CT_ANG = "somun sıkma açısı (çift kancalı anahtar)";
  function baOf(mid, it) {
    var bm = mid === "adapter" ? /^(\d{4,5})/.exec(it.code) : null;
    return bm ? (it.fam === "sabb" ? root.TBL.BA28_SABB : it.fam === "srb" ? root.TBL.BA28_SRB : {})[bm[1]] : null;
  }
  function ctrlList(mid, it) {
    var td = C.taperData(it.fam, it.d, it.k30 ? 30 : 12, (mid === "adapter" || mid === "withdrawal") ? "sleeve" : "shaft", it.p.clearance === "C2" ? "N" : it.p.clearance);
    var L = [];
    if (td && !it.p.sealed) L.push(CT_RED);
    if (td) L.push(CT_AX);
    if (baOf(mid, it)) L.push(CT_ANG);
    return L;
  }
  function hollowLab(r) { return String(r[0]).replace(".", ",") + " … " + String(r[1]).replace(".", ","); }
  function tempOf(opt) { var v = parseFloat(String(opt.tamb).replace(",", ".")); return isFinite(v) ? v : 20; }
  function numOf(v) { var x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(x) ? x : null; }

  // HR 1 s. 1536, tablo 29 ve 30: Schaeffler (INA/FAG) orijinal set vidaları için sıkma momentleri
  var GRUB = [
    ["M5", "2,5", "3/32", "N10-32", 3.6, 2.4],
    ["M6x0,75", "3", "1/8", "1/4-28", 6, 3.9],
    ["M8x1", "4", "5/32", "5/16-24", 14, 8.3],
    ["M10x1,25", "5", "3/16", "3/8-24", 26, 16],
    ["M12x1,5 / M12x1,25", "6", "1/4", "1/2-20", 42, null]
  ];
  // HR 1 ürün tabloları: saplamalı makaralar, somun sıkma momenti MA (Nm) ve diş
  // KR, KRE, KRV (s. 1455, 1457), NUKR, NUKRE, PWKR, PWKRE (s. 1459): D'ye göre
  var STUD_D = { 16: ["M6", 3], 19: ["M8", 8], 22: ["M10x1", 15], 26: ["M10x1", 15], 30: ["M12x1,5", 22], 32: ["M12x1,5", 22],
    35: ["M16x1,5", 58], 40: ["M18x1,5", 87], 47: ["M20x1,5", 120], 52: ["M20x1,5", 120], 62: ["M24x1,5", 220], 72: ["M24x1,5", 220],
    80: ["M30x1,5", 450], 90: ["M30x1,5", 450] };
  // KR52..-2RS çift sıralı (HR 1 s. 1477)
  var STUD_52 = { 1: ["M12x1,5", 45], 2: ["M16x1,5", 70], 3: ["M18x1,5", 115], 4: ["M20x1,5", 160], 5: ["M24x1,5", 290], 6: ["M24x1,5", 290], 7: ["M30x1,5", 600] };
  function studTorque(code) {
    var c = String(code).toUpperCase(), m;
    if (/-X\b|-X-/.test(c)) return null;
    if ((m = /^KR520([1-7])-2RS/.exec(c))) return { g: STUD_52[m[1]][0], ma: STUD_52[m[1]][1], page: "1477" };
    if ((m = /^(?:KRE|KRV|KR|NUKRE|NUKR|PWKRE|PWKR)(\d{2})(?![0-9])/.exec(c)) && STUD_D[m[1]]) {
      var r = STUD_D[m[1]];
      return { g: r[0], ma: r[1], page: /^(NUKR|PWKR)/.test(c) ? "1459" : "1455, 1457" };
    }
    return null;
  }
  var SRC_HEAT = "Schaeffler MH 1, s. 78-81 (Isıl montaj)";
  var SRC_MECH = "Schaeffler MH 1, s. 71-77 (Mekanik montaj)";

  function steps(mid, it, opt) {
    var d = it.d, D = it.D, B = it.B, fam = it.fam, tamb = tempOf(opt);
    var out = { steps: [], values: [], warn: [], tools: [], sources: [] };
    var limit = C.limitFor(it);
    var S = function (t, d, st, ctl) { out.steps.push({ t: t, d: d, st: st || {}, ctl: ctl || null }); };
    var V = function (k, v, u, note) { out.values.push({ k: k, v: v, u: u || "", note: note || "" }); };
    var src = function (x) { if (out.sources.indexOf(x) < 0) out.sources.push(x); };
    var limitNote = it.p.sealed ? _t("contalı / kapaklı veya gresli rulman") : it.p.plasticCage ? _t("cam elyaf takviyeli poliamid kafes") : _t("açık rulman");

    if (mid === "heat" || mid === "press") {
      var bt = C.bearingTol(it), fit = opt.fit, h = C.heatCalc(d, fit, tamb, limit, bt.bore);
      var sd = C.shaftDev(fit, d);
      V(_t("Mil ölçüsü"), "Ø" + f(d) + " " + fit + (sd.missing ? _t(" (Schaeffler tablosunda yok)") : " (" + sg(sd.hi) + " / " + sg(sd.lo) + " µm)"));
      V(_t("Rulman deliği (") + bt.cls + ")", sg(h.fit.bore[1]) + " / " + sg(h.fit.bore[0]), "µm"); src(bt.src);
      V(_t("Geçme (iç bilezik)"), f(h.fit.min, h.fit.min % 1 ? 1 : 0) + " … " + f(h.fit.max, h.fit.max % 1 ? 1 : 0), "µm", h.fit.max <= 0 ? _t("boşluklu geçme") : h.fit.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
      if (sd.missing) out.warn.push(_t("Seçilen mil toleransı (") + fit + _t(") bu çap için Schaeffler tablolarında yok; başka bir sınıf seçin."));
      out.calc = { heat: h };
    }

    if (mid === "heat") {
      var hc = out.calc.heat;
      src(SRC_HEAT);
      if (hc.loose) {
        V(_t("Isıtma"), _t("gerekmez"), "", _t("boşluklu geçme"));
      } else {
        V(_t("Sıkılık için sıcaklık farkı"), f(hc.dTfit), "K", _t("en büyük sıkılık / (11·10⁻⁶ · d)"));
        V(_t("Emniyet payı"), "+" + f(hc.margin), "K");
        V(_t("Isıtma sıcaklığı"), f(hc.temp), "°C", _t("mil ") + f(tamb) + " °C + " + f(hc.dT) + " K");
      }
      V(_t("Üst sınır"), f(limit), "°C", limitNote);
      if (!hc.loose && hc.over) {
        var tFit = tamb + hc.dTfit;
        if (tFit <= limit) out.warn.push(_t("Sıkılık için gereken sıcaklık ") + f(tFit) + _t(" °C ve ") + f(limit) + _t(" °C sınırının altında; ancak 30 K emniyet payıyla hesaplanan ") + f(hc.temp) + _t(" °C sınırı aşıyor. Rulmanı ") + f(limit) + _t(" °C'nin üstüne ısıtmayın."));
        else out.warn.push(_t("Sıkılık için gereken sıcaklık bile (") + f(tFit) + _t(" °C) bu rulman için izin verilen ") + f(limit) + _t(" °C'yi aşıyor. Isıtarak montaj bu koşullarda uygun değil; geçmeyi ve yöntemi gözden geçirin."));
      }
      if (it.p.sealed || it.p.plasticCage) out.warn.push(_t("Poliamid kafesli, contalı / kapaklı veya gresli rulmanlar en fazla +80 °C'ye ısıtılabilir ve yağ banyosunda ısıtılmaz."));
      if (tamb !== 20) out.warn.push(_t("Schaeffler diyagramı +20 °C ortam sıcaklığı için verilmiştir; burada sıcaklık farkı girilen mil sıcaklığına (") + f(tamb) + _t(" °C) eklenmiştir."));
      out.tools = [_t("Endüktif ısıtıcı (sıcaklık kontrollü, otomatik demanyetizasyonlu)"), _t("Sıcaklık ölçer"), _t("Koruyucu eldiven"), _t("Mikrometre")];
      var sep = C.FAMILY[fam].separable && fam !== "thrust";
      var T1 = hc.loose ? tamb : Math.min(hc.temp, limit);
      if (!hc.loose && tamb + hc.dTfit > limit) {
        S(_t("Isıtarak montaj uygun değil"), _t("Seçilen geçmede sıkılığı gidermek için en az ") + f(tamb + hc.dTfit) + _t(" °C gerekir; bu rulman en fazla ") + f(limit) + _t(" °C'ye ısıtılabilir. ") + f(limit) + _t(" °C'ye ısıtılan rulman mile tam oturmadan sıkışır. Rulmanı bu yöntemle takmayın: mil toleransını kontrol edin") + (d <= 80 ? _t(" veya presle montaj yöntemini kullanın.") : "."), { bx: 300, shaftEnd: 520, tools: [], hl: ["shaft"] });
        return out;
      }
      S(_t("Mili ve rulmanı kontrol edin"), _t("Mil oturma çapını ölçün: Ø") + f(d) + " " + fit + _t(". Rulman ve oturma yüzeyleri temiz olmalı."), { bx: 300, shaftEnd: 520, tools: ["micrometer"], hl: ["shaft"] });
      S(sep ? _t("İç bileziği ısıtıcıya yerleştirin") : _t("Rulmanı ısıtıcıya yerleştirin"), (sep ? _t("Ayrılabilir rulmanda iç bilezik ayrı ısıtılır. ") : "") + _t("Rulmanı endüktif ısıtıcıya yerleştirin ve sıcaklık ölçeri iç bileziğe bağlayın."), { bx: 300, shaftEnd: 520, heater: 1, temp: tamb, hl: ["ir"], tools: ["heater"] });
      S(_t("Hedef sıcaklığa ısıtın"), hc.loose ? _t("Boşluklu geçmede ısıtma gerekmez.") : _t("Hedef: ") + f(T1) + _t(" °C. Sıcaklığı sürekli izleyin; ") + f(limit) + _t(" °C aşılmamalı. Isıtma sonunda rulman ısıtıcıda otomatik olarak demanyetize edilir. Kaydırıcıyla sıcaklığı değiştirip genişlemeyi izleyin."), { bx: 300, shaftEnd: 520, heater: 1, temp: T1, hl: ["ir"], tools: ["heater"] }, hc.loose ? null : "temp");
      S(_t("Rulmanı mile itin"), _t("Koruyucu eldivenle, tek hareketle, hızlıca ve eğmeden dayama yüzeyine kadar itin."), { bx: 0, shaftEnd: 700, temp: T1, hl: ["ir"], tools: ["gloves"] });
      S(_t("Soğuyana kadar dayamaya bastırın"), _t("Rulmanı hemen dayama yüzeyine karşı sabitleyin ve soğuyana kadar baskı altında tutun."), { bx: 0, shaftEnd: 700, temp: (T1 + tamb) / 2, tools: ["sleeveTool", "forceL"], hl: ["ir"] });
      S(_t("Sabitleyin ve kontrol edin"), _t("Mil sıcaklığına inince eksenel sabitlemeyi (somun, segman) tamamlayın. ") + (sep ? _t("Dış bileziği muhafazaya ayrıca takın. ") : "") + _t("Rulman elle takılmadan dönmeli."), { bx: 0, shaftEnd: 700, temp: tamb, tools: ["nutR"], hl: [] });
    }

    if (mid === "press") {
      src(SRC_MECH);
      if (d > 80) out.warn.push(_t("Schaeffler MH 1: silindirik oturmada presle montaj yaklaşık 80 mm delik çapına kadar uygulanır. Bu rulmanı ısıtarak takın."));
      var ring = opt.ring;
      if (ring !== "iç bilezik" && !C.FAMILY[fam].separable) out.warn.push(_t("Ayrılmayan rulmanlarda montaj kuvveti her zaman sıkı geçmeli bileziğe uygulanmalıdır. Kuvvet yuvarlanma elemanlarından geçerse yuvarlanma yolları zarar görür."));
      out.tools = [_t("Montaj kovanı / montaj halkası"), _t("Mekanik veya hidrolik pres")];
      S(_t("Mili kontrol edin"), _t("Oturma çapını ölçün (Ø") + f(d) + " " + opt.fit + _t("). Yüzeyler temiz ve hasarsız olmalı."), { bx: 230, tools: ["micrometer"], hl: ["shaft"] });
      S(_t("Rulmanı mile dik yerleştirin"), _t("Rulmanı mile dik olarak ağzına yerleştirin."), { bx: 160, tools: [], hl: ["shaft"] });
      S(_t("Montaj kovanını yerleştirin"), _t("Kovan yalnızca ") + (ring === "iç bilezik" ? _t("iç bileziğe") : ring === "dış bilezik" ? _t("dış bileziğe") : _t("iki bileziğe birden")) + _t(" temas eder. Mile geçen rulmanda kuvvet sıkı geçmeli bileziğe, yani iç bileziğe verilmelidir."), { bx: 160, tools: ["sleeveTool"], ring: ring, hl: ring === "iç bilezik" ? ["ir"] : ring === "dış bilezik" ? ["or"] : ["ir", "or"] });
      S(_t("Presle sürün"), _t("Mekanik veya hidrolik presle rulmanı dayama yüzeyine kadar sürün. Rulmana doğrudan vurmayın. Kaydırıcıyla presleme yolunu izleyin."), { bx: 0, tools: ["sleeveTool", "forceL"], ring: ring, hl: ["ir"] }, "stroke");
      S(_t("Oturmayı kontrol edin"), _t("Bilezik alnı dayama yüzeyine tam oturmalı; rulman elle takılmadan dönmeli."), { bx: 0, tools: ["feelerSide"], hl: ["ir"] });
    }

    if (mid === "housing") {
      var ht = C.bearingTol(it), hf = C.outerFit(opt.hfit, D, ht.od);
      src(SRC_MECH);
      V(_t("Muhafaza deliği"), "Ø" + f(D) + " " + opt.hfit + (hf.missing ? _t(" (Schaeffler tablosunda yok)") : " (" + sg(hf.hous.hi) + " / " + sg(hf.hous.lo) + " µm)"));
      V(_t("Rulman dış çapı (") + ht.cls + ")", sg(hf.od[1]) + " / " + sg(hf.od[0]), "µm"); src(ht.src);
      V(_t("Geçme (dış bilezik)"), f(hf.min, hf.min % 1 ? 1 : 0) + " … " + f(hf.max, hf.max % 1 ? 1 : 0), "µm", hf.max <= 0 ? _t("boşluklu") : hf.min < 0 ? _t("geçiş") : _t("sıkı"));
      if (hf.missing) out.warn.push(_t("Seçilen muhafaza toleransı (") + opt.hfit + _t(") bu çap için Schaeffler tablolarında yok."));
      if (hf.max > 0) out.warn.push(_t("Schaeffler MH 1: dış bileziğin muhafazaya preslenmesi oturma yüzeylerine zarar verecekse muhafaza ısıtılmalıdır."));
      out.tools = [_t("Montaj kovanı (dış bileziğe basan)"), _t("Pres veya muhafaza ısıtma")];
      S(_t("Muhafaza deliğini kontrol edin"), _t("Delik Ø") + f(D) + " " + opt.hfit + _t(" ölçüsünü kontrol edin; oturma yüzeyini temizleyin."), { housing: 1, orx: 260, bx: 0, hl: ["housing"], only: "or" });
      S(_t("Dış bileziği hizalayın"), _t("Dış bileziği deliğe dik yerleştirin; eğik girişte bilezik ve delik zarar görür."), { housing: 1, orx: 140, only: "or", tools: [], hl: ["or"] });
      S(_t("Dış bilezikten presleyin"), _t("Kuvveti yalnızca dış bileziğe veren kovanla presleyin. ") + (C.FAMILY[fam].separable ? _t("Ayrılabilir rulmanda iç bilezik ve yuvarlanma elemanları daha sonra takılır.") : _t("Rulman önce mile takıldıysa kuvvet yine sıkı geçmeli bileziğe verilir.")), { housing: 1, orx: 0, only: "or", tools: ["sleeveToolO", "forceL"], hl: ["or"] }, "stroke");
      S(_t("Birleştirin ve döndürün"), (C.FAMILY[fam].separable ? _t("İç bileziği ve makara grubunu makaraları çizmeden yerleştirin. ") : "") + _t("Mil takıldıktan sonra rulman elle serbest dönmeli."), { housing: 1, orx: 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "adapter" || mid === "withdrawal" || mid === "taper" || mid === "oilinj") {
      var taper = it.k30 ? 30 : 12;
      var seat = (mid === "adapter" || mid === "withdrawal") ? "sleeve" : "shaft";
      var td = C.taperData(fam, d, taper, seat, opt.clr);
      var bm = mid === "adapter" ? /^(\d{4,5})/.exec(it.code) : null;
      var ba = baOf(mid, it);
      var cl = ctrlList(mid, it), ct = cl.indexOf(opt.ctrl) >= 0 ? opt.ctrl : cl[0];
      if (!td) ct = ba ? CT_ANG : null;
      var seatSt = mid === "adapter" ? "adapter" : mid === "withdrawal" ? "withdrawal" : "taper";
      out.calc = { taper: td, taperRatio: taper, shaftGap: 0 };
      V(_t("Koni"), "1:" + taper);
      if (ct) V(_t("Kontrol yöntemi"), _t(ct));
      var big = d > 160;
      var m0 = numOf(opt.smeas0);
      if (td) {
        src(td.source);
        V(_t("Tablo satırı"), _t("d ") + f(td.row[0]) + "–" + f(td.row[1]) + " mm", "", td.source);
        if (ct !== CT_ANG && !it.p.sealed) V(_t("Montaj öncesi radyal boşluk (") + opt.clr + ")", f(td.c0[0] * 1000) + " … " + f(td.c0[1] * 1000), "µm");
        if (ct === CT_RED) V(_t("Radyal boşluk azalması"), f(td.red[0] * 1000) + " … " + f(td.red[1] * 1000), "µm");
        if (ct === CT_AX) V(_t("Eksenel sürme yolu"), f(td.sMin, 2) + " … " + f(td.sMax, 2), "mm", seat === "sleeve" ? _t("manşon üzerinde") : _t("konik mil üzerinde"));
        if (!it.p.sealed) V(_t("Montaj sonrası en küçük boşluk"), f(td.resMin * 1000), "µm");
        if (m0 != null && ct !== CT_ANG) {
          var mid0 = (td.c0[0] + td.c0[1]) / 2 * 1000, useMin = m0 <= mid0;
          V(_t("Ölçülen boşluğa göre"), useMin ? _t("küçük değer") : _t("büyük değer"), "", ct === CT_RED ? _t("azalma ") + f((useMin ? td.red[0] : td.red[1]) * 1000) + " µm" : _t("yol ") + f(useMin ? td.sMin : td.sMax, 2) + " mm");
          if (m0 < td.c0[0] * 1000 || m0 > td.c0[1] * 1000) out.warn.push(_t("Ölçülen boşluk (") + f(m0) + " µm) " + opt.clr + _t(" grubunun aralığı dışında; boşluk grubunu ve ölçümü kontrol edin."));
          if (m0 - (useMin ? td.red[0] : td.red[1]) * 1000 < td.resMin * 1000) out.warn.push(_t("Bu ölçümle azalma uygulanırsa kalan boşluk tablo değerinin (") + f(td.resMin * 1000) + _t(" µm) altına iner; kalan boşluk sınırı esas alınmalıdır."));
        }
        if (it.p.sealed) out.warn.push(_t("Contalı rulmanlarda radyal boşluk ölçülmez; eksenel sürme yolu esas alınır (MH 1 s. 74)."));
        out.warn.push(_t("Değerler yalnız dolu çelik miller ve delik çapı mil çapının yarısını aşmayan delikli miller için geçerlidir. Başka malzemeler ve ince cidarlı delikli miller için Schaeffler'e danışın."));
      } else {
        var why = fam === "sabb" ? _t("Konik delikli oynak bilyalı rulmanlar için Schaeffler yayınlarında boşluk azalması / sürme yolu tablosu yok. MH 1 s. 76: çift kancalı anahtarlarla iki kademeli yöntem önerilir (önce belirli momentle sıkma, sonra anahtarda işaretli açı kadar döndürme; boşluk %60-70 azalır). HR 1 bu rulmanların montajı için BA 28 yayınına yönlendirir.")
          : fam === "barrel" ? _t("Fıçı makaralı rulmanlar için Schaeffler yayınlarında boşluk azalması / sürme yolu tablosu yok; değerler için FAG Mounting Manager veya Schaeffler'e başvurun.")
          : _t("Bu çap / koni için Schaeffler tablosunda değer yok; FAG Mounting Manager veya Schaeffler'e başvurun.");
        if (!ba) {
          V(_t("Montaj değerleri"), _t("Schaeffler tablosunda yok"), "", "Mounting Manager");
          out.warn.push(why);
        }
        if (!ba) src(fam === "sabb" ? _t("Schaeffler MH 1, s. 76; HR 1 (BA 28)") : _t("Schaeffler MH 1, s. 74"));
      }
      if (ba && ct === CT_ANG) {
        src(_t("Schaeffler BA 28, s. ") + (fam === "srb" ? "13" : (+bm[1].slice(-2) <= 8 ? "11" : "12")));
        V(_t("Çift kancalı anahtar"), "LOCKNUT-DOUBLEHOOK-" + ba[1], "", _t("tork anahtarı LOCKNUT-DOUBLEHOOK.") + ba[2] + _t(", somun ") + ba[0]);
        V(_t("1. kademe: sıkma momenti"), f(ba[3]), "Nm", _t("başlangıç konumu"));
        V(_t("2. kademe: dönme açısı"), ba[4] != null ? f(ba[4]) : _t("verilmemiş"), ba[4] != null ? "°" : "", ba[4] != null ? _t("boşluk %60-70 azalır") : _t("BA 28 bu rulman için yalnız sıkma momenti veriyor"));
      }
      if (mid === "adapter") {
        var d1 = C.sleeveBore(d);
        if (d1) {
          var sdv = C.shaftDev(opt.stol || "h9", d1);
          var mv = numOf(opt.smeas);
          if (mv != null && Math.abs(mv - d1) > 1) { out.warn.push(_t("Girilen mil çapı (") + f(mv, 3) + _t(" mm) manşon deliği Ø") + f(d1) + _t(" mm ile uyuşmuyor; hesapta tolerans ortası kullanıldı. Rulman deliği (d = ") + f(d) + _t(" mm) değil, manşonun oturduğu mil ölçülmelidir.")); mv = null; }
          var meas = mv != null && mv > 0 ? mv : d1 + (sdv.hi + sdv.lo) / 2000;
          var gap = Math.max(0, Math.round((d1 - meas) * 1000));
          out.calc.shaftGap = gap;
          V(_t("Manşon deliği d1"), "Ø" + f(d1), "mm", _t("Schaeffler H serisi manşon"));
          V(_t("Mil"), "Ø" + f(d1) + " " + (opt.stol || "h9") + (sdv.missing ? _t(" (tabloda yok)") : " (" + sg(sdv.hi) + " / " + sg(sdv.lo) + " µm)"), "", _t("hesapta kullanılan çap ") + f(meas, 3) + " mm");
          V(_t("Mil ile manşon arası boşluk"), f(gap), "µm", _t("manşon mili kavrayana kadar ≈ ") + f(12 * gap / 1000, 2) + _t(" mm ek yol (koni 1:12)"));
          if (mv != null && mv > 0 && (meas - d1) * 1000 < sdv.lo - 0.5) out.warn.push(_t("Ölçülen mil çapı seçilen ") + (opt.stol || "h9") + _t(" toleransının altında."));
          if (mv != null && mv > 0 && (meas - d1) * 1000 > sdv.hi + 0.5) out.warn.push(_t("Ölçülen mil çapı seçilen toleransın üstünde; manşon mile geçmeyebilir."));
        } else {
          V(_t("Manşon deliği d1"), _t("listede yok"), "", _t("manşon ürün sayfasına bakın"));
        }
      }
      var nut = big || mid !== "adapter" ? _t("hidrolik somun") : C.nutName(d) + _t(" kilit somunu");
      out.tools = [_t("Sentil (yaprak) takımı"), _t("Komparatör (eksenel yol için)"), big || mid !== "adapter" ? _t("Hidrolik somun ve pompa") : (ba && ct === CT_ANG ? "LOCKNUT-DOUBLEHOOK-" + ba[1] + _t(" çift kancalı anahtar, ") + ba[2] + _t(" tork anahtarı, montaj kolu, tutma kaması") : _t("Kilit somunu anahtarı"))];
      if (mid === "oilinj") out.tools.push(_t("Yağ enjektörü / pompa"));
      var hasT = !!td;
      if (ct !== CT_ANG && !it.p.sealed) S(_t("Montaj öncesi boşluğu ölçün"), (hasT ? _t("Sentille her iki makara sırası üzerinden ölçün. Bilezikleri birbirine göre ortalayın ve makaraların doğru dizilmesi için rulmanı birkaç tur döndürün. Beklenen (") + opt.clr + "): " + f(td.c0[0] * 1000) + "–" + f(td.c0[1] * 1000) + _t(" µm. Değeri kaydedin.") : _t("Montaj öncesi radyal boşluğu ölçüp kaydedin.")), { seat: seatSt, bx: 200, drive: 0, tools: fam === "sabb" ? [] : ["feeler"], hl: ["or"] });
      S(_t("Yüzeyleri temizleyin"), _t("Rulman deliğini ve ") + (mid === "adapter" ? _t("germe manşonunu ve mili") : mid === "withdrawal" ? _t("çekme manşonunu ve mili") : _t("konik mil oturmasını")) + _t(" temizleyin. Oturma yüzeylerinde montaj macunu veya yağlayıcı kullanılmaz (MON 80; MH 1 s. 73).") + (ba && ct === CT_ANG ? _t(" Yalnız manşonun dişine ince bir kat montaj macunu sürün; somun manşona soğuk kaynamasın (BA 28 s. 9-10).") : ""), { seat: seatSt, bx: 120, drive: 0, tools: [], hl: [mid === "taper" || mid === "oilinj" ? "shaft" : "sleeve"] });
      if (mid === "withdrawal") {
        S(_t("Rulmanı dayamaya, manşonu deliğe yerleştirin"), _t("Rulmanı mil omzuna veya ara halkaya dayayın, çekme manşonunu rulman deliğine itin. Hidrolik somunu takın ve manşon ile rulman arasında boşluksuz temas sağlayın."), { seat: seatSt, bx: 0, drive: 0, sleeveX: 0, tools: ["hydnut", "pump", "dial"], hl: ["sleeve"] });
      } else {
        S(_t("Boşluksuz temasa getirin"), (mid === "adapter" ? _t("Manşonu mile geçirin, rulmanı manşona takın. ") : "") + _t("Rulmanı koniye, iç bilezik boşluksuz temas edene kadar itin. ") + (mid === "adapter" && out.calc.shaftGap ? _t("Mil ile manşon arasındaki boşluk kapanana kadar ek yol gerekir. ") : "") + _t("Somunu veya hidrolik somunu takın; büyük rulmanlarda hidrolik somun önerilir."), { seat: seatSt, bx: 0, drive: 0, zero: 1, tools: big || mid !== "adapter" ? ["hydnut", "pump", "dial"] : ["nut", "dial"], hl: ["ir"] });
      }
      if (mid === "oilinj") S(_t("Yağ basıncı verin"), _t("Yağ basınç yönteminde yağ, oturma yüzeyleri arasına basılır; bu, sürme için gereken kuvveti azaltır."), { seat: seatSt, bx: 0, drive: 0.05, oil: 1, tools: ["oil", "hydnut", "pump", "dial"], hl: ["shaft"] });
      var tlS = big || mid !== "adapter" ? ["hydnut", "pump", "dial"] : ["nut", "dial"], oilS = mid === "oilinj" ? 1 : 0;
      if (hasT && ct === CT_RED) {
        S(_t("Sentille ölçerek sürün"), _t("Rulmanı kademeli sürün ve her kademeden sonra radyal boşluğu sentille ölçün. Azalma ") + f(td.red[0] * 1000) + "–" + f(td.red[1] * 1000) + _t(" µm olunca durun. Ölçülen başlangıç boşluğu tablo alt değerine yakınsa küçük, üst değerine yakınsa büyük değeri kullanın (MON 80). Kaydırıcıyla sürme yolunu değiştirin."),
          { seat: seatSt, bx: 0, drive: 1, sleeveX: 0, oil: oilS, tools: big || mid !== "adapter" ? ["hydnut", "pump", "feeler"] : ["nut", "feeler"], hl: ["ir"] }, "drive");
        S(_t("Kalan boşluğu kontrol edin"), _t("Kalan radyal boşluk ") + f(td.resMin * 1000) + _t(" µm'den küçük olmamalıdır."), { seat: seatSt, bx: 0, drive: 1, tools: ["feeler"], hl: ["or"] });
      } else if (hasT && ct === CT_AX) {
        S(_t("Komparatörü sıfırlayın"), _t("Rulman boşluksuz temas konumundayken komparatörü iç bilezik veya somun alnına dayayıp sıfırlayın."), { seat: seatSt, bx: 0, drive: 0, zero: 1, tools: ["dial"], hl: ["ir"] });
        S(_t("Eksenel yolu sürün"), _t("Rulmanı ") + f(td.sMin, 2) + "–" + f(td.sMax, 2) + _t(" mm eksenel olarak sürün.") + (it.p.sealed ? _t(" Contalı rulmanlarda boşluk ölçülemediği için yalnız bu yöntem kullanılır (MH 1 s. 74).") : _t(" Ölçülen başlangıç boşluğu tablo alt değerine yakınsa küçük, üst değerine yakınsa büyük değeri kullanın (MON 80).")) + _t(" Kaydırıcıyla sürme yolunu değiştirin."),
          { seat: seatSt, bx: 0, drive: 1, sleeveX: 0, oil: oilS, tools: tlS, hl: ["ir"] }, "drive");
        if (!it.p.sealed) S(_t("Kalan boşluğu kontrol edin"), _t("Kalan radyal boşluk ") + f(td.resMin * 1000) + _t(" µm'den küçük olmamalıdır."), { seat: seatSt, bx: 0, drive: 1, tools: ["feeler"], hl: ["or"] });
      } else {
        S(ba ? _t("Somunu sıkın ve döndürün") : _t("Sürün"), ba ? (_t("BA 28 s. 15-17: mili sabitleyin, manşonu tutma kamasıyla tutun. Somunu çift kancalı anahtar takılı tork anahtarıyla ") + f(ba[3]) + _t(" Nm'de anahtar boşa çıkana kadar sıkın (sapı orta noktasından, yüzük ve orta parmak arasında tutun). ") + (ba[4] != null ? _t("Anahtarı montaj koluna takın; anahtardaki 0 işaretinden somun ve manşon alınlarına, ") + f(ba[4]) + _t("° işaretinden somuna su geçirmez kalemle çizgi çekin. Somunu, ") + f(ba[4]) + _t("° çizgisi manşondaki 0 çizgisinin karşısına gelene kadar döndürün; boşluk %60-70 azalır.") : _t("BA 28 bu rulman için dönme açısı vermiyor."))) : ((fam === "sabb" ? _t("Çift kancalı anahtar varsa (MH 1 s. 76): somunu önce anahtarın tork kolu ile belirtilen momente kadar hafifçe sıkın; bu başlangıç konumudur. Ardından somunu anahtarda bu rulman için işaretli açı kadar döndürün; boşluk önerilen %60-70 oranında azalır. ") : "") + _t("Boşluk azalması da sürme yolu da güvenilir şekilde belirlenemiyorsa (MH 1 s. 74): rulmanı mümkünse muhafaza dışında, ancak hâlâ kolayca dönecek ve dış bilezik elle kolayca oynatılabilecek kadar sürün.")), { seat: seatSt, bx: 0, drive: 1, tools: big || mid !== "adapter" ? ["hydnut", "pump", "dial"] : ["nut"], hl: ["ir"] });
      }
      S(_t("Sabitleyin"), (mid === "oilinj" ? _t("Yağ basıncını boşaltın. ") : "") + (big || mid !== "adapter" ? _t("Hidrolik somunu sökün, kilit somununu ve emniyet elemanını takın. ") : _t("Kilit somununu emniyet pulu ile sabitleyin.") + (ba ? _t(" Pulun dili bir kanala denk gelmiyorsa somunu asla geri gevşetmeyin, biraz daha sıkın (BA 28 s. 18). ") : " ")) + _t("Değerleri montaj kaydına yazın."), { seat: seatSt, bx: 0, drive: 1, washer: 1, tools: ["nut"], hl: ["nut"] });
    }

    if (mid === "adjust") {
      var tmin = numOf(opt.tmin), tmax = numOf(opt.tmax);
      var hasTarget = tmin != null && tmax != null && tmax >= tmin;
      out.calc = { adjust: { target: hasTarget ? [tmin / 1000, tmax / 1000] : null, start: 0.25 } };
      V(_t("Hedef eksenel boşluk"), hasTarget ? (f(tmin) + " … " + f(tmax)) : _t("girilmedi"), hasTarget ? "µm" : "", _t("uygulamaya göre tasarımcı belirler; eksi değer ön yük"));
      out.tools = [_t("Endüktif ısıtıcı (iç bilezikler)"), _t("Pres ve montaj kovanı (dış bilezikler)"), _t("Komparatör"), _t("Ayar somunu / ara halkası")];
      out.warn.push(_t("Konik makaralı ve eğik bilyalı rulmanlar tek yönde eksenel yük taşır; çift veya takım halinde, ters yönlü yataklanır. Eksenel boşluk / ön yük değeri yataklama tasarımına göre belirlenir; simülatör bir hedef önermez."));
      if (!hasTarget) out.warn.push(_t("Hedef eksenel boşluğu saha koşullarından girin; simülasyondaki durum göstergesi buna göre çalışır."));
      S(_t("Dış bilezikleri muhafazaya takın"), _t("Dış bilezikleri muhafaza dayamalarına kadar, kuvveti dış bileziğe vererek presleyin. ") + _t(opt.arr) + _t(" seçildi."), { pair: 1, arr: opt.arr, housing: 1, bx: 0, axial: 0.25, tools: ["sleeveToolO"], hl: ["or"] });
      S(_t("İç bilezikleri mile takın"), _t("İç bilezikleri ısıtarak mile takın. Açık rulmanlar en fazla +120 °C, contalı veya poliamid kafesli rulmanlar en fazla +80 °C'ye ısıtılır (MH 1 s. 78-81). Soğuyana kadar dayamaya bastırın."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.25, temp: 90, tools: [], hl: ["ir"] });
      S(_t("Komparatörü yerleştirin"), _t("Komparatörü mil alnına dayayın. Mili döndürürken iki yönde eksenel iterek mevcut boşluğu okuyun."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.25, tools: ["dial", "nut"], hl: ["shaft"] });
      S(_t("Ayarlayın"), _t("Mili döndürerek ayar somununu sıkın; komparatör hedef aralığı gösterene kadar devam edin. Kaydırıcıyla somun ilerlemesini değiştirin."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.04, tools: ["dial", "nut", "rotate"], hl: ["nut"] }, "axial");
      S(_t("Sabitleyin ve doğrulayın"), _t("Somunu emniyete alın ve boşluğu yeniden ölçün."), { pair: 1, arr: opt.arr, housing: 1, axial: 0.04, washer: 1, tools: ["nut"], hl: [] });
    }

    if (mid === "precision") {
      var TB = root.TBL, cU = String(it.code).toUpperCase();
      var pt = C.bearingTol(it), psh = TB.dev(TB.SP_E17, d);
      var hp = C.heatCalc(d, psh, tamb, limit, pt.bore);
      var floatB = opt.brg === "serbest yatak";
      var phd = TB.dev(floatB ? TB.SP_E22_FLOAT : TB.SP_E22_LOC, D);
      var pof = phd ? C.outerFit(phd, D, pt.od) : null;
      var pm = /^(HSS|HCS|HCM|HS|HC)(719|70|72)(\d\d)/.exec(cU);
      var e50 = pm ? TB.SP_E50[pm[3]] : null;
      if (e50 && e50[0] !== d) e50 = null;
      var si = pm ? { "719": 0, "70": 1, "72": 2 }[pm[2]] : -1;
      var pma = e50 ? e50[2][si] : null, pfa = e50 ? e50[1][si] : null;
      src(pt.src); src(_t("Schaeffler SP 1, s. 24 (tablo e17) ve s. 27 (tablo e22)")); src(_t("Schaeffler SP 1, s. 64-68 (montaj)")); src(SRC_HEAT);
      V(_t("Mil sapması"), "Ø" + f(d) + " " + sg(psh.hi) + " / " + sg(psh.lo), "µm", _t("SP 1 tablo e17"));
      V(_t("Rulman deliği (") + pt.cls + ")", sg(pt.bore.hi) + " / " + sg(pt.bore.lo), "µm");
      V(_t("Geçme (iç bilezik)"), f(hp.fit.min, hp.fit.min % 1 ? 1 : 0) + " … " + f(hp.fit.max, hp.fit.max % 1 ? 1 : 0), "µm", hp.fit.max <= 0 ? _t("boşluklu geçme") : hp.fit.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
      if (pof) {
        V(_t("Muhafaza sapması"), "Ø" + f(D) + " " + sg(phd.hi) + " / " + sg(phd.lo), "µm", _t(floatB ? "serbest yatak" : "sabit yatak") + _t(", SP 1 tablo e22"));
        V(_t("Rulman dış çapı (") + pt.cls + ")", sg(pt.od.hi) + " / " + sg(pt.od.lo), "µm");
        V(_t("Geçme (dış bilezik)"), f(pof.min, pof.min % 1 ? 1 : 0) + " … " + f(pof.max, pof.max % 1 ? 1 : 0), "µm", pof.max <= 0 ? _t("boşluklu") : pof.min < 0 ? _t("geçiş") : _t("sıkı"));
      }
      V(_t("İç bilezik ısıtma sıcaklığı"), hp.loose ? _t("gerekmez") : f(Math.min(hp.temp, limit)), hp.loose ? "" : "°C", hp.loose ? _t("boşluklu geçme") : _t("mil ") + f(tamb) + " °C + " + f(hp.dT) + " K");
      V(_t("Üst sınır"), f(limit), "°C", limit === 100 ? _t("tekstil laminat (T) kafes, SP 1 s. 64") : limit === 80 ? _t("contalı / gresli rulman, MH 1 s. 78-81") : _t("açık rulman"));
      if (e50) {
        V(_t("Somun dişi"), e50[3]);
        V(_t("Sıkma kuvveti"), fx(pfa), "kN", _t("SP 1 tablo e50, seri ") + pm[2]);
        V(_t("Somun sıkma momenti"), fx(pma), "Nm", _t("önce 3 katı, gevşet, sonra bu değer"));
      } else {
        V(_t("Somun sıkma momenti"), _t("SP 1'de verilmiyor"), "", _t("SP 1 tablo e50 yalnız B, HS, HC ve M serileri (719, 70, 72) için değer verir"));
      }
      V(_t("Kapak ön boşluğu"), d <= 100 ? f(0.01, 2) + " … " + f(0.02, 2) : f(0.015, 3) + " … " + f(0.03, 2), "mm", _t("kapak vidaları sıkılmadan önce, SP 1 s. 66"));
      if (!hp.loose && hp.over) {
        if (tamb + hp.dTfit > limit) out.warn.push(_t("Sıkılık için gereken sıcaklık bile (") + f(tamb + hp.dTfit) + _t(" °C) bu rulman için izin verilen ") + f(limit) + _t(" °C'yi aşıyor. Isıtarak montaj bu koşullarda uygun değil; geçmeyi ve yöntemi gözden geçirin."));
        else out.warn.push(_t("Sıkılık için gereken sıcaklık ") + f(tamb + hp.dTfit) + _t(" °C ve ") + f(limit) + _t(" °C sınırının altında; ancak 30 K emniyet payıyla hesaplanan ") + f(hp.temp) + _t(" °C sınırı aşıyor. Rulmanı ") + f(limit) + _t(" °C'nin üstüne ısıtmayın."));
      }
      out.calc = { heat: hp };
      out.tools = [_t("Endüktif ısıtıcı"), _t("Ayrı, temiz montaj odası"), _t("Arcanol MOUNTINGPASTE2"), _t("Hassas mil somunu, tork anahtarı"), _t("Komparatör")];
      out.warn.push(_t("Eşleştirilmiş takımlarda rulmanları karıştırmayın; dış bileziklerdeki işaret takım sırasını ve yük yönünü gösterir."));
      out.warn.push(_t("Rulmanları aşırı soğutmayın; yoğuşan nem rulmanda ve oturma yüzeylerinde korozyona yol açar (SP 1 s. 65)."));
      var pst = { pair: 1, arr: "O düzeni", housing: 0, axial: 0 };
      var P = function (o) { var r = {}; for (var k in pst) r[k] = pst[k]; for (var k2 in o) r[k2] = o[k2]; return r; };
      S(_t("Takımı ve işaretleri kontrol edin"), _t("Montajı ayrı ve temiz bir odada yapın. Takım numarasını, dış bilezik işaretlerini ve ambalajdaki çap sapmalarını kontrol edin; rulmanları ambalajından montaj anında çıkarın."), P({ tools: [], hl: ["or"] }));
      S(_t("Mil ve muhafazayı ölçün"), _t("Mil Ø") + f(d) + " " + sg(psh.hi) + " / " + sg(psh.lo) + " µm" + (pof ? _t(", muhafaza Ø") + f(D) + " " + sg(phd.hi) + " / " + sg(phd.lo) + " µm" : "") + _t(". Ölçüleri montaj kaydına yazın. Korozyon önleyiciyi oturma ve dayama yüzeylerinden silin; silindirik oturma yüzeylerine çok ince bir kat Arcanol MOUNTINGPASTE2 sürün."), P({ tools: ["micrometer"], hl: ["shaft"] }));
      S(_t("İç bilezikleri ısıtın"), hp.loose ? _t("Boşluklu geçmede ısıtma gerekmez.") : _t("İç bilezikleri ") + f(Math.min(hp.temp, limit)) + _t(" °C'ye ısıtın; ") + f(limit) + _t(" °C aşılmamalı. Kaydırıcıyla sıcaklığı değiştirip genişlemeyi izleyin."), P({ temp: hp.loose ? tamb : Math.min(hp.temp, limit), tools: ["heater"], hl: ["ir"] }), hp.loose ? null : "temp");
      S(_t("Mile takın"), _t("Rulmanları ve ara halkaları takım sırasıyla takın; soğuyana kadar dayamaya bastırın."), P({ temp: tamb + 20, tools: ["sleeveTool", "forceL"], hl: ["ir"] }));
      S(_t("Hassas somunu sıkın"), (e50 ? _t("Somunu önce ") + fx(Math.round(pma * 300) / 100) + _t(" Nm'ye (3 katı) sıkın, gevşetin, sonra ") + fx(pma) + _t(" Nm'ye sıkın (SP 1 s. 67-68). ") : _t("Somunu önce belirtilen momentin 3 katına sıkın, gevşetin, sonra nominal momente sıkın (SP 1 s. 67). Bu tip için SP 1 tablo e50'de moment yok; somun ve rulman üreticisinin değeri esas alınır. ")) + _t("Ardından tespit vidalarını somun üreticisinin değerine göre sıkın. Somun alnının eksenel salgısı en fazla 2 µm olmalıdır."), P({ temp: tamb, tools: ["nut", "rotate"], hl: ["nut"] }));
      S(_t("Kapağı ve salgıyı kontrol edin"), _t("Kapak vidaları sıkılmadan önce kapak ile muhafaza arasında ") + (d <= 100 ? f(0.01, 2) + "–" + f(0.02, 2) : f(0.015, 3) + "–" + f(0.03, 2)) + _t(" mm boşluk olmalıdır. Mil burnunda radyal ve eksenel salgıyı komparatörle ölçüp kaydedin; rulmanları yağlayın."), P({ temp: tamb, tools: ["dial"], hl: ["shaft"] }));
    }

    if (mid === "sptaper") {
      var TB2 = root.TBL, qt = C.bearingTol(it);
      var qhd = TB2.dev(TB2.SP_E23, D), qof = qhd ? C.outerFit(qhd, D, qt.od) : null;
      var hrow = TB2.SP_E52.filter(function (r) { return hollowLab(r) === opt.hollow; })[0] || TB2.SP_E52[0];
      var Fq = hrow[2], s0 = numOf(opt.s0), s1 = numOf(opt.s1);
      var dG = s0 != null && s1 != null ? s0 - s1 : null, Aq = dG != null ? Fq * dG / 1000 : null;
      src(qt.src); src(_t("Schaeffler SP 1, s. 28 (tablo e23)")); src(_t("Schaeffler SP 1, s. 69-72 (konik delikli silindirik makaralı rulmanlarda boşluk ayarı)"));
      V(_t("Koni"), "1:12");
      V(_t("Rulman deliği (") + qt.cls + ")", sg(qt.bore.hi) + " / " + sg(qt.bore.lo), "µm");
      if (qof) {
        V(_t("Muhafaza sapması"), "Ø" + f(D) + " " + sg(qhd.hi) + " / " + sg(qhd.lo), "µm", _t("SP 1 tablo e23"));
        V(_t("Rulman dış çapı (") + qt.cls + ")", sg(qt.od.hi) + " / " + sg(qt.od.lo), "µm");
        V(_t("Geçme (dış bilezik)"), f(qof.min) + " … " + f(qof.max), "µm", qof.max <= 0 ? _t("boşluklu") : qof.min < 0 ? _t("geçiş") : _t("sıkı"));
      }
      V(_t("Sürme faktörü F"), f(Fq), "", _t("dB/d' ") + _t(opt.hollow) + _t(", SP 1 tablo e52"));
      V(_t("Radyal boşluk değişimi ΔG"), dG != null ? f(dG) : _t("girilmedi"), dG != null ? "µm" : "", _t("ölçülen boşluk − hedef boşluk"));
      V(_t("Eksenel sürme yolu A"), Aq != null ? f(Aq, 3) : "F × ΔG", Aq != null ? "mm" : "", _t("koni 1:12, mastar yoksa"));
      out.calc = { taper: null, taperRatio: 12, shaftGap: 0 };
      if (dG == null) out.warn.push(_t("Hedef radyal boşluk veya ön yük yataklama tasarımına göre belirlenir; simülatör bir hedef önermez. Ölçülen ve hedef boşluğu girerseniz sürme yolu A hesaplanır."));
      if (dG != null && dG < 0) out.warn.push(_t("Hedef boşluk ölçülen boşluktan büyük; konik oturmada sürme boşluğu yalnız azaltır."));
      out.tools = [_t("İç çap ölçer"), _t("Zarf daire mastarı (ör. FAG MGA 31)"), _t("Mastar blokları"), _t("Hassas kilit somunu"), _t("Komparatör")];
      S(_t("Dış bileziği muhafazaya takın"), _t("Ayrılabilir dış bileziği muhafazaya kuvveti yalnız dış bileziğe vererek takın."), { housing: 1, orx: 0, only: "or", tools: ["sleeveToolO"], hl: ["or"] });
      S(_t("Yuvarlanma yolu çapını ölçün"), _t("Takılı dış bileziğin yuvarlanma yolu çapını iç çap ölçerle ölçün ve bu ölçüyü zarf daire mastarının iki ölçme yüzeyine aktarın. Mastarın kullanım kılavuzunu okuyun."), { housing: 1, orx: 0, only: "or", tools: ["micrometer"], hl: ["or"] });
      S(_t("İç bileziği koniye ön takın"), _t("İç bileziği makara ve kafes grubuyla birlikte konik mile ön takın; mastarı iç bilezik ve makaralar üzerine yerleştirin."), { seat: "taper", bx: 0, drive: 0, zero: 1, tools: ["dial"], hl: ["ir"] });
      S(_t("Eksenel sürün"), _t("Rulmanı, mastarın göstergesi gereken radyal boşluğu veya ön yükü gösterene kadar eksenel sürün (ayar doğruluğu ±1 µm). Mastar yoksa iç bileziğin eksenel sürme yolunu ölçün: A = F × ΔG") + (Aq != null ? " = " + f(Fq) + " × " + f(dG) + " µm = " + f(Aq, 3) + " mm." : "."), { seat: "taper", bx: 0, drive: 1, tools: ["nut", "dial"], hl: ["ir"] });
      S(_t("Omuz mesafesini ölçün"), _t("İç bilezik ile mil omzu arasındaki mesafeyi mastar bloklarıyla 90° aralıklı 4 noktada (büyük rulmanlarda en az 6 noktada) ölçün. İç bileziği söküp bir ayar halkasının genişliğini bu ölçüye taşlayın ve halkayı milin silindirik kısmına geçirin."), { seat: "taper", bx: 0, drive: 1, tools: ["feelerSide"], hl: ["shaft"] });
      S(_t("Yeniden takın ve sabitleyin"), _t("İç bileziği yeniden takıp somunla sabitleyin. Çizimde belirtilmişse komşu rulmanları takıp hassas kilit somunuyla sabitleyin."), { seat: "taper", bx: 0, drive: 1, tools: ["nut"], hl: ["nut"] });
    }

    if (mid === "thin") {
      var TB3 = root.TBL, ct = C.bearingTol(it), cr = TB3.csRow(d);
      var isC = /^CSC/.test(String(it.code).toUpperCase()), rot = opt.load !== "iç bilezikte noktasal yük";
      var o3 = isC ? 0 : 8;
      var csh = rot ? { hi: cr[3 + o3], lo: 0 } : { hi: cr[5 + o3], lo: cr[6 + o3] };
      var cho = rot ? { hi: cr[4 + o3], lo: 0 } : { hi: cr[7 + o3], lo: cr[8 + o3] };
      var ch = C.heatCalc(d, csh, tamb, limit, ct.bore), cof = C.outerFit(cho, D, ct.od);
      src(ct.src); src(_t("Schaeffler 575, s. 60-63 (tablo 4, PL1 montaj toleransları)")); src(_t("Schaeffler 575, s. 70 (montaj)"));
      V(_t("Yapı tipi"), isC ? _t("Bauform C (sabit bilyalı)") : _t("Bauform E (eğik bilyalı)"));
      V(_t("Mil sapması"), "Ø" + f(d, 2) + " " + sg(csh.hi) + " / " + sg(csh.lo), "µm", _t(opt.load) + _t(", 575 tablo 4"));
      V(_t("Rulman deliği (") + ct.cls + ")", sg(ct.bore.hi) + " / " + sg(ct.bore.lo), "µm");
      V(_t("Geçme (iç bilezik)"), f(ch.fit.min) + " … " + f(ch.fit.max), "µm", ch.fit.max <= 0 ? _t("boşluklu geçme") : ch.fit.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
      V(_t("Muhafaza sapması"), "Ø" + f(D, 2) + " " + sg(cho.hi) + " / " + sg(cho.lo), "µm", _t("575 tablo 4"));
      V(_t("Rulman dış çapı (") + ct.cls + ")", sg(ct.od.hi) + " / " + sg(ct.od.lo), "µm");
      V(_t("Geçme (dış bilezik)"), f(cof.min) + " … " + f(cof.max), "µm", cof.max <= 0 ? _t("boşluklu") : cof.min < 0 ? _t("geçiş") : _t("sıkı"));
      V(_t("Isıtma sıcaklığı"), ch.loose ? _t("gerekmez") : f(Math.min(ch.temp, limit)), ch.loose ? "" : "°C", ch.loose ? _t("iç bilezik boşluklu") : _t("mil ") + f(tamb) + " °C + " + f(ch.dT) + " K");
      V(_t("Üst sınır"), f(limit), "°C", _t("575 s. 70: ısıtma en fazla +80 °C"));
      if (!ch.loose && ch.over && tamb + ch.dTfit <= limit) out.warn.push(_t("Sıkılık için gereken sıcaklık ") + f(tamb + ch.dTfit) + _t(" °C ve ") + f(limit) + _t(" °C sınırının altında; ancak 30 K emniyet payıyla hesaplanan ") + f(ch.temp) + _t(" °C sınırı aşıyor. Rulmanı ") + f(limit) + _t(" °C'nin üstüne ısıtmayın."));
      if (!ch.loose && ch.over && tamb + ch.dTfit > limit) out.warn.push(_t("Sıkılık için gereken sıcaklık bile (") + f(tamb + ch.dTfit) + _t(" °C) bu rulman için izin verilen ") + f(limit) + _t(" °C'yi aşıyor. Isıtarak montaj bu koşullarda uygun değil; geçmeyi ve yöntemi gözden geçirin."));
      out.warn.push(_t("Montaj kuvvetini asla yuvarlanma elemanlarından geçirmeyin; bileziklere doğrudan vurmayın (575 s. 70)."));
      out.warn.push(_t("İnce kesitli rulmanları aşırı soğutmayın; yoğuşan nem korozyona yol açar. Halkaların yuvarlaklığı ancak takıldıktan sonra sağlanır (575 s. 55, 70)."));
      out.calc = { heat: ch };
      out.tools = [_t("Endüktif ısıtıcı, ısıtma dolabı veya yağ banyosu"), _t("Sıcaklık ölçer"), _t("Mikrometre / iç çap ölçer"), _t("Montaj kovanı")];
      S(_t("Mili ve muhafazayı kontrol edin"), _t("Montaj yerini tozsuz ve temiz tutun. Mil Ø") + f(d, 2) + " " + sg(csh.hi) + " / " + sg(csh.lo) + _t(" µm, muhafaza Ø") + f(D, 2) + " " + sg(cho.hi) + " / " + sg(cho.lo) + _t(" µm; ölçü, biçim ve konum doğruluğunu ve temizliği kontrol edin."), { bx: 300, shaftEnd: 520, tools: ["micrometer"], hl: ["shaft"] });
      S(_t("İşaretleri ve oturma yüzeylerini hazırlayın"), _t("Eşleştirilmiş ince kesitli rulmanlar çizgiyle işaretlidir; çizgiler birbirine hizalı olmalıdır. Bilezik oturma yüzeylerini hafifçe yağlayın veya katı yağlayıcıyla ovun."), { bx: 300, shaftEnd: 520, tools: [], hl: ["ir", "or"] });
      S(_t("Rulmanı ısıtın"), ch.loose ? _t("İç bilezik boşluklu geçmede; ısıtma gerekmez.") : _t("Hedef: ") + f(Math.min(ch.temp, limit)) + _t(" °C; en fazla +80 °C. Endüktif ısıtıcıda gres ve conta için katalog verilerine uyun. Kaydırıcıyla sıcaklığı değiştirip genişlemeyi izleyin."), { bx: 300, shaftEnd: 520, heater: 1, temp: ch.loose ? tamb : Math.min(ch.temp, limit), hl: ["ir"], tools: ["heater"] }, ch.loose ? null : "temp");
      S(_t("Mile takın"), _t("Rulmanı eğmeden dayamaya kadar itin ve soğuyana kadar dayamaya bastırın."), { bx: 0, shaftEnd: 700, temp: ch.loose ? tamb : Math.min(ch.temp, limit), tools: ["sleeveTool"], hl: ["ir"] });
      S(_t("Muhafazaya takın"), _t("Dış bileziği kuvveti yalnız dış bileziğe vererek muhafazaya geçirin.") + (cof.max > 0 ? _t(" Dış bilezikte sıkı geçme var; kuvvet yuvarlanma elemanlarından geçmemelidir.") : ""), { housing: 1, orx: 0, bx: 0, tools: ["sleeveToolO"], hl: ["or"] });
      S(_t("Yağlayın ve çalıştırın"), _t("Rulmanı yağlayın ve yataklamanın işlevini kontrol edin; rulman elle takılmadan dönmeli."), { bx: 0, shaftEnd: 700, temp: tamb, tools: ["rotate"], hl: [] });
    }

    if (mid === "thrust") {
      out.tools = [_t("Montaj kovanı"), _t("Komparatör")];
      var e51 = null, ak2 = axKind(it), TB5 = root.TBL, axr = null, zk = null;
      var fitRow = function (lab, fit, size, hole, note) {
        var dv = hole ? C.housingDev(fit, size) : C.shaftDev(fit, size);
        V(lab, "Ø" + f(size) + " " + fit + (dv.missing ? _t(" (Schaeffler tablosunda yok)") : " (" + sg(dv.hi) + " / " + sg(dv.lo) + " µm)"), "", note || "");
        return dv;
      };
      if (ak2 && ak2 !== "sp2344" && ak2 !== "acb" && ak2 !== "zkldf") {
        var sf, hf, pg;
        if (ak2 === "ball" || ak2 === "ball2") { sf = ak2 === "ball2" ? "k6" : "j6"; hf = opt.acc === "yüksek" ? "H6" : "E8"; pg = "1059"; }
        else if (ak2 === "cyl") { sf = "h8"; hf = "H9"; pg = "1094"; }
        else if (ak2 === "cylcage") { sf = "h8"; hf = null; pg = "1094"; }
        else if (ak2 === "needle") { sf = "h8"; hf = null; pg = "1118"; }
        else { sf = opt.sload === "çevresel yük" ? (d > 200 ? "k6" : "j6") : "j6"; hf = { "eksenel yük, normal": "E8", "eksenel yük, yüksek": "G7", "bileşik yük, noktasal": "H7", "bileşik yük, çevresel": "K7" }[opt.hload] || "E8"; pg = "1139"; }
        src(_t("Schaeffler HR 1, s. ") + pg + _t(" (mil ve muhafaza toleransları)"));
        var washers = ak2 !== "cylcage" && ak2 !== "needle";
        var sdv = fitRow(_t("Mil toleransı"), sf, d, false, washers ? _t("mil bileziği") : _t("mil merkezli kafes"));
        if (washers) {
          src(_t("Schaeffler HR 1, s. 135 (tablo e25, e26)"));
          var wb = TB5.dev(TB5.AX_BORE, d), wo = TB5.dev(TB5.AX_OD, D);
          if (wb) {
            V(_t("Mil bileziği deliği"), sg(wb.hi) + " / " + sg(wb.lo), "µm", _t("tolerans sınıfı Normal"));
            if (!sdv.missing) { var xf = C.innerFit(sf, d, wb); V(_t("Geçme (mil bileziği)"), f(xf.min) + " … " + f(xf.max), "µm", xf.max <= 0 ? _t("boşluklu geçme") : xf.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme")); }
          }
          if (hf && D) {
            var hdv2 = fitRow(_t("Muhafaza toleransı"), hf, D, true, _t("gövde bileziği"));
            if (wo) {
              V(_t("Gövde bileziği dış çapı"), sg(wo.hi) + " / " + sg(wo.lo), "µm", _t("tolerans sınıfı Normal"));
              if (!hdv2.missing) { var yf = C.outerFit(hf, D, wo); V(_t("Geçme (gövde bileziği)"), f(yf.min) + " … " + f(yf.max), "µm", yf.max <= 0 ? _t("boşluklu") : yf.min < 0 ? _t("geçiş") : _t("sıkı")); }
            }
          }
          if (ak2 !== "sph" || /eksenel/.test(opt.hload || "")) out.warn.push(_t("HR 1 s. 145: yalnız eksenel yük taşıyan eksenel rulmanlar radyal yönde kılavuzlanmamalıdır; duran bilezik gevşek oturur."));
        } else if (D) {
          src(_t("Schaeffler HR 1, s. ") + pg);
          out.warn.push(_t("Kafes grubu bileziksiz çalışıyorsa mil ve muhafazadaki yuvarlanma yolları rulman bileziği sertliğinde ve kalitesinde olmalıdır (HR 1 s. 1117-1118)."));
        }
      }
      if (ak2 === "acb") {
        axr = TB5.AXACB[String(it.code).toUpperCase()];
        src(_t("Schaeffler HR 1, s. ") + axr[9] + "-" + axr[10] + _t(" (ürün tablosu)"));
        V(_t("Rulman deliği"), sg(axr[1]) + " / " + sg(axr[2]), "µm");
        V(_t("Rulman dış çapı"), sg(axr[3]) + " / " + sg(axr[4]), "µm");
        V(_t("Önerilen INA hassas somun"), (axr[5] !== "–" ? axr[5] + _t(" (radyal sıkma)") : "") + (axr[5] !== "–" && axr[6] !== "–" ? ", " : "") + (axr[6] !== "–" ? axr[6] + _t(" (eksenel sıkma)") : ""));
        V(_t("Somun sıkma momenti MA"), fx(axr[7]), "Nm", _t("yalnız INA hassas somunlarla geçerli"));
        V(_t("Gerekli somun kuvveti"), f(axr[8]), "N", _t("başka somun kullanılırsa bu kuvvet sağlanmalı"));
        out.tools = [_t("INA hassas somun"), _t("Tork anahtarı"), _t("Komparatör")];
      }
      if (ak2 === "zkldf") {
        zk = TB5.ZKLDF[d];
        src(_t("Schaeffler HR 1, s. 1395 (ürün tablosu)"));
        V(_t("Vida sıkma momenti MA"), fx(zk[0]), "Nm", _t("DIN EN ISO 4762, kalite 10.9"));
        V(_t("Bağlantı deliği sayısı"), zk[1] + _t(" iç bilezik, ") + zk[2] + _t(" dış bilezik"));
        out.tools = [_t("Tork anahtarı"), _t("DIN EN ISO 4762 vidalar, 10.9")];
      }
      if (C.spKind && C.spKind(it) === "sp2344") {
        var TB4 = root.TBL, wt = C.bearingTol(it), wsh = TB4.dev(TB4.SP_E21, d), whd = TB4.dev(TB4.SP_E23, D);
        var wm = /^2344(\d\d)/.exec(String(it.code)); e51 = wm ? TB4.SP_E51[wm[1]] : null;
        if (e51 && e51[0] !== d) e51 = null;
        src(wt.src); src(_t("Schaeffler SP 1, s. 26 (tablo e21) ve s. 28 (tablo e23)"));
        if (wsh && wt.bore) {
          var wif = C.innerFit(wsh, d, wt.bore);
          V(_t("Mil sapması"), "Ø" + f(d) + " " + sg(wsh.hi) + " / " + sg(wsh.lo), "µm", _t("SP 1 tablo e21"));
          V(_t("Mil bileziği deliği"), sg(wt.bore.hi) + " / " + sg(wt.bore.lo), "µm", _t("SP 1 tablo e12"));
          V(_t("Geçme (mil bileziği)"), f(wif.min) + " … " + f(wif.max), "µm", wif.max <= 0 ? _t("boşluklu geçme") : wif.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
        }
        if (whd && wt.od) {
          var wof = C.outerFit(whd, D, wt.od);
          V(_t("Muhafaza sapması"), "Ø" + f(D) + " " + sg(whd.hi) + " / " + sg(whd.lo), "µm", _t("SP 1 tablo e23"));
          V(_t("Gövde bileziği dış çapı"), sg(wt.od.hi) + " / " + sg(wt.od.lo), "µm", _t("SP 1 tablo e13"));
          V(_t("Geçme (gövde bileziği)"), f(wof.min) + " … " + f(wof.max), "µm", wof.max <= 0 ? _t("boşluklu") : wof.min < 0 ? _t("geçiş") : _t("sıkı"));
        }
        if (e51) {
          src(_t("Schaeffler SP 1, s. 69 (tablo e51)"));
          V(_t("Somun dişi"), e51[5]);
          V(_t("Sıkma kuvveti"), fx(e51[1]) + " … " + fx(e51[2]), "kN", _t("SP 1 tablo e51"));
          V(_t("Somun sıkma momenti"), fx(e51[3]) + " … " + fx(e51[4]), "Nm", _t("SP 1 tablo e51"));
        }
        out.tools = [_t("Ayrı, temiz montaj odası"), _t("Montaj kovanı"), _t("Hassas mil somunu, tork anahtarı"), _t("Komparatör")];
      }
      if (axr || zk) {
        S(_t("Mili ve muhafazayı kontrol edin"), _t("Oturma yüzeylerini ve dayama yüzeylerini temizleyin, ölçün."), { thrustOpen: 0, bx: 0, tools: ["micrometer"], hl: ["shaft"] });
        S(_t("Rulmanı yerleştirin"), _t("Rulman takılmaya hazır, kendinden tutuculu bir ünitedir (HR 1). Mile ve muhafazaya eğmeden, kuvveti takılan bileziğe vererek yerleştirin."), { thrustOpen: 0, housing: 1, tools: ["sleeveTool"], hl: ["ir"] });
        if (axr) S(_t("Hassas somunu sıkın"), _t("Rulmanı önerilen INA hassas somunla ") + fx(axr[7]) + _t(" Nm'ye sıkın; gerekli eksenel somun kuvveti ") + f(axr[8]) + _t(" N. Başka somun kullanılırsa bu kuvvet sağlanmalıdır."), { thrustOpen: 0, housing: 1, tools: ["nut", "rotate"], hl: ["nut"] });
        if (zk) S(_t("Vidaları sıkın"), _t("İç ve dış bilezik bağlantı vidalarını (DIN EN ISO 4762, 10.9) ") + fx(zk[0]) + _t(" Nm'ye sıkın."), { thrustOpen: 0, housing: 1, tools: ["rotate"], hl: [] });
        S(_t("Döndürerek kontrol edin"), _t("Mili döndürerek dönme direncini ve eksenel salgıyı kontrol edin."), { thrustOpen: 0, housing: 1, tools: ["rotate", "dial"], hl: [] });
      } else if (ak2 === "cylcage" || ak2 === "needle") {
        S(_t("Mili kontrol edin"), _t("Kafesi kılavuzlayan mil yüzeyini ölçün (Ø") + f(d) + " h8)" + _t("; yüzey taşlanmış olmalıdır."), { thrustOpen: 0.6, tools: ["micrometer"], hl: ["shaft"] });
        S(_t("Kafes grubunu yerleştirin"), _t("Kafes grubunu mil üzerinde merkezleyerek temiz olarak yerleştirin."), { thrustOpen: 0.3, tools: [], hl: ["el"] });
        S(_t("Karşı yüzeyi kapatın"), _t("Bilezikleri veya yuvarlanma yolu olarak işlenmiş karşı parçaları yerleştirin ve sabitleyin."), { thrustOpen: 0, housing: 1, tools: [], hl: ["or"] });
        S(_t("Döndürün"), _t("Mili döndürerek serbest dönmeyi kontrol edin."), { thrustOpen: 0, housing: 1, tools: ["rotate"], hl: [] });
      } else {
        out.warn.push(_t("Mil bileziği (küçük delikli) mile, gövde bileziği (büyük delikli) muhafazaya oturur; ters takılırsa bilezik mile sürtünür."));
        S(_t("Bilezikleri tanıyın"), _t("Mil bileziğinin deliği d = ") + f(d) + _t(" mm; gövde bileziğinin deliği daha büyüktür. Yuvarlanma yolları birbirine bakmalı."), { thrustOpen: 1, tools: [], hl: ["ir", "or"] });
        S(_t("Mil bileziğini takın"), _t("Mil bileziğini dayamaya kadar itin veya presleyin."), { thrustOpen: 0.6, tools: ["sleeveTool"], hl: ["ir"] });
        S(_t("Kafes ve yuvarlanma elemanlarını yerleştirin"), _t("Kafes grubunu temiz olarak yerleştirin."), { thrustOpen: 0.3, tools: [], hl: ["el"] });
        S(_t("Gövde bileziğini yerleştirin"), _t("Gövde bileziğini muhafazaya yerleştirin."), { thrustOpen: 0, housing: 1, tools: [], hl: ["or"] });
        if (e51) S(_t("Hassas somunu sıkın"), _t("Bu seri için somun momenti ") + fx(e51[3]) + "–" + fx(e51[4]) + _t(" Nm (SP 1 tablo e51). SP 1 s. 67: oturma etkilerini azaltmak için somun önce belirtilen momentin 3 katına sıkılır, gevşetilir, sonra nominal momente sıkılır. Tespit vidalarını somun üreticisinin değerine göre sıkın."), { thrustOpen: 0, housing: 1, tools: ["nut", "rotate"], hl: ["nut"] });
        S(_t("Kapatın ve döndürün"), _t("Kapak veya somunla sabitleyin; mili döndürerek eksenel salgıyı kontrol edin."), { thrustOpen: 0, housing: 1, tools: ["rotate", "dial"], hl: [] });
      }
    }

    if (mid === "drawncup") {
      var hd = C.outerFit(opt.hfit, D);
      V(_t("Muhafaza deliği"), "Ø" + f(D) + " " + opt.hfit + (hd.missing ? _t(" (tabloda yok)") : " (" + sg(hd.hous.hi) + " / " + sg(hd.hous.lo) + " µm)"));
      out.tools = [_t("Montaj mandreli"), _t("Pres")];
      out.warn.push(_t("Kovan ince cidarlıdır; çekiçle doğrudan vurmayın, mandrelle presleyin. "));
      src(_t("Schaeffler HR 1, s. 905 (tablo 4)"));
      V(_t("Önerilen muhafaza toleransı"), _t("N6 çelik / dökme demir, R6 alüminyum, S6 magnezyum"), "", _t("yuvarlaklık ve paralellik en fazla IT5/2, Ra en fazla 0,8 µm"));
      S(_t("Muhafazayı hazırlayın"), _t("Delik Ø") + f(D) + " " + opt.hfit + _t(" ölçüsünü ve temizliği kontrol edin."), { housing: 1, orx: 260, only: "or", tools: [], hl: ["housing"] });
      S(_t("Rulmanı mandrele takın"), _t("Rulmanı damgalı alnı mandrele bakacak şekilde mandrele takın."), { housing: 1, orx: 170, only: "or", tools: ["mandrel"], hl: ["or"] });
      S(_t("Presleyin"), _t("Presle tek hareketle yerine sürün. Kaydırıcıyla presleme yolunu izleyin."), { housing: 1, orx: 0, only: "or", tools: ["mandrel", "forceL"], hl: ["or"] }, "stroke");
      S(_t("Mili takın"), _t("İç bileziksiz kullanımda mil yüzeyi yuvarlanma yolu olarak sertleştirilmiş ve taşlanmış olmalıdır. Mili dönerek ve eksenel çizmeden takın."), { housing: 1, orx: 0, tools: ["rotate"], hl: ["shaft"] });
    }

    if (mid === "eccentric" || mid === "grub") {
      var unit = opt.unit === "gövdeli ünite";
      out.tools = [_t("Alyan anahtarı / tork anahtarı"), unit ? _t("Gövde cıvataları") : ""].filter(Boolean);
      var gr = GRUB.filter(function (g) { return g[0] === opt.grubsz; })[0] || null;
      var va = /VA/.test(it.code.toUpperCase()), ma = gr ? (va ? gr[5] : gr[4]) : null;
      src(_t("Schaeffler HR 1, s. 1536 (tablo ") + (va ? "30" : "29") + ")");
      if (gr) {
        V(_t("Set vidası"), gr[0] + " / " + gr[3], "", _t("anahtar ağzı ") + gr[1] + " mm (" + gr[2] + _t(" inç)"));
        V(_t("Sıkma momenti MA"), ma != null ? f(ma, ma % 1 ? 1 : 0) : _t("tabloda yok"), ma != null ? "Nm" : "", va ? _t("paslanmaz set vidası") : _t("standart set vidası"));
      } else {
        V(_t("Set vidası"), _t("seçilmedi"), "", _t("ürün tablosundaki diş ölçüsünü seçin"));
        out.warn.push(_t("Set vidası diş ölçüsü bu rulmanın ürün tablosunda (Schaeffler SG 1 / medias) verilir. Saha koşullarından seçin; seçilmeden moment gösterilmez."));
      }
      out.warn.push(_t("Momentler yalnız Schaeffler'in (INA / FAG) orijinal set vidaları için geçerlidir. Ayrıntılı montaj kuralları: Schaeffler SG 1 kataloğu."));
      if (mid === "eccentric") out.warn.push(_t("Eksantrik bilezik mil dönüş yönünde sıkılır."));
      S(_t("Mili hazırlayın"), _t("Mil oturma yerini temizleyin ve ölçün."), { insert: 1, unit: unit, bx: 220, tools: ["micrometer"], hl: ["shaft"] });
      S(unit ? _t("Üniteyi mile geçirin") : _t("Rulmanı mile geçirin"), _t("Rulmanı mile itin. ") + (unit ? _t("Gövdeyi yerine koyun, cıvataları elle takın.") : ""), { insert: 1, unit: unit, bx: 0, tools: unit ? ["bolts"] : [], hl: ["ir"] });
      if (unit) S(_t("Gövdeyi sabitleyin"), _t("Hizayı kontrol edip gövde cıvatalarını sıkın."), { insert: 1, unit: unit, bx: 0, tools: ["bolts", "rotate"], hl: ["housing"] });
      if (mid === "eccentric") {
        S(_t("Eksantrik bileziği çevirin"), _t("Bileziği iç bilezik uzantısına takın ve mil dönüş yönünde çevirerek kilitleyin."), { insert: 1, unit: unit, bx: 0, collar: 1, tools: ["collar", "rotate"], hl: ["collar"] });
        S(_t("Set vidasını sıkın"), _t("Bilezikteki set vidasını ") + (ma != null ? f(ma, ma % 1 ? 1 : 0) + _t(" Nm ile sıkın.") : _t("sıkın; moment, saha koşullarından set vidası dişi seçildiğinde gösterilir.")), { insert: 1, unit: unit, bx: 0, collar: 1, tools: ["collar", "grub"], hl: ["collar"] });
      } else {
        S(_t("Set vidalarını sıkın"), _t("İç bilezikteki set vidalarını ") + (ma != null ? f(ma, ma % 1 ? 1 : 0) + _t(" Nm ile sırayla sıkın.") : _t("sırayla sıkın; moment, saha koşullarından set vidası dişi seçildiğinde gösterilir.")), { insert: 1, unit: unit, bx: 0, tools: ["grub"], hl: ["ir"] });
      }
      S(_t("Döndürerek kontrol edin"), _t("Mili elle döndürün: sıkışma olmamalı."), { insert: 1, unit: unit, bx: 0, collar: mid === "eccentric" ? 1 : 0, tools: ["rotate"], hl: [] });
    }

    if (mid === "stud" || mid === "yoke") {
      out.tools = mid === "stud" ? [_t("Tork anahtarı, altıgen anahtar"), _t("Gres pompası")] : [_t("Montaj kovanı / pres"), _t("Eksenel sabitleme elemanları")];
      var st = mid === "stud" ? studTorque(it.code) : null;
      if (st) {
        src(_t("Schaeffler HR 1, s. ") + st.page + _t(" (somun sıkma momenti MA)"));
        V(_t("Saplama dişi"), st.g, "", "");
        V(_t("Somun sıkma momenti MA"), f(st.ma), "Nm", "");
        out.warn.push(_t("Bu moment uygulanmazsa izin verilen radyal yük sağlanamaz; uygulanamıyorsa sıkı geçme gerekir. Kendinden emniyetli somunlarda (DIN 985) daha yüksek moment gerekir; somun üreticisinin değeri esas alınır (HR 1 s. 1444)."));
      } else {
        if (mid === "stud") out.warn.push(_t("Bu tanım için HR 1 ürün tablolarında somun momenti bulunamadı."));
      }
      var yk = mid === "yoke" ? yokeFit(it) : null;
      if (yk) {
        var ybt = C.bearingTol(it), ysd = C.shaftDev(opt.fit, d);
        src(_t("Schaeffler HR 1, s. ") + yk[1] + _t(" (mil toleransı)")); if (ybt) src(ybt.src);
        V(_t("Önerilen mil toleransı"), yk[0], "", yk[1] === "1469" ? _t("iç bilezikte noktasal yük") : _t("iç bilezikli, noktasal yük"));
        V(_t("Mil ölçüsü"), "Ø" + f(d) + " " + opt.fit + (ysd.missing ? _t(" (Schaeffler tablosunda yok)") : " (" + sg(ysd.hi) + " / " + sg(ysd.lo) + " µm)"));
        if (ybt && ybt.bore && !ysd.missing) {
          var yf = C.innerFit(opt.fit, d, ybt.bore);
          V(_t("Rulman deliği (") + ybt.cls + ")", sg(ybt.bore.hi) + " / " + sg(ybt.bore.lo), "µm");
          V(_t("Geçme (iç bilezik)"), f(yf.min) + " … " + f(yf.max), "µm", yf.max <= 0 ? _t("boşluklu geçme") : yf.min < 0 ? _t("geçiş geçmesi") : _t("sıkı geçme"));
        }
        if (opt.fit !== yk[0]) out.warn.push(_tf("Schaeffler bu makara için {0} mil toleransını önerir (HR 1 s. {1}).", yk[0], yk[1]));
      }
      if (mid === "stud") {
        S(_t("Bağlantı deliğini hazırlayın"), _t("Saplama deliğini ve alın yüzeyini katalogdaki ölçülere göre kontrol edin."), { track: "stud", bx: 200, tools: [], hl: ["housing"] });
        S(_t("Makarayı yerleştirin"), _t("Saplamayı deliğe takın; yağlama deliği yük bölgesinin dışında kalmalı."), { track: "stud", bx: 0, tools: [], hl: ["ir"] });
        S(_t("Eksantrik ayarı (varsa)"), _t("Eksantrik saplamada makarayı ray temasına göre döndürerek ayarlayın."), { track: "stud", bx: 0, tools: ["rotate"], hl: ["ir"] });
        S(_t("Somunu sıkın"), _tf("Somunu {0} ile sıkın; saplamayı alındaki altıgen yuva veya kanaldan anahtarla karşı tutun.", st ? f(st.ma) + " Nm" : _t("ürün tablosundaki moment")), { track: "stud", bx: 0, tools: ["nutL"], hl: ["nut"] });
        S(_t("Yağlayın ve döndürün"), _t("İlk yağlamayı yapın ve makarayı elle döndürün."), { track: "stud", bx: 0, tools: ["rotate"], hl: [] });
      } else {
        S(_t("Mili / pimi kontrol edin"), _t("Pim Ø") + f(d) + " " + (opt.fit || "") + _t(" ölçüsünü kontrol edin."), { track: "yoke", bx: 220, tools: ["micrometer"], hl: ["shaft"] });
        S(_t("Makarayı mile geçirin"), _t("Kuvveti iç bileziğe veren kovanla presleyin."), { track: "yoke", bx: 0, tools: ["sleeveTool", "forceL"], ring: "iç bilezik", hl: ["ir"] }, "stroke");
        S(_t("Eksenel sabitleyin"), _t("İç bileziği eksenel olarak sabitleyin."), { track: "yoke", bx: 0, tools: ["nutR"], hl: ["ir"] });
        S(_t("Döndürerek kontrol edin"), _t("Makara elle serbest dönmeli."), { track: "yoke", bx: 0, tools: ["rotate"], hl: [] });
      }
    }

    if (mid === "plainpress") {
      var pf = C.outerFit(opt.hfit, D);
      V(_t("Muhafaza deliği"), "Ø" + f(D) + " " + opt.hfit, "", pf.missing ? _t("tabloda yok") : _t("geçme ") + f(pf.min) + " … " + f(pf.max) + " µm");
      out.tools = [_t("Montaj kovanı (yalnız takılan bileziğe basan)"), _t("Pres")];
      out.warn.push(_t("Montaj kuvveti kayma yüzeyinden geçirilmemeli; kuvvet yalnızca takılan bileziğe verilir. Bakım gerektirmeyen tiplerde kayma yüzeyi yağlanmaz."));
      S(_t("Muhafazayı hazırlayın"), _t("Delik ölçüsünü ve giriş pahını kontrol edin."), { plain: 1, housing: 1, orx: 260, only: "all", tools: [], hl: ["housing"] });
      S(_t("Yatağı hizalayın"), _t("Yatağı deliğe dik yerleştirin."), { plain: 1, housing: 1, orx: 150, only: "all", tools: ["sleeveToolO"], hl: ["or"] });
      S(_t("Dış bilezikten presleyin"), _t("Presle yerine sürün. Kaydırıcıyla presleme yolunu izleyin."), { plain: 1, housing: 1, orx: 0, only: "all", tools: ["sleeveToolO", "forceL"], hl: ["or"] }, "stroke");
      S(_t("Sabitleyin ve pimi takın"), _t("Eksenel sabitlemeyi yapın, pimi takın; yatağın serbestçe salındığını kontrol edin."), { plain: 1, housing: 1, orx: 0, tools: ["rotate"], hl: ["ir"] });
    }

    if (mid === "rodend") {
      out.tools = [_t("Kontra somun anahtarları")];
      out.warn.push(_t("Rot başı yükü gövde düzleminde taşır; gövdeye eğme momenti verilmemelidir. Vidalama derinliği ve momentler ürün kataloğunda verilir."));
      S(_t("Dişleri kontrol edin"), _t("Diş ölçüsünü ve yönünü (sağ / sol) kontrol edin."), { plain: 1, rod: 1, tools: [], hl: ["housing"] });
      S(_t("Vidalayın"), _t("Rot başını katalogdaki en az vidalama derinliğine kadar vidalayın."), { plain: 1, rod: 1, tools: ["rotate"], hl: ["housing"] });
      S(_t("Kontra somunu sıkın"), _t("Gövde düzlemini yük doğrultusuna hizalayıp kontra somunu sıkın."), { plain: 1, rod: 1, tools: ["nutR"], hl: ["nut"] });
      S(_t("Pimi takın"), _t("Pimi takın; yağlamalı tiplerde yağlayın, salınımı kontrol edin."), { plain: 1, rod: 1, tools: ["rotate"], hl: ["ir"] });
    }

    if (mid === "bolted") {
      var n = it.d > 600 ? 24 : it.d > 300 ? 16 : 12;
      out.calc = { bolted: { n: n } };
      V(_t("Cıvata momenti"), _t("ürün kataloğu / montaj talimatı"), "", _t("simülatör değer vermez"));
      out.tools = [_t("Tork anahtarı"), _t("Komparatör"), _t("Kaldırma aparatı")];
      out.warn.push(_t("Cıvata boyutu, kalitesi ve sıkma momenti ürün kataloğunda / montaj talimatında verilir. Çizimdeki cıvata sayısı temsilidir."));
      S(_t("Bağlantı yüzeylerini kontrol edin"), _t("Yüzeyleri temizleyin, düzlemselliği kontrol edin."), { top: 1, bolt: -1, pass: 0, tools: ["dial"], hl: [] });
      S(_t("Rulmanı yerleştirin"), _t("Rulmanı yatay indirin; cıvataları elle takın."), { top: 1, bolt: -1, pass: 0, tools: [], hl: [] });
      S(_t("1. kademe"), _t("Cıvataları çapraz sırayla ilk kademe momentine sıkın. Sonraki cıvata düğmesiyle sırayı izleyin."), { top: 1, bolt: 0, pass: 1, tools: [], hl: [] }, "bolt");
      S(_t("2. kademe"), _t("Aynı sırayla ara kademe momentine sıkın."), { top: 1, bolt: 0, pass: 2, tools: [], hl: [] }, "bolt");
      S(_t("Son kademe"), _t("Aynı sırayla katalogdaki son momente sıkın."), { top: 1, bolt: 0, pass: 3, tools: [], hl: [] }, "bolt");
      S(_t("Kontrol edin"), _t("Rulmanı döndürerek dönme direncini ve salgıyı kontrol edin."), { top: 1, bolt: -1, pass: 4, tools: ["rotate"], hl: [] });
    }

    return out;
  }

  root.METHODS = { tempOf: tempOf, numOf: numOf, list: METHODS, methodsFor: methodsFor, optionsFor: optionsFor, steps: steps, fmt: f };
})(typeof window !== "undefined" ? window : globalThis);
