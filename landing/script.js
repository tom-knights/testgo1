(function () {
  var sky = document.getElementById("sky");
  var planet = document.getElementById("planet");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stars = [];

  // 4x4 Bayer matrix for ordered dithering, normalized to 0..1
  var bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) {
    return (v + 0.5) / 16;
  });

  function fit(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function makeStars(w, h) {
    var count = Math.round((w * h) / 2500);
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        a: 0.15 + Math.random() * 0.45,
        s: Math.random() < 0.9 ? 1 : 1.5,
        p: Math.random() * Math.PI * 2
      });
    }
  }

  function drawSky(t) {
    var c = sky._c;
    c.ctx.clearRect(0, 0, c.w, c.h);
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var twinkle = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(t / 900 + st.p);
      c.ctx.fillStyle = "rgba(255,255,255," + (st.a * twinkle).toFixed(3) + ")";
      c.ctx.fillRect(st.x, st.y, st.s, st.s);
    }
  }

  // A large sphere rising from the bottom edge, shaded with ordered dithering.
  // The left half uses a fine dither, the right half a coarser one, split by a dark seam.
  function drawPlanet() {
    var c = fit(planet);
    var px = 2; // dither cell size in CSS pixels
    var cols = Math.ceil(c.w / px);
    var rows = Math.ceil(c.h / px);
    var r = c.w < 640 ? c.w * 0.6 : Math.min(c.w * 0.42, 720);
    var cx = c.w / 2;
    var cy = c.h + r * 0.62;
    var seam = 6;

    c.ctx.clearRect(0, 0, c.w, c.h);
    c.ctx.fillStyle = "#8a8a8a";

    for (var j = 0; j < rows; j++) {
      for (var i = 0; i < cols; i++) {
        var x = i * px + px / 2;
        var y = j * px + px / 2;
        var dx = (x - cx) / r;
        var dy = (y - cy) / r;
        var d2 = dx * dx + dy * dy;
        var b;

        if (d2 <= 1) {
          if (Math.abs(x - cx) < seam) continue;
          // Rim light: brighter near the edge, fading toward the center
          var rim = Math.pow(Math.sqrt(d2), 4);
          b = 0.08 + 0.7 * rim;
          if (x > cx) b *= 0.8;
        } else {
          // Soft glow around the sphere
          var out = Math.sqrt(d2) - 1;
          b = Math.max(0, 0.3 - out * 4);
        }

        var cell = x > cx && d2 <= 1 ? ((i >> 1) & 3) + ((j >> 1) & 3) * 4 : (i & 3) + (j & 3) * 4;
        if (b > bayer[cell]) c.ctx.fillRect(i * px, j * px, px - 0.5, px - 0.5);
      }
    }
  }

  function setup() {
    sky._c = fit(sky);
    makeStars(sky._c.w, sky._c.h);
    drawSky(0);
    drawPlanet();
  }

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(setup, 150);
  });

  setup();

  if (!reduceMotion) {
    (function loop(t) {
      drawSky(t);
      requestAnimationFrame(loop);
    })(0);
  }
})();
