/* Eve Smith portfolio: shared behaviour */
(function () {
  var root = document.documentElement;

  /* Dark mode toggle */
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    function label() { btn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }
    label();
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      label();
    });
  });

  /* Type out the print(eve) code card, one line at a time, when it scrolls into view */
  var term = document.querySelector('.term');
  if (term && 'IntersectionObserver' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var lines = term.querySelectorAll('.code > .ln');
    term.classList.add('typing');
    var tio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      tio.disconnect();
      lines.forEach(function (l, i) { setTimeout(function () { l.classList.add('shown'); }, 180 + i * 140); });
    }, { threshold: 0.25 });
    tio.observe(term);
  }

  /* A tiny Python-style console in the code card. It only understands a few
     things (reading values from the eve dictionary), and says so honestly. */
  var tin = document.getElementById('term-input');
  if (tin) {
    var EVE = {
      name: 'Eve Smith',
      degree: 'BSc Cognitive and Clinical Neuroscience, 2:1 (2026)',
      university: 'University of Westminster (BPS-accredited)',
      interests: ['trust in AI', 'decision-making', 'clinical research'],
      methods: ['experimental design', 'survey design', 'ethics and preregistration'],
      tools: ['Python', 'R', 'SPSS', 'Jamovi', 'Gorilla'],
      stats: ['ANOVA', 'regression', 'GEE'],
      languages: { English: 'native', Mandarin: 'HSK 2' },
      open_to: ['research', 'clinical research', 'data'],
      based_in: 'East London'
    };
    var out = document.querySelector('.term-out');
    var KEYS = function (o) { return Object.keys(o); };
    function repr(v) {
      if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
      if (typeof v === 'number') return String(v);
      if (v && v.__keys) return 'dict_keys([' + v.__keys.map(repr).join(', ') + '])';
      if (Array.isArray(v)) return '[' + v.map(repr).join(', ') + ']';
      if (v && typeof v === 'object') return '{' + KEYS(v).map(function (k) { return repr(k) + ': ' + repr(v[k]); }).join(', ') + '}';
      return 'None';
    }
    function PyErr(msg) { this.msg = msg; }
    function evalExpr(src) {
      src = src.trim();
      var m = src.match(/^len\((.*)\)$/);
      if (m) {
        var v = evalExpr(m[1]);
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        if (v && v.__keys) return v.__keys.length;
        if (v && typeof v === 'object') return KEYS(v).length;
        throw new PyErr("TypeError: object of type 'int' has no len()");
      }
      m = src.match(/^([A-Za-z_]\w*)/);
      if (!m) throw new PyErr('SyntaxError: invalid syntax');
      if (m[1] !== 'eve') throw new PyErr("NameError: name '" + m[1] + "' is not defined");
      var cur = EVE, rest = src.slice(3).trim();
      while (rest) {
        var a;
        if ((a = rest.match(/^\[\s*(["'])(.*?)\1\s*\]/))) {
          if (Array.isArray(cur) || typeof cur !== 'object') throw new PyErr('TypeError: list indices must be integers or slices, not str');
          if (!(a[2] in cur)) throw new PyErr("KeyError: '" + a[2] + "'");
          cur = cur[a[2]];
        } else if ((a = rest.match(/^\[\s*(-?\d+)\s*\]/))) {
          if (!Array.isArray(cur) && typeof cur !== 'string') throw new PyErr('KeyError: ' + a[1]);
          var i = parseInt(a[1], 10); if (i < 0) i += cur.length;
          if (i < 0 || i >= cur.length) throw new PyErr((typeof cur === 'string' ? 'IndexError: string' : 'IndexError: list') + ' index out of range');
          cur = cur[i];
        } else if ((a = rest.match(/^\.keys\(\)/)) && cur && typeof cur === 'object' && !Array.isArray(cur)) {
          cur = { __keys: KEYS(cur) };
        } else if ((a = rest.match(/^\.get\(\s*(["'])(.*?)\1\s*\)/)) && cur && typeof cur === 'object' && !Array.isArray(cur)) {
          cur = (a[2] in cur) ? cur[a[2]] : null;
        } else if ((a = rest.match(/^\.(upper|lower)\(\)/)) && typeof cur === 'string') {
          cur = a[1] === 'upper' ? cur.toUpperCase() : cur.toLowerCase();
        } else if ((a = rest.match(/^\.(\w+)/))) {
          var t = typeof cur === 'string' ? 'str' : Array.isArray(cur) ? 'list' : 'dict';
          throw new PyErr("AttributeError: '" + t + "' object has no attribute '" + a[1] + "'");
        } else {
          throw new PyErr('SyntaxError: invalid syntax');
        }
        rest = rest.slice(a[0].length).trim();
      }
      return cur;
    }
    function line(text, cls) {
      var d = document.createElement('div');
      d.className = 'ln' + (cls ? ' ' + cls : '');
      d.textContent = text;
      out.appendChild(d);
      return d;
    }
    var LANG = (document.documentElement.lang || 'en').toLowerCase();
    var T = LANG === 'zh-hans' ? {
      cap: '# 解锁成功！我和威斯敏斯特大学 Dragons 排球队。', alt: 'Eve 和威斯敏斯特大学 Dragons 排球队',
      sorry: '# 抱歉，这个迷你控制台只能读取上面的 eve 字典，不能运行完整的 Python。输入 help()',
      help: ['# 这是一个迷你控制台：它可以读取上面的 eve 字典。', '# 试试：eve["tools"]   eve.keys()   len(eve["tools"])   print(eve["name"])', '# 列表从索引 0 开始，所以 eve["stats"][0] 是第一项。', '# clear() 可以清空屏幕。']
    } : LANG.indexOf('zh') === 0 ? {
      cap: '# 解鎖成功！我和西敏大學 Dragons 排球隊。', alt: 'Eve 和西敏大學 Dragons 排球隊',
      sorry: '# 抱歉，這個迷你控制台只能讀取上面的 eve 字典，不能執行完整的 Python。輸入 help()',
      help: ['# 這是一個迷你控制台：它可以讀取上面的 eve 字典。', '# 試試：eve["tools"]   eve.keys()   len(eve["tools"])   print(eve["name"])', '# 列表由索引 0 開始，所以 eve["stats"][0] 是第一項。', '# clear() 可以清空畫面。']
    } : {
      cap: '# Unlocked! Me with the Westminster Dragons volleyball team.', alt: 'Eve with the Westminster Dragons volleyball team',
      sorry: '# Sorry, this mini console can only read the eve dictionary, not run full Python. Type help()',
      help: ['# This is a tiny console: it can read the eve dictionary above.', '# Try: eve["tools"]   eve.keys()   len(eve["tools"])   print(eve["name"])', '# Lists start at index 0, so eve["stats"][0] is the first stat.', '# clear() wipes the screen.']
    };
    var IMG = (document.querySelector('link[rel="stylesheet"][href*="assets/site.css"]') || {}).getAttribute ? document.querySelector('link[rel="stylesheet"][href*="assets/site.css"]').getAttribute('href').replace(/assets\/site\.css.*$/, '') : '';
    var won = false;
    function prize() {
      if (won) return; won = true;
      var f = document.createElement('figure');
      f.className = 'term-prize';
      var im = document.createElement('img');
      im.src = IMG + 'images/grad-vb1.jpg'; im.alt = T.alt; im.width = 1000; im.height = 1000;
      var fc = document.createElement('figcaption'); fc.textContent = T.cap;
      f.appendChild(im); f.appendChild(fc);
      out.appendChild(f);
    }
    var HELP = T.help;
    tin.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var src = tin.value.trim();
      tin.value = '';
      line('>>> ' + src, 'echo');
      if (!src) return;
      if (src === 'clear()') { out.innerHTML = ''; won = false; return; }
      if (src === 'help()' || src === 'help') { HELP.forEach(function (h) { line(h, 'cm'); }); return; }
      if (/(^|[^=!<>])=($|[^=])/.test(src) || /^(import|def|for|while|if|class)\b/.test(src)) {
        line(T.sorry, 'cm');
        return;
      }
      var isPrint = false, m = src.match(/^print\((.*)\)$/);
      if (m) { isPrint = true; src = m[1]; }
      try {
        var v = evalExpr(src);
        if (v === null && !isPrint) { /* None prints nothing in the console */ }
        else line(isPrint && typeof v === 'string' ? v : repr(v), 'out');
        if (v === EVE.tools[0] && /tools["']\s*\]\s*\[\s*(0|-5)\s*\]/.test(src)) prize();
      } catch (err) {
        if (err instanceof PyErr) line(err.msg, 'err'); else throw err;
      }
      tin.scrollIntoView({ block: 'nearest' });
    });
  }

  /* Sticky nav shrinks on scroll */
  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Fade sections in as they scroll into view */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* Page transition: loading bar + fade when leaving */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    if (/\.(pdf|jpg|png)$/i.test(url.pathname)) return;
    root.classList.add('is-leaving');
  });
  window.addEventListener('pageshow', function () { root.classList.remove('is-leaving'); });

  /* Lightbox for photos and posters */
  var box = document.getElementById('lightbox');
  if (box) {
    var big = box.querySelector('img');
    document.querySelectorAll('.zoom, .poster-frame').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.querySelector('img');
        big.src = img.currentSrc || img.src; big.alt = img.alt; box.hidden = false;
      });
    });
    var close = function () { box.hidden = true; big.src = ''; };
    box.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* Chart tooltips */
  var tip = document.getElementById('charttip');
  if (tip) {
    var show = function (el) {
      tip.textContent = el.getAttribute('data-tip'); tip.hidden = false;
      var r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
      var x = Math.min(Math.max(8, r.left + r.width / 2 - t.width / 2), window.innerWidth - t.width - 8);
      tip.style.left = x + 'px'; tip.style.top = (r.top - t.height - 10 + window.scrollY) + 'px';
    };
    var hide = function () { tip.hidden = true; };
    document.querySelectorAll('.chart .mark[data-tip]').forEach(function (m) {
      m.addEventListener('mouseenter', function () { show(m); });
      m.addEventListener('focus', function () { show(m); });
      m.addEventListener('click', function () { show(m); });
      m.addEventListener('mouseleave', hide);
      m.addEventListener('blur', hide);
    });
  }
  /* Copy buttons on prompt boxes */
  document.querySelectorAll('.prompt .copy-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.closest('.prompt').querySelector('pre').innerText;
      var lab = b.textContent, zh = /^zh/.test(document.documentElement.lang);
      var done = function () { b.textContent = zh ? (document.documentElement.lang === 'zh-Hans' ? '已复制' : '已複製') : 'Copied'; setTimeout(function () { b.textContent = lab; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () {}); 
    });
  });

  // Close the language menu when tapping elsewhere
  document.addEventListener('click', function (e) {
    document.querySelectorAll('.lang-menu[open]').forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });

  // Slide decks: arrows, keyboard and a slide counter on a swipeable track
  document.querySelectorAll('.deck').forEach(function (deck) {
    var track = deck.querySelector('.deck-track');
    var slides = track.children, n = slides.length;
    var prev = deck.querySelector('.prev'), next = deck.querySelector('.next');
    var count = deck.querySelector('.deck-count b');
    var cur = function () { return Math.round(track.scrollLeft / track.clientWidth); };
    var go = function (i) { i = Math.max(0, Math.min(n - 1, i)); track.scrollTo({ left: i * track.clientWidth }); };
    var update = function () { var i = cur(); count.textContent = i + 1; prev.disabled = i === 0; next.disabled = i === n - 1; };
    prev.addEventListener('click', function () { go(cur() - 1); });
    next.addEventListener('click', function () { go(cur() + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur() - 1); }
    });
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 60); });
    // Scale the fixed 1120 x 630 slide canvas to the track width, like a PowerPoint slide
    var fit = function () { var i = cur(); deck.style.setProperty('--k', track.clientWidth / 1120); track.scrollLeft = i * track.clientWidth; };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(track); else window.addEventListener('resize', fit);
    fit();
    var full = deck.querySelector('.deck-full');
    if (full) {
      var setFull = function (on) {
        var i = cur();
        // move the deck to <body> while full screen, so no transformed parent can trap it
        if (on) { deck._home = document.createComment('deck'); deck.parentNode.insertBefore(deck._home, deck); document.body.appendChild(deck); }
        else if (deck._home) { deck._home.parentNode.insertBefore(deck, deck._home); deck._home.remove(); deck._home = null; }
        deck.classList.toggle('is-full', on); document.documentElement.classList.toggle('deck-open', on);
        full.setAttribute('aria-pressed', on); full.setAttribute('aria-label', on ? full.dataset.close : full.dataset.open);
        requestAnimationFrame(function () { fit(); track.scrollLeft = i * track.clientWidth; track.focus({ preventScroll: true }); if (!on) deck.scrollIntoView({ block: 'center' }); });
      };
      full.addEventListener('click', function () { setFull(!deck.classList.contains('is-full')); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && deck.classList.contains('is-full')) setFull(false); });
    }
    update();
  });
})();
