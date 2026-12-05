(function () {
  var mq = window.matchMedia ? window.matchMedia("(max-width: 900px), (prefers-reduced-motion: reduce)") : null;
  var shows = Array.prototype.slice.call(document.querySelectorAll(".show"));
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function reset() {
    shows.forEach(function (s) {
      var v = s.querySelector(".sh-vis");
      if (v) { v.style.transform = ""; v.style.opacity = ""; }
      Array.prototype.forEach.call(s.querySelectorAll(".fcard"), function (c) { c.style.transform = ""; c.style.opacity = ""; });
    });
  }
  function frame() {
    if (mq && mq.matches) { reset(); return; }
    var vh = window.innerHeight;
    shows.forEach(function (s) {
      var tr = s.querySelector(".track") || s, r = tr.getBoundingClientRect(), span = r.height - vh;
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp(-r.top / (span > 0 ? span : 1));
      var v = s.querySelector(".sh-vis"), wide = window.innerWidth;
      var a = ease(seg(p, 0, 0.28)), m = ease(seg(p, 0.3, 0.5));
      var shift = Math.min(wide * 0.24, 340);
      if (v) {
        v.style.opacity = String(0.2 + 0.8 * a);
        v.style.transform = "translate(calc(-50% - " + (shift * m).toFixed(1) + "px), calc(-50% + " + ((1 - a) * 18).toFixed(1) + "%)) scale(" + (0.7 + 0.3 * a - 0.12 * m).toFixed(3) + ")";
      }
      Array.prototype.forEach.call(s.querySelectorAll(".fcard"), function (c, i) {
        var t = ease(seg(p, 0.46 + i * 0.07, 0.56 + i * 0.07));
        c.style.opacity = String(t);
        c.style.transform = "translateY(" + ((1 - t) * 16).toFixed(1) + "px)";
      });
    });
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  if (mq && mq.addEventListener) mq.addEventListener("change", frame);
  frame();
})();
