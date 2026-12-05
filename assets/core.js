/* Rulman tanımı çözümleme, montaj hesapları ve yöntem kataloğu */
(function (root) {
  "use strict";
  var T = root.TBL;

  var FAMILY = {
    dgbb: { name: "Sabit bilyalı rulman", separable: false, roller: false },
    sabb: { name: "Oynak bilyalı rulman", separable: false, roller: false },
    crb: { name: "Silindirik makaralı rulman", separable: true, roller: true },
    srb: { name: "Oynak makaralı rulman", separable: false, roller: true },
    barrel: { name: "Fıçı makaralı rulman", separable: false, roller: true },
    carb: { name: "CARB toroidal makaralı rulman", separable: false, roller: true },
    trb: { name: "Konik makaralı rulman", separable: true, roller: true },
    acbb: { name: "Eğik bilyalı rulman", separable: false, roller: false },
    spindle: { name: "İş mili (hassas) rulmanı", separable: false, roller: false },
    thrust: { name: "Eksenel rulman", separable: true, roller: false },
    needle: { name: "İğneli rulman", separable: true, roller: true },
    drawncup: { name: "Kovanlı iğneli rulman", separable: false, roller: true },
    insert: { name: "Yataklı rulman / rulman ünitesi", separable: false, roller: false },
    track: { name: "Makara (track roller)", separable: false, roller: true },
    plain: { name: "Kaymalı rulman / rot başı", separable: false, roller: false },
    slew: { name: "Döner tabla / çapraz makaralı rulman", separable: false, roller: true }
  };

  var CLASS_TR = {
    "Deep groove ball bearing": "Sabit bilyalı rulman",
    "Self-aligning deep groove ball bearings": "Oynak yataklı sabit bilyalı rulman",
    "Radial ball bearing": "Radyal bilyalı rulman",
    "Non-locating ball bearing": "Serbest bilyalı rulman",
    "Self-aligning ball bearing": "Oynak bilyalı rulman",
    "Cylindrical roller bearing": "Silindirik makaralı rulman",
    "Radial roller bearing": "Radyal makaralı rulman",
    "Spherical Roller Bearing": "Oynak makaralı rulman",
    "Barrel roller bearing": "Fıçı makaralı rulman",
    "Tapered roller bearing": "Konik makaralı rulman",
    "Tapered roller bearing set": "Konik makaralı rulman seti",
    "Angular contact ball bearing": "Eğik bilyalı rulman",
    "Four-point contact bearing": "Dört nokta temaslı rulman",
    "Tandem bearing": "Tandem rulman",
    "Spindle bearing": "İş mili rulmanı",
    "Axial deep groove ball bearing": "Eksenel sabit bilyalı rulman",
    "Axial angular contact ball bearing": "Eksenel eğik bilyalı rulman",
    "Axial cylindrical roller bearing": "Eksenel silindirik makaralı rulman",
    "Axial cyl roller and cage assy -LS": "Eksenel silindirik makara kafes grubu",
    "Axial spherical roller bearing": "Eksenel oynak makaralı rulman",
    "Axial needle roller and cage assembly": "Eksenel iğne kafes grubu",
    "Axial needle roller bearing": "Eksenel iğneli rulman",
    "Axial conical thrust cage needle roller bearing": "Konik eksenel iğneli rulman",
    "Needle roller bearing": "İğneli rulman",
    "Aligning needle roller bearing": "Oynak iğneli rulman",
    "Needle roller cage assembly": "İğne kafes grubu",
    "Needle roller/axial cylindrical roller bearing": "İğneli / eksenel silindirik makaralı kombine rulman",
    "Needle roller/axial ball bearing": "İğneli / eksenel bilyalı kombine rulman",
    "Needle roller/angular contact ball bearing": "İğneli / eğik bilyalı kombine rulman",
    "Drawn cup needle roller bearing open end": "Kovanlı iğneli rulman, açık uçlu",
    "Drawn cup needle roller bearing closed end": "Kovanlı iğneli rulman, kapalı uçlu",
    "Drawn cup roller clutch": "Kovanlı tek yönlü rulman",
    "Radial insert ball bearing": "Yataklı rulman (insert)",
    "Flanged housing unit": "Flanşlı yatak ünitesi",
    "Plummer block housing unit": "Ayaklı yatak ünitesi",
    "Take-up housing unit": "Gergi yatak ünitesi",
    "Yoke type track roller": "Mil tipi makara (yoke)",
    "Track roller": "Makara",
    "Journal track roller": "Pimli makara",
    "Stud type track roller": "Saplamalı makara (stud)",
    "Yoke type mast roller": "Direk makarası",
    "Idler pulley units": "Avara kasnak ünitesi",
    "Roller chain idler sprocket unit": "Zincir avara dişli ünitesi",
    "Flange roller": "Flanşlı makara",
    "Spherical plain bearing": "Küresel kaymalı yatak",
    "Rod end": "Rot başı",
    "Bush": "Kaymalı burç",
    "Flanged bush": "Flanşlı kaymalı burç",
    "Joint cross bearing": "Kardan istavroz yatağı",
    "Axial/radial roller bearing": "Eksenel / radyal makaralı rulman (YRT)",
    "Crossed roller bearing": "Çapraz makaralı rulman"
  };

  function classTr(c) {
    if (CLASS_TR[c]) return CLASS_TR[c];
    if (/Slewing/i.test(c)) return _t("Döner tabla rulmanı");
    if (/Crossed roller/i.test(c)) return _t("Çapraz makaralı rulman");
    return c;
  }

  // ISO sayısal tanımdan delik çapı kestirimi (veride delik çapı yoksa)
  function inferBore(code) {
    var m = String(code).toUpperCase().match(/^(?:[A-Z]{0,4})?(\d{3,6})(?:\/(\d{3,4}))?/);
    if (!m) return 0;
    if (m[2]) return +m[2];
    var s = m[1], last = s.slice(-2), n = +last;
    if (s.length < 3) return 0;
    if (last === "00") return 10;
    if (last === "01") return 12;
    if (last === "02") return 15;
    if (last === "03") return 17;
    return n * 5;
  }

  function parse(code) {
    var u = String(code).toUpperCase(), toks = u.split(/[-\s]/);
    var has = function (re) { return toks.some(function (t) { return re.test(t); }); };
    var clr = "N";
    if (has(/^C2$/)) clr = "C2";
    if (has(/^C3$/) || /C3$/.test(u)) clr = "C3";
    if (has(/^C4$/) || /C4$/.test(u)) clr = "C4";
    return {
      sealed: has(/^(2RSR|2RS|2Z|RSR|ZR|2HRS|HRS|2RSD|KRR|NPP|2LS|2RSR\.|RS|Z|2BRS|RR|2RS1|2RZ|LLU|PP)$/),
      plasticCage: has(/^(TVH|TVP|TVP2|TN|TV|TNH|TVPB)$/),
      clearance: clr,
      precision: has(/^(P5|P4|P4S|SP|UP|HG|P2|P5S)$/),
      matched: has(/^(UA|UO|UL|UM|UH|DB|DF|DT|DBL|DFL|DBM|TBT|QBC)$/),
      heatStab: has(/^S[0-4]$/)
    };
  }

  // Rulman delik / dış çap toleransı (µm). Kaynakta değeri olmayan tiplerde null döner.
  var SRC_N = "Schaeffler MH 1, s. 152-153 (Normal)";
  function tolOf(cls, b, o, src) { return { cls: cls, bore: b, od: o, src: src }; }
  function K12(it) { return !!it.k12 || /(^|-)K(?=$|-)/.test(String(it.code).toUpperCase()); }
  // Süper hassas ve ince kesitli rulman türü: Schaeffler SP 1 ve 575 tabloları
  function spKind(it) {
    var c = String(it.code).toUpperCase(), fam = it.fam;
    if (/^CS[A-Z]/.test(c) && (fam === "dgbb" || fam === "acbb")) return "cs";
    if (fam === "acbb" && /(^|[-.])P4S(?=$|[-.>])/.test(c)) return "p4s";
    if (fam === "crb" && /(^|[-.])SP(?=$|[-.>])/.test(c)) return "spcrb";
    if (fam === "thrust" && /^2344\d\d/.test(c) && /(^|[-.])SP(?=$|[-.>])/.test(c)) return "sp2344";
    return null;
  }
  function bearingTol(it) {
    var c = String(it.code).toUpperCase(), fam = it.fam, cls = it.cls || "", d = it.d, D = it.D;
    if (fam === "spindle" || fam === "plain" || fam === "slew" || fam === "insert" || fam === "drawncup") return null;
    var sk = spKind(it);
    if (sk === "cs") {
      var cr = T.csRow(d); if (!cr) return null;
      var o = /^CSC/.test(c) ? 0 : 8;
      return tolOf("PL1", { hi: 0, lo: cr[1 + o] }, { hi: 0, lo: cr[2 + o] }, _t("Schaeffler 575, s. 56 (tablo 2, tolerans sınıfı PL1)"));
    }
    if (sk === "p4s") return tolOf("P4S", T.dev(T.P4S_BORE, d), T.dev(T.P4S_OD, D), _t("Schaeffler SP 1, s. 16 (tablo e4, e5; tolerans sınıfı P4S)"));
    if (sk === "spcrb") return tolOf(K12(it) ? _t("SP, konik delik") : "SP", T.dev(K12(it) ? T.SPC_TAPER : T.SPC_BORE, d), T.dev(T.SPC_OD, D), _t("Schaeffler SP 1, s. 18-19 (tablo e8-e11; tolerans sınıfı SP)"));
    if (sk === "sp2344") return tolOf("SP", T.dev(T.SP2344_SW, d), T.dev(T.SP2344_HW, D), _t("Schaeffler SP 1, s. 20 (tablo e12, e13; mil ve gövde bileziği)"));
    var p5 = /(^|[-.])P5(?=$|[-.>])/.test(c);
    if (!p5 && /(^|[-.])(P[2-5]S?|P4S|SP|UP|HG)(?=$|[-.>])/.test(c)) return null;
    var p6 = /(^|[-.])P6(?=$|[-.>])/.test(c);
    if (fam === "acbb" && /Tandem/.test(cls)) return null;
    if (fam === "dgbb" && /Non-locating|Radial ball bearing|Self-aligning deep groove/.test(cls)) return null;
    if (/^R?NA(48|49|69)/.test(c) || /^R?PNA/.test(c) || /^ZAR|^ZKL/.test(c) || /cage assembly/i.test(cls)) return null;
    if (fam === "trb") {
      if (/^AK/.test(c)) return null;
      if (/^K(?!J)/.test(c)) return p5 ? null : tolOf(_t("konik makaralı, inç"), T.dev(T.TRBI_BORE, d), T.dev(T.TRBI_OD, D), _t("Schaeffler HR 1, s. 579 (inç ölçülü konik makaralı, ANSI/ABMA)"));
      if (p5) return tolOf(_t("konik makaralı, sınıf 5"), T.dev(T.TRB5_BORE, d), T.dev(T.TRB5_OD, D), _t("Schaeffler HR 1, s. 578 (konik makaralı, tolerans sınıfı 5)"));
      return tolOf(_t("konik makaralı, Normal"), T.dev(T.TRB_BORE, d), T.dev(T.TRB_OD, D), _t("Schaeffler HR 1, s. 575-576 (konik makaralı, Normal)"));
    }
    if (p5) {
      if (fam === "thrust" || fam === "track") return null;
      return tolOf(_t("sınıf 5"), T.dev(T.P5_BORE, d), T.dev(T.P5_OD, D), _t("Schaeffler HR 1, s. 128-129 (tolerans sınıfı 5)"));
    }
    if (p6 || (fam === "dgbb" && /-C(?=$|[->])/.test(c)) || (fam === "acbb" && /-BD(?=$|[->])/.test(c)))
      return tolOf("P6", T.dev(T.P6_BORE, d), T.dev(T.P6_OD, D), _t("Schaeffler HR 1, s. 126-127 (tolerans sınıfı 6)") + (p6 ? "" : fam === "dgbb" ? _t("; s. 228 (Generation C)") : _t("; s. 325 (BD)")));
    if (fam === "sabb" && /^112\d\d/.test(c)) {
      var j = T.iso("J7", d);
      return tolOf(_t("delik J7"), j ? { hi: j.hi, lo: j.lo } : null, T.dev(T.N_OD, D), _t("Schaeffler HR 1, s. 380 (112 serisi delik J7); ") + SRC_N);
    }
    return tolOf("Normal", T.dev(T.N_BORE, d), T.dev(T.N_OD, D), SRC_N);
  }

  function shaftDev(fit, d) {
    if (fit && typeof fit === "object") return fit;
    var r = T.iso(fit, d);
    return r || { hi: 0, lo: 0, missing: true };
  }
  function boreLo(d) { return T.BORE_LO[T.idx(T.BORE_R, d)]; }
  function odLo(D) { return T.OD_LO[T.idx(T.OD_R, D)]; }
  function housingDev(fit, D) { if (fit && typeof fit === "object") return fit; return T.iso(fit, D) || { hi: 0, lo: 0, missing: true }; }

  // İç bilezik geçmesi (µm): pozitif = sıkı
  function innerFit(fit, d, b) {
    var s = shaftDev(fit, d);
    if (b === undefined) b = T.dev(T.N_BORE, d);
    if (!b) return { max: 0, min: 0, shaft: s, bore: null, missing: true, noTol: true };
    return { max: s.hi - b.lo, min: s.lo - b.hi, shaft: s, bore: [b.lo, b.hi], missing: !!s.missing };
  }
  // Dış bilezik geçmesi (µm): pozitif = sıkı
  function outerFit(fit, D, o) {
    var h = housingDev(fit, D);
    if (o === undefined) o = T.dev(T.N_OD, D);
    if (!o) return { max: 0, min: 0, hous: h, od: null, missing: true, noTol: true };
    return { max: o.hi - h.lo, min: o.lo - h.hi, hous: h, od: [o.lo, o.hi], missing: !!h.missing };
  }

  // Isıtma sıcaklığı, Schaeffler MH 1 (ısıl montaj, Şekil 3) esasına göre:
  // en büyük sıkılık + 30 K emniyet payı; çeliğin ısıl genleşme katsayısı 11·10^-6 1/K (MH 1 teknik esaslar)
  var ALPHA = 11e-6, MARGIN = 30;
  function heatLimit(p) { return (p.sealed || p.plasticCage) ? 80 : 120; }
  // P4S: T kafesi en fazla +100 °C (SP 1 s. 64); contalı (HSS, HCS, 2RSD) +80 °C (MH 1 s. 78-81).
  // İnce kesitli: en fazla +80 °C (575 s. 70).
  function limitFor(it) {
    var sk = spKind(it), c = String(it.code).toUpperCase();
    if (sk === "cs") return 80;
    if (sk === "p4s") return (/^(HSS|HCS|XCS)/.test(c) || /-2RSD/.test(c) || it.p.sealed) ? 80 : /-T(?=$|-)/.test(c) ? 100 : heatLimit(it.p);
    return heatLimit(it.p);
  }
  function heatCalc(d, fit, tshaft, limit, b) {
    var f = innerFit(fit, d, b);
    var imax = Math.max(0, f.max);
    var dTfit = imax / 1000 / (ALPHA * d);
    var dT = dTfit + MARGIN;
    var temp = tshaft + dT;
    return { fit: f, imax: imax, dTfit: dTfit, dT: dT, margin: MARGIN, temp: temp, limit: limit, over: temp > limit + 0.5, loose: f.max <= 0 };
  }

  function rowFor(rows, d) {
    for (var i = 0; i < rows.length; i++) { if (d > rows[i][0] && d <= rows[i][1]) return rows[i]; }
    return null;
  }

  // Konik oturma verisi. Yalnız Schaeffler tablosu olan tipler: oynak makaralı (MON 80) ve
  // silindirik makaralı (WL 80 100/3 tablo 7.16). Diğerleri için null döner.
  function taperData(fam, d, taper, seat, clr) {
    var g = clr === "C3" ? 1 : clr === "C4" ? 2 : 0;
    var r, base, off = seat === "sleeve" ? 2 : 0, src;
    if (fam === "srb") {
      r = rowFor(T.SRB_TAPER, d); if (!r) return null;
      base = taper === 30 ? 14 : 10; src = _t("Schaeffler MON 80 (2023-01)");
      var sMin = r[base + off], sMax = r[base + off + 1];
      if (!sMin) return null;
      return mk(r, sMin, sMax, r[18 + g], src);
    }
    if (fam === "crb") {
      if (taper !== 12) return null;
      r = rowFor(T.CRB_TAPER, d); if (!r) return null;
      return mk(r, r[10 + off], r[11 + off], r[14 + g], _t("FAG WL 80 100/3, tablo 7.16"));
    }
    return null;
    function mk(r, sMin, sMax, resMin, src) {
      return { sMin: sMin, sMax: sMax, sNom: (sMin + sMax) / 2, c0: [r[2 + g * 2], r[3 + g * 2]], red: [r[8], r[9]], resMin: resMin,
        ratio: ((r[8] + r[9]) / 2) / ((sMin + sMax) / 2), source: src, row: [r[0], r[1]] };
    }
  }

  function sleeveBore(d) { return T.SLEEVE_D1[d] || null; }

  function nutName(d) { return d <= 200 && d % 5 === 0 ? "KM" + (d / 5) : _t("kilit somunu"); }

  function defaultFit(fam, d) {
    var roller = FAMILY[fam] && FAMILY[fam].roller;
    if (!roller) return d <= 18 ? "j5" : d <= 100 ? "k5" : d <= 200 ? "m5" : "m6";
    return d <= 40 ? "k5" : d <= 100 ? "m5" : d <= 200 ? "m6" : d <= 500 ? "n6" : "p6";
  }

  root.CORE = {
    FAMILY: FAMILY, classTr: classTr, inferBore: inferBore, parse: parse,
    shaftDev: shaftDev, housingDev: housingDev, innerFit: innerFit, outerFit: outerFit, bearingTol: bearingTol, spKind: spKind,
    heatCalc: heatCalc, heatLimit: heatLimit, limitFor: limitFor, taperData: taperData, nutName: nutName,
    defaultFit: defaultFit, sleeveBore: sleeveBore
  };
})(typeof window !== "undefined" ? window : globalThis);
