// Stamina version B: mobile menu, click tabs, no-widow text, and the product visuals on the platform pages.
// There are no scroll effects in this version.
(function () {
  var header = document.querySelector('[data-header]');
  var burger = document.querySelector('[data-burger]');
  var mobile = document.querySelector('[data-mobile]');
  if (header && burger && mobile) {
    burger.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    mobile.addEventListener('click', function (e) {
      if (e.target.closest('a[href]')) { header.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Opened straight from disk (file://), a link to a folder shows a file listing: point it at index.html.
  if (location.protocol === 'file:') {
    Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href');
      if (!/^(https?:|mailto:|tel:|#)/.test(h) && /\/(#.*)?$/.test(h)) a.setAttribute('href', h.replace(/\/(#.*)?$/, '/index.html$1'));
    });
  }

  // Tab groups (platform, built for): each tablist switches only its own panels.
  Array.prototype.forEach.call(document.querySelectorAll('[role="tablist"]'), function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function pick(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.classList.toggle('is-on', on);
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); pick(tabs[(i + 1) % tabs.length], true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      });
    });
  });

  // No widows: the last two words of every text block stay together, so a line never ends on one word.
  Array.prototype.forEach.call(document.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,figcaption,.menu-card small,.pp-rel-card small,.bf-stats span'), function (el) {
    if (el.querySelector('p,div,ul,ol,h1,h2,h3,h4,textarea,input')) return;
    // headings of two or three words are left to wrap freely, or the joined pair can overflow its column
    if (/^H[1-4]$/.test(el.tagName) && el.textContent.trim().split(/\s+/).length <= 3) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var last = null, n;
    while ((n = walker.nextNode())) { if (/\S/.test(n.nodeValue)) last = n; }
    if (!last) return;
    var m = last.nodeValue.match(/^([\s\S]*\S)[ \t\n\r]+(\S+)(\s*)$/);
    if (!m) return;
    var prev = m[1].split(/[ \t\n\r]+/).pop();
    if (prev.length + m[2].length > 22) return;                 // very long pairs could overflow a narrow screen
    last.nodeValue = m[1] + '\u00A0' + m[2] + m[3];
  });

  // Platform pages. Without this part (or with reduced motion) every visual simply shows its finished state.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  // Capability and step visuals: each plays once when it scrolls into view, then rests.
  var vz = Array.prototype.slice.call(document.querySelectorAll('.vz:not(.hf-scene):not(.hs)'));
  if (vz.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        el.classList.add('run');
        setTimeout(function () { el.classList.remove('run'); }, 6500);
      });
    }, { threshold: 0.5 });
    vz.forEach(function (el) { io.observe(el); });
  }

  // Hero flow: steps through the page's three "How it works" screens while it is on screen; a step can be clicked.
  var hf = document.querySelector('.hf');
  if (!hf || hf.querySelector('.hs')) return;      // version C: hs.js drives the newer hero scenes
  var steps = Array.prototype.slice.call(hf.querySelectorAll('.hf-steps li'));
  var groups = Array.prototype.slice.call(hf.querySelectorAll('.hf-grp, .hf-scene'));
  if (!steps.length || steps.length !== groups.length) return;
  var timer = 0, cur = 0, paused = false;
  function show(i) {
    clearTimeout(timer);
    cur = i;
    steps.forEach(function (li, k) { li.classList.remove('on'); li.classList.toggle('done', k < i); });
    groups.forEach(function (g, k) { g.classList.remove('run'); g.classList.toggle('done', k < i); });
    void hf.offsetWidth;                                         // restart the progress line and the screen
    steps[i].classList.add('on');
    groups[i].classList.add('run');
    timer = setTimeout(function () { show((i + 1) % groups.length); }, +steps[i].getAttribute('data-t'));
  }
  steps.forEach(function (li, k) { li.addEventListener('click', function () { paused = false; show(k); }); });
  hf.classList.add('live');
  show(0);
  new IntersectionObserver(function (en) {
    if (!en[0].isIntersecting) { paused = true; clearTimeout(timer); }
    else if (paused) { paused = false; show(cur); }
  }, { threshold: 0.15 }).observe(hf);
})();

/* The section before the closing band holds once it reaches the middle of the screen, while the band and the footer slide over it (see .stick in b.css). */
(function () {
  var cta = document.querySelector('.cta'), sec = cta && cta.previousElementSibling;
  while (sec && sec.nodeType === 1 && sec.tagName !== 'SECTION') sec = sec.previousElementSibling;
  if (!sec) return;
  var head = document.querySelector('.site-header');
  function fit() {                                             // it holds once it is in the middle of the screen below the header; a section too tall for that, once its end is in view
    var top = head ? head.offsetHeight : 0, H = sec.offsetHeight, vh = window.innerHeight;
    sec.style.setProperty('--stick', Math.round(H > vh - top ? vh - H : top + (vh - top - H) / 2) + 'px');
  }
  sec.classList.add('stick');
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(sec);
})();

/* The four platform mock-ups play (see "the four platform mock-ups play" in b.css). */
(function () {
  var wrap = document.querySelector('.ppanels');
  if (!wrap || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var cards = Array.prototype.slice.call(wrap.querySelectorAll('.pcard'));
  cards.forEach(function (card) {                               // each line's place in the order it comes in
    Array.prototype.forEach.call(card.querySelectorAll('.mock-row, .fnode, .flink, .fadd'), function (el, i) { el.style.setProperty('--i', i); });
  });
  var seen = false, loop = 0;
  function play() {
    clearInterval(loop);
    cards.forEach(function (card) {
      var m = card.querySelector('.mock');
      if (!m) return;
      m.classList.remove('play');
      if (seen && card.classList.contains('is-on')) { void m.offsetWidth; m.classList.add('play'); }
    });
    if (seen) loop = setInterval(play, 9000);
  }
  new IntersectionObserver(function (en) {
    var now = en[0].isIntersecting;
    if (now === seen) return;
    seen = now;
    if (seen) play(); else clearInterval(loop);
  }, { threshold: 0.3 }).observe(wrap);
  // a tab was picked: the tab code switches .is-on, this starts the newly shown mock-up
  var open = wrap.querySelector('.pcard.is-on');
  new MutationObserver(function () {
    var cur = wrap.querySelector('.pcard.is-on');
    if (cur !== open) { open = cur; play(); }
  }).observe(wrap, { attributes: true, attributeFilter: ['class'], subtree: true });
})();
