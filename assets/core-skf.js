/* SKF ürünleri için hesap ve sınıflandırma */
(function (root) {
  "use strict";
  var C = root.CORE, K = root.SKFT;

  var CLASS_TR = {
    "Single row deep groove ball bearings": "Tek sıralı sabit bilyalı rulman",
    "Single row deep groove ball bearings with a snap ring groove": "Segman kanallı sabit bilyalı rulman",
    "Stainless steel deep groove ball bearings": "Paslanmaz sabit bilyalı rulman",
    "Single row deep groove ball bearings with filling slots": "Doldurma kanallı sabit bilyalı rulman",
    "Double row deep groove ball bearings": "Çift sıralı sabit bilyalı rulman",
    "Single row angular contact ball bearings": "Tek sıralı eğik bilyalı rulman",
    "Double row angular contact ball bearings": "Çift sıralı eğik bilyalı rulman",
    "Capped double row angular contact ball bearings": "Kapaklı çift sıralı eğik bilyalı rulman",
    "Four-point contact ball bearings": "Dört noktadan temaslı bilyalı rulman",
    "Self-aligning ball bearings": "Oynak bilyalı rulman",
    "Self-aligning ball bearings on an adapter sleeve": "Oynak bilyalı rulman (germe manşonlu)",
    "Self-aligning ball bearings with an extended inner ring": "Uzatılmış iç bilezikli oynak bilyalı rulman",
    "Single direction thrust ball bearings": "Tek yönlü eksenel bilyalı rulman",
    "Single direction thrust ball bearings with a sphered housing washer": "Küresel gövde bilezikli eksenel bilyalı rulman",
    "Double direction thrust ball bearings": "Çift yönlü eksenel bilyalı rulman",
    "Double direction thrust ball bearings with sphered housing washers": "Küresel gövde bilezikli çift yönlü eksenel bilyalı rulman",
    "Single row cylindrical roller bearings": "Tek sıralı silindirik makaralı rulman",
    "High-capacity cylindrical roller bearings": "Yüksek kapasiteli silindirik makaralı rulman",
    "Single row full complement cylindrical roller bearings": "Kafessiz tek sıralı silindirik makaralı rulman",
    "Double row full complement cylindrical roller bearings": "Kafessiz çift sıralı silindirik makaralı rulman",
    "Sealed double row full complement cylindrical roller bearings": "Contalı kafessiz çift sıralı silindirik makaralı rulman",
    "Drawn cup needle roller bearings": "Kovanlı iğneli rulman",
    "Needle roller bearings with machined rings with flanges, without an inner ring": "İğneli rulman, iç bileziksiz",
    "Needle roller bearings with machined rings with flanges, with an inner ring": "İğneli rulman, iç bilezikli",
    "Alignment needle roller bearings, without an inner ring": "Oynak iğneli rulman, iç bileziksiz",
    "Alignment needle roller bearings, with an inner ring": "Oynak iğneli rulman, iç bilezikli",
    "Needle roller / angular contact ball bearings": "İğneli / eğik bilyalı kombine rulman",
    "Needle roller / thrust ball bearings, full complement thrust bearing": "İğneli / eksenel bilyalı kombine rulman",
    "Needle roller / thrust ball bearings, thrust bearing with a cage": "İğneli / eksenel bilyalı kombine rulman (kafesli)",
    "Needle roller / cylindrical roller thrust bearings": "İğneli / eksenel silindirik makaralı kombine rulman",
    "Metric single row tapered roller bearings": "Metrik tek sıralı konik makaralı rulman",
    "Inch single row tapered roller bearings": "İnç ölçülü tek sıralı konik makaralı rulman",
    "Single row tapered roller bearings with a flanged outer ring": "Flanşlı dış bilezikli konik makaralı rulman",
    "Matched bearings arranged face-to-face": "Eşleştirilmiş konik makaralı rulman (X düzeni)",
    "Matched bearings arranged back-to-back": "Eşleştirilmiş konik makaralı rulman (O düzeni)",
    "Matched bearings arranged in tandem": "Eşleştirilmiş konik makaralı rulman (tandem)",
    "Double row tapered roller bearings, TDO design": "Çift sıralı konik makaralı rulman (TDO)",
    "Double row tapered roller bearings, TDI design": "Çift sıralı konik makaralı rulman (TDI)",
    "Spherical roller bearings": "Oynak makaralı rulman",
    "Spherical roller bearings on an adapter sleeve": "Oynak makaralı rulman (germe manşonlu)",
    "CARB toroidal roller bearings": "CARB toroidal makaralı rulman",
    "CARB toroidal roller bearings on a withdrawal sleeve": "CARB toroidal makaralı rulman",
    "Cylindrical roller thrust bearings": "Eksenel silindirik makaralı rulman",
    "Needle roller and cage thrust assemblies": "Eksenel iğne kafes grubu",
    "Needle roller thrust bearings with a centring flange": "Merkezleme flanşlı eksenel iğneli rulman",
    "Spherical roller thrust bearings": "Eksenel oynak makaralı rulman",
    "Single row cam rollers": "Tek sıralı makara (cam roller)",
    "Double row cam rollers": "Çift sıralı makara (cam roller)",
    "Support rollers without flange rings, with an inner ring": "Destek makarası, flanşsız",
    "Support rollers with flange rings, with an inner ring": "Destek makarası, flanşlı",
    "Cam followers": "Saplamalı makara",
    "INSOCOAT deep groove ball bearings": "INSOCOAT sabit bilyalı rulman",
    "INSOCOAT cylindrical roller bearings": "INSOCOAT silindirik makaralı rulman",
    "Hybrid deep groove ball bearings": "Hibrit sabit bilyalı rulman",
    "Hybrid cylindrical roller bearings": "Hibrit silindirik makaralı rulman",
    "Insert bearings with grub screws, metric shafts": "Y rulman, set vidalı, metrik mil",
    "Insert bearings with grub screws, inch shafts": "Y rulman, set vidalı, inç mil",
    "Insert bearings with an eccentric locking collar, metric shafts": "Y rulman, eksantrik bilezikli, metrik mil",
    "Insert bearings with an eccentric locking collar, inch shafts": "Y rulman, eksantrik bilezikli, inç mil",
    "SKF ConCentra insert bearings, metric shafts": "SKF ConCentra Y rulman, metrik mil",
    "SKF ConCentra insert bearings, inch shafts": "SKF ConCentra Y rulman, inç mil",
    "Insert bearings with a tapered bore on an adapter sleeve, metric shafts": "Y rulman, germe manşonlu, metrik mil"
  };
  function classTr(c) { return CLASS_TR[c] || c; }

  // Tanımdan sızdırmazlık ve iç boşluk (SKF ekleri)
  function parse(code) {
    var u = String(code).toUpperCase();
    var sealed = /(^|[-\s])(2RS\w*|RS\w*|2RZ\w*|RZ\w*|2Z\w*|Z)(?=$|[\/\s-])/.test(u) || /-2RS/.test(u);
    var clr = "N", tail = u.indexOf("/") >= 0 ? u.slice(u.indexOf("/") + 1) : "";
    var m = /(?:^|[^A-Z0-9]|[A-Z]{2,})C([2-5])(?![0-9])/.exec(tail) || /^C([2-5])/.exec(tail);
    if (m) clr = "C" + m[1];
    return { sealed: sealed, plasticCage: false, clearance: clr, precision: false, matched: false, heatStab: false };
  }

  // s. 203: açık rulmanlar 120 °C, sızdırmaz / kapaklı rulmanlar 80 °C
  function heatLimit(p) { return p.sealed ? 80 : 120; }
  // s. 851: çelik için ısıl genleşme katsayısı 12·10⁻⁶ /°C; SKF ek emniyet payı vermez
  var ALPHA = 12e-6;
  function heatCalc(d, fit, tshaft, limit, b) {
    var f = C.innerFit(fit, d, b);
    var imax = Math.max(0, f.max);
    var dTfit = imax / 1000 / (ALPHA * d);
    var temp = tshaft + dTfit;
    return { fit: f, imax: imax, dTfit: dTfit, dT: dTfit, margin: 0, temp: temp, limit: limit, over: temp > limit + 0.5, loose: f.max <= 0 };
  }

  function rowFor(rows, d) {
    for (var i = 0; i < rows.length; i++) { if (d > rows[i][0] && d <= rows[i][1]) return rows[i]; }
    return null;
  }

  // Konik oturma: oynak makaralı ve CARB (s. 789, 854), oynak bilyalı (s. 448)
  function taperData(fam, d, taper, seat, clr) {
    if (fam === "sabb") {
      if (taper !== 12) return null;
      for (var i = 0; i < K.SABB_TAPER.length; i++) {
        var r0 = K.SABB_TAPER[i];
        if (r0[0] === d) return { sabb: true, sMin: r0[1], sMax: r0[1], sNom: r0[1], angle: r0[2], red: null, c0: null, resMin: null, ratio: null, source: _t("SKF 17000, s. 448 (tablo 7)"), row: [d, d] };
      }
      return null;
    }
    if (fam !== "srb" && fam !== "carb") return null;
    var T = fam === "srb" ? K.SRB_TAPER : K.CARB_TAPER, CL = fam === "srb" ? K.SRB_CLR : K.CARB_CLR;
    var r = rowFor(T, d); if (!r) return null;
    var sMin = taper === 30 ? r[6] : r[4], sMax = taper === 30 ? r[7] : r[5];
    if (sMin == null || sMax == null) return null;
    var g = clr === "C3" ? 6 : clr === "C4" ? 8 : clr === "C5" ? 10 : clr === "C2" ? 2 : 4;
    var cr = rowFor(CL, d), c0 = cr && cr[g] != null ? [cr[g] / 1000, cr[g + 1] / 1000] : null;
    return {
      sMin: sMin, sMax: sMax, sNom: (sMin + sMax) / 2, red: [r[2], r[3]], c0: c0, resMin: null,
      angle: taper === 12 ? r[8] : null, ratio: ((r[2] + r[3]) / 2) / ((sMin + sMax) / 2),
      source: fam === "srb" ? _t("SKF 17000, s. 789 (tablo 7)") : _t("SKF 17000, s. 854"),
      clrSource: fam === "srb" ? _t("SKF 17000, s. 783 (tablo 5)") : _t("SKF 17000, s. 848 (tablo 4)"),
      row: [r[0], r[1]]
    };
  }

  function nutName(d) { return "KM " + Math.round(d / 5); }

  var RB = "rolling-bearings/ball-bearings/", RR = "rolling-bearings/roller-bearings/", RT = "rolling-bearings/track-rollers/";
  var NEEDLE = RR + "needle-roller-bearings/", CRB = RR + "cylindrical-roller-bearings/", TRB = RR + "tapered-roller-bearings/", ACBB = RB + "angular-contact-ball-bearings/";
  var URL_FAM = {
    dgbb: RB + "deep-groove-ball-bearings", sabb: RB + "self-aligning-ball-bearings", insert: RB + "insert-bearings",
    srb: RR + "spherical-roller-bearings", carb: RR + "carb-toroidal-roller-bearings", drawncup: NEEDLE + "drawn-cup-needle-roller-bearings"
  };
  var URL_CLS = {
    "Single row angular contact ball bearings": ACBB + "single-row-angular-contact-ball-bearings",
    "Double row angular contact ball bearings": ACBB + "double-row-angular-contact-ball-bearings",
    "Capped double row angular contact ball bearings": ACBB + "double-row-angular-contact-ball-bearings",
    "Four-point contact ball bearings": ACBB + "four-point-contact-ball-bearings",
    "Single direction thrust ball bearings": RB + "thrust-ball-bearings",
    "Single direction thrust ball bearings with a sphered housing washer": RB + "thrust-ball-bearings",
    "Double direction thrust ball bearings": RB + "thrust-ball-bearings",
    "Double direction thrust ball bearings with sphered housing washers": RB + "thrust-ball-bearings",
    "Spherical roller thrust bearings": RR + "spherical-roller-thrust-bearings",
    "Cylindrical roller thrust bearings": RR + "cylindrical-roller-thrust-bearings",
    "Needle roller and cage thrust assemblies": RR + "needle-roller-thrust-bearings",
    "Needle roller thrust bearings with a centring flange": RR + "needle-roller-thrust-bearings",
    "Single row cylindrical roller bearings": CRB + "single-row-cylindrical-roller-bearings",
    "Hybrid deep groove ball bearings": "rolling-bearings/engineered-products/hybrid-bearings",
    "Hybrid cylindrical roller bearings": "rolling-bearings/engineered-products/hybrid-bearings",
    "INSOCOAT deep groove ball bearings": "rolling-bearings/engineered-products/insocoat-bearings",
    "INSOCOAT cylindrical roller bearings": "rolling-bearings/engineered-products/insocoat-bearings",
    "Single row full complement cylindrical roller bearings": CRB + "single-row-full-complement-cylindrical-roller-bearings",
    "Double row full complement cylindrical roller bearings": CRB + "double-row-full-complement-cylindrical-roller-bearings",
    "Sealed double row full complement cylindrical roller bearings": CRB + "double-row-full-complement-cylindrical-roller-bearings",
    "Metric single row tapered roller bearings": TRB + "single-row-tapered-roller-bearings",
    "Inch single row tapered roller bearings": TRB + "single-row-tapered-roller-bearings",
    "Single row tapered roller bearings with a flanged outer ring": TRB + "single-row-tapered-roller-bearings",
    "Matched bearings arranged face-to-face": TRB + "matched-tapered-roller-bearings",
    "Matched bearings arranged back-to-back": TRB + "matched-tapered-roller-bearings",
    "Matched bearings arranged in tandem": TRB + "matched-tapered-roller-bearings",
    "Double row tapered roller bearings, TDI design": TRB + "double-row-tapered-roller-bearings",
    "Double row tapered roller bearings, TDO design": TRB + "double-row-tapered-roller-bearings",
    "Needle roller bearings with machined rings with flanges, with an inner ring": NEEDLE + "needle-roller-bearings-with-machined-rings",
    "Needle roller bearings with machined rings with flanges, without an inner ring": NEEDLE + "needle-roller-bearings-with-machined-rings",
    "Alignment needle roller bearings, with an inner ring": NEEDLE + "alignment-needle-roller-bearings",
    "Alignment needle roller bearings, without an inner ring": NEEDLE + "alignment-needle-roller-bearings",
    "Needle roller / angular contact ball bearings": NEEDLE + "combined-needle-roller-bearings",
    "Needle roller / thrust ball bearings, thrust bearing with a cage": NEEDLE + "combined-needle-roller-bearings",
    "Needle roller / thrust ball bearings, full complement thrust bearing": NEEDLE + "combined-needle-roller-bearings",
    "Needle roller / cylindrical roller thrust bearings": NEEDLE + "combined-needle-roller-bearings",
    "Single row cam rollers": RT + "cam-rollers",
    "Double row cam rollers": RT + "cam-rollers",
    "Cam followers": RT + "cam-followers",
    "Support rollers with flange rings, with an inner ring": RT + "support-rollers",
    "Support rollers without flange rings, with an inner ring": RT + "support-rollers"
  };
  function productUrl(code, fam, cls) {
    var path = URL_CLS[cls] || URL_FAM[fam];
    var id = encodeURIComponent(code);
    return path ? "https://www.skf.com/tr/products/" + path + "/productid-" + id : "https://www.skf.com/tr/productinfo/productid-" + id;
  }

  // Rulman delik / dış çap toleransı; kaynakta değeri olmayan tiplerde null
  function bearingTol(it) {
    var T = root.TBL, c = String(it.code), cls = it.cls || "", d = it.d, D = it.D, ex = !!it.explorer;
    var N = _t("SKF 17000, s. 38 (tablo 2, Normal)");
    function t(name, b, o, src) { return { cls: name, bore: b, od: o, src: src }; }
    function p6(src) { return t("P6", T.dev(K.P6_BORE, d), T.dev(K.P6_OD, D), _t("SKF 17000, s. 39 (tablo 3, P6); ") + src); }
    if (it.fam === "insert" || it.fam === "drawncup") return null;
    switch (cls) {
      case "Single row deep groove ball bearings":
      case "Single row deep groove ball bearings with a snap ring groove":
        return ex ? p6(_t("s. 250 (SKF Explorer)")) : t("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), N);
      case "Hybrid deep groove ball bearings":
        if (d <= 25) return t("P5", T.dev(K.P5_BORE, d), T.dev(K.P5_OD, D), _t("SKF 17000, s. 40 (tablo 4, P5); s. 992 (d ≤ 25 mm)"));
        if (d >= 30) return p6(_t("s. 992 (d ≥ 30 mm)"));
        return null;
      case "Single row angular contact ball bearings":
        return ex ? p6(_t("s. 392 (SKF Explorer)")) : t("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), N);
      case "Double row angular contact ball bearings":
      case "Capped double row angular contact ball bearings":
        return (ex || /^33\d\d DNRCBM/.test(c)) ? p6(_t("s. 393 (SKF Explorer, 33 DNRCBM)")) : t("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), N);
      case "Four-point contact ball bearings":
        return ex ? p6(_t("s. 393 (SKF Explorer)")) : t("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), N);
      case "Self-aligning ball bearings with an extended inner ring":
        var js = T.iso("JS7", d);
        return t(_t("delik JS7"), js ? { hi: js.hi, lo: js.lo } : null, T.dev(T.N_OD, D), _t("SKF 17000, s. 443 (delik JS7, ISO 286-2); ") + N);
      case "Metric single row tapered roller bearings":
      case "Single row tapered roller bearings with a flanged outer ring":
      case "Matched bearings arranged face-to-face":
      case "Matched bearings arranged back-to-back":
      case "Matched bearings arranged in tandem":
        if (/^J/.test(c)) return null;
        return t(_t("konik makaralı, Normal"), T.dev(K.TRB_BORE, d), T.dev(K.TRB_OD, D), _t("SKF 17000, s. 41 (tablo 5); s. 676-677"));
      case "Double row tapered roller bearings, TDI design":
      case "Double row tapered roller bearings, TDO design":
        if (d % 1 || D % 1) return null;
        return t(_t("konik makaralı, Normal"), T.dev(K.TRB_BORE, d), T.dev(K.TRB_OD, D), _t("SKF 17000, s. 41 (tablo 5); s. 677"));
      case "Inch single row tapered roller bearings":
        return t(_t("inç konik makaralı, Normal"), T.dev(K.INCH_BORE, d), T.dev(K.INCH_OD, D), _t("SKF 17000, s. 45 (tablo 9); s. 676"));
    }
    return t("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), N);
  }

  root.CORE_SKF = Object.assign({}, C, {
    brand: "skf", classTr: classTr, parse: parse, heatLimit: heatLimit, limitFor: function (it) { return heatLimit(it.p); }, heatCalc: heatCalc, taperData: taperData, nutName: nutName, productUrl: productUrl, bearingTol: bearingTol
  });
})(typeof window !== "undefined" ? window : globalThis);
