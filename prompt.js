// The hero's prompt box types out example requests while it is empty, the way an AI chat input does: one request is
// typed letter by letter with a caret, held, wiped, and the next one starts. It stops the moment the visitor types
// and picks up again if they clear the box. Reduced motion: the fixed placeholder stays.
(function () {
  var form = document.querySelector('.prompt[data-prompt]'), input = form && form.querySelector('input');
  if (!input || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var LINES = [
    'Find UK advisory firms that hired a VP Sales this quarter',
    'Enrich my inbound leads and route the hot ones to a rep',
    'Draft a three-step sequence for new sales leaders',
    'Follow up with everyone who opened the proposal'
  ];
  var rest = input.getAttribute('placeholder'), line = 0, n = 0, mode = 'wait', timer = 0, caret = true;
  function show() { input.setAttribute('placeholder', LINES[line].slice(0, n) + (caret ? '▍' : ' ')); }
  function step() {
    var wait;
    if (mode === 'wait') { mode = 'type'; n = 0; form.classList.add('is-typing'); wait = 300; }
    else if (mode === 'type') {
      n++; caret = true; show();
      wait = 26 + Math.random() * 44 + (LINES[line].charAt(n - 1) === ' ' ? 30 : 0);      // uneven, like typing
      if (n >= LINES[line].length) { mode = 'hold'; n = LINES[line].length; wait = 400; }
    }
    else if (mode === 'hold') { caret = !caret; show(); wait = 420; if (++step.blinks >= 5) { step.blinks = 0; mode = 'wipe'; } }
    else { n -= 3; caret = true; if (n <= 0) { n = 0; mode = 'wait'; line = (line + 1) % LINES.length; wait = 350; } else wait = 14; show(); }
    timer = setTimeout(step, wait);
  }
  step.blinks = 0;
  function start() { if (!timer && !input.value) timer = setTimeout(step, 1400); }
  function stop() { clearTimeout(timer); timer = 0; mode = 'wait'; form.classList.remove('is-typing'); input.setAttribute('placeholder', rest); }
  input.addEventListener('input', function () { if (input.value) stop(); else start(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  start();
})();
