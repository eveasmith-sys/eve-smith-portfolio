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

  /* Sticky nav shrinks on scroll */
  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Phones: fold the page links into a Menu button */
  var nav = document.querySelector('.topbar nav');
  if (bar && nav) {
    var links = Array.prototype.filter.call(nav.children, function (el) { return el.tagName === 'A'; });
    if (links.length) {
      var navBox = document.createElement('div');
      navBox.className = 'nav-links'; navBox.id = 'nav-links';
      nav.insertBefore(navBox, links[0]);
      links.forEach(function (l) { navBox.appendChild(l); });
      var lang = root.lang, word = lang === 'zh-Hant' ? '選單' : lang === 'zh-Hans' ? '菜单' : 'Menu';
      var mb = document.createElement('button');
      mb.type = 'button'; mb.className = 'menu-btn';
      mb.setAttribute('aria-controls', 'nav-links'); mb.setAttribute('aria-expanded', 'false');
      mb.innerHTML = '<svg class="i-menu" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg><svg class="i-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>' + word + '</span>';
      nav.insertBefore(mb, navBox);
      var setOpen = function (on) { bar.classList.toggle('menu-open', on); mb.setAttribute('aria-expanded', on ? 'true' : 'false'); };
      mb.addEventListener('click', function () { setOpen(mb.getAttribute('aria-expanded') !== 'true'); });
      navBox.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('click', function (e) { if (!nav.contains(e.target)) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    }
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
