// The hero's background: the runner on the track, made of loose dots, that assemble into an even grid as you scroll.
// Version H: the text stays clear. The headline, subtext and chat bar sit high in the hero; the runner stands in the
// middle BELOW them, his head behind the chat bar and his feet on the track above the product window (dots-hero.css
// makes the room). The dots fly in from outside on load.
// (This is option 2 of the five tried on the hero options page, site-e/heroes.js; the other four are not in this version.)
// Styles are in dots-hero.css; the section carries class="hero ho-2".
(function () {
  var hero = document.querySelector('.hero'), bg = hero && hero.querySelector('.hero-bg'), frame = hero && hero.querySelector('.frame');
  if (!bg || !frame) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, fl = 0, fr = 0, wide = false;

  function ease(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
  function measure() {
    var b = bg.getBoundingClientRect(), f = frame.getBoundingClientRect();
    W = Math.round(b.width); H = Math.round(b.height);
    fl = Math.round(f.left - b.left); fr = Math.round(f.right - b.left);
    wide = window.innerWidth >= 1280;                           // the frame lines are only drawn from this width up
  }

  /* 2. Dots that assemble: the runner on the track, made of loose dots. The runner is the photo's runner (version A's
     hero photo, as the tone map in stadium-map.js: dots land where he is dark), not a drawing; the lane lines of the
     track are laid out as rows of dots. The stadium's columns and arches are not shown (removed at the user's request);
     the stadium picture is still used to size and place the runner as he stands in the photo. As you scroll, every dot
     leaves the picture and takes its place in a plain even grid, and the rest of the grid's dots grow in around them. */
  var maps = null, arrived = false;      // arrived: the fly-in on load has played; a rebuild after a resize does not replay it
  function loadMaps(done) {
    if (maps) return done();
    var a = new Image(), b = new Image(), left = 2;
    function ok() { if (!--left) { maps = { stadium: a, runner: b }; done(); } }
    a.onload = b.onload = ok;
    a.src = window.STADIUM_MAP; b.src = window.STADIUM_RUNNER.src;
  }
  function dots() {
    var cv = document.createElement('canvas');
    cv.className = 'ho-canvas ho-fade';
    bg.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2), g = cv.getContext('2d');
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var GAP = W < 700 ? 7 : 8;        // the grid the dots end up in
    var Q = 1;                        // the picture is read every Q pixels
    var BEHIND = 0.3;                 // dots behind the text are drawn at this share of the others' opacity
    var DOWN = 22;                    // he is set this much lower than that (the user asked): his feet come down to the product window, his crown to the bar's top edge
    var HEAD_UP = 12;                 // how far the runner's crown shows above the top of the chat bar
    var ARRIVE = 1.5, ARRIVE_SPREAD = 0.9;      // on load: seconds a dot takes to fly in from outside the hero, and the spread of their starting times
    var TRACK = 0.70;                 // the track starts this far down the picture (the foot of the columns)
    var LANES = [14, 34, 60, 92, 130, 174, 224];      // the lane lines: how far below the foot of the columns each one is at the middle of the screen (they spread out as they come nearer)
    var FINISH = 0.30;                // where the finish line crosses the far lane, as a share of half the picture's width to the right of the middle
    var START = 0.36;                 // the same for the first start mark, to the left
    var GRAIN = 1500;                  // square pixels of track to one dot of surface scatter
    var LANE_STEP = 3;              // gap between the dots of a lane line
    var TRACK_ROAM = 0.03;             // lane dots wander this share of the others' distance, so the lines stay lines
    var ROAM = 9;                     // how far a dot wanders from its place in the picture, CSS pixels
    var RUNNER_AREA = 2.2;             // square pixels of the runner's darkest tone to one dot: many small dots, so his outline and limbs are sharp
    var RUNNER_TONE = 1.5;            // how strongly his lighter parts get fewer dots: this is what shows the modelling of the body, not just a silhouette
    var RUNNER_ROAM = 0.015;           // his dots wander this share of the others' distance, so the detail holds
    var RUNNER_DOT = 0.62;            // the size of his dots against the others'
    var RUNNER_INK = 3.1;
    var TRACK_DOT = 0.72, TRACK_INK = 1.7;      // the track's dots: smaller and darker than the grid's, so the lines are fine and sharp
    var TICK = 92;                    // a short mark across every lane line at this spacing, staggered from lane to lane             // and their opacity against the others'
    var FEET = 0.88, CROWN = 0.28, CROWN_PAD = 36, FOCUS = 0.279, ASP = 640 / 360;      // how the picture sits in the hero: as stadium.js (version C), but laid lower on the product window so more of the track shows above it
    var raf = 0, alive = true, list = [], words = [], born = 0, flying = !arrived && !still;
    // 0 on the text (each line of the headline and subtext), rising to 1 a little way off. Dots are NOT cleared from behind the text
    // (that erased the runner, who stands there): the ones behind it are only drawn fainter
    function open(x, y) {
      var best = 1e9;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], dx = x < w[0] ? w[0] - x : x > w[2] ? x - w[2] : 0, dy = y < w[1] ? w[1] - y : y > w[3] ? y - w[3] : 0, d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      return ease(Math.sqrt(best) / 30);
    }

    function build() {
      var br = bg.getBoundingClientRect(), win = hero.querySelector('.dm-win');
      var top = win ? win.getBoundingClientRect().top - br.top : 0.86 * H;       // top edge of the product window: the track is laid on it
      if (top > 0.9 * H || top < 0.3 * H) top = 0.86 * H;
      var dH = Math.min(Math.max(H, W / ASP), (top - CROWN_PAD) / (FEET - CROWN)), dW = dH * ASP;
      var offX = dW <= W ? (W - dW) / 2 : Math.min(0, Math.max(W - dW, W / 2 - FOCUS * dW)), offY = Math.min(0, top - FEET * dH);
      var w = Math.ceil(W / Q), h = Math.ceil(H / Q), c = document.createElement('canvas');
      c.width = w; c.height = h;
      var k = c.getContext('2d', { willReadFrequently: true });
      k.imageSmoothingQuality = 'high';
      function read(draw) { k.fillStyle = '#FFFFFF'; k.fillRect(0, 0, w, h); draw(); return k.getImageData(0, 0, w, h).data; }
      // the runner: the size he is against this stadium, standing on the same line of the track, in the middle of the screen
      // the runner: in the middle of the screen, below the text. His crown just clears the top of the chat bar, so his head
      // is behind the bar, and his feet are on the track just above the product window. He is sized to fill that height.
      var B = window.STADIUM_RUNNER.box, bar = hero.querySelector('.prompt').getBoundingClientRect();
      var runTop = bar.top - br.top - HEAD_UP, S = Math.max(120, top - 30 - runTop);
      var k2 = Math.min(S / ((B[3] - B[1]) * dH), 0.92 * W / ((B[2] - B[0]) * dW)), pw = k2 * dW, ph = k2 * dH;      // never wider than the screen
      var runW = (B[2] - B[0]) * pw, runX = (W - runW) / 2;
      S = (B[3] - B[1]) * ph; runTop = top - 30 - S + DOWN;
      var rd = read(function () { k.drawImage(maps.runner, (runX - B[0] * pw) / Q, (runTop - B[1] * ph) / Q, pw / Q, ph / Q); });
      // where the lines of the headline and subtext are
      words = [];
      Array.prototype.forEach.call(hero.querySelectorAll('h1, .hero-sub'), function (elx) {
        var tw = document.createTreeWalker(elx, NodeFilter.SHOW_TEXT), nd, rg = document.createRange();
        while ((nd = tw.nextNode())) {
          rg.selectNodeContents(nd);
          Array.prototype.forEach.call(rg.getClientRects(), function (q) { if (q.width > 1) words.push([q.left - br.left - 14, q.top - br.top - 6, q.right - br.left + 14, q.bottom - br.top + 6]); });
        }
      });
      var side = Math.min(0.09 * dW, 3 * Math.max(0, offX)), end = Math.min(H, offY + dH), from = Math.min(0.72 * H, end - 80);
      // how many dots each spot of the picture is owed
      var wt = new Float32Array(w * h), sum = 0, n, x, y;
      for (y = 0, n = 0; y < h; y++) for (x = 0; x < w; x++, n++) {
        var X = (x + 0.5) * Q, Y = (y + 0.5) * Q;
        var fade = ease(Y / 32) * ease((end - Y) / (end - from));
        if (side > 0) fade *= ease((X - offX) / side) * ease((offX + dW - X) / side);       // a picture narrower than the screen fades out at its sides
        var rn = 1 - rd[n * 4] / 255; rn = rn < 0.3 ? 0 : rn - 0.12;      // nothing from the soft halo around him: his edge is a clean cut
        sum += (wt[n] = Math.pow(Math.min(1, rn / 0.88), RUNNER_TONE) * fade);                    // the runner only: the columns and arches were taken out at the user's request
      }
      // the track. The photo's track is wet ground with pale lines: as loose dots it is only blotches. So the ground is left
      // empty and the lane lines are laid out as rows of dots, bowed the way the photo's are (the far bend is highest in the
      // middle and comes down towards you at the sides). The runner stands on them.
      var cols = Math.ceil(W / GAP), rows = Math.ceil(H / GAP), N = cols * rows, pts = [], acc = 0, i;
      var foot = offY + TRACK * dH, cxm = W / 2, half = dW / 2, K = LANES.length;
      // a place on the track: kf counts lane lines from the far one (0) to the near one, fractions fall between lines
      function depth(kf) { var a = Math.min(K - 2, Math.max(0, Math.floor(kf))); return LANES[a] + (LANES[a + 1] - LANES[a]) * (kf - a); }
      function laneY(kf, x) { var d = depth(kf), uu = (x - cxm) / half; return foot + d + (0.55 * d + 12) * uu * uu; }
      // a line that crosses the lanes, like a finish line: it leans outwards as it comes nearer, as lines on the ground do
      function crossX(u0, kf) { return cxm + u0 * half * (1 + 0.1 * kf); }
      function add(x, y, jit, strong) {                          // strong: drawn like the runner's own dots (the streaks), not like the track's
        if (y > H - 6 || x < -4 || x > W + 4) return;
        var lf = ease((H - y) / 150);                                  // thins out towards the bottom of the hero
        if (side > 0) lf *= ease((x - offX) / side) * ease((offX + dW - x) / side);
        var rp = Math.min(w * h - 1, Math.max(0, ((y / Q) | 0) * w + ((x / Q) | 0)));
        if (Math.random() > lf || rd[rp * 4] < 200) return;            // not through the runner
        pts.push({ x: x + (Math.random() - 0.5) * jit * 0.2, y: y + (Math.random() - 0.5) * jit * 0.2, tr: !strong, run: !!strong });      // almost no scatter: crisp lines
      }
      // dots at even gaps along a path given as fn(t) -> [x, y], t from t0 to t1
      function along(fn, t0, t1, gap, jit) {
        var prev = fn(t0), carry = gap, steps = 600;
        for (var q2 = 1; q2 <= steps; q2++) {
          var pt = fn(t0 + (t1 - t0) * q2 / steps), seg = Math.sqrt((pt[0] - prev[0]) * (pt[0] - prev[0]) + (pt[1] - prev[1]) * (pt[1] - prev[1]));
          carry += seg; prev = pt;
          while (carry >= gap) { carry -= gap; add(pt[0], pt[1], jit); }
        }
      }
      // 1 the lane lines; the far and near edges of the track are double
      for (var L = 0; L < K; L++) {
        (function (L) {
          along(function (t) { return [t, laneY(L, t)]; }, -4, W + 4, LANE_STEP, 0.8);
          if (L === 0) along(function (t) { return [t, laneY(0, t) - 4]; }, -4, W + 4, LANE_STEP, 0.8);
          if (L === K - 1) along(function (t) { return [t, laneY(L, t) + 6]; }, -4, W + 4, LANE_STEP, 0.8);
        })(L);
      }
      // 1b short marks across each lane line, and a dashed centre line down every lane
      for (L = 0; L < K; L++) for (var tx = (L % 2) * TICK / 2; tx < W; tx += TICK) for (var ty = -5; ty <= 5; ty += 2.5) add(tx, laneY(L, tx) + ty, 0);
      for (L = 0; L < K - 1; L++) for (tx = 0; tx < W; tx += 3) { if ((tx % 36) < 14) add(tx, laneY(L + 0.5, tx), 0); }
      // 1c streaks behind the runner, to show the force of his push-off: rows of dots trailing back from his trailing edge
      // (found in the photo's tone map, row by row). They are longest and closest together low down, at the driving leg and
      // foot, shorter higher up; each one thins out towards its tail.
      var sc = S / 300, yEnd = Math.min(H - 8, runTop + S), yStart = Math.max(runTop + 0.2 * S, bar.bottom - br.top + 10);
      for (var sy2 = yStart; sy2 < yEnd; sy2 += (sy2 > runTop + 0.72 * S ? 3.5 : 7) * Math.max(0.7, sc)) {
        if (Math.random() < 0.3) continue;
        var ry = Math.min(h - 1, Math.round(sy2 / Q)), edge = -1;
        for (var rx2 = Math.max(0, Math.floor(runX / Q)); rx2 < Math.min(w, Math.ceil((runX + runW) / Q)); rx2++) if (rd[(ry * w + rx2) * 4] < 150) { edge = rx2 * Q; break; }
        if (edge < 0) continue;
        var tt = (sy2 - runTop) / S, len = (80 + Math.random() * 190) * (0.4 + 1.2 * tt * tt) * sc, sx2 = edge - 5 - Math.random() * 12 * sc;
        for (var dd2 = 0; dd2 < len; dd2 += 2.6 + dd2 * 0.035) if (Math.random() < 1 - Math.pow(dd2 / len, 1.4)) add(sx2 - dd2, sy2 + dd2 * 0.05, 0, true);      // a touch downwards as they trail: he is driving up and forward
      }
      // 2 the finish line, ahead of the runner: three rows of dots across every lane
      [FINISH, FINISH + 0.006, FINISH + 0.012].forEach(function (u0) {
        along(function (t) { return [crossX(u0, t), laneY(t, crossX(u0, t))]; }, 0, K - 1, 3.2, 0.5);
      });
      // (lane numbers in dot-matrix figures were tried here: at this size they were unreadable smudges, so they are left out)
      // 3 staggered start marks behind the runner: a short bar across each lane, each one further round the bend
      for (L = 0; L < K - 1; L++) {
        (function (L) {
          var u0 = -(START + L * 0.045);
          along(function (t) { return [crossX(u0, t), laneY(t, crossX(u0, t))]; }, L + 0.08, L + 0.92, 3.2, 0.5);
        })(L);
      }
      // 4 the surface: a light scatter of dots between the lines, denser close to each line, so the lanes read as ground
      var grains = Math.round(W * (depth(K - 1) - depth(0)) / GRAIN);
      for (var gq = 0; gq < grains; gq++) {
        var gx2 = Math.random() * W, gk = Math.random() * (K - 1), near = Math.abs(gk - Math.round(gk));
        if (Math.random() < near * 1.6) continue;
        add(gx2, laneY(gk, gx2), 0);
      }
      // deal the rest of the dots out over the picture: in all, one for every place in the final grid
      var per = Math.max(RUNNER_AREA / (Q * Q), sum / Math.max(1, 0.8 * N - pts.length));                             // one dot for every RUNNER_AREA square pixels of solid runner
      for (n = 0; n < wt.length && pts.length < N; n++) {
        acc += wt[n];
        while (acc >= per && pts.length < N) { acc -= per; pts.push({ x: ((n % w) + Math.random()) * Q, y: (((n / w) | 0) + Math.random()) * Q, tr: false, run: true }); }
      }
      // give each dot of the picture a place in the final grid: the place it is standing on, or the nearest free one
      var taken = new Uint8Array(cols * rows);
      function place(px, py) {
        var c0 = Math.min(cols - 1, Math.max(0, (px / GAP) | 0)), r0 = Math.min(rows - 1, Math.max(0, (py / GAP) | 0));
        for (var d = 0; d < Math.max(cols, rows); d++) {
          for (var rr = r0 - d; rr <= r0 + d; rr++) {
            if (rr < 0 || rr >= rows) continue;
            var edge = rr === r0 - d || rr === r0 + d;
            for (var cc = c0 - d; cc <= c0 + d; cc += edge ? 1 : Math.max(1, 2 * d)) {
              if (cc < 0 || cc >= cols || taken[rr * cols + cc]) continue;
              taken[rr * cols + cc] = 1;
              return rr * cols + cc;
            }
          }
        }
        return -1;
      }
      list = [];
      for (i = 0; i < pts.length; i++) {
        var at = place(pts[i].x, pts[i].y);
        if (at < 0) break;
        list.push({ sx: pts[i].x, sy: pts[i].y, gx: ((at % cols) + 0.5) * GAP, gy: (((at / cols) | 0) + 0.5) * GAP, lag: Math.random(), roam: pts[i].tr ? TRACK_ROAM : pts[i].run ? RUNNER_ROAM : 1, run: !!pts[i].run, tr: !!pts[i].tr, spare: false, ox: 0, oy: 0, late: 0, ph: Math.random() * 6.28, f1: 0.35 + Math.random() * 0.5, f2: 0.25 + Math.random() * 0.45 });
      }
      if (flying) {                                              // where each dot comes from on load: outside the hero, out along the line from the runner through its place
        var far = Math.sqrt(W * W + H * H) + 30, mx = runX + runW / 2, my = runTop + S / 2;
        for (i = 0; i < list.length; i++) {
          var ang = Math.atan2(list[i].sy - my, list[i].sx - mx) + (Math.random() - 0.5) * 0.9, reach = far + Math.random() * 220;
          list[i].ox = mx + Math.cos(ang) * reach; list[i].oy = my + Math.sin(ang) * reach;
          list[i].late = Math.random() * ARRIVE_SPREAD + (list[i].run ? 0 : 0.25);
        }
      }
      // every other place in the grid gets a dot that is not part of the picture: it is not there at rest, and grows in
      // where it stands as the picture comes apart
      for (i = 0; i < taken.length; i++) {
        if (taken[i]) continue;
        var sx0 = ((i % cols) + 0.5) * GAP, sy0 = (((i / cols) | 0) + 0.5) * GAP;
        list.push({ sx: sx0, sy: sy0, gx: sx0, gy: sy0, lag: Math.random(), roam: 0, spare: true, ox: 0, oy: 0, late: 0, ph: 0, f1: 0, f2: 0 });
      }
    }
    function draw(now) {
      raf = 0;
      if (!alive) return;
      var p = Math.min(1, window.scrollY / (H * 0.55)), t = still ? 0 : now / 1000;
      if (flying) { if (!born) born = t; else if (t - born > ARRIVE + ARRIVE_SPREAD + 0.6) { flying = false; arrived = true; } }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      var back = new Path2D(), front = new Path2D(), rback = new Path2D(), rfront = new Path2D();      // dots behind the text, and the rest; the runner's own dots apart
      for (var i = 0; i < list.length; i++) {
        var o = list[i], q = ease(p * 1.5 - o.lag * 0.5), x = o.sx + (o.gx - o.sx) * q, y = o.sy + (o.gy - o.sy) * q;
        if (flying && !o.spare) {                                   // on load: flying in, slowing as it lands
          var e = (t - born - o.late) / ARRIVE;
          if (e <= 0) continue;
          if (e < 1) { e = 1 - Math.pow(1 - e, 3); x = o.ox + (x - o.ox) * e; y = o.oy + (y - o.oy) * e; }
        }
        if (y < -2 || y > H + 2) continue;
        var rad = (1.15 - 0.3 * q) * (1 - q * (1 - ease((H - y) / 160 + 0.15))) * (o.spare ? q : 1);      // as a grid: gone by the bottom
        if (q < 1 && !still) {                                      // each dot wanders freely around its place in the picture, on its own slow path
          var am = (1 - q) * ROAM * o.roam;
          x += am * (0.62 * Math.sin(t * o.f1 + o.ph) + 0.38 * Math.sin(t * o.f2 + o.ph * 2.3 + o.sy * 0.012));
          y += am * (0.62 * Math.cos(t * o.f2 + o.ph * 1.7) + 0.38 * Math.sin(t * o.f1 * 0.7 + o.ph * 3.1 + o.sx * 0.012));
        }
        if (rad < 0.2) continue;
        var hid = open(x, y) < 0.35, pth = o.run ? (hid ? rback : rfront) : (hid ? back : front);
        if (o.run) rad *= RUNNER_DOT + (1 - RUNNER_DOT) * q;
        else if (o.tr) rad *= TRACK_DOT + (1 - TRACK_DOT) * q;
        pth.moveTo(x + rad, y); pth.arc(x, y, rad, 0, 6.2832);
      }
      var al = 0.26 - 0.06 * ease(p);                             // a light grey picture, fainter still as a grid
      g.fillStyle = '#141414';
      var tal = al * (TRACK_INK + (1 - TRACK_INK) * ease(p * 1.4));      // the track's lines are stronger as a picture, the same as the rest once in the grid
      g.globalAlpha = tal; g.fill(front);
      g.globalAlpha = tal * BEHIND; g.fill(back);
      var ral = al * (RUNNER_INK + (1 - RUNNER_INK) * ease(p * 1.4));      // his dots are stronger as a figure, the same as the rest once in the grid
      g.globalAlpha = ral; g.fill(rfront);
      g.globalAlpha = ral * BEHIND; g.fill(rback);
      if (!still && (flying || (p < 1 && window.scrollY < H))) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }
    loadMaps(function () {
      if (!alive) return;
      build();
      window.addEventListener('scroll', kick, { passive: true });
      kick();
    });
    return function () { alive = false; cancelAnimationFrame(raf); window.removeEventListener('scroll', kick); };
  }

  var undo = null;
  function show() {
    if (undo) undo();
    while (bg.firstChild) bg.removeChild(bg.firstChild);
    measure();
    undo = dots();
  }
  var rt = 0, lw = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lw) return;                         // a phone's address bar hiding is not a resize worth redrawing for
    lw = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(show, 150);
  });
  if (document.readyState === 'complete') show(); else window.addEventListener('load', show);
})();
