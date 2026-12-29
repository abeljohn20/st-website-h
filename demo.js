/* Product demo after the hero: plays a scripted agent chat in the app window, then loops. */
(function () {
  var win = document.querySelector('[data-demo]');
  if (!win || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return; // static final state
  var thread = win.querySelector('[data-thread]'), send = win.querySelector('[data-send]');
  var work = win.querySelector('[data-s="work"]'), label = work.querySelector('[data-worklabel]'), timer = work.querySelector('[data-timer]');
  var steps = [].slice.call(win.querySelectorAll('[data-step]'));
  var streams = [].slice.call(win.querySelectorAll('[data-stream]'));
  streams.forEach(function (p) {
    p.innerHTML = p.textContent.trim().split(/\s+/).map(function (w) { return '<span class="dw">' + w + '</span>'; }).join(' ');
  });
  var visible = false, running = false, tick = 0, t0 = 0;
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function show(k) { var e = win.querySelector('[data-s="' + k + '"]'); e.classList.add('on'); follow(); return e; }
  function follow() { thread.scrollTo({ top: thread.scrollHeight, behavior: 'smooth' }); }
  async function stream(k) {
    var ws = show(k).querySelectorAll('.dw');
    for (var i = 0; i < ws.length; i++) { ws[i].classList.add('in'); if (i % 6 === 0) follow(); await wait(42); }
  }
  function reset() {
    win.classList.remove('has-panel');
    [].forEach.call(win.querySelectorAll('.dm-i'), function (e) { e.classList.remove('on'); });
    [].forEach.call(win.querySelectorAll('.dw'), function (e) { e.classList.remove('in'); });
    steps.forEach(function (s) { s.classList.remove('run', 'done'); });
    thread.scrollTop = 0;
  }
  async function play() {
    running = true;
    reset(); win.classList.remove('is-out');
    await wait(700); show('user');
    await wait(800);
    label.textContent = 'Working'; timer.textContent = '0s'; work.classList.add('live'); send.classList.add('busy'); show('work');
    t0 = Date.now(); tick = setInterval(function () { timer.textContent = Math.round((Date.now() - t0) / 1000) + 's'; }, 250);
    await wait(700); await stream('say1');
    await wait(300); show('steps');
    for (var i = 0; i < steps.length; i++) { steps[i].classList.add('run'); await wait(1050); steps[i].classList.remove('run'); steps[i].classList.add('done'); }
    await wait(250); await stream('say2');
    clearInterval(tick); label.textContent = 'Worked'; work.classList.remove('live'); send.classList.remove('busy');
    await wait(350); show('exec'); await wait(300); show('card');
    await wait(900); win.classList.add('has-panel'); setTimeout(follow, 750);
    await wait(6500);
    win.classList.add('is-out'); await wait(600);
    running = false;
    if (visible) play();
  }
  win.classList.add('is-anim'); reset();
  new IntersectionObserver(function (e) {
    visible = e[0].isIntersecting;
    if (visible && !running) play();
  }, { threshold: 0.35 }).observe(win);
})();
