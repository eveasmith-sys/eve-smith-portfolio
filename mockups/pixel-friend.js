/* Pixel friend: a tiny pixel brain or neuron that follows the mouse on
   computers and travels down the screen as you scroll on phones.
   Usage: <script src="pixel-friend.js" data-sprite="brain|neuron" defer></script>
   Goes still in the corner for people who prefer reduced motion. */
(function () {
  var me = document.currentScript;
  var kind = (me && me.getAttribute('data-sprite')) || 'brain';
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
  var COLORS = {
    o: '#17201f',  // outline
    p: '#f2a7a0',  // body
    P: '#d9786c',  // folds
    e: '#17201f',  // eyes
    b: '#f07f6a',  // blush
    d: '#2f6f6a',  // dendrites
    a: '#2f6f6a',  // axon
    m: '#74bdb2',  // myelin
    t: '#e0603f'   // terminals
  };
  var DARK = { o: '#ede8de', e: '#17201f' };

  var rows = SPRITES[kind] || SPRITES.brain;
  /* the path a "signal" travels along: axon pixels top to bottom */
  var path = [];
  rows.forEach(function (r, y) { for (var x = 0; x < 16; x++) if ('amt'.indexOf(r[x]) > -1) path.push([x, y]); });
  if (kind === 'brain') {
    // brain: the signal hops around the folds instead
    rows.forEach(function (r, y) { for (var x = 0; x < 16; x++) if (r[x] === 'P') path.push([x, y]); });
  }

  /* ---- element ---- */
  var scale = finePointer ? 4 : 3;
  var size = 16 * scale;
  var cv = document.createElement('canvas');
  cv.width = 16; cv.height = 16;
  cv.setAttribute('aria-hidden', 'true');
  cv.className = 'pixel-friend';
  cv.style.cssText = 'position:fixed;left:0;top:0;width:' + size + 'px;height:' + size + 'px;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;z-index:60;will-change:transform;filter:drop-shadow(0 3px 0 rgba(23,32,31,.15))';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');

  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function paint(t, blink, flip) {
    var dark = isDark();
    ctx.clearRect(0, 0, 16, 16);
    for (var y = 0; y < 16; y++) {
      var r = rows[y];
      for (var x = 0; x < 16; x++) {
        var c = r[x];
        if (!c || c === '.') continue;
        if (blink && c === 'e') c = 'P';
        var col = (dark && DARK[c]) || COLORS[c];
        ctx.fillStyle = col;
        ctx.fillRect(flip ? 15 - x : x, y, 1, 1);
      }
    }
    // the one high-tech touch: a signal pulse running along the axon / folds
    if (!reduce && path.length) {
      var period = 2600, phase = (t % period) / period;
      if (phase < .55) {
        var i = Math.floor((phase / .55) * path.length);
        for (var k = 0; k < 2; k++) {
          var p = path[i - k]; if (!p) continue;
          ctx.fillStyle = k === 0 ? '#ffe45c' : '#fff3a8';
          ctx.fillRect(flip ? 15 - p[0] : p[0], p[1], 1, 1);
        }
      }
    }
  }

  /* ---- movement ---- */
  var x = window.innerWidth - size - 20, y = window.innerHeight - size - 24;
  var tx = x, ty = y, mouseIn = false, flip = false, last = 0, moving = 0;

  function restSpot() {
    tx = window.innerWidth - size - 20;
    ty = window.innerHeight - size - 24;
  }
  function scrollSpot() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var prog = Math.min(1, Math.max(0, window.scrollY / max));
    var top = 76, bottom = window.innerHeight - size - 20;
    tx = window.innerWidth - size - 10;
    ty = top + prog * (bottom - top);
  }

  if (finePointer) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mouseIn = true;
      tx = e.clientX + 18; ty = e.clientY + 14;           // sits just beside the cursor, never on it
      tx = Math.min(tx, window.innerWidth - size - 4);
      ty = Math.min(ty, window.innerHeight - size - 4);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { mouseIn = false; restSpot(); });
    restSpot();
  } else {
    window.addEventListener('scroll', scrollSpot, { passive: true });
    scrollSpot();
  }
  window.addEventListener('resize', function () { if (finePointer && !mouseIn) restSpot(); if (!finePointer) scrollSpot(); });

  var nextBlink = 2500, blinkUntil = 0;
  function frame(t) {
    var dx = tx - x, dy = ty - y;
    var ease = finePointer ? .09 : .12;
    x += dx * ease; y += dy * ease;
    if (Math.abs(dx) > 1.5) flip = dx < 0;
    var speed = Math.hypot(dx, dy);
    moving = moving * .9 + Math.min(speed, 40) * .1;
    var bob = Math.sin(t / 380) * (1.5 + moving * .08);
    var tilt = Math.max(-12, Math.min(12, dx * .25));
    // snap to the pixel grid so it stays crisp
    var px = Math.round(x / scale) * scale, py = Math.round((y + bob) / scale) * scale;
    cv.style.transform = 'translate(' + px + 'px,' + py + 'px) rotate(' + tilt.toFixed(1) + 'deg)';
    if (t > nextBlink) { blinkUntil = t + 140; nextBlink = t + 2500 + Math.random() * 3000; }
    paint(t, t < blinkUntil, flip);
    requestAnimationFrame(frame);
  }

  if (reduce) {
    restSpot();
    cv.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)';
    paint(0, false, false);
    new MutationObserver(function () { paint(0, false, false); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', function () { restSpot(); cv.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'; });
  } else {
    requestAnimationFrame(frame);
  }
})();
