/* Şematik yarım kesit ve üstten görünüş çizimi */
(function (root) {
  "use strict";
  var W = 760, H = 380, AX = 344;

  function n(v) { return Math.round(v * 10) / 10; }
  function P(a) { return a.map(function (p) { return n(p[0]) + "," + n(p[1]); }).join(" "); }
  function poly(pts, cls, fill, extra) { return '<polygon points="' + P(pts) + '" class="' + (cls || "part") + '" fill="' + (fill || "url(#hA)") + '"' + (extra || "") + "></polygon>"; }
  function rect(x, y, w, h, cls, fill, extra) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(Math.max(0, w)) + '" height="' + n(Math.max(0, h)) + '" class="' + (cls || "part") + '" fill="' + (fill || "url(#hA)") + '"' + (extra || "") + "></rect>"; }
  function line(x1, y1, x2, y2, cls, extra) { return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" class="' + (cls || "thin") + '"' + (extra || "") + "></line>"; }
  function text(x, y, s, cls, anchor) { return '<text x="' + n(x) + '" y="' + n(y) + '" class="' + (cls || "lbl") + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + ">" + _t(s) + "</text>"; }
  function circ(x, y, r, cls, fill) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(Math.max(0.5, r)) + '" class="' + (cls || "part") + '" fill="' + (fill || "var(--panel)") + '"></circle>'; }
  function arrow(x1, y1, x2, y2, lbl) {
    var a = Math.atan2(y2 - y1, x2 - x1), h = 9;
    var s = line(x1, y1, x2, y2, "arrow");
    s += poly([[x2, y2], [x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4)], [x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4)]], "arrowhead", "var(--accent)");
    if (lbl) s += text(x1 + 4, y1 - 6, lbl, "lbl-acc");
    return s;
  }

  var DEFS = '<defs>' +
    '<pattern id="hA" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--steel-light)"></rect><line x1="0" y1="0" x2="0" y2="7" stroke="var(--steel)" stroke-width="1"></line></pattern>' +
    '<pattern id="hB" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="7" height="7" fill="var(--steel-light)"></rect><line x1="0" y1="0" x2="0" y2="7" stroke="var(--steel)" stroke-width="1"></line></pattern>' +
    '<pattern id="hC" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="var(--housing)"></rect><line x1="0" y1="0" x2="0" y2="10" stroke="var(--steel)" stroke-width="0.8"></line></pattern>' +
    '<pattern id="hS" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="5" height="5" fill="var(--sleeve)"></rect><line x1="0" y1="0" x2="0" y2="5" stroke="var(--steel)" stroke-width="0.8"></line></pattern>' +
    '</defs>';

  function geom(it) {
    var d = it.d || 50, D = it.D || d * 1.8, B = it.B || (D - d) * 0.35;
    if (D <= d) D = d * 1.6;
    var rIn = d / 2, rOut = D / 2, h = rOut - rIn;
    var r0 = rIn > 1.5 * h ? rIn - 1.5 * h : 0;
    var k = 292 / ((rOut - r0) + 0.42 * h);
    var y = function (r) { return AX - (r - r0) * k; };
    var Bpx = Math.max(56, Math.min(200, B * k));
    return { d: d, D: D, B: B, rIn: rIn, rOut: rOut, h: h, r0: r0, k: k, y: y, Bpx: Bpx, hp: h * k, cx: 290 };
  }

  // Yuvarlanma elemanları ve bilezikler
  function bearing(it, g, o) {
    // o: xL, w, yBL, yBR (iç bilezik delik y sol/sağ), heat(0..1), hl, only, tilt, offsetIR, clrPx
    var fam = it.fam === "carb" ? "barrel" : it.fam, s = "";
    var xL = o.xL, xR = o.xL + o.w, w = o.w;
    var yOD = g.y(g.rOut), hp = g.hp;
    var tI = hp * (fam === "needle" || fam === "drawncup" ? 0.22 : fam === "track" ? 0.24 : 0.3);
    var tO = hp * (fam === "track" ? 0.42 : fam === "needle" ? 0.22 : fam === "trb" ? 0.24 : 0.28);
    var yIRt = Math.min(o.yBL, o.yBR) - tI;
    var yORb = yOD + tO + (o.clrPx ? -o.clrPx : 0);
    var band = yIRt - yORb;
    var hlI = o.hl.indexOf("ir") >= 0 ? "part hl" : "part", hlO = o.hl.indexOf("or") >= 0 ? "part hl" : "part";
    var heatOv = function (pts) { return o.heat > 0.02 ? poly(pts, "heatov", "var(--heat)", ' opacity="' + Math.min(0.75, o.heat).toFixed(2) + '"') : ""; };
    var showIR = o.only !== "or" || !(root.CORE.FAMILY[fam].separable);
    var showEl = o.only !== "or" || fam === "drawncup" || !(root.CORE.FAMILY[fam].separable);
    var dx = o.offsetIR || 0;

    // Dış bilezik
    if (fam === "drawncup") {
      var tS = hp * 0.12;
      s += poly([[xL, yOD], [xR, yOD], [xR, yOD + tS], [xL + 4, yOD + tS], [xL + 4, yOD + tS + 4], [xL, yOD + tS + 4]], hlO, "url(#hB)");
      if (/closed/i.test(it.cls)) s += rect(xR - tS, yOD, tS, g.y(g.rIn) - yOD - 2, hlO, "url(#hB)");
      var yb = g.y(g.rIn), nh = (yb - yOD - tS) * 0.9;
      s += rect(xL + w * 0.12, yb - nh, w * 0.72, nh, "part", "var(--panel)");
      s += line(xL + w * 0.12, yb - nh / 2, xL + w * 0.84, yb - nh / 2, "thin dash");
      return { svg: s, yIRt: yb, yORb: yOD + tS, tO: tS };
    }
    if (fam === "plain") {
      var mid = (yOD + o.yBL) / 2, R = (o.yBL - yOD) * 0.9;
      s += poly([[xL, yOD], [xR, yOD], [xR, mid + 4], [xL, mid + 4]], hlO, "url(#hB)");
      var arcIR = "M" + n(xL + dx) + "," + n(o.yBL) + " L" + n(xL + dx) + "," + n(mid + 10) + " Q" + n((xL + xR) / 2 + dx) + "," + n(mid - R * 0.28) + " " + n(xR + dx) + "," + n(mid + 10) + " L" + n(xR + dx) + "," + n(o.yBR) + " Z";
      if (showIR) s += '<path d="' + arcIR + '" class="' + hlI + '" fill="url(#hA)"></path>';
      return { svg: s, yIRt: mid, yORb: mid, tO: mid - yOD };
    }
    var orPts;
    if (fam === "sabb" || fam === "srb" || fam === "barrel") {
      var sag = band * 0.35;
      s += '<path d="M' + n(xL) + "," + n(yOD) + " H" + n(xR) + " V" + n(yORb) + " Q" + n((xL + xR) / 2) + "," + n(yORb - sag * 2) + " " + n(xL) + "," + n(yORb) + ' Z" class="' + hlO + '" fill="url(#hB)"></path>';
    } else if (fam === "insert") {
      var ow = w * 0.58, ox = xL + (w - ow) / 2;
      s += '<path d="M' + n(ox) + "," + n(yOD + 6) + " Q" + n(ox + ow / 2) + "," + n(yOD - 6) + " " + n(ox + ow) + "," + n(yOD + 6) + " V" + n(yORb) + " H" + n(ox) + ' Z" class="' + hlO + '" fill="url(#hB)"></path>';
    } else if (fam === "trb") {
      var tl = o.tilt || 1, a1 = tl > 0 ? yORb + tO * 0.55 : yORb, a2 = tl > 0 ? yORb : yORb + tO * 0.55;
      orPts = [[xL, yOD], [xR, yOD], [xR, a2], [xL, a1]];
      s += poly(orPts, hlO, "url(#hB)");
    } else if (fam === "crb" || fam === "needle" || fam === "track") {
      var rib = band * 0.28;
      orPts = [[xL, yOD], [xR, yOD], [xR, yORb + rib], [xR - w * 0.1, yORb + rib], [xR - w * 0.1, yORb], [xL + w * 0.1, yORb], [xL + w * 0.1, yORb + rib], [xL, yORb + rib]];
      if (fam === "needle" || /cage assembly/.test(it.cls)) orPts = [[xL, yOD], [xR, yOD], [xR, yORb], [xL, yORb]];
      if (!/cage assembly/.test(it.cls)) s += poly(orPts, hlO, "url(#hB)");
    } else {
      orPts = [[xL, yOD], [xR, yOD], [xR, yORb], [xL, yORb]];
      s += poly(orPts, hlO, "url(#hB)");
    }

    // İç bilezik
    var irPts = [[xL + dx, o.yBL], [xL + dx, yIRt], [xR + dx, yIRt], [xR + dx, o.yBR]];
    if (fam === "trb") {
      var tl2 = o.tilt || 1;
      irPts = tl2 > 0 ? [[xL + dx, o.yBL], [xL + dx, yIRt - band * 0.15], [xL + w * 0.12 + dx, yIRt - band * 0.15], [xL + w * 0.12 + dx, yIRt + 2], [xR + dx, yIRt + band * 0.2], [xR + dx, o.yBR]]
        : [[xL + dx, o.yBL], [xL + dx, yIRt + band * 0.2], [xR - w * 0.12 + dx, yIRt + 2], [xR - w * 0.12 + dx, yIRt - band * 0.15], [xR + dx, yIRt - band * 0.15], [xR + dx, o.yBR]];
    }
    if (fam === "crb" && !/^NU|^NJ|^N[0-9]|^NN|^NNU/.test(it.code.toUpperCase())) {}
    if (showIR && !(fam === "needle" && /cage assembly/.test(it.cls))) {
      s += poly(irPts, hlI, "url(#hA)");
      s += heatOv(irPts);
    }

    // Yuvarlanma elemanları
    if (showEl) {
      var cyM = (yIRt + yORb) / 2, xc = (xL + xR) / 2 + dx * 0.5;
      var hlE = o.hl.indexOf("el") >= 0 ? "part hl" : "part";
      if (fam === "sabb") {
        var rb = Math.min(band * 0.5, w * 0.24);
        s += circ(xL + w * 0.28 + dx * 0.5, cyM + band * 0.05, rb, hlE); s += circ(xR - w * 0.28 + dx * 0.5, cyM + band * 0.05, rb, hlE);
      } else if (fam === "srb" || fam === "barrel") {
        var rows = fam === "srb" ? [-1, 1] : [0];
        rows.forEach(function (sg) {
          var bx = sg === 0 ? xc : (sg < 0 ? xL + w * 0.28 : xR - w * 0.28) + dx * 0.5, bw = fam === "srb" ? w * 0.36 : w * 0.6, bh = band * 0.92;
          s += '<g transform="rotate(' + (sg * 9) + " " + n(bx) + " " + n(cyM) + ')"><path d="M' + n(bx - bw / 2) + "," + n(cyM - bh / 2) + " Q" + n(bx) + "," + n(cyM - bh / 2 - bh * 0.12) + " " + n(bx + bw / 2) + "," + n(cyM - bh / 2) + " L" + n(bx + bw / 2) + "," + n(cyM + bh / 2) + " Q" + n(bx) + "," + n(cyM + bh / 2 + bh * 0.12) + " " + n(bx - bw / 2) + "," + n(cyM + bh / 2) + ' Z" class="' + hlE + '" fill="var(--panel)"></path></g>';
        });
      } else if (fam === "crb" || fam === "needle" || fam === "track") {
        var rw = fam === "crb" ? w * 0.66 : w * 0.8;
        s += rect(xc - rw / 2, yORb + 1, rw, band - 2, hlE, "var(--panel)");
        s += line(xc - rw / 2, cyM, xc + rw / 2, cyM, "thin dash");
      } else if (fam === "trb") {
        var t3 = o.tilt || 1, rw2 = w * 0.62, y1 = yORb + 2, y2 = yIRt - 2;
        var pts = t3 > 0 ? [[xc - rw2 / 2, y1 + band * 0.3], [xc + rw2 / 2, y1], [xc + rw2 / 2, y2 + band * 0.12], [xc - rw2 / 2, y2 - band * 0.05]]
          : [[xc - rw2 / 2, y1], [xc + rw2 / 2, y1 + band * 0.3], [xc + rw2 / 2, y2 - band * 0.05], [xc - rw2 / 2, y2 + band * 0.12]];
        s += poly(pts, hlE, "var(--panel)");
      } else {
        var rb2 = Math.min(band * 0.5 + 2, w * 0.36);
        s += circ(xc, cyM, rb2, hlE);
        if (fam === "acbb" || fam === "spindle") {
          var sg2 = o.tilt || 1, ang = 0.6;
          s += line(xc - Math.sin(ang) * rb2 * 1.7 * sg2, cyM - Math.cos(ang) * rb2 * 1.7, xc + Math.sin(ang) * rb2 * 1.7 * sg2, cyM + Math.cos(ang) * rb2 * 1.7, "thin dash acc");
        }
      }
    }
    return { svg: s, yIRt: yIRt, yORb: yORb, tO: tO, tI: tI };
  }

  function thrustBearing(it, g, o) {
    var s = "", xs = o.xL, w = o.w, tw = w * 0.28, open = o.open || 0;
    var yIn = g.y(g.rIn), yOut = g.y(g.rOut), hp = g.hp;
    var hlI = o.hl.indexOf("ir") >= 0 ? "part hl" : "part", hlO = o.hl.indexOf("or") >= 0 ? "part hl" : "part", hlE = o.hl.indexOf("el") >= 0 ? "part hl" : "part";
    s += rect(xs, yOut + hp * 0.08, tw, yIn - yOut - hp * 0.08, hlI, "url(#hA)");
    var ex = xs + tw + open * 110, ew = w - 2 * tw, ym = (yIn + yOut) / 2;
    if (/cylindrical|needle/i.test(it.cls)) { s += rect(ex + 1, ym - hp * 0.32, ew - 2, hp * 0.64, hlE, "var(--panel)"); s += line(ex + ew / 2, ym - hp * 0.32, ex + ew / 2, ym + hp * 0.32, "thin dash"); }
    else if (/spherical/i.test(it.cls)) { s += '<g transform="rotate(-40 ' + n(ex + ew / 2) + " " + n(ym) + ')">' + rect(ex + ew * 0.05, ym - hp * 0.25, ew * 0.9, hp * 0.5, hlE, "var(--panel)") + "</g>"; }
    else s += circ(ex + ew / 2, ym, Math.min(ew * 0.62, hp * 0.32), hlE);
    var hx = xs + tw + ew + open * 210;
    s += rect(hx, yOut, tw, yIn - yOut - hp * 0.12, hlO, "url(#hB)");
    return { svg: s, xR: hx + tw };
  }

  function topView(it, st, live) {
    var s = "", cx = 300, cy = 190, Ro = 150, Ri = 92;
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Ro + '" class="part" fill="url(#hB)"></circle>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((Ro + Ri) / 2) + '" class="thin dash" fill="none"></circle>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Ri + '" class="part" fill="var(--bg)"></circle>';
    var nB = (st._n || 12), order = seq(nB), done = live.boltDone || 0, pass = st.pass || 0;
    var rb = (Ro + Ri) / 2;
    for (var i = 0; i < nB; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / nB, x = cx + rb * Math.cos(a), y = cy + rb * Math.sin(a);
      var pos = order.indexOf(i), tightened = pass >= 4 || (pass > 0 && pos < done), cur = pass > 0 && pass < 4 && pos === done;
      var fill = pass >= 4 ? "var(--good)" : tightened ? (pass === 1 ? "var(--warn)" : pass === 2 ? "var(--accent)" : "var(--good)") : "var(--panel)";
      if (pass > 1 && !tightened && pass < 4) fill = pass === 2 ? "var(--warn)" : "var(--accent)";
      s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + (cur ? 11 : 8) + '" class="' + (cur ? "part hl" : "part") + '" fill="' + fill + '"></circle>';
      s += text(cx + (rb + 30) * Math.cos(a), cy + (rb + 30) * Math.sin(a) + 4, String(pos + 1), "lbl-ink", "middle");
    }
    s += text(cx, cy - 6, _t("üstten görünüş"), "lbl", "middle");
    s += text(cx, cy + 10, _t("sayılar: sıkma sırası"), "lbl", "middle");
    var ly = 70, lx = 520;
    [["var(--panel)", _t("sıkılmadı")], ["var(--warn)", "%30"], ["var(--accent)", "%70"], ["var(--good)", "%100"]].forEach(function (p, j) {
      s += '<circle cx="' + lx + '" cy="' + (ly + j * 24) + '" r="7" class="part" fill="' + p[0] + '"></circle>' + text(lx + 14, ly + j * 24 + 4, p[1], "lbl-ink");
    });
    if (pass > 0 && pass < 4) s += text(lx - 6, ly + 120, _t("Kademe ") + pass + _t(": cıvata ") + Math.min(done + 1, nB) + " / " + nB, "lbl-acc");
    return s;
  }

  function seq(nb) {
    var o = [], q = Math.max(1, Math.round(nb / 4));
    for (var i = 0; i < q; i++) [i, i + nb / 2, i + nb / 4, i + 3 * nb / 4].forEach(function (v) { v = Math.round(v) % nb; if (o.indexOf(v) < 0) o.push(v); });
    for (var j = 0; j < nb; j++) if (o.indexOf(j) < 0) o.push(j);
    return o;
  }

  function draw(svgEl, ctx) {
    var it = ctx.it, st = ctx.st, live = ctx.live || {}, g = geom(it), s = DEFS;
    var hl = st.hl || [], tools = st.tools || [];
    var has = function (t) { return tools.indexOf(t) >= 0; };
    if (st.top) { svgEl.innerHTML = s + topView(it, st, live); return; }

    var y = g.y, yIn = y(g.rIn), yOD = y(g.rOut), hp = g.hp, Bpx = g.Bpx;
    var seat = st.seat || "cyl";
    var slope = it.k30 ? 0.05 : 0.1;
    var sleeveT = hp * 0.2;
    var bx = st.bx || 0;
    var seatL = g.cx - Bpx / 2, seatR = seatL + Bpx;
    var heat = st.temp ? Math.max(0, (live.temp != null && ctx.ctl === "temp" ? live.temp : st.temp) - 25) / 100 : 0;
    var shaftEnd = st.shaftEnd || 712;
    var hideShaft = st.housing && st.only;

    // Muhafaza
    if (st.housing && !st.insert) {
      var hT = hp * 0.42;
      var hx2 = st.pair ? g.cx + Bpx + 70 : seatR + 70;
      var hs = poly([[24, yOD - hT], [hx2, yOD - hT], [hx2, yOD], [seatL + (st.pair ? -Bpx * 0.1 : 0), yOD], [seatL + (st.pair ? -Bpx * 0.1 : 0), yOD + hp * 0.16], [24, yOD + hp * 0.16]], hl.indexOf("housing") >= 0 ? "part hl" : "part", "url(#hC)");
      if (st.pair) hs = poly([[24, yOD - hT], [hx2, yOD - hT], [hx2, yOD + hp * 0.16], [hx2 - 22, yOD + hp * 0.16], [hx2 - 22, yOD], [g.cx - Bpx - 12, yOD], [g.cx - Bpx - 12, yOD + hp * 0.16], [24, yOD + hp * 0.16]], hl.indexOf("housing") >= 0 ? "part hl" : "part", "url(#hC)");
      s += hs + text(30, yOD - hT - 6, _t("muhafaza"));
    }

    // Mil
    var hlS = hl.indexOf("shaft") >= 0 ? "part hl" : "part";
    var shaftTop = yIn, gapPx = 0, dvis = 0, travel = 0, x0 = 0, sdrive = 0;
    var td = ctx.calc && ctx.calc.taper;
    var taperSeat = seat === "adapter" || seat === "withdrawal" || seat === "taper";
    if (taperSeat) {
      var nom = td ? td.sNom : Math.max(0.2, it.d * 0.006);
      x0 = ctx.mid === "adapter" ? 12 * (ctx.calc.shaftGap || 0) / 1000 : 0;
      if (ctx.ctl === "drive" && live.drive != null) sdrive = live.drive;
      else sdrive = (st.drive || 0) * nom;
      travel = (st.drive || st.zero || ctx.ctl === "drive") ? sdrive + x0 : 0;
      dvis = Math.min(46, travel / Math.max(nom * 1.4, 0.01) * 34);
      if (ctx.mid === "adapter") gapPx = (ctx.calc.shaftGap || 0) * 0.1 * Math.max(0, 1 - travel / Math.max(x0, 0.0001));
      ctx.out = { sdrive: sdrive, travel: travel, x0: x0 };
    }

    if (!hideShaft && !st.thrustOnlyHousing) {
      if (seat === "adapter") {
        var shTop = yIn + sleeveT + (ctx.calc.shaftGap || 0) * 0.1;
        s += rect(24, shTop, shaftEnd - 24, AX - shTop, hlS, "var(--shaft)");
      } else if (seat === "withdrawal") {
        var shTop2 = yIn + sleeveT;
        s += rect(24, shTop2, shaftEnd - 24, AX - shTop2, hlS, "var(--shaft)");
        s += rect(24, yIn - hp * 0.35, seatL - 24, shTop2 - (yIn - hp * 0.35), hlS, "var(--shaft)");
      } else if (seat === "taper") {
        var tz0 = seatL - 30, tz1 = seatR + 18;
        var yAt = function (x) { return yIn + (x - seatR) * slope; };
        var thY = yAt(tz1) + 6;
        s += poly([[24, yAt(tz0)], [tz0, yAt(tz0)], [tz1, yAt(tz1)], [tz1, thY], [shaftEnd, thY], [shaftEnd, AX], [24, AX]], hlS, "var(--shaft)");
        var th = []; for (var xx = tz1; xx <= shaftEnd - 6; xx += 6) th.push([xx, thY + ((xx - tz1) / 6 % 2 ? 3 : 0)]);
        s += '<polyline points="' + P(th) + '" class="thin" fill="none"></polyline>';
        if (has("oil") || st.oil) {
          s += line(shaftEnd - 4, yIn + hp * 0.5, g.cx, yIn + hp * 0.5, "oilline");
          s += line(g.cx, yIn + hp * 0.5, g.cx, yAt(g.cx) + 2, "oilline");
          if (st.oil) s += line(seatL, yAt(seatL) + 1.5, seatR, yAt(seatR) + 1.5, "oilfilm");
        }
      } else if (st.track === "stud") {
        s += rect(seatL - 140 + bx, yIn, Bpx + 140, AX - yIn, hlS, "var(--shaft)");
        s += rect(seatR + bx, yIn - hp * 0.42, 12, AX - yIn + hp * 0.42, hlS, "var(--shaft)");
      } else {
        s += rect(24, shaftTop, shaftEnd - 24, AX - shaftTop, hlS, "var(--shaft)");
        if (!st.insert && !st.track && !st.plain && !st.pair && it.fam !== "thrust") s += rect(24, yIn - hp * 0.33, seatL - 24, hp * 0.33, hlS, "var(--shaft)");
        if (st.pair || it.fam === "thrust") s += rect(24, yIn - hp * 0.33, (st.pair ? g.cx - Bpx - 10 : seatL) - 24, hp * 0.33, hlS, "var(--shaft)");
      }
      if (g.r0 === 0) s += line(10, AX, 750, AX, "axis");
      else s += '<path d="M24,' + (AX - 4) + " l8,8 l8,-8 l8,8" + '" class="thin" fill="none"></path>' + text(30, AX - 8, _t("kesik gösterim"), "lbl");
      s += text(st.track === "stud" ? seatR + bx - 6 : shaftEnd - 6, AX - 8, st.track === "stud" ? _t("saplama") : _t("mil"), "lbl", "end");
      if (has("oilfilm") && seat !== "adapter") s += line(seatL + 4, yIn - 1.5, Math.min(shaftEnd, seatR + 40), yIn - 1.5, "oilfilm");
    }

    // Germe / çekme manşonu
    if (seat === "adapter") {
      var sy = yIn + sleeveT + gapPx * 0;
      var sxL = seatL - 26, sxT = seatR + 14, sxE = seatR + 90;
      var yS = function (x) { return yIn + (x - seatR) * slope; };
      var dg = (ctx.calc.shaftGap || 0) * 0.1 * Math.max(0, 1 - (ctx.out ? ctx.out.travel : 0) / Math.max(x0, 0.0001));
      s += poly([[sxL, sy - dg + (ctx.calc.shaftGap || 0) * 0.1], [sxL, yS(sxL)], [sxT, yS(sxT)], [sxE, yS(sxT)], [sxE, sy + (ctx.calc.shaftGap || 0) * 0.1 - dg]].map(function (p) { return [p[0], p[1] + ((ctx.calc.shaftGap || 0) * 0.1 - dg) * 0]; }), hl.indexOf("sleeve") >= 0 ? "part hl" : "part", "url(#hS)");
      var th2 = []; for (var x3 = sxT; x3 <= sxE; x3 += 6) th2.push([x3, yS(sxT) + ((x3 - sxT) / 6 % 2 ? 3 : 0)]);
      s += '<polyline points="' + P(th2) + '" class="thin" fill="none"></polyline>';
      if (has("oilfilm")) s += line(sxL, yS(sxL) - 1.5, sxT, yS(sxT) - 1.5, "oilfilm");
      if (gapPx > 0.6) s += rect(sxL, sy - dg + (ctx.calc.shaftGap || 0) * 0.1 - 0, sxE - sxL, 0, "thin");
      s += text(sxL, sy + (ctx.calc.shaftGap || 0) * 0.1 + 14, "germe manşonu", "lbl");
    }
    if (seat === "withdrawal") {
      var wx = (st.sleeveX || 0) - dvis;
      var sxL2 = seatL - 6 + wx, sxR2 = seatR + 60 + wx;
      var yW = function (x) { return yIn - (x - seatL - wx) * slope * 0.5 - 0; };
      var ySx = function (x) { return yIn + (seatL - (x - wx)) * -slope + 0; };
      var topL = yIn + 2 + 0, topR = yIn - (seatR - seatL) * slope - 2;
      s += poly([[sxL2, yIn + sleeveT], [sxL2, yIn + 1], [seatR + 8 + wx, topR], [sxR2, topR], [sxR2, yIn + sleeveT]], hl.indexOf("sleeve") >= 0 ? "part hl" : "part", "url(#hS)");
      s += text(sxR2 - 4, yIn + sleeveT + 14, "çekme manşonu", "lbl", "end");
    }

    // Rulman
    var xb = seatL + bx, w = Bpx;
    var yBL = yIn, yBR = yIn;
    if (seat === "adapter" || seat === "taper") {
      var shift = dvis;
      xb = seatL + bx - shift;
      yBL = yIn + (xb - seatR) * slope; yBR = yIn + (xb + w - seatR) * slope;
      if (seat === "taper") { yBL = yIn + (xb - seatR) * slope; yBR = yIn + (xb + w - seatR) * slope; }
    }
    if (seat === "withdrawal") { yBL = yIn + 1; yBR = yIn - (Bpx) * slope; }
    var clrPx = 0;
    if (td && td.c0 && td.ratio && ctx.out) { var red = ctx.out.sdrive * td.ratio, c0 = ctx.c0m || (td.c0[0] + td.c0[1]) / 2; clrPx = Math.max(-4, Math.min(5, (c0 - red) / c0 * 4)) - 4; clrPx = -clrPx * 0.6; }

    var bres;
    var orx = st.orx || 0;
    if (it.fam === "thrust") {
      bres = thrustBearing(it, g, { xL: seatL + bx, w: Bpx, hl: hl, open: st.thrustOpen || 0 });
      s += bres.svg;
    } else if (st.pair) {
      var w2 = Math.min(Bpx, 118), gap2 = 14, ax = (ctx.ctl === "axial" && live.axial != null) ? live.axial : (st.axial || 0);
      var dxR = Math.max(-6, Math.min(16, ax * 60));
      var arrO = (st.arr || "O düzeni") === "O düzeni";
      var b1 = bearing(it, g, { xL: g.cx - w2 - gap2 / 2, w: w2, yBL: yIn, yBR: yIn, heat: heat, hl: hl, tilt: arrO ? -1 : 1 });
      var b2 = bearing(it, g, { xL: g.cx + gap2 / 2, w: w2, yBL: yIn, yBR: yIn, heat: heat, hl: hl, tilt: arrO ? 1 : -1, offsetIR: dxR });
      s += b1.svg + b2.svg;
      if (st.housing) s += rect(g.cx - gap2 / 2, yOD, gap2, b1.tO, "part", "url(#hC)");
      bres = { xR: g.cx + gap2 / 2 + w2 + dxR };
    } else {
      var only = st.only || "";
      var xbb = xb + (only ? orx : 0);
      if (st.insert) {
        bres = bearing(it, g, { xL: xb, w: w, yBL: yBL, yBR: yBR, heat: heat, hl: hl });
        s += bres.svg;
        if (st.collar || has("collar")) s += rect(xb + w, yIn - hp * 0.42, w * 0.32, hp * 0.42, hl.indexOf("collar") >= 0 ? "part hl" : "part", "url(#hB)") + text(xb + w + 2, yIn - hp * 0.42 - 4, _t("eksantrik bilezik"), "lbl");
        if (st.unit) s += poly([[xb - 40, yOD - hp * 0.5], [xb + w + 40, yOD - hp * 0.5], [xb + w + 40, yOD + 4], [xb + w * 0.79, yOD + 4], [xb + w * 0.79, yOD - 2], [xb + w * 0.21, yOD - 2], [xb + w * 0.21, yOD + 4], [xb - 40, yOD + 4]], hl.indexOf("housing") >= 0 ? "part hl" : "part", "url(#hC)") + text(xb - 36, yOD - hp * 0.5 - 6, _t("gövde"));
      } else {
        bres = bearing(it, g, { xL: xbb, w: w, yBL: yBL, yBR: yBR, heat: heat, hl: hl, only: only, clrPx: clrPx });
        s += bres.svg;
      }
      bres.xR = xbb + w;
      if (st.washer && (seat === "adapter" || seat === "taper")) s += rect(bres.xR, yBR - hp * 0.5, 5, hp * 0.5, "part", "url(#hA)");
    }

    // Isıtıcı
    if (st.heater) {
      var hy = yIn + 4, hx0 = xb - 24, hx1 = xb + w + 24;
      s += rect(hx0, hy, hx1 - hx0, 16, "part", "var(--coil)");
      s += rect(hx0, hy, 16, AX - hy, "part", "var(--coil)") + rect(hx1 - 16, hy, 16, AX - hy, "part", "var(--coil)");
      s += rect(hx0 - 20, AX - 30, hx1 - hx0 + 40, 30, "part", "var(--panel2)");
      s += text(hx0 - 16, AX - 11, _t("endüktif ısıtıcı"), "lbl-ink");
      for (var c = 0; c < 4; c++) s += '<ellipse cx="' + n(hx0 + 8) + '" cy="' + n(hy + 30 + c * 12) + '" rx="12" ry="4" class="thin" fill="none"></ellipse>';
    }

    // Takımlar
    var xR = bres && bres.xR != null ? bres.xR : seatR;
    if (has("micrometer")) {
      var mx = Math.min(shaftEnd - 40, 470), mt = yIn - 28;
      s += '<path d="M' + mx + "," + (AX - 6) + " V" + mt + " H" + (mx + 46) + " V" + (yIn - 4) + '" class="tool" fill="none"></path>' + rect(mx - 4, yIn - 6, 10, 6, "tool", "var(--tool)") + text(mx + 50, mt + 4, _t("mikrometre"), "lbl-ink");
    }
    if (has("sleeveTool") || has("sleeveToolO")) {
      var ring = st.ring || (has("sleeveToolO") ? "dış bilezik" : "iç bilezik");
      var xt = (st.only ? xb + orx : xb) + w + 1, yTop, yBot;
      if (ring === "dış bilezik") { yTop = yOD; yBot = yOD + (bres.tO || hp * 0.28); }
      else if (ring === "iç bilezik") { yTop = (bres.yIRt || yIn - hp * 0.3); yBot = yBR; }
      else { yTop = yOD; yBot = yBR; }
      var stroke = ctx.ctl === "stroke" && live.stroke != null ? live.stroke : 1;
      s += rect(xt, yTop, 120, yBot - yTop, "tool", "var(--tool)") + rect(xt + 120, yTop - 16, 12, yBot - yTop + 32, "tool", "var(--tool)");
      s += text(xt + 4, yTop - 6, _t("montaj kovanı"), "lbl-ink");
      if (ring === "dış bilezik" && !root.CORE.FAMILY[it.fam].separable && !st.only) s += text(xt + 4, yTop - 20, _t("kuvvet bilyalardan geçer"), "lbl-bad");
      if (ring === "iki bilezik birlikte") s += text(xt + 4, yTop - 20, _t("yalnız iki bilezik aynı anda sıkıysa"), "lbl-warn");
    }
    if (has("forceL")) s += arrow(Math.min(745, xR + 175), (yIn + yOD) / 2, xR + 140, (yIn + yOD) / 2, "F");
    if (has("feeler")) {
      var fy = (bres.yORb || yOD + hp * 0.28) + 1;
      s += poly([[xb + w * 0.3, fy], [745, fy - 22], [745, fy - 18], [xb + w * 0.3, fy + 2]], "tool", "var(--tool)") + text(640, fy - 28, _t("sentil"), "lbl-ink");
    }
    if (has("feelerSide")) s += rect(xb - 3, yIn - hp * 0.5, 3, hp * 0.5, "tool", "var(--tool)") + text(xb - 6, yIn - hp * 0.5 - 6, _t("sentil"), "lbl-ink", "end");
    if (has("nut") || has("nutR")) {
      var nx = xR + (st.washer ? 6 : 0), nh = hp * 0.62, nw = Math.max(26, Bpx * 0.42);
      var nb = seat === "adapter" ? (yIn + (seatR + 14 - seatR) * slope) : seat === "taper" ? yIn + (seatR + 18 - seatR) * slope + 6 : yIn;
      s += poly([[nx, nb], [nx, nb - nh + 5], [nx + 4, nb - nh], [nx + nw * 0.3, nb - nh], [nx + nw * 0.3, nb - nh + 6], [nx + nw * 0.62, nb - nh + 6], [nx + nw * 0.62, nb - nh], [nx + nw - 4, nb - nh], [nx + nw, nb - nh + 5], [nx + nw, nb]], hl.indexOf("nut") >= 0 ? "part hl" : "part", "url(#hB)");
      s += text(nx + 2, nb - nh - 6, _t("somun"), "lbl-ink");
      if (st.zero || st.drive) s += line(nx + nw - 3, nb - nh + 8, nx + nw - 3, nb - nh + 8 + Math.min(1, (ctx.out ? ctx.out.sdrive : 0) / Math.max(0.01, td ? td.sMax : 1)) * 30, "mark");
    }
    if (has("nutL")) s += rect(seatL - 96, yIn - hp * 0.5, 24, hp * 0.5, hl.indexOf("nut") >= 0 ? "part hl" : "part", "url(#hB)") + text(seatL - 100, yIn - hp * 0.5 - 6, _t("somun"), "lbl-ink", "end");
    if (has("hydnut")) {
      var hxN = seat === "withdrawal" ? seatR + 62 + (st.sleeveX || 0) - dvis : xR + 2, hh = hp * 0.8, hw = Math.max(40, Bpx * 0.55);
      var hb = seat === "taper" ? yIn + 24 * slope + 6 : yIn + (seat === "withdrawal" ? sleeveT : 0);
      s += rect(hxN, hb - hh, 10, hh * 0.8, "part", "url(#hA)");
      s += rect(hxN + 10, hb - hh, hw, hh, "part", "url(#hB)");
      s += text(hxN + 12, hb - hh - 6, _t("hidrolik somun"), "lbl-ink");
      s += '<path d="M' + n(hxN + 10 + hw / 2) + "," + n(hb - hh) + " C" + n(hxN + hw) + ",40 680,40 690,64" + '" class="hose" fill="none"></path>';
      if (has("pump")) {
        s += rect(668, 64, 54, 36, "part", "var(--panel2)") + '<circle cx="695" cy="48" r="16" class="part" fill="var(--panel)"></circle>';
        var pr = Math.min(1, (ctx.out ? ctx.out.sdrive : 0) / Math.max(0.01, (td ? td.sMax : 1)));
        s += line(695, 48, 695 + 12 * Math.cos(Math.PI * (0.8 + 1.4 * pr)), 48 + 12 * Math.sin(Math.PI * (0.8 + 1.4 * pr)), "needle");
        s += text(695, 114, "pompa", "lbl-ink", "middle");
      }
    }
    if (has("dial")) {
      var dxp = st.pair ? Math.min(700, xR + 90) : Math.min(700, xR + 120), dyp = yIn - hp * 0.95;
      var rd = (ctx.out ? ctx.out.sdrive : 0);
      if (st.pair) rd = (ctx.ctl === "axial" && live.axial != null) ? live.axial : (st.axial || 0);
      s += line(dxp, dyp + 18, dxp, yIn - hp * 0.35, "tool") + line(dxp, yIn - hp * 0.35, xR + 4, yIn - hp * 0.35, "tool");
      s += '<circle cx="' + dxp + '" cy="' + n(dyp) + '" r="18" class="tool" fill="var(--panel)"></circle>';
      s += line(dxp, dyp, dxp + 14 * Math.sin(rd * 6), dyp - 14 * Math.cos(rd * 6), "needle");
      s += text(dxp + 24, dyp + 4, (root.UNITS ? root.UNITS.conv : String)(_t("komparatör ") + root.METHODS.fmt(rd, 2) + " mm"), "lbl-ink");
    }
    if (has("rotate")) {
      var rx = Math.min(shaftEnd - 30, 690), ry = yIn + 26;
      s += '<path d="M' + (rx - 16) + "," + ry + " A16,10 0 1,0 " + (rx + 14) + "," + (ry - 4) + '" class="arrow" fill="none"></path>' + poly([[rx + 14, ry - 4], [rx + 4, ry - 10], [rx + 6, ry + 2]], "arrowhead", "var(--accent)") + text(rx, ry + 24, _t("döndür"), "lbl-acc", "middle");
    }
    if (has("grub")) s += rect((st.collar ? xb + w + w * 0.1 : xb + w * 0.84), yIn - hp * (st.collar ? 0.62 : 0.5), 7, hp * 0.24, "tool", "var(--tool)") + text(xb + w + 20, yIn - hp * 0.7, _t("set vidası"), "lbl-ink");
    if (has("bolts")) [xb - 26, xb + w + 26].forEach(function (bx2) { s += rect(bx2 - 5, yOD - hp * 0.5 - 14, 10, 14, "tool", "var(--tool)"); });
    if (has("mandrel")) {
      var mxx = xb + orx + w;
      s += rect(xb + orx + 6, yIn - 2, w - 6, 8, "tool", "var(--tool)") + rect(mxx, yIn - hp * 0.42, 120, hp * 0.42 + 6, "tool", "var(--tool)");
      s += text(mxx + 4, yIn - hp * 0.42 - 6, _t("montaj mandreli"), "lbl-ink");
    }
    if (st.track === "stud") {
      s += rect(seatL - 70 + bx, yIn - hp * 1.2, 20, hp * 1.2, hl.indexOf("housing") >= 0 ? "part hl" : "part", "url(#hC)") + text(seatL - 74 + bx, yIn - hp * 1.2 - 6, _t("bağlantı plakası"), "lbl", "end");
    }
    if (st.rod) {
      s += rect(xb + w * 0.3, 20, w * 0.4, yOD - 20, "part", "url(#hC)") + text(xb + w * 0.72, 40, _t("rot gövdesi (dişli)"), "lbl");
    }

    // Etiketler
    if (bres && bres.yIRt && !st.top && it.fam !== "thrust") {
      s += text(xb + (st.only ? orx : 0), yOD - 8, it.code, "lbl-ink");
    }
    if (st.temp && (st.heater || heat > 0.05)) {
      var tv = ctx.ctl === "temp" && live.temp != null ? live.temp : st.temp;
      s += text(xb + w / 2 + (st.pair ? 0 : 0), yOD - 24, root.METHODS.fmt(tv) + " °C", heat > 0.4 ? "lbl-heat" : "lbl-ink", "middle");
    }
    svgEl.innerHTML = s;
  }

  root.RENDER = { draw: draw, seq: seq, geom: geom };
})(typeof window !== "undefined" ? window : globalThis);
