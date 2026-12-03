/* Mockup motion: generative background + scroll reveals.
   <body data-bg="network | dots | fibres">
   Respects prefers-reduced-motion (draws one still frame, no reveals). */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- theme toggle ---- */
  try { var saved = localStorage.getItem('mock-theme'); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toggle-theme]');
    if (!b) return;
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('mock-theme', next); } catch (err) {}
  });

  /* ---- reveals ---- */
  var els = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---- scroll-linked CSS variable (for marquees / parallax) ---- */
  function setScroll() { root.style.setProperty('--sy', window.scrollY.toFixed(1)); }
  if (!reduce) { setScroll(); window.addEventListener('scroll', setScroll, { passive: true }); }

  /* ---- background canvas ---- */
  var mode = document.body.getAttribute('data-bg');
  if (!mode) return;
  var cv = document.createElement('canvas');
  cv.className = 'bg-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var css = getComputedStyle(root);
  function col(name) { return getComputedStyle(root).getPropertyValue(name).trim() || '#888'; }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === 'network') seedNodes();
  }

  /* smoothed scroll so motion eases rather than jumps */
  var sy = window.scrollY, syT = sy;
  window.addEventListener('scroll', function () { syT = window.scrollY; }, { passive: true });
  var px = -1e4, py = -1e4;
  window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; } }, { passive: true });

  /* --- A: drifting neural network --- */
  var nodes = [];
  function seedNodes() {
    var n = Math.round(Math.min(70, Math.max(28, W * H / 22000)));
    nodes = [];
    var s = 7;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < n; i++) nodes.push({ x: rnd() * W, y: rnd() * H * 1.6, vx: (rnd() - .5) * .12, vy: (rnd() - .5) * .12, r: 1 + rnd() * 1.6, ph: rnd() * 6.28 });
  }
  function drawNetwork(t) {
    var c = col('--bg-ink'), a = parseFloat(col('--bg-alpha')) || .18;
    ctx.clearRect(0, 0, W, H);
    var off = sy * .18; // parallax: field moves slower than the page
    var link = Math.min(170, W / 6);
    var P = [];
    for (var i = 0; i < nodes.length; i++) {
      var p = nodes[i];
      if (!reduce) { p.x += p.vx; p.y += p.vy; }
      if (p.x < -40) p.x = W + 40; if (p.x > W + 40) p.x = -40;
      var span = H * 1.6;
      var y = ((p.y - off) % span + span) % span - H * .3;
      P.push([p.x, y, p]);
    }
    ctx.lineWidth = 1;
    for (i = 0; i < P.length; i++) {
      for (var j = i + 1; j < P.length; j++) {
        var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], d = Math.sqrt(dx * dx + dy * dy);
        if (d < link) {
          ctx.globalAlpha = a * (1 - d / link);
          ctx.strokeStyle = c;
          ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke();
        }
      }
    }
    for (i = 0; i < P.length; i++) {
      var q = P[i], pulse = .5 + .5 * Math.sin(t * .0012 + q[2].ph);
      ctx.globalAlpha = a * 2.2 * (.55 + .45 * pulse);
      ctx.fillStyle = (i % 9 === 0) ? col('--bg-accent') : c;
      ctx.beginPath(); ctx.arc(q[0], q[1], q[2].r + pulse * .8, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* --- B: dot matrix with a scanning wave --- */
  function drawDots(t) {
    var c = col('--bg-ink'), acc = col('--bg-accent'), a = parseFloat(col('--bg-alpha')) || .3;
    ctx.clearRect(0, 0, W, H);
    var gap = W < 640 ? 18 : 24;
    var oy = -(sy * .35) % gap;
    var docH = Math.max(1, document.documentElement.scrollHeight - H);
    var prog = sy / docH;
    // scan band sweeps the screen as you scroll, plus a slow drift
    var bandY = H * (.15 + .7 * ((prog * 3 + t * .00004) % 1));
    var ang = .35;
    for (var y = oy - gap; y < H + gap; y += gap) {
      for (var x = gap / 2; x < W; x += gap) {
        var d = (y - bandY) * Math.cos(ang) - (x - W / 2) * Math.sin(ang) * .4;
        var band = Math.exp(-(d * d) / (2 * 60 * 60));
        var pd = Math.hypot(x - px, y - py);
        var near = Math.exp(-(pd * pd) / (2 * 70 * 70));
        var wob = reduce ? 0 : .25 * Math.sin(x * .02 + y * .015 + t * .0015);
        var r = .9 + 2.6 * Math.max(band, near) + wob;
        ctx.globalAlpha = Math.min(1, a * (.6 + 1.6 * Math.max(band, near)));
        ctx.fillStyle = (band > .55 || near > .55) ? acc : c;
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* --- C: tractography-like fibres in a flow field --- */
  function field(x, y, z) {
    return Math.sin(x * .0042 + z) * 1.3 + Math.cos(y * .0051 - z * .7) * 1.1 + Math.sin((x + y) * .0023 + z * 1.3) * .8;
  }
  function drawFibres(t) {
    var c1 = col('--bg-ink'), c2 = col('--bg-accent'), c3 = col('--bg-accent-2'), a = parseFloat(col('--bg-alpha')) || .3;
    ctx.clearRect(0, 0, W, H);
    var z = sy * .0016 + (reduce ? 0 : t * .00006);
    var step = W < 640 ? 34 : 46, seg = W < 640 ? 26 : 34, len = 7;
    ctx.lineCap = 'round';
    var k = 0;
    for (var gy = -step; gy < H + step; gy += step) {
      for (var gx = -step; gx < W + step; gx += step) {
        k++;
        var x = gx + ((k * 37) % step) * .6, y = gy + ((k * 53) % step) * .6;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (var s = 0; s < seg; s++) {
          var an = field(x, y + sy * .25, z);
          x += Math.cos(an) * len; y += Math.sin(an) * len;
          ctx.lineTo(x, y);
        }
        var m = k % 11;
        ctx.strokeStyle = m === 0 ? c2 : (m === 5 ? c3 : c1);
        ctx.globalAlpha = (m === 0 || m === 5) ? a * 2.2 : a;
        ctx.lineWidth = (m === 0 || m === 5) ? 1.4 : 1;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  var draw = mode === 'network' ? drawNetwork : mode === 'dots' ? drawDots : drawFibres;
  resize();
  window.addEventListener('resize', resize);
  var running = true;
  document.addEventListener('visibilitychange', function () { running = !document.hidden; if (running && !reduce) requestAnimationFrame(loop); });
  function loop(t) {
    if (!running) return;
    sy += (syT - sy) * .12;
    draw(t || 0);
    if (!reduce) requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  if (reduce) {
    window.addEventListener('scroll', function () { sy = syT = window.scrollY; draw(0); }, { passive: true });
  }
  // redraw immediately on theme change
  new MutationObserver(function () { if (reduce) draw(0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();
