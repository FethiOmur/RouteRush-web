/* "Everything else, already in the app": seven features, one white shape.
   The full stop of the heading drops off the sentence and becomes the main
   object of every scene: battle bar, race day, tab, runner, run card,
   heart, map style. It is one element, it never fades and is never swapped.
   Without this script the section is a plain, readable list. All words are in
   the page (build-locales.py translates HTML, not scripts). */
(function () {
  'use strict';
  var root = document.getElementById('more'); if (!root || !window.requestAnimationFrame) return;
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 900px)');
  var lang = document.documentElement.lang || 'en', saver = navigator.connection && navigator.connection.saveData;
  var track = $('.more-track'), stage = $('.more-stage'), white = $('.m-white'), box = $('.m-scenes'), head = $('.m-head');
  var cv = $('.m-city'), g = cv.getContext('2d'), live = $('.m-live');
  /* Scenes keep the number in their data-i, 2 to 8; 0 is the heading. There is no
     scene 1 any more, so these two arrays have a hole there. */
  function byNumber(els) { var a = []; els.forEach(function (e) { a[e.dataset.i - 1] = e; }); return a; }
  var steps = $$('.more-step button'), scenes = byNumber($$('.m-scene')), arts = byNumber($$('.m-copy article')), panes = $$('.m-pane');
  function T(k, v) { var e = document.querySelector('#scene-text [data-k="more-' + k + '"]'), s = e ? e.textContent.trim() : ''; return s.replace(/\{(\w+)\}/g, function (_, n) { return v[n]; }); }
  function num(v, d) { return v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  $$('[data-n]').forEach(function (e) { e.textContent = num(+e.textContent, +e.dataset.n); });
  function pace(v) { return Math.floor(v / 60) + "'" + (v % 60 < 10 ? '0' : '') + v % 60 + '"'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var out = function (t) { return 1 - Math.pow(1 - t, 3); }, io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ---------- the shape: one spring per edge, so it stretches in flight ---------- */
  var E = {}, rad = 0, radT = 0, placed = false, settled = true;
  ['l', 'r', 't', 'b'].forEach(function (k) { E[k] = { x: 0, v: 0, to: 0, k: 305, c: 34.9 }; });
  function lead(e, on) { e.k = on ? 305 : 126; e.c = on ? 34.9 : 22.4; }
  function aim(q, now) {
    var dx = q.x + q.w / 2 - (E.l.x + E.r.x) / 2, dy = q.y + q.h / 2 - (E.t.x + E.b.x) / 2;
    lead(E.r, dx > -4); lead(E.l, dx < 4); lead(E.b, dy > -4); lead(E.t, dy < 4);
    E.l.to = q.x; E.r.to = q.x + q.w; E.t.to = q.y; E.b.to = q.y + q.h; radT = q.r; settled = false;
    if (now || !placed || reduced.matches) { for (var k in E) { E[k].x = E[k].to; E[k].v = 0; } rad = radT; placed = true; }
    kick();
  }
  function off() { return Math.max(Math.abs(E.l.x - E.l.to), Math.abs(E.r.x - E.r.to), Math.abs(E.t.x - E.t.to), Math.abs(E.b.x - E.b.to)); }
  function spring(dt) {
    var n = Math.max(1, Math.round(dt * 120)), h = dt / n, fast = 0;
    while (n--) for (var k in E) { var e = E[k]; e.v += (e.k * (e.to - e.x) - e.c * e.v) * h; e.x += e.v * h; }
    for (k in E) fast = Math.max(fast, Math.abs(E[k].v));
    rad += (radT - rad) * (1 - Math.exp(-dt * 9));
    if (off() < .1 && fast < 2 && Math.abs(rad - radT) < .3) { for (k in E) { E[k].x = E[k].to; E[k].v = 0; } rad = radT; settled = true; }
  }
  var beat = 1;
  function paintShape() {
    var w = Math.max(1, E.r.x - E.l.x), h = Math.max(1, E.b.x - E.t.x), s = white.style;
    s.transform = 'translate(' + E.l.x.toFixed(2) + 'px,' + E.t.x.toFixed(2) + 'px)' + (beat !== 1 ? ' scale(' + beat.toFixed(4) + ')' : '');
    s.width = w.toFixed(2) + 'px'; s.height = h.toFixed(2) + 'px'; s.setProperty('--hx', (w / 2).toFixed(1) + 'px'); s.setProperty('--hy', (h / 2).toFixed(1) + 'px'); s.borderRadius = Math.min(rad, w / 2, h / 2).toFixed(2) + 'px';
  }

  /* ---------- layout ---------- */
  var W = 0, H = 0, S = 1, on = false, active = -1, token = 0, timers = [], tweens = [], arrived = false, seen = {};
  function rect(el) {
    var a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(), c = getComputedStyle(el).borderTopLeftRadius, r = parseFloat(c) || 0; if (/%/.test(c)) r = el.offsetWidth * r / 100;
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: r * (el.offsetWidth ? a.width / el.offsetWidth : 1) };
  }
  function slot(i) { return i ? $('[data-slot]', scenes[i - 1]) : $('.m-stop'); }
  var probe = document.createElement('i'), was = ''; probe.style.cssText = 'position:absolute;visibility:hidden;width:0;height:100vh;height:100svh'; root.appendChild(probe);
  function layout() {
    var fits = probe.offsetHeight >= 560; was = innerWidth + 'x' + probe.offsetHeight; if (fits !== on) { on = fits; root.classList.toggle('is-live', on); }
    if (!on) { leave(); active = -1; placed = false; return; }
    W = stage.clientWidth; H = stage.clientHeight;
    var tall = 0; arts.forEach(function (a) { tall = Math.max(tall, a.offsetHeight); }); stage.style.setProperty('--copy', tall + 'px');
    var n = narrow.matches, bw = n ? 350 : 1304, bh = n ? 360 : 496, bx = box.getBoundingClientRect();
    S = clamp(Math.min(bx.width / bw, bx.height / bh), .5, 1.35); stage.style.setProperty('--s', S.toFixed(4));
    city.size(); S4.ink = null;
    if (active >= 0) { var q = target(active); if (q) aim(q, true); }
    if (visible) read();
  }
  function target(i) { return i === 5 ? S5.spot() : rect(slot(i)); }

  /* ---------- clock ---------- */
  var raf = 0, last = 0, visible = false;
  function kick() { if (!raf && visible && on) { last = 0; raf = requestAnimationFrame(frame); } }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function tween(ms, fn, done, keep) {
    if (reduced.matches) { fn(1); if (done) done(); return; }
    var t = { t: 0, ms: ms, fn: fn, done: done, keep: keep }; tweens.push(t); kick(); return t;
  }
  function frame(now) {
    raf = 0; var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
    tweens.slice().forEach(function (t) {
      t.t += dt * 1000; var p = clamp(t.t / t.ms, 0, 1); t.fn(p);
      if (p === 1) { tweens.splice(tweens.indexOf(t), 1); if (t.done) t.done(); }
    });
    if (!settled) spring(dt);
    if (!arrived && active >= 0 && off() < 4) { arrived = true; if (active) scenes[active - 1].classList.add('is-there'); if (D[active].arrive) D[active].arrive(); }
    var more = D[active] && D[active].frame && D[active].frame(dt, now);
    paintShape();
    if (active >= 5 && active <= 7) city.draw(now);
    if (visible && on && (!settled || tweens.length || more || !arrived)) raf = requestAnimationFrame(frame); else last = 0;
  }
  function roll(el, a, b, ms, f) { tween(ms, function (t) { el.textContent = f(a + (b - a) * out(t)); }); }
  function leave() { token++; timers.forEach(clearTimeout); timers = []; tweens = tweens.filter(function (t) { return t.keep; }); beat = 1; }

  function enter(i) {
    if (i === active) return; var from = active, back = from >= 0 && D[from].leave; leave(); if (back) D[from].leave(i);
    active = i; arrived = false; root.setAttribute('data-at', i);
    panes.forEach(function (p) { p.classList.toggle('is-on', +p.dataset.for === i); });
    scenes.forEach(function (s, k) { s.classList.toggle('is-on', k === i - 1); s.classList.remove('is-there'); s.inert = k !== i - 1; });
    arts.forEach(function (a, k) { a.classList.toggle('is-on', k === i - 1); });
    head.classList.toggle('is-on', i === 0); mark();
    if (D[i].enter) D[i].enter(!!seen[i] || reduced.matches);
    if (i >= (narrow.matches ? 6 : 5)) S8.fetch();   /* two scenes ahead of the satellite map */
    var q = target(i); if (q) aim(q, from < 0);
    if (D[i].play) { if (seen[i] || reduced.matches) { if (D[i].end) D[i].end(); } else { var my = token; later(140, function wait() { if (my !== token) return; if (!arrived) { later(60, wait); return; } seen[i] = true; D[i].play(); }); } }
    kick();
  }
  /* The page chooses the scene; it never scrubs one. */
  var introH = 0, step = 1, moved = 0;
  function read() {
    if (!on) return; var y = -track.getBoundingClientRect().top; introH = H * (narrow.matches ? .3 : .34); step = H * (narrow.matches ? .66 : .8);
    var raw = y < introH ? 0 : 1 + (y - introH) / step, n = clamp(Math.floor(raw), 0, 7), at = active < 2 ? active : active - 1;
    if (active >= 0) {   /* a little slack at each border, so a scene never flickers */
      if (n - at === 1 && raw - n < .06) return;
      if (at - n === 1 && at - raw < .06) return;
    }
    if (n !== at) enter(n && n + 1);
    if (active === 8) S8.drift(clamp(raw - 7, 0, 1));
  }

  /* ---------- 2. the bar ---------- */
  var S2 = (function () {
    var sc = scenes[1], v = $$('[data-v]', sc);
    function show(t) {
      var f = [22320 + 1050 * t, 19840 - 1000 * t, .46 + .02 * t, .40 - .02 * t, 0]; f[4] = Math.round(f[0]) - Math.round(f[1]);
      v[0].textContent = num(Math.round(f[0]), 0); v[1].textContent = num(Math.round(f[1]), 0); v[2].textContent = num(f[2], 2); v[3].textContent = num(f[4], 0); v[4].textContent = num(f[3], 2);
    }
    function split(a, b) { sc.style.setProperty('--a', a); sc.style.setProperty('--b', b); }
    return {
      enter: function (done) { split(done ? 44 : 42, done ? 36 : 38); show(done ? 1 : 0); },
      play: function () { later(1100, function () { split(44, 36); aim(rect(slot(2))); tween(800, function (t) { show(out(t)); }); }); },
      end: function () { split(44, 36); show(1); aim(rect(slot(2))); }
    };
  })();

  /* ---------- 3. race day ---------- */
  var S3 = (function () {
    var sc = scenes[2], box3 = $('.s3-cols', sc), figs = $('.s3-figs', sc), line = $('.s3-line', sc), big = $('.s3-n', sc), name = $('.s3-name', sc), unit = $('.s3-u', sc), cols = [], labs = [], cur = 'full', wk = 18;
    /* Longest run of each week, from the app's own plan files (km; the first plan is in minutes). */
    var P = {
      first: { w: [25, 30, 35, 40], min: 1 },
      '5k': { w: [3, 4, 5, 3, 5.5, 6.5, 5, 5], ph: [['base', 3], ['build', 3], ['taper', 2]] },
      '10k': { w: [6, 7, 8, 6, 9, 11, 9, 10] },
      half: { w: [8, 10, 11, 8, 12, 13, 14, 10, 15, 16, 18, 11, 13, 21.1], ph: [['base', 4], ['strength', 4], ['sharpen', 4], ['taper', 2]] },
      full: { w: [10, 11.4, 13, 9, 14.5, 16.5, 18.5, 12.5, 17.5, 19.5, 21.1, 15, 24, 27, 30.5, 24, 16, 42.2], ph: [['base', 5], ['strength', 5], ['sharpen', 5], ['taper', 3]] }
    };
    function show(id, grow) {
      cur = id; var p = P[id], n = p.w.length, nar = narrow.matches, bw = nar ? 350 : 1304, tall = nar ? 190 : 380, pitch = Math.min(nar ? 64 : 120, bw / n), w = Math.min(44, pitch * .6), x0 = (bw - pitch * n) / 2, best = Math.max.apply(0, p.w), low = nar ? 20 : 40, top = p.min ? 4 : best, high = low + (tall - low) * (.5 + .5 * Math.sqrt(top / 42.2));
      while (cols.length < 18) { var c = document.createElement('i'), l = document.createElement('span'); box3.insertBefore(c, box3.lastElementChild); figs.appendChild(l); cols.push(c); labs.push(l); }
      var race = box3.lastElementChild;
      p.w.forEach(function (v, i) {
        var km = p.min ? v * .1 : v, h = low + (high - low) * Math.pow(km / top, .85), x = x0 + pitch * i + (pitch - w) / 2, el = i === n - 1 ? race : cols[i];
        el.style.width = w + 'px'; el.style.left = x + 'px'; el.style.borderRadius = w / 2 + 'px'; el.style.transitionDelay = grow && el !== race ? (n - i) * 24 + 'ms' : '0ms'; el.style.height = h + 'px';
        labs[i].style.left = (i === n - 1 ? x + w : x + w / 2) + 'px'; labs[i].textContent = pitch < 34 && i && i < n - 1 && v !== best && v !== p.w[n - 4] ? '' : num(v, v % 1 ? 1 : 0); labs[i].className = i === n - 1 ? 'is-race' : ''; if (i === n - 1 && pitch > 34) labs[i].textContent += ' ' + (p.min ? T('min') : 'km');
      });
      for (var i = n - 1; i < 18; i++) { cols[i].style.height = '0px'; cols[i].style.transitionDelay = '0ms'; } for (i = n; i < 18; i++) labs[i].textContent = '';
      line.textContent = ''; if (p.ph) { var at = 0; p.ph.forEach(function (q) { var s = document.createElement('span'); s.style.left = x0 + pitch * at + 'px'; s.style.width = pitch * q[1] - (at + q[1] < n ? 10 : (pitch - w) / 2) + 'px'; s.textContent = T(q[0]); line.appendChild(s); at += q[1]; if (at === n && s.scrollWidth > s.clientWidth) s.className = 'is-end'; }); }
      name.textContent = T('plan-' + id); unit.textContent = T('weeks');
      if (wk !== n) { roll(big, wk, n, 500, Math.round); wk = n; } else big.textContent = n;
    }
    $$('input', sc).forEach(function (r) { r.addEventListener('change', function () { token++; show(r.value); aim(rect(slot(3))); }); });
    return {
      enter: function () { cols.forEach(function (c) { c.style.transitionDelay = '0ms'; c.style.height = '0px'; }); void box3.offsetWidth; show(cur, true); city.load(); },
      size: function () { if (active === 3) show(cur); }
    };
  })();

  /* ---------- 4. the tab ---------- */
  var S4 = (function () {
    var sc = scenes[3], bar = $('.s4-bar', sc), ink = $('.s4-ink', sc), sl = $('[data-slot]', sc), bs = $$('button', bar), cards = $$('.s4-card', sc), me = { ink: null };
    cards.forEach(function (c) {
      var n = +c.dataset.in, d = new Date(Date.now() + n * 864e5), f = function (o) { return new Intl.DateTimeFormat(lang, o).format(d); };
      $('.wd', c).textContent = f({ weekday: 'long' }); $('.dd', c).textContent = d.getDate(); $('.mo', c).textContent = f({ month: 'long' });
      if (n > 1) $('.wn', c).textContent = T('indays', { n: n });
    });
    function pick(k) {
      var b = bs[k]; sl.style.left = b.offsetLeft + 'px'; sl.style.width = b.offsetWidth + 'px'; bs.forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === k)); });
      sc.classList.toggle('is-all', k === 1);
    }
    bs.forEach(function (b, k) { b.addEventListener('click', function () { token++; pick(k); aim(rect(sl)); }); });
    me.enter = function (done) { pick(done ? 1 : 0); };
    me.play = function () { var my = token; later(1500, function () { if (my === token) { pick(1); aim(rect(sl)); } }); };
    me.end = function () { pick(1); aim(rect(sl)); };
    me.frame = function () { var r = me.ink || (me.ink = rect(ink)); ink.style.clipPath = 'inset(' + [E.t.x - r.y, r.x + r.w - E.r.x, r.y + r.h - E.b.x, E.l.x - r.x].map(function (v) { return (Math.max(0, v) / S).toFixed(1) + 'px'; }).join(' ') + ' round ' + (rad / S).toFixed(1) + 'px)'; return false; };
    return me;
  })();

  /* ---------- the night city behind 5, 6 and 7 ---------- */
  var city = (function () {
    var D0, R = [], N = 480, bmp, dark, q = 1, dpr = 1, busy = false, tries = 0, C = [1256, 807], B = [789, 231, 1723, 1384], cam = { s: .5, x: 0, y: 0 }, me = { d: 0, dark: 0, fill: 0, wall: 0, pace: 0, fade: 1, bend: 0, sel: -1, ready: false };
    /* A real 4.75 km loop past the Colosseum: street pieces of rome-streets.json, no street twice. */
    var ROUTE = [570, 571, 572, 552, 98, 103, 102, 101, 486, 164, 186, 356, 122, 470, 704, 705, 335, 53, 587, 580, 579, 51, 369, 50, 371, 524, 124, 353, 523, 32, 33, 8, 654, 355, 589, 30, 578, 238, 602, 513, 514, 268, 590, 592, 36, 510, 93, 87, 581, 42, 568, 505, 506, 74, 608, 607, 168, 501, 503, 46, 331];
    me.pace = 0; me.v = [318, 312, 305, 298, 306, 321, 330, 316, 304, 296, 290, 284, 300, 311, 322, 314, 302, 288, 286, 269, 291, 295, 309, 329];
    me.load = function () {
      if (D0 || busy || me.off) return; busy = true;
      fetch(root.dataset.src).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        var n = 206, P = [], L = [0], i, k;
        ROUTE.forEach(function (id) { var e = d.e[id], a = e[4], k; if (e[0] === n) { for (k = P.length ? 2 : 0; k < a.length; k += 2) P.push([a[k], a[k + 1]]); n = e[1]; } else { for (k = a.length - (P.length ? 4 : 2); k >= 0; k -= 2) P.push([a[k], a[k + 1]]); n = e[0]; } });
        for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        for (i = 0, k = 1; i <= N; i++) { var t = L[L.length - 1] * i / N; while (k < L.length - 1 && L[k] < t) k++; var f = (t - L[k - 1]) / (L[k] - L[k - 1] || 1); R.push([P[k - 1][0] + (P[k][0] - P[k - 1][0]) * f, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * f]); }
        D0 = d; me.ready = true; me.size(); if (active === 5) { aim(S5.spot(), false); S5.go(); } kick();
      }).catch(function () { busy = false; if (tries++) lost(); else setTimeout(me.load, 1500); });
    };
    /* No streets, twice: a still of the same city with the finished loop, laid where the live one would be. */
    function lost() {
      me.off = true; R = [[1594, 406]]; if (active === 5) { S5.enter(true); aim(S5.spot(), false); }
      var im = new Image(); im.onload = function () { D0 = { w: 1823, h: 1503 }; bmp = im; kick(); }; im.src = '/assets/more/night.webp'; kick();
    }
    var WALL = 90;   /* highest wall in map units on a phone */
    function view(i) {
      var n = narrow.matches, b = box.getBoundingClientRect(), s = stage.getBoundingClientRect(), y = b.top - s.top;
      if (!n) return { s: .8 * S, x: W * .66, y: y + b.height * .5 + (i === 6 && H <= 760 ? 28 : 0) };   /* a low window: the figure over the wall clears the bar */
      if (i === 6) {   /* the whole outline, walls included, between the bar and the card */
        var top = 82, free = Math.max(60, rect($('.p6 .m-glass')).y - 14 - top), bh = (B[3] - B[1]) * .5, z = Math.min(W * .9 / (B[2] - B[0]), free / (bh + WALL));
        return { s: z, x: W / 2 + (C[0] - (B[0] + B[2]) / 2) * z, y: top + (free + WALL * z) / 2 - ((B[1] + B[3]) / 2 - C[1]) * z * .5 };
      }
      /* between the button row and the note under the map */
      var low = y + b.height - 62 * S, half = (B[3] - B[1]) / 4, k = Math.min(W * .84 / 934, (low - y - (b.height - 360 * S) / 2 - 100 * S) / half / 2);
      return { s: k, x: W / 2, y: Math.min(y + b.height * .62, low - half * k) };
    }
    me.aim = function (i, now) { var v = view(i), a = { s: cam.s, x: cam.x, y: cam.y }; if (now || reduced.matches) { cam = v; return; } tween(700, function (t) { t = io(t); cam = { s: a.s + (v.s - a.s) * t, x: a.x + (v.x - a.x) * t, y: a.y + (v.y - a.y) * t }; }); };
    me.pt = function (p) { return [(p[0] - C[0]) * cam.s + cam.x, (p[1] - C[1]) * cam.s * .5 + cam.y]; };
    me.at = function (d) { if (!R.length) return [W * .66, H * .4]; if (!R[1]) return me.pt(R[0]); var f = clamp(d, 0, 1) * N, i = Math.min(N - 1, f | 0); f -= i; return me.pt([R[i][0] + (R[i + 1][0] - R[i][0]) * f, R[i][1] + (R[i + 1][1] - R[i][1]) * f]); };
    me.low = function () { return me.pt([B[0], B[3]])[1]; };
    me.size = function () {
      dpr = Math.min(narrow.matches ? 1.75 : 2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (active >= 5) cam = view(active); else cam = view(5);
      if (!D0 || me.off) return; var k = view(5).s * dpr; if (Math.abs(k - q) > .02 || !bmp) { q = k; bmp = paint(true); dark = paint(false); }
    };
    /* Seen from the air at night: no buildings lit, only the lamps along the streets. */
    function paint(lit) {
      var c = document.createElement('canvas'), x = c.getContext('2d'), k = q; c.width = Math.ceil(D0.w * k); c.height = Math.ceil(D0.h * k * .5);
      function shape(p, o) { x.moveTo(p[o] * k, p[o + 1] * k * .5); for (var i = o + 2; i < p.length; i += 2) x.lineTo(p[i] * k, p[i + 1] * k * .5); }
      if (lit) { x.fillStyle = '#0B101B'; x.beginPath(); D0.b.forEach(function (b) { shape(b, 1); x.closePath(); }); x.fill(); x.fillStyle = '#08130f'; x.beginPath(); D0.g.forEach(function (b) { shape(b, 0); x.closePath(); }); x.fill(); }
      x.lineCap = x.lineJoin = 'round';
      [0, 1, 2, 3].forEach(function (m) { x.beginPath(); D0.e.forEach(function (e) { if (e[2] === m) shape(e[4], 0); }); x.strokeStyle = lit ? (m > 1 ? '#2b3350' : '#1D2740') : '#1b2233'; x.lineWidth = (1.6 + m * 1.3) * Math.max(.8, k); x.stroke(); });
      if (!lit) return soft();
      x.globalCompositeOperation = 'lighter';
      D0.e.forEach(function (e) {
        var a = e[4], left = 9, m = e[2] > 1;
        for (var i = 2; i < a.length; i += 2) {
          var dx = a[i] - a[i - 2], dy = a[i + 1] - a[i - 1], l = Math.hypot(dx, dy), t = left;
          for (; t < l; t += 24) lamp((a[i - 2] + dx * t / l) * k, (a[i - 1] + dy * t / l) * k * .5, m); left = t - l;
        }
      });
      /* the Colosseum, two rings of lamps */
      [1, .72].forEach(function (f) { for (var i = 0; i < 64 * f; i++) { var t = i / (64 * f) * 6.283, px = Math.cos(t) * 92 * f, py = Math.sin(t) * 76 * f; lamp((865.5 + px * .949 + py * .315) * k, (838 - px * .315 + py * .949) * k * .5, true); } });
      return soft();
      /* The data stops at a rectangle; the city should not. */
      function soft() {
        x.globalCompositeOperation = 'destination-in';
        [[c.width, 0, .13], [0, c.height, .16]].forEach(function (a) {
          var gr = x.createLinearGradient(0, 0, a[0], a[1]);
          gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(a[2], '#000'); gr.addColorStop(1 - a[2], '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
        });
        return c;
      }
      function lamp(px, py, m) { var u = Math.max(.75, k * .62); x.fillStyle = m ? 'rgba(255,190,120,.10)' : 'rgba(255,217,160,.07)'; x.beginPath(); x.arc(px, py, (m ? 7 : 5) * u, 0, 7); x.fill(); x.fillStyle = m ? 'rgba(255,201,143,.95)' : 'rgba(255,217,160,.72)'; x.beginPath(); x.arc(px, py, (m ? 1.45 : 1.05) * u, 0, 7); x.fill(); }
    }
    function ground() { g.beginPath(); for (var i = 0; i <= N; i += 2) { var p = me.pt(R[i]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); }
    function high(i) {   /* wall height at sample i: even first, then the pace of its section */
      var f = i / N * 24 - .5, a = (Math.floor(f) + 24) % 24, b = (a + 1) % 24, t = f - Math.floor(f), m = narrow.matches ? Math.min(1, cam.s * WALL / 80) : Math.min(1, S);
      function hh(j) { return (14 + 58 * (330 - me.v[j]) / 61 + (j === me.sel ? 8 : 0)); }
      t = t * t * (3 - 2 * t); var even = 34, p = hh(a) + (hh(b) - hh(a)) * t;
      return (even + (p - even) * clamp(me.pace * 1.6 - i / N * .6, 0, 1)) * m * clamp(me.wall * 2 - Math.abs(i / N - .5) * -2 - 1, 0, 1);
    }
    function walls() {
      var Q = [], i, st = 4, sum = 0; for (i = 0; i < N; i++) sum += R[i][0] * R[i + 1][1] - R[i + 1][0] * R[i][1]; var turn = sum > 0 ? 1 : -1;
      for (i = 0; i < N; i += st) { var a = me.pt(R[i]), b = me.pt(R[i + st]); Q.push([a, b, high(i), high(i + st), (b[0] - a[0]) * -turn > 0, Math.floor(i / N * 24)]); }
      Q.sort(function (a, b) { return a[0][1] + a[1][1] - b[0][1] - b[1][1]; });
      Q.forEach(function (w) {
        var a = w[0], b = w[1]; if (w[2] < .5 && w[3] < .5) return; var lit = Math.abs(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), hot = w[5] === me.sel;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], b[1] - w[3]); g.lineTo(a[0], a[1] - w[2]); g.closePath();
        g.fillStyle = hot ? (w[4] ? '#c8ffff' : '#7ff0f0') : w[4] ? 'rgb(0,' + (150 + 67 * lit | 0) + ',' + (152 + 67 * lit | 0) + ')' : 'rgb(0,' + (88 + 44 * lit | 0) + ',' + (96 + 44 * lit | 0) + ')'; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = .7; g.stroke();
        g.beginPath(); g.moveTo(a[0], a[1] - w[2]); g.lineTo(b[0], b[1] - w[3]); g.strokeStyle = hot ? '#fff' : '#7ff6f6'; g.lineWidth = 1.6; g.stroke();
      });
      if (me.sel >= 0 && !narrow.matches) {   /* on a phone the chart carries the figure */
        var k = Math.round((me.sel + .5) / 24 * N), q = me.pt(R[k]), y = q[1] - high(k);
        g.beginPath(); g.moveTo(q[0], y - 4); g.lineTo(q[0], y - 22); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
        g.font = '700 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(pace(me.v[me.sel]), q[0], y - 30);
      }
    }
    function line(pts, w, col) { g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
    function still(now) {
      if (active === 7) { var e = S7.ends(), w = narrow.matches ? 3.6 : 5; g.lineCap = g.lineJoin = 'round'; line([e.a, e.b], w * 3.4, 'rgba(0,224,255,.2)'); line([e.a, e.b], w, '#00E0FF'); S7.ink(g, now); return; }
      if (!bmp) return; var o = me.pt([0, 0]); g.globalAlpha = 1 - .72 * me.dark; g.drawImage(bmp, o[0], o[1], D0.w * cam.s, D0.h * cam.s * .5); g.globalAlpha = 1;
    }
    me.draw = function (now) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (me.off) { still(now); return; } if (!me.ready || !bmp) return; g.lineCap = g.lineJoin = 'round';
      var o = me.pt([0, 0]), bw = D0.w * cam.s, bh = D0.h * cam.s * .5, run = me.at(me.d);
      if (me.fade > 0) {
        g.globalAlpha = me.fade; g.drawImage(bmp, o[0], o[1], bw, bh);
        if (me.dark > 0) { g.save(); g.beginPath(); var c = me.cut || run; g.arc(c[0], c[1], me.dark * Math.hypot(W, H), 0, 7); g.clip(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(dark, o[0], o[1], bw, bh); g.restore(); }
        if (me.fill > 0) { var z = me.at(0); g.save(); ground(); g.clip(); g.beginPath(); g.arc(z[0], z[1], me.fill * 1300 * cam.s, 0, 7); g.fillStyle = 'rgba(0,217,217,.35)'; g.fill(); g.restore(); }
        g.globalAlpha = 1;
      }
      if (me.wall > 0 && me.fade > 0) { g.globalAlpha = me.fade; walls(); g.globalAlpha = 1; if (me.bend === 0 && me.wall === 1) return; }
      var pts = [], n = Math.floor(clamp(me.d, 0, 1) * N), i;
      if (me.bend > 0) {
        var e = S7.ends(); for (i = 0; i <= N; i += 2) { var p = me.pt(R[i]), u = io(clamp((me.bend * 1.18 - i / N * .18), 0, 1)), tx = e.a[0] + (e.b[0] - e.a[0]) * i / N, ty = e.a[1] + (e.b[1] - e.a[1]) * i / N; pts.push([p[0] + (tx - p[0]) * u, p[1] + (ty - p[1]) * u]); }
      } else { for (i = 0; i <= n; i++) pts.push(me.pt(R[i])); pts.push(run); }
      var lw = narrow.matches ? 3.6 : 5; if (pts.length > 1) { line(pts, lw * 3.4, 'rgba(0,224,255,.2)'); line(pts, lw, '#00E0FF'); }
      if (active === 5) { var r0 = narrow.matches ? 14 : 20; g.beginPath(); g.arc((E.l.x + E.r.x) / 2, (E.t.x + E.b.x) / 2, arrived ? r0 * (1 + me.pulse) : 0, 0, 7); g.fillStyle = '#00E0FF'; g.fill(); }
      if (active === 7) S7.ink(g, now);
    };
    me.pulse = 0; return me;
  })();

  /* ---------- 5. the run without signal ---------- */
  var S5 = (function () {
    var sc = scenes[4], bars = $('.s5-bars', sc), btn = $('.s5-btn', sc), dist = $('.s5-n', sc), cap = $('.s5-cap', sc), me = {}, sig = true, going = false, mine = false, over = false, landed = false, idle = false, stop = null;
    function word() { dist.textContent = num(4.75 * clamp(city.d, 0, 1), 2); }
    function signal(v, quiet) {
      if (sig === v) return; sig = v; bars.classList.toggle('is-off', !v); btn.classList.toggle('is-cut', !v);
      if (stop) { var x = tweens.indexOf(stop); if (x >= 0) tweens.splice(x, 1); } var a = city.dark; city.cut = city.at(city.d);
      stop = tween(900, function (t) { city.dark = a + ((v ? 0 : 1) - a) * io(t); });
      if (!quiet) live.textContent = T(v ? (over ? 'said-back' : 'said-on') : 'said-off');
      if (v && over && city.fill === 0) later(700, land);
    }
    /* The note hangs over the runner; on a phone it lies under the map, clear of the button. */
    function put() {
      var r = rect(sc), p = city.at(0); cap.classList.add('is-wide');
      if (narrow.matches) { cap.style.left = ''; cap.style.top = (Math.min(city.low() + 14, H - (stage.offsetHeight - rect(box).y - rect(box).h) - cap.offsetHeight * S) - r.y) / S + 'px'; return; }
      var half = cap.offsetWidth / 2 * S + 12; cap.style.left = (clamp(p[0], half, W - half) - r.x) / S + 'px'; cap.style.top = (p[1] - r.y) / S - 74 + 'px';
    }
    function land() { if (landed) return; landed = true; cap.classList.remove('is-on'); tween(1100, function (t) { city.fill = out(t); }); }
    function finish() {
      going = false; over = true; tween(420, function (t) { city.pulse = Math.sin(t * Math.PI) * .5; });
      put(); cap.classList.remove('is-wide'); cap.classList.add('is-on');
      later(1000, function () { if (sig) land(); else { cap.classList.add('is-wide'); live.textContent = T('said-kept'); if (!mine) later(2500, function () { if (!mine) signal(true); }); } });
    }
    btn.addEventListener('click', function () { mine = true; signal(!sig); });
    me.spot = function () { var p = city.at(active === 5 && city.ready ? city.d : 0), r = (narrow.matches ? 9 : 13); return { x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, r: r }; };
    me.enter = function (done) {
      city.load(); done = done || !!city.off; idle = false; city.aim(5, active !== 6 && city.wall === 0); city.fade = 1; city.bend = 0; city.wall = 0; city.sel = -1; sig = true; over = false; mine = false; going = false; landed = done; city.dark = 0; city.pulse = 0;
      bars.classList.remove('is-off'); btn.classList.remove('is-cut'); cap.classList.remove('is-on', 'is-wide'); city.d = done ? 1 : 0; city.fill = done ? 1 : 0; over = done; word();
    };
    me.play = function () { if (city.off) return; if (!city.ready) { idle = true; return; } idle = false; going = true; later(2000, function () { if (!mine) signal(false); }); };
    me.end = function () { word(); };
    me.go = function () { if (idle) me.play(); };   /* the streets came late */
    me.leave = function () { city.dark = 0; stop = null; };
    me.frame = function (dt) {
      if (going) { city.d = Math.min(1, city.d + dt / 7); word(); if (city.d === 1) finish(); }
      if (arrived && city.ready) { var q = me.spot(), k; E.l.x = E.l.to = q.x; E.r.x = E.r.to = q.x + q.w; E.t.x = E.t.to = q.y; E.b.x = E.b.to = q.y + q.h; for (k in E) E[k].v = 0; }
      return going;
    };
    return me;
  })();

  /* ---------- 6. behind a territory ---------- */
  var S6 = (function () {
    var sc = scenes[5], area = $('.s6-n', sc), bar = $('.s6-bars', sc), range = $('input', sc), tip = $('.s6-tip', sc), cols = [], me = {}, up = false;
    city.v.forEach(function (v) { var i = document.createElement('i'); i.style.setProperty('--h', ((14 + 58 * (330 - v) / 61) / 72 * 100).toFixed(1) + '%'); bar.appendChild(i); cols.push(i); });
    function pick(k, say) { city.sel = up ? k : -1; cols.forEach(function (c, i) { c.classList.toggle('is-on', i === k); }); tip.style.left = (k + .5) / 24 * 100 + '%'; tip.textContent = pace(city.v[k]); range.setAttribute('aria-valuetext', pace(city.v[k]) + ' /km'); if (say) kick(); }
    range.addEventListener('input', function () { if (!up) { up = true; city.pace = 1; bar.classList.add('is-up'); area.textContent = num(.5, 2); } token++; city.pace = 1; pick(+range.value, true); });
    /* iOS moves a slider only by its thumb, and this one is invisible: a finger
       anywhere on the chart takes the bar under it. Up and down stays the page's. */
    (function () {
      var id = null, x0 = 0, going = false;
      function to(e) { var r = range.getBoundingClientRect(), k = clamp(Math.floor((e.clientX - r.left) / r.width * 24), 0, 23); if (up && +range.value === k) return; range.value = k; range.dispatchEvent(new Event('input')); }
      range.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; id = e.pointerId; x0 = e.clientX; going = false; });
      range.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; going = going || Math.abs(e.clientX - x0) > 5; if (going) to(e); });
      range.addEventListener('pointerup', function (e) { if (e.pointerId !== id) return; id = null; to(e); });
      range.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
    })();
    me.enter = function (done) { city.load(); city.aim(6, active < 5 && city.bend === 0 && !city.wall); city.d = 1; city.fill = 1; city.fade = 1; city.bend = 0; city.dark = 0; up = done; city.pace = done ? 1 : 0; bar.classList.toggle('is-up', done); pick(+range.value); if (done) { area.textContent = num(.5, 2); } else area.textContent = num(0, 2);
      if (city.wall < 1) tween(800, function (t) { city.wall = out(t); }); };
    me.play = function () { roll(area, 0, .5, 800, function (v) { return num(v, 2); }); var my = token; later(1500, function () { if (my !== token) return; up = true; bar.classList.add('is-up'); tween(1300, function (t) { if (my === token) city.pace = t; }, function () { if (my === token) pick(+range.value, true); }); }); };
    me.end = function () { city.wall = 1; };
    return me;
  })();

  /* ---------- 7. the heart ---------- */
  var S7 = (function () {
    var me = {}, t0 = 0, open = 0, sc = scenes[6];
    me.ends = function () { var q = rect(slot(7)), cx = q.x + q.w / 2, cy = q.y + q.h / 2; return narrow.matches ? { a: [cx, cy], b: [cx, cy + 190 * S], c: [cx, cy - 170 * S], q: q } : { a: [cx, cy], b: [W + 20, cy], c: [-20, cy], q: q }; };
    var ends = null, live7 = me.ends; me.ends = function () { return ends || (ends = live7()); };
    me.reset = function () { ends = null; };
    function pulse(u) { u -= Math.floor(u); return u < .08 ? -Math.sin(u / .08 * Math.PI) * .12 : u < .14 ? -(u - .08) / .06 * .1 : u < .2 ? .1 - (u - .14) / .06 * 1.1 : u < .27 ? -1 + (u - .2) / .07 * 1.38 : u < .33 ? .38 - (u - .27) / .06 * .38 : u < .5 ? -Math.sin((u - .33) / .17 * Math.PI) * .2 : 0; }
    me.enter = function (done) { later(300, S8.soon); city.load(); ends = null; city.d = 1; city.sel = -1; var w = city.wall, f = city.fade; open = 0; t0 = performance.now(); if (active < 7) city.bend = .001;
      tween(400, function (t) { city.fade = f * (1 - t); city.wall = w; }, function () { city.wall = 0; city.fill = 0; });
      tween(1000, function (t) { city.bend = Math.max(.001, t); }); tween(1000, function (t) { open = t; }); };
    me.play = function () {}; me.end = function () {};
    me.ink = function (g, now) {
      var e = me.ends(), v = narrow.matches, L = v ? e.a[1] - e.c[1] : e.a[0] - e.c[0], P = v ? 74 * S : 250 * S, A = (v ? -24 : 118) * S, i, end = L * open, still = reduced.matches, T1 = (now - t0) / 1000;
      g.beginPath(); for (i = 0; i <= end; i += 2) { var k = clamp((L - e.q.w * .9 - i) / (P * .5), 0, 1), y = pulse(i / P + .1) * A * k, px = v ? e.c[0] + y : e.c[0] + i, py = v ? e.c[1] + i : e.c[1] + y; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = v ? 2.4 : 4; g.stroke();
      if (still || city.bend < 1) return;
      [0, 1].forEach(function (side) { for (i = 0; i < 2; i++) {
        var u = ((T1 + i * 1.1 + side * .5) % 2.2) / 1.6; if (u > 1) continue; var a = side ? e.a : e.c, b = side ? e.b : e.a, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
        if (!side) { var ii = L * u, kk = clamp((L - e.q.w * .9 - ii) / (P * .5), 0, 1), d = pulse(ii / P + .1) * A * kk; if (v) x += d; else y += d; }
        var col = side ? '0,224,255' : '255,255,255', gr = g.createRadialGradient(x, y, 0, x, y, 22); gr.addColorStop(0, 'rgba(' + col + ',.55)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = side ? '#d9fbff' : '#fff'; g.beginPath(); g.arc(x, y, v ? 4 : 6, 0, 7); g.fill();
      } });
    };
    me.frame = function (dt, now) { if (reduced.matches) return false; if (arrived) { var u = ((now - t0) / 909) % 1; beat = 1 + .045 * Math.exp(-u * 7) * Math.sin(Math.min(1, u * 9) * Math.PI / 2); } sc.style.setProperty('--beat', beat.toFixed(4)); return true; };
    me.leave = function (to) { if (to !== 6) { city.wall = 0; city.bend = 0; } else { city.bend = 0; city.wall = 0; } city.fade = 1; };
    return me;
  })();

  /* ---------- 8. the app's Map Modes card, on a live map ---------- */
  var S8 = (function () {
    var sc = scenes[7], pane = $('.m-pane.p8'), host = $('.m-map'), sl = $('[data-slot]', sc), bar = $$('.s8-bar button', sc), cards = $$('.s8-m button', sc), span = $$('.s8-rg button', sc), sw = $$('[role="switch"]', sc), me = {};
    var map, ok = false, state = 0, turn = 0, tilt = 0, mv = null, show = null, chose = false, snap = null, data = null, file = null, bare = false, dog = 0, lost = 0;   /* bare: a style is up, its layers wait for the data */
    /* What the card says; the map follows it. y: style, m: mode, g: heatmap range. */
    var at = { y: 'sat', m: '', g: 'heat', hill: false, labels: false, places: true };
    var FLAT = { c: [7.7075, 45.0625], z: 13.1, b: 62 }, HIGH = { c: [7.7125, 45.0635], z: 13.35, b: 70 };
    var SAT = 'mapbox://styles/mapbox/standard-satellite', STD = 'mapbox://styles/mapbox/standard';
    var C = ['#0099FF', '#E61F40', '#33CC66', '#B333E6', '#FF9900', '#00D9D9', '#F2BF00', '#D959A6', '#66B333', '#8059CC', '#FF6666', '#4D80E6'];

    function paint() {
      bar.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.y === at.y)); }); cards.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === at.m)); });
      span.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.g === at.g)); }); sw.forEach(function (b) { b.setAttribute('aria-checked', String(at[b.dataset.w])); });
      sc.dataset.y = pane.dataset.y = at.y; sc.classList.toggle('has-heat', at.m === 'heat');
      var b = bar.filter(function (x) { return x.dataset.y === at.y; })[0]; sl.style.left = b.offsetLeft + 'px'; sl.style.width = b.offsetWidth + 'px'; if (active === 8) aim(rect(sl));
    }
    function drawn() {
      if (!root.classList.contains('is-drawn')) { var p = $('p', arts[7]), s = p.textContent.trim(); p.textContent = s.replace(/\s+[^.!?]+[.!?]$/, ''); }   /* its last sentence invites to try the card */
      root.classList.add('is-drawn'); at.y = 'sat'; at.m = 'terr'; at.hill = true; paint(); $$('button', sc).forEach(function (b) { b.disabled = true; }); }

    /* -- the camera: flat from above, or low over the river with the hills up -- */
    var pad = null;   /* on a phone the card covers the middle, so the view is centred in the room above it */
    me.size = function () { pad = narrow.matches ? { top: 64, right: 0, left: 0, bottom: Math.max(0, H - rect($('.m-sheet', sc)).y) } : { top: 0, right: 0, bottom: 0, left: 0 }; if (ok) cam(); };
    function cam() { if (!map) return; var t = tilt; map.jumpTo({ padding: pad, center: [FLAT.c[0] + (HIGH.c[0] - FLAT.c[0]) * t, FLAT.c[1] + (HIGH.c[1] - FLAT.c[1]) * t], zoom: FLAT.z + (HIGH.z - FLAT.z) * t - (narrow.matches ? .75 : 0), bearing: FLAT.b + (HIGH.b - FLAT.b) * t + 10 * turn * t, pitch: 62 * t }); }
    function stop(t) { var x = tweens.indexOf(t); if (x >= 0) tweens.splice(x, 1); }
    function terrain(v) {
      at.hill = v; paint(); stop(mv); if (!ok) { tilt = +v; return; } var a = tilt;
      mv = tween(v ? 1700 : 900, function (t) { tilt = a + ((v ? 1 : 0) - a) * io(t); cam(); }, null, true);
    }

    /* -- the four modes, drawn with the app's own colours -- */
    function has(k) { return ['==', ['get', 'k'], k]; }
    function by(a, b, c) { return ['interpolate', ['linear'], ['get', 'd'], 1, a, 4, b, 12, c]; }
    /* Light that glows on a dark map would vanish on the day map: each ink is [dark, day]. */
    var INK = { fill: ['#69A899', '#0D664D'], rim: ['#A9DBCF', '#04402F'], line: ['#00E0FF', '#0085D1'], glow: [by('rgba(0,224,255,.26)', 'rgba(70,235,255,.40)', 'rgba(140,245,255,.56)'), by('rgba(0,150,230,.16)', 'rgba(0,140,235,.24)', 'rgba(0,110,240,.34)')], core: [by('rgba(0,224,255,.7)', 'rgba(150,248,255,.94)', '#fff'), by('rgba(0,150,225,.62)', '#0085D1', '#0046B8')] };
    function day() { return at.y === 'day'; }
    function inks() {
      if (!map || !map.getSource('modes')) return; var n = +day();
      [['atlas-f', 'fill', 'fill'], ['atlas-l', 'line', 'rim'], ['heat-a', 'line', 'glow'], ['heat-b', 'line', 'core'], ['week-a', 'line', 'glow'], ['week-b', 'line', 'core'], ['route-a', 'line', 'line'], ['route-b', 'line', 'line']].forEach(function (l) { map.setPaintProperty(l[0], l[1] + '-color', INK[l[2]][n]); });
    }
    function layers() {
      var round = { 'line-join': 'round', 'line-cap': 'round' }, own = ['match', ['get', 'c']];
      C.forEach(function (c, i) { own.push(i, c); }); own.push(C[0]);
      map.addSource('modes', { type: 'geojson', data: data, tolerance: .2 });
      map.addSource('ways', { type: 'geojson', lineMetrics: true, tolerance: .2, data: { type: 'FeatureCollection', features: data.features.filter(function (f) { return f.properties.k === 'route'; }) } });
      function add(id, type, src, k, p, l) { var o = { id: id, type: type, source: src, slot: 'middle', paint: p }; if (k) o.filter = has(k); if (l) o.layout = l; map.addLayer(o); }
      ['terr', 'atlas'].forEach(function (k) {
        var own2 = k === 'terr';
        add(k + '-f', 'fill', 'modes', k, { 'fill-color': own2 ? own : INK.fill[+day()], 'fill-opacity': 0, 'fill-emissive-strength': .9 });
        add(k + '-l', 'line', 'modes', k, { 'line-color': own2 ? own : INK.rim[+day()], 'line-opacity': 0, 'line-width': own2 ? 2.4 : 1.6, 'line-emissive-strength': 1 }, round);
      });
      ['heat', 'week'].forEach(function (k) {
        add(k + '-a', 'line', 'modes', k, { 'line-color': INK.glow[+day()], 'line-width': by(9, 15, 22), 'line-blur': by(8, 12, 17), 'line-opacity': 0, 'line-emissive-strength': 1 }, round);
        add(k + '-b', 'line', 'modes', k, { 'line-color': INK.core[+day()], 'line-width': by(2, 3.6, 5.6), 'line-blur': .8, 'line-opacity': 0, 'line-emissive-strength': 1 }, round);
      });
      add('route-a', 'line', 'ways', '', { 'line-color': INK.line[+day()], 'line-width': 12, 'line-blur': 9, 'line-opacity': 0, 'line-emissive-strength': 1 }, round);
      add('route-b', 'line', 'ways', '', { 'line-color': INK.line[+day()], 'line-width': 3.4, 'line-opacity': 0, 'line-emissive-strength': 1 }, round);
      var m = map; faces().then(function (all) {
        if (m !== map || !m.getSource('modes') || m.getSource('faces')) return;
        all.forEach(function (f) { if (!m.hasImage(f.pin)) m.addImage(f.pin, f.im, { pixelRatio: 3 }); });
        m.addSource('faces', { type: 'geojson', data: { type: 'FeatureCollection', features: all.map(function (f) { return { type: 'Feature', properties: { pin: f.pin }, geometry: { type: 'Point', coordinates: f.at } }; }) } });
        m.addLayer({ id: 'faces', type: 'symbol', source: 'faces', layout: { 'icon-image': ['get', 'pin'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': narrow.matches ? .56 : .78 }, paint: { 'icon-opacity': at.m === 'terr' ? 1 : 0, 'icon-emissive-strength': 1 } });
      });
    }
    /* The faces of the people who hold the bigger areas; one that fails to load is left out. */
    var pins = null;
    function faces() {
      return pins || (pins = Promise.all(data.features.filter(function (f) { return f.properties.pin; }).map(function (f) {
        return new Promise(function (go) { var im = new Image(); im.onload = function () { go({ pin: f.properties.pin, at: [f.properties.x, f.properties.y], im: im }); }; im.onerror = function () { go(null); }; im.src = '/assets/pins/pin-' + f.properties.pin + '.png'; });
      })).then(function (a) { return a.filter(Boolean); }));
    }
    var SETS = { terr: [['terr-f', 'fill', .42], ['terr-l', 'line', .95]], atlas: [['atlas-f', 'fill', .46], ['atlas-l', 'line', .9]], heat: [['heat-a', 'line', 1], ['heat-b', 'line', 1]], week: [['week-a', 'line', 1], ['week-b', 'line', 1]], route: [['route-a', 'line', .5], ['route-b', 'line', 1]] };
    function put(k, t) {   /* t: 0 not there, 1 drawn. Ground spreads out from the bridge, routes are run, heat glows up. */
      if (!map || !map.getLayer(SETS[k][0][0])) return;
      SETS[k].forEach(function (l) {
        if (k === 'route') map.setPaintProperty(l[0], 'line-trim-offset', [Math.min(t, .9999), 1]);
        map.setPaintProperty(l[0], l[1] + '-opacity', k === 'terr' || k === 'atlas' ? (t === 0 || t === 1 ? t * l[2] : ['*', l[2], ['max', 0, ['min', 1, ['/', ['-', t * 1.3, ['get', 'n']], .3]]]]) : k === 'route' ? (t ? l[2] : 0) : t * l[2]);
      });
      if (k === 'terr' && map.getLayer('faces')) map.setPaintProperty('faces', 'icon-opacity', clamp(t * 2.4 - 1.4, 0, 1));
    }
    function mode(now) {
      stop(show); show = null; if (!ok) return; var k = at.m === 'heat' ? at.g : at.m;
      Object.keys(SETS).forEach(function (s) { if (s !== k) put(s, 0); }); if (!k) return;
      if (now) { put(k, 1); return; }
      show = tween(k === 'route' ? 1900 : k === 'heat' || k === 'week' ? 700 : 1200, function (t) { put(k, k === 'route' ? io(t) : out(t)); }, null, true);
    }

    /* -- the style: day, night and the app's own dusk are one style in three lights -- */
    function light() {
      return at.y === 'sat' ? { lightPreset: 'day', showRoadLabels: at.labels, showPlaceLabels: at.labels, showRoadsAndTransit: at.labels, showPointOfInterestLabels: false, showTransitLabels: false } : { lightPreset: at.y, showPointOfInterestLabels: at.y === 'dusk' || at.places, showTransitLabels: false };
    }
    function config() { var c = light(); if (ok) Object.keys(c).forEach(function (k) { try { map.setConfigProperty('basemap', k, c[k]); } catch (e) {} }); }
    function url() { return at.y === 'sat' ? SAT : STD; }
    function dress() {
      map.addSource('dem', { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 }); map.setTerrain({ source: 'dem', exaggeration: 1 });
      bare = !data; if (data) layers(); config(); mode(true);
    }
    var worn = SAT, swap = 0;
    function style(y) {
      at.y = y; paint(); if (!ok) return; if (url() === worn) { config(); inks(); return; }
      /* A new style starts empty: a picture of the old one covers it, then melts away. */
      var my = ++swap, m = map, r = narrow.matches ? .75 : 1; worn = url();
      m.once('render', function () {
        if (m !== map || my !== swap) return; var c = m.getCanvas();
        if (!snap) { snap = document.createElement('canvas'); snap.className = 'm-snap'; host.appendChild(snap); }
        snap.width = W * r; snap.height = H * r; snap.getContext('2d').drawImage(c, 0, 0, snap.width, snap.height); snap.style.transition = 'none'; snap.style.opacity = 1; void snap.offsetWidth; snap.style.transition = '';
        ok = bare = false; watch(); m.setStyle(worn, { config: { basemap: light() } });
        var gone = false; function melt() { if (gone) return; gone = true; if (my === swap && m === map && snap) snap.style.opacity = 0; }
        m.once('style.load', function () { if (my !== swap || m !== map) return; clearTimeout(dog); ok = true; dress(); cam(); if (url() !== worn) { style(at.y); return; } m.once('idle', melt); setTimeout(melt, 2200); });   /* a tap while it loaded: go on to that style */
      });
      m.triggerRepaint();
    }

    function touch(fn) { return function () { token++; chose = true; fn(this); }; }
    bar.forEach(function (b) { b.addEventListener('click', touch(function () { if (b.dataset.y !== at.y) style(b.dataset.y); })); });
    cards.forEach(function (b) { b.addEventListener('click', touch(function () { at.m = at.m === b.dataset.m ? '' : b.dataset.m; paint(); mode(); })); });   /* a second tap clears it, as in the app */
    span.forEach(function (b) { b.addEventListener('click', touch(function () { at.g = b.dataset.g; paint(); mode(); })); });
    sw.forEach(function (b) { b.addEventListener('click', touch(function () { var k = b.dataset.w; if (k === 'hill') terrain(!at.hill); else { at[k] = !at[k]; paint(); config(); } })); });

    /* The map is built only when somebody gets close; without the library, or
       with Save-Data, a still picture of it stands in. */
    function never() { return saver || !window.__hero || __hero.noMap(); }
    me.fetch = function () {
      if (never()) return; window.RR.mapbox().catch(function () {}); if (file) return;
      file = fetch('/assets/more/turin-modes.geojson').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { data = d; if (bare) { bare = false; layers(); mode(true); } }).catch(function () { file = null; });
    };
    /* Building the map holds the page for a tenth of a second, so it waits until
       the scroll rests; in its own scene it waits a second at most. */
    me.soon = function () { var t0 = performance.now(); (function wait() { var n = performance.now(); if (n - moved > 160 || (active === 8 && n - t0 > 1000)) me.warm(); else later(90, wait); })(); };
    me.warm = function () {
      if (state) return; state = 1; if (never()) { drawn(); return; }
      me.fetch(); window.RR.mapbox().then(build, drawn);
    };
    function build() {
      if (mapboxgl.supported && !mapboxgl.supported()) { drawn(); return; } mapboxgl.accessToken = window.RR.TOKEN; worn = url();
      /* A slow machine compiles the map's shaders for seconds; only a map that is stuck is given up. */
      watch(); var m;
      try {
        m = map = new mapboxgl.Map({ container: host, style: worn, center: FLAT.c, zoom: FLAT.z, bearing: FLAT.b, pitch: 0, interactive: false, fadeDuration: 200, config: { basemap: {} } });
        me.size(); cam(); map.once('style.load', function () { if (m === map) dress(); });
        /* The logo and credits have to stay readable, so they sit above the shade. */
        var credit = host.querySelector('.mapboxgl-control-container'); if (credit) stage.appendChild(credit);
        map.once('idle', function () { if (m !== map) return; clearTimeout(dog); ok = true; root.classList.add('is-sat'); config(); cam(); mode(true); if (at.hill && !tilt) terrain(true); if (url() !== worn) style(at.y); });
        map.on('webglcontextlost', function () { if (m !== map) return; kill(); if (++lost > 2) { drawn(); return; } state = 0; if (active === 8) me.soon(); });   /* iOS takes it from a page in the background */
      } catch (e) { kill(); drawn(); }
    }
    function watch() { clearTimeout(dog); dog = setTimeout(function () { if (!map || ok) return; if (document.hidden) { watch(); return; } kill(); drawn(); }, 20000); }
    function kill() { clearTimeout(dog); ok = bare = false; swap++; snap = null; root.classList.remove('is-sat'); if (map) { var m = map; map = null; try { m.remove(); } catch (e) {} var c = $('.more-stage > .mapboxgl-control-container'); if (c) c.remove(); host.textContent = ''; } }
    /* Phones have room for one map: far away it goes, and is built again on the way back. */
    me.far = function () { if (map && narrow.matches) { kill(); state = 0; } };
    function demo() { at.m = 'terr'; paint(); mode(); }
    me.enter = function (done) { later(300, me.soon); paint(); if (done && !chose && !at.hill && !root.classList.contains('is-drawn')) { terrain(true); demo(); } };
    me.play = function () { var my = token; (function wait(n) { if (my !== token || chose || root.classList.contains('is-drawn')) return; if (ok || n > 60) { later(500, function () { if (my === token) terrain(true); }); later(1700, function () { if (my === token) demo(); }); } else later(150, function () { wait(n + 1); }); })(0); };
    me.end = function () {};
    me.drift = function (t) { if (reduced.matches || Math.abs(t - turn) < .002) return; turn = t; if (ok && tilt === 1) cam(); };
    return me;
  })();

  var D = [{}, {}, S2, S3, S4, S5, S6, S7, S8];

  /* ---------- for the keyboard: one step at a time ---------- */
  function mark() { steps.forEach(function (b, k) { b.setAttribute('aria-disabled', String(k ? active >= 8 : active <= 0)); }); }
  steps.forEach(function (b, k) {
    b.addEventListener('click', function () {
      var n = clamp((active < 2 ? 0 : active - 1) + (k ? 1 : -1), 0, 7), i = n && n + 1; if (!on || i === active) return;
      scrollTo({ top: track.getBoundingClientRect().top + scrollY + (n ? introH + (n - .6) * step : 0), behavior: 'instant' }); enter(i);
      live.textContent = (i ? $('h3', arts[i - 1]) : $('h2', head)).textContent;
    });
  });

  /* for RR.hold: the scene, whether it is a pinned one or a line of the list */
  if (window.RR && RR.spot) RR.spot.more = {
    get: function (r) {
      if (on) return Math.max(0, active); var best = 0, d = 1e9, mid = innerHeight / 2;
      [head].concat(arts).forEach(function (a, k) { if (!a) return; var q = a.getBoundingClientRect(), e = Math.abs((q.top + q.bottom) / 2 - mid); if (e < d) { d = e; best = k; } }); return best;
    },
    set: function (i, r) {
      if (!on) return (i ? arts[i - 1] : head).getBoundingClientRect().top - 100;
      var h = stage.clientHeight, n = i < 2 ? 0 : i - 1; return track.getBoundingClientRect().top + (n ? h * (narrow.matches ? .3 : .34) + (n - .5) * h * (narrow.matches ? .66 : .8) : 0);
    }
  };

  /* ---------- start ---------- */
  layout();
  new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; root.toggleAttribute('data-on', visible); if (visible) { read(); kick(); } }, { rootMargin: '10% 0px' }).observe(track);
  new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting) S8.far(); else if (active === 8) S8.soon(); /* back from below: no scene change would ask for it */ }, { rootMargin: '150% 0px' }).observe(track);
  addEventListener('scroll', function () { moved = performance.now(); if (visible) read(); }, { passive: true });
  var rs; addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (was === innerWidth + 'x' + probe.offsetHeight) return; S7.reset(); layout(); S3.size(); S8.size(); if (active === 3) aim(rect(slot(3)), true); kick(); }, 120); });
  reduced.addEventListener('change', function () {
    if (!on || active < 0) return;
    if (reduced.matches) { tweens.splice(0).forEach(function (t) { t.fn(1); if (t.done) t.done(); }); var i = active; seen[i] = true; if (D[i].leave) D[i].leave(i); active = -1; enter(i); }
    kick();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });
  addEventListener('beforeprint', function () { root.classList.remove('is-live'); });
  addEventListener('afterprint', function () { root.classList.toggle('is-live', on); });
  if (location.hash === '#more') root.scrollIntoView();
})();
