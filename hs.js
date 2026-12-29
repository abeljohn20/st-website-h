/* Version C: version A's platform.js (2026-12-29), hero scenes only. */
/* Platform pages.
   1. Vignettes (.vz): play while on screen and replay on a loop.
   2. Hero flow (.hf): plays the page's three steps in turn (one screen each, or a chat thread),
      scales the screens to the window and drives the pointer; a step can be clicked.
   With reduced motion on, everything simply shows its finished state. */
(function () {
  var hf = document.querySelector('.hf');
  var stage = hf && hf.querySelector('.hf-stage');
  function fit() { if (stage) stage.style.setProperty('--z', Math.min(1.2, (stage.clientWidth - 28) / 540).toFixed(3)); }
  fit();
  window.addEventListener('resize', fit);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function play(el) { el.classList.remove('run'); void el.offsetWidth; el.classList.add('run'); }

  var els = [];      // version C: b.js plays the small panels; this file only drives the hero scenes
  if (els.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var el = en.target;
        if (en.isIntersecting && !el._loop) { play(el); el._loop = setInterval(function () { play(el); }, 7000); }
        else if (!en.isIntersecting && el._loop) { clearInterval(el._loop); el._loop = 0; el.classList.remove('run'); }
      });
    }, { threshold: 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }
  if (!hf) return;

  /* The pointer: data-p is "x,y@t;key@t;...", a start point then the elements (data-k) it clicks, with times in seconds. */
  var EASE = 'cubic-bezier(.4,0,.2,1)';
  function spot(el, scene, unit) {
    var x = el.offsetWidth / 2, y = el.offsetHeight / 2, n = el;
    while (n && n !== scene) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n === scene ? { x: x / unit, y: y / unit } : null;
  }
  function pointers(scene, total) {
    if (!scene.animate) return;
    var unit = scene.offsetWidth / 540 || 1;
    Array.prototype.forEach.call(scene.querySelectorAll('.hs-cur'), function (c) {
      if (c._a) c._a.cancel();
      var pts = c.getAttribute('data-p').split(';').map(function (s) {
        var p = s.split('@'), xy = p[0].split(','), el, at;
        if (xy.length === 2 && !isNaN(xy[0])) return { x: +xy[0], y: +xy[1], t: +p[1] };
        el = scene.querySelector('[data-k="' + p[0] + '"]');
        at = el && spot(el, scene, unit);
        return at ? { x: at.x, y: at.y, t: +p[1] } : null;
      }).filter(Boolean);
      if (pts.length < 2) return;
      var kf = [], last = 0;
      function add(p, t, o, s) {
        last = Math.max(last, Math.min(1, t / total));
        kf.push({ offset: last, opacity: o, easing: EASE, transform: 'translate(' + (p.x - 4) + 'px,' + (p.y - 2) + 'px) scale(' + (s || 1) + ')' });
      }
      add(pts[0], 0, 0);
      add(pts[0], pts[0].t, 0);
      add(pts[0], pts[0].t + 0.15, 1);
      for (var i = 1; i < pts.length; i++) {
        add(pts[i], pts[i].t - 0.08, 1);
        add(pts[i], pts[i].t, 1, 0.8);
        add(pts[i], pts[i].t + 0.12, 1);
        add(pts[i], pts[i].t + 0.3, 1);
      }
      add(pts[pts.length - 1], total, 1);
      c._a = c.animate(kf, { duration: total * 1000, fill: 'both' });
    });
  }

  var steps = Array.prototype.slice.call(hf.querySelectorAll('.hf-steps li'));
  var groups = Array.prototype.slice.call(hf.querySelectorAll('.hf-grp, .hs'));
  var timer = 0;
  function show(i) {
    var ms = +steps[i].getAttribute('data-t');
    clearTimeout(timer);
    steps.forEach(function (li, k) { li.classList.remove('on'); li.classList.toggle('done', k < i); });
    groups.forEach(function (g, k) { g.classList.remove('run'); g.classList.toggle('done', k < i); });
    void hf.offsetWidth;                 // restart the progress line and the screen
    steps[i].classList.add('on');
    groups[i].classList.add('run');
    pointers(groups[i], ms / 1000);
    timer = setTimeout(function () { show((i + 1) % groups.length); }, ms);
  }
  steps.forEach(function (li, k) { li.addEventListener('click', function () { show(k); }); });
  hf.classList.add('live');
  show(0);
})();
