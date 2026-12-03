/* Pixel friend: a tiny pixel brain or neuron that lives on the page.
   <script src="pixel-friend.js" data-sprite="brain|neuron" data-mode="wander|follow" defer></script>
   wander (default): strolls around the visible screen on its own, stops,
     blinks, looks around, fires a little signal and sometimes naps.
   follow: follows the mouse on computers, travels with scroll on phones.
   Goes still in the corner for people who prefer reduced motion. */
(function () {
  var me = document.currentScript;
  var kind = (me && me.getAttribute('data-sprite')) || 'brain';
  var mode = (me && me.getAttribute('data-mode')) || 'wander';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- sprites (16 x 16). Letters map to colours below ---- */
  var SPRITES = {
    brain: [
      '................',
      '................',
      '....oooooooo....',
      '..oopppPpppPoo..',
      '.oppPppPpPpppPo.',
      'oppppPpppppPpppo',
      'opPppppPppPpppPo',
      'oppPpeppppepPppo',
      'opppPeppppeppPpo',
      'opbbppppppppbbpo',
      '.oppppPppPppppo.',
      '..oopppPpppPoo..',
      '....oooooaoo....',
      '........aa......',
      '........a.......',
      '................'
    ],
    neuron: [
      '..d...d.........',
      '...d.d....d.....',
      'd..ddd...d......',
      '.d.oooooo.......',
      '..oppppppo......',
      'ddopeppeppo.....',
      '..opeppeppo.....',
      '..obppppbpo.....',
      '...opppppo......',
      '....oooaoo......',
      '.......aa.......',
      '........mm......',
      '.........mm.....',
      '..........aa....',
      '...........att..',
      '..........t...t.'
    ]
  };
  var COLORS = { o: '#17201f', p: '#f2a7a0', P: '#d9786c', e: '#17201f', b: '#f07f6a', d: '#2f6f6a', a: '#2f6f6a', m: '#74bdb2', t: '#e0603f', z: '#5c6662', s: '#ffd23f' };
  var DARK = { o: '#ede8de', e: '#17201f', d: '#74bdb2', a: '#74bdb2', z: '#a3aca8' };

  var rows = SPRITES[kind] || SPRITES.brain;
  var path = [];
  rows.forEach(function (r, y) { for (var x = 0; x < 16; x++) if ('amt'.indexOf(r[x]) > -1) path.push([x, y]); });
  if (kind === 'brain') rows.forEach(function (r, y) { for (var x = 0; x < 16; x++) if (r[x] === 'P') path.push([x, y]); });

  /* ---- element: a 24x24 pixel canvas, sprite in the middle, room for zzz and sparks ---- */
  var G = 24, OX = 4, OY = 6;
  var scale = finePointer ? 3 : 2.5;
  var size = G * scale;
  var cv = document.createElement('canvas');
  cv.width = G; cv.height = G;
  cv.setAttribute('aria-hidden', 'true');
  cv.className = 'pixel-friend';
  cv.style.cssText = 'position:fixed;left:0;top:0;width:' + size + 'px;height:' + size + 'px;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;z-index:60;will-change:transform';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');

  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function px(c, x, y) { var d = isDark(); ctx.fillStyle = (d && DARK[c]) || COLORS[c] || c; ctx.fillRect(x, y, 1, 1); }

  var Z = [['zzz', '..z', '.z.', 'zzz']];
  function paint(o) {
    ctx.clearRect(0, 0, G, G);
    var flip = o.flip, dy = o.dy || 0, sq = o.squash || 0;
    // soft shadow on the "floor"
    ctx.globalAlpha = .18; ctx.fillStyle = isDark() ? '#000' : '#17201f';
    ctx.fillRect(OX + 4, OY + 16 + (kind === 'neuron' ? 1 : 0), 8, 1);
    ctx.globalAlpha = 1;
    for (var y = 0; y < 16; y++) {
      var r = rows[y];
      for (var x = 0; x < 16; x++) {
        var c = r[x];
        if (!c || c === '.') continue;
        if ((o.blink || o.sleep) && c === 'e') c = (kind === 'brain' ? 'P' : 'p');
        if (o.sleep && c === 'e') continue;
        var yy = y + dy + (sq && y < 8 ? 1 : 0);
        px(c, OX + (flip ? 15 - x : x), OY + yy);
      }
    }
    if (kind === 'brain') { // two little feet, stepping while it walks
      var st = o.step ? 1 : 0, fy = OY + 13 + (o.footDy || 0);
      px('o', OX + (flip ? 15 - (5 + st) : 5 + st), fy - (o.step === 1 ? 1 : 0));
      px('o', OX + (flip ? 15 - (6 + st) : 6 + st), fy - (o.step === 1 ? 1 : 0));
      px('o', OX + (flip ? 15 - (10 - st) : 10 - st), fy - (o.step === 2 ? 1 : 0));
      px('o', OX + (flip ? 15 - (11 - st) : 11 - st), fy - (o.step === 2 ? 1 : 0));
    }
    if (o.sleep) { // closed eyes as a line
      var ey = kind === 'brain' ? 8 : 6;
      var ex = kind === 'brain' ? [5, 10] : [4, 7];
      ex.forEach(function (e) { px('o', OX + (flip ? 15 - e : e), OY + ey + dy); });
    }
    if (o.signal != null && path.length) {
      var i = Math.floor(o.signal * path.length);
      for (var k = 0; k < 2; k++) { var p = path[i - k]; if (p) px(k ? '#fff3a8' : '#ffe45c', OX + (flip ? 15 - p[0] : p[0]), OY + p[1] + dy); }
    }
    if (o.sparks) {
      var s = o.sparks; // 0..1
      var R = 2 + Math.round(s * 4);
      [[0, -1], [1, 0], [0, 1], [-1, 0], [.7, -.7], [-.7, -.7]].forEach(function (v, n) {
        if ((n + Math.floor(s * 6)) % 2) return;
        px('s', Math.round(12 + v[0] * (R + 6)), Math.round(11 + v[1] * (R + 5)));
      });
    }
    if (o.zzz != null) { // a little z drifting up
      var zy = 5 - Math.round(o.zzz * 5), zx = flip ? 1 : 19;
      Z[0].forEach(function (row, ry) { for (var rx = 0; rx < 3; rx++) if (row[rx] === 'z') px('z', zx + rx, zy + ry); });
    }
  }

  /* ---- reduced motion: just sit in the corner ---- */
  function corner() { return { x: window.innerWidth - size - 12, y: window.innerHeight - size - 12 }; }
  if (reduce) {
    var place = function () { var c = corner(); cv.style.transform = 'translate(' + c.x + 'px,' + c.y + 'px)'; paint({}); };
    place();
    window.addEventListener('resize', place);
    new MutationObserver(place).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return;
  }

  var x, y, tx, ty, flip = false;
  var start = corner(); x = tx = start.x; y = ty = start.y;
  var nextBlink = 2500, blinkUntil = 0;
  function snap(v) { return Math.round(v / scale) * scale; }

  /* ---------- wander mode ---------- */
  var state = 'idle', stateEnd = 1200, stateStart = 0, sleeps = 0;
  function bounds() {
    var top = 70, pad = 8;
    return { x0: pad, y0: top, x1: window.innerWidth - size - pad, y1: window.innerHeight - size - pad };
  }
  function pickTarget() {
    var b = bounds();
    // short strolls, mostly near where it already is, so it never zips across the page
    var reach = Math.min(window.innerWidth, 520);
    tx = Math.max(b.x0, Math.min(b.x1, x + (Math.random() - .5) * reach));
    ty = Math.max(b.y0, Math.min(b.y1, y + (Math.random() - .5) * reach * .6));
  }
  function next(t) {
    var r = Math.random();
    stateStart = t;
    if (state === 'walk') {
      if (r < .45) { state = 'idle'; stateEnd = t + 1500 + Math.random() * 2500; }
      else if (r < .65) { state = 'look'; stateEnd = t + 1600; }
      else if (r < .85) { state = 'fire'; stateEnd = t + 1500; }
      else if (sleeps < 2 && r < .95) { state = 'sleep'; stateEnd = t + 5000 + Math.random() * 3000; sleeps++; }
      else { state = 'hop'; stateEnd = t + 900; }
    } else { state = 'walk'; pickTarget(); stateEnd = t + 9000; }
  }
  var last = 0;
  function wander(t) {
    var dt = Math.min(50, t - (last || t)); last = t;
    var b = bounds();
    var o = { flip: flip };
    if (state === 'walk') {
      var dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy), sp = (finePointer ? 46 : 34) * dt / 1000;
      if (d < 2 || t > stateEnd) next(t);
      else { x += dx / d * Math.min(sp, d); y += dy / d * Math.min(sp, d); if (Math.abs(dx) > 1) flip = dx < 0; }
      o.flip = flip;
      o.dy = Math.floor(t / 170) % 2 ? -1 : 0;           // little step bounce
      o.step = 1 + Math.floor(t / 170) % 2; o.footDy = -o.dy;
    } else if (state === 'look') {
      o.flip = (Math.floor((t - stateStart) / 500) % 2) ? !flip : flip;
    } else if (state === 'fire') {
      o.signal = ((t - stateStart) % 700) / 700;
      o.sparks = (t - stateStart) / 1500;
      o.squash = (t - stateStart) < 160;
    } else if (state === 'hop') {
      var h = (t - stateStart) / 900; o.dy = -Math.round(Math.sin(Math.min(1, h * 2) * Math.PI) * 3);
      if (h > .5) o.dy = -Math.round(Math.sin(Math.min(1, (h - .5) * 2) * Math.PI) * 2);
    } else if (state === 'sleep') {
      o.sleep = true; o.zzz = ((t - stateStart) % 1800) / 1800;
      o.dy = Math.floor(t / 900) % 2 ? 0 : 1;             // slow breathing
    }
    if (state !== 'walk' && t > stateEnd) next(t);
    // the signal also runs now and then while it strolls
    if (o.signal == null && state !== 'sleep' && (t % 5200) < 900) o.signal = (t % 5200) / 900;
    if (!o.sleep && t > nextBlink) { blinkUntil = t + 140; nextBlink = t + 2200 + Math.random() * 3000; }
    o.blink = t < blinkUntil;
    x = Math.max(b.x0, Math.min(b.x1, x)); y = Math.max(b.y0, Math.min(b.y1, y));
    cv.style.transform = 'translate(' + snap(x) + 'px,' + snap(y) + 'px)';
    paint(o);
  }

  /* ---------- follow mode ---------- */
  function scrollSpot() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var prog = Math.min(1, Math.max(0, window.scrollY / max));
    tx = window.innerWidth - size - 6; ty = 76 + prog * (window.innerHeight - size - 96);
  }
  function follow(t) {
    var dx = tx - x, dy = ty - y; x += dx * .1; y += dy * .1;
    if (Math.abs(dx) > 1.5) flip = dx < 0;
    if (t > nextBlink) { blinkUntil = t + 140; nextBlink = t + 2500 + Math.random() * 3000; }
    cv.style.transform = 'translate(' + snap(x) + 'px,' + snap(y + Math.sin(t / 380) * 2) + 'px)';
    paint({ flip: flip, blink: t < blinkUntil, signal: (t % 2600) < 1400 ? (t % 2600) / 1400 : null });
  }
  if (mode === 'follow') {
    if (finePointer) {
      window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { tx = Math.min(e.clientX + 16, window.innerWidth - size); ty = Math.min(e.clientY + 8, window.innerHeight - size); } }, { passive: true });
    } else { window.addEventListener('scroll', scrollSpot, { passive: true }); scrollSpot(); }
  }

  var running = true;
  document.addEventListener('visibilitychange', function () { running = !document.hidden; last = 0; if (running) requestAnimationFrame(loop); });
  function loop(t) { if (!running) return; (mode === 'follow' ? follow : wander)(t); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();
