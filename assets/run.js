/* One run for the whole home page, and the city it was run in.
   Until the visitor closes a loop on the map it is Boldi's, so nothing below is
   ever empty; afterwards it is theirs, on every section and after a reload.
   Loaded before home.js and rooms.js, which use window.RR. No libraries. */
(function () {
  'use strict';
  var RR = window.RR = {}, doc = document, root = doc.documentElement;
  var $ = RR.$ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = RR.$$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  RR.reduced = matchMedia('(prefers-reduced-motion: reduce)');
  RR.coarse = matchMedia('(pointer: coarse)').matches;
  RR.narrow = matchMedia('(max-width: 900px)');
  RR.saver = !!(navigator.connection && navigator.connection.saveData);
  var lang = RR.lang = root.lang || 'en';
  /* Words live in the page (#scene-text); scripts only pick them. */
  RR.T = function (key, vars) {
    var e = $('#scene-text [data-k="' + key + '"]'), s = e ? e.textContent.trim() : '';
    return s.replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? vars[k] : ''; });
  };
  var num = RR.num = function (v, d) { return v.toLocaleString(lang, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  RR.clock = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; };
  RR.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  RR.out = function (t) { return 1 - Math.pow(1 - t, 3); };
  RR.io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  RR.near = function (el, cb, margin) {
    if (!el) return; if (!('IntersectionObserver' in window)) { cb(); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); cb(); } }, { rootMargin: margin || '0px' }); io.observe(el);
  };
  RR.seen = function (el, on, off, th) {
    if (!el || !('IntersectionObserver' in window)) { if (on) on(); return; }
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { if (on) on(); } else if (off) off(); }, { threshold: th || .2 }).observe(el);
  };
  /* A critically damped (or, for throws, slightly loose) spring on one number.
     RR.LEAD, RR.TRAIL and RR.THROW are the page's three. */
  RR.LEAD = [305, 34.9]; RR.TRAIL = [126, 22.4]; RR.THROW = [170, 18];
  RR.spring = function (x, kc) { return { x: x, v: 0, to: x, k: (kc || RR.LEAD)[0], c: (kc || RR.LEAD)[1] }; };
  RR.step = function (s, dt) {   /* true while it still moves */
    if (RR.reduced.matches) { s.x = s.to; s.v = 0; return false; }
    var n = Math.max(1, Math.round(dt * 120)), h = dt / n; while (n--) { s.v += (s.k * (s.to - s.x) - s.c * s.v) * h; s.x += s.v * h; }
    if (Math.abs(s.to - s.x) < .05 && Math.abs(s.v) < .5) { s.x = s.to; s.v = 0; return false; } return true;
  };
  /* A frame loop that sleeps: fn(dt, now) returns true to be called again. */
  RR.loop = function (fn) {
    var id = 0, last = 0, awake = true;
    function f(now) { id = 0; var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; if (fn(dt, now) && awake) id = requestAnimationFrame(f); else last = 0; }
    var kick = function () { if (!id && awake) id = requestAnimationFrame(f); };
    kick.sleep = function (s) { awake = !s; if (s) { cancelAnimationFrame(id); id = 0; last = 0; } else kick(); }; return kick;
  };
  /* ---------- the visitor's place ----------
     Turning a phone, or losing the live map, changes the height of whole
     sections. What was in the middle of the window is brought back there. A
     pinned section says in RR.spot[id] where in its scenes the visitor is. */
  RR.spot = {};
  (function () {
    var parts = $$('main > section, footer'), at = null, ours = -1, t = 0, turn = 0, probe = doc.createElement('i'), key; if (!parts.length) return;
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;top:0;height:100vh;height:100svh'; doc.body.appendChild(probe);
    /* not innerHeight: a phone's toolbar changes that, and nothing moves for it */
    function size() { return root.clientWidth + 'x' + probe.offsetHeight; }
    function read() {
      var mid = innerHeight / 2, i = 0, r; for (; i < parts.length; i++) { r = parts[i].getBoundingClientRect(); if (r.bottom > mid || i === parts.length - 1) break; }
      var h = RR.spot[parts[i].id]; return { e: parts[i], v: h ? h.get(r) : null, f: (mid - r.top) / (r.height || 1) };
    }
    function go(a) {
      var h = RR.spot[a.e.id], r = a.e.getBoundingClientRect(), y = h && a.v != null ? h.set(a.v, r) : r.top + a.f * r.height - innerHeight / 2;
      scrollTo({ top: Math.max(0, Math.round(y + scrollY)), behavior: 'instant' }); ours = scrollY;
    }
    RR.hold = function (change) { var a = scrollY > 2 ? read() : null; change(); if (a) go(a); };
    key = size();
    addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { if (size() === key && Math.abs(scrollY - ours) > 2) { at = scrollY > 2 ? read() : null; ours = -1; } }, 100); }, { passive: true });
    /* after the sections have measured themselves again (more.js waits 120 ms) */
    addEventListener('resize', function () { if (size() === key) return; clearTimeout(turn); turn = setTimeout(function () { key = size(); if (at) go(at); }, 260); });
  })();
  RR.tween = function (ms, fn, done) {
    if (RR.reduced.matches || !ms) { fn(1); if (done) done(); return function () {}; }
    var t0 = 0, dead = false; requestAnimationFrame(function f(n) { if (dead) return; t0 = t0 || n; var t = Math.min(1, (n - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(f); else if (done) done(); });
    return function () { dead = true; };
  };
  /* Transparent clips: WebKit plays HEVC with alpha, everyone else VP9. The
     still picture stays until the clip can play. */
  RR.clip = function (img, loop) {
    if (RR.reduced.matches || RR.saver || img._clip) return img._clip;
    var v = doc.createElement('video'); v.muted = true; v.playsInline = true; v.loop = !!loop; v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disableRemotePlayback = true; v.className = 'clip';
    v.src = img.getAttribute('src').replace(/\.webp$/, /^Apple/.test(navigator.vendor) ? '.mov' : '.webm');
    v.addEventListener('playing', function () { img.style.opacity = '0'; }); v.addEventListener('error', function () { v.remove(); img.style.opacity = ''; });
    img.after(v); img._clip = v; return v;
  };
  RR.play = function (v) { if (v) { var p = v.play(); if (p) p.catch(function () {}); } };

  /* ---------- Mapbox ----------
     Two scenes use it, the flight at the top and the satellite view; whoever
     comes first brings the library. The token is public (pk scope: read styles
     and tiles) and restricted to this site's address in the Mapbox console. */
  RR.TOKEN = 'pk.eyJ1IjoiZmV0aGlvbXVyIiwiYSI6ImNtc291OGtubjAwbXUyenNiNzVsYWVoam8ifQ.9sTuSfzH7ntGQ_xzztfPNA';
  var lib;
  RR.mapbox = function () {
    return lib || (lib = new Promise(function (ok, no) {
      if (window.mapboxgl) { ok(); return; }
      var css = doc.createElement('link'); css.rel = 'stylesheet'; css.href = '/assets/vendor/mapbox-gl-3.18.0.css'; doc.head.appendChild(css);
      var js = doc.createElement('script'); js.src = '/assets/vendor/mapbox-gl-3.18.0.js';
      /* Mapbox capitalises labels in its worker by the browser's own language, so a Turkish browser spells
         Turin "VANCHİGLİETTA". The library hands its worker over as a blob: put the plain rule in front. */
      var make = URL.createObjectURL; URL.createObjectURL = function (b) { return make.call(URL, b && b.type === 'text/javascript' ? new Blob(['String.prototype.toLocaleUpperCase=String.prototype.toUpperCase;', b], { type: b.type }) : b); };
      js.onload = function () { URL.createObjectURL = make; window.mapboxgl ? ok() : no(); }; js.onerror = function () { URL.createObjectURL = make; no(); }; doc.head.appendChild(js);
    }));
  };

  /* ---------- the run ----------
     Points as the app counts them (RPService): one for every full 100 m, and
     for new ground one for every 5,000 square metres, at most 100. */
  function make(who, pts, polys, m, m2) {
    var d = Math.floor(m / 100), a = Math.min(100, Math.floor(m2 / 5000));
    return { who: who, pts: pts, polys: polys, m: m, km: m / 1000, m2: m2, km2: m2 / 1e6, secs: m * .316, rpd: d, rpg: a, rp: d + a };
  }
  RR.LEAST = 570;   /* metres: at this pace, the app's 3 minutes */
  var BOLDI = RR.boldi = make('boldi', null, null, 3130, 495336), subs = [];
  RR.run = BOLDI; BOLDI.d = $('#rr-loop path').getAttribute('d');
  /* The ground to draw. A sliver keeps its numbers but would look like a scratch
     under somebody's feet, so there the page falls back to Boldi's shape. */
  RR.body = function () { return RR.run.thin || !RR.run.polys ? BOLDI : RR.run; };
  RR.on = function (fn, now) { subs.push(fn); if (now) fn(RR.run); };
  function outline(polys) {   /* the biggest ring, fitted into 0 0 100 100 */
    var p = polys.slice().sort(function (a, b) { return Math.abs(area(b)) - Math.abs(area(a)); })[0], b = box(p), k = 92 / Math.max(b.w, b.h), i, d = '';
    for (i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + ((p[i] - b.x - b.w / 2) * k + 50).toFixed(1) + ' ' + ((p[i + 1] - b.y - b.h / 2) * k + 50).toFixed(1);
    return d + 'Z';
  }
  function area(p) { var a = 0, n = p.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; }
  function box(p) { var a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (var i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return { x: a, y: b, w: c - a, h: d - b }; }
  RR.area = area; RR.box = box;
  /* The page's loop as points in a 100 x 100 box, ready without any download. */
  RR.ring = function () { return ($('#rr-loop path').getAttribute('d').match(/-?[\d.]+/g) || []).map(Number); };
  function write() {
    var r = RR.run, v = { km: num(r.km, 1), km2d: num(r.km, 2), a: num(r.km2, 2), time: RR.clock(r.secs), rpd: num(r.rpd), rpg: num(r.rpg), rp: num(r.rp) };
    $$('[data-rr]').forEach(function (e) { var t = v[e.dataset.rr]; if (t != null && e.textContent !== t) e.textContent = t; });
    root.setAttribute('data-run', r.who);
  }
  RR.write = write;
  function publish() { var b = RR.run.polys ? RR.run : BOLDI; if (b.polys) $('#rr-loop path').setAttribute('d', b.d || (b.d = outline(b.polys))); else $('#rr-loop path').setAttribute('d', BOLDI.d); write(); subs.forEach(function (f) { f(RR.run); }); doc.dispatchEvent(new CustomEvent('rr:run', { detail: RR.run })); }
  RR.set = function (who, pts, polys, m, m2) {   /* false: too short to be a run in the app (500 m and 3 minutes) */
    if (m < RR.LEAST) return false; var r = make(who, pts, polys, m, m2), big = polys.slice().sort(function (a, b) { return Math.abs(area(b)) - Math.abs(area(a)); })[0], b = box(big);
    r.thin = m2 < 1.6e4 || Math.max(b.w, b.h) / Math.min(b.w, b.h) > 4; RR.run = r;   /* 1.6 hectares: a small block, about what two feet and a wave need */
    try { sessionStorage.setItem('rr-run', JSON.stringify([who, pts.map(Math.round), polys.map(function (p) { return p.map(Math.round); }), m, m2])); } catch (e) {}
    publish(); return true;
  };
  RR.reset = function () { RR.run = BOLDI; try { sessionStorage.removeItem('rr-run'); } catch (e) {} publish(); };

  /* ---------- the city ----------
     rome-streets.json, turned once by -24 degrees so that the loop past the
     Colosseum shows its best side, then shifted so every number is positive.
     Turning changes no length and no area. */
  var A = -24 * Math.PI / 180, cs = Math.cos(A), sn = Math.sin(A), CX = 1191, CY = 507, want;
  function turn(p, from) { for (var i = from || 0; i < p.length; i += 2) { var x = p[i] - CX, y = p[i + 1] - CY; p[i] = x * cs - y * sn; p[i + 1] = x * sn + y * cs; } }
  RR.city = function () {
    return want || (want = fetch($('[data-src$="rome-streets.json"]').dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (D) {
      var a = 1e9, b = 1e9, c = -1e9, d = -1e9, all = [], i, corners = [0, 0, D.w, 0, D.w, D.h, 0, D.h], sun = [865.5, 838];
      D.e.forEach(function (e) { all.push([e[4], 0]); }); D.b.forEach(function (p) { all.push([p, 1]); }); D.g.concat(D.r, D.c, [corners, sun]).forEach(function (p) { all.push([p, 0]); });
      all.forEach(function (q) { turn(q[0], q[1]); });
      for (i = 0; i < 8; i += 2) { a = Math.min(a, corners[i]); c = Math.max(c, corners[i]); b = Math.min(b, corners[i + 1]); d = Math.max(d, corners[i + 1]); }
      all.forEach(function (q) { for (var p = q[0], i = q[1]; i < p.length; i += 2) { p[i] -= a; p[i + 1] -= b; } });
      /* metres here <-> longitude and latitude, for the live map */
      D.geo = function (x, y) { var u = x + a, v = y + b; return [12.4815 + (u * cs + v * sn + CX) / 82867.4, 41.8978 - (v * cs - u * sn + CY) / 110540]; };
      D.loc = function (lng, lat) { var x = (lng - 12.4815) * 82867.4 - CX, y = (41.8978 - lat) * 110540 - CY; return [x * cs - y * sn - a, x * sn + y * cs - b]; };
      D.w = c - a; D.h = d - b; D.edge = corners; D.sun = { x: sun[0], y: sun[1], r: -.32 + A };
      D.pos = {}; D.adj = {}; D.e.forEach(function (e, i) { (D.adj[e[0]] = D.adj[e[0]] || []).push([e[1], e[3], i]); (D.adj[e[1]] = D.adj[e[1]] || []).push([e[0], e[3], i]); var p = e[4]; D.pos[e[0]] = [p[0], p[1]]; D.pos[e[1]] = [p[p.length - 2], p[p.length - 1]]; });
      var es = D.p['3'][0]; BOLDI.pts = RR.trace(D, D.s, es); BOLDI.polys = RR.loops(D, D.s, es); return D;
    }));
  };
  RR.trace = function (D, start, es) {
    var out = D.pos[start].slice(), n = start;
    es.forEach(function (i) { var e = D.e[i], p = e[4], k; if (e[0] === n) { for (k = 2; k < p.length; k++) out.push(p[k]); n = e[1]; } else { for (k = p.length - 4; k >= 0; k -= 2) out.push(p[k], p[k + 1]); n = e[0]; } });
    return out;
  };
  /* A run is one line; the ground it wins is every simple loop in it. Going out
     and back along a street encloses nothing, and neither does the gap between
     two carriageways. */
  RR.loops = function (D, start, es) {
    var out = [], stack = [], n = start;
    es.forEach(function (i) {
      stack.push([n, i]); n = D.e[i][0] === n ? D.e[i][1] : D.e[i][0];
      for (var k = 0; k < stack.length; k++) if (stack[k][0] === n) { var cyc = stack.splice(k), p = RR.trace(D, cyc[0][0], cyc.map(function (x) { return x[1]; })); p.length -= 2; if (Math.abs(area(p)) > 5000) out.push(p); break; }
    });
    return out;
  };
  RR.inside = function (x, y, p) {
    var c = false; for (var i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c;
  };

  /* ---------- drawing the city ----------
     v = { k: px per metre, t: how flat the ground lies (1 = from above),
           ox, oy: where 0,0 lands, z: height of the ground in metres } */
  function put(c, p, from, v, z) { var f = v.k * v.t, h = v.oy - ((v.z || 0) + (z || 0)) * v.k * Math.sqrt(1 - v.t * v.t); c.moveTo(p[from] * v.k + v.ox, p[from + 1] * f + h); for (var i = from + 2; i < p.length; i += 2) c.lineTo(p[i] * v.k + v.ox, p[i + 1] * f + h); }
  RR.put = put;
  RR.ground = function (c, D, v, lit) {
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = lit ? '#0f2f2a' : '#0a1613'; c.beginPath(); D.g.forEach(function (p) { put(c, p, 0, v); c.closePath(); }); c.fill();
    c.fillStyle = lit ? '#182238' : '#0c111c'; c.beginPath(); D.r.forEach(function (p) { put(c, p, 0, v); c.closePath(); }); c.fill();
    [[0, 1.6], [1, 4.5], [2, 8], [3, 11]].forEach(function (s) { c.beginPath(); D.e.forEach(function (e) { if (e[2] === s[0]) put(c, e[4], 0, v); }); c.strokeStyle = lit ? '#35425f' : '#1a2338'; c.lineWidth = s[1] * v.k; c.stroke(); });
    if (lit) trees(D).forEach(function (q) {   /* the parks are not empty */
      var x = q[0] * v.k + v.ox, y = q[1] * v.k * v.t + v.oy - (v.z || 0) * v.k * Math.sqrt(1 - v.t * v.t), r = q[2] * v.k;
      c.fillStyle = 'rgba(2,8,14,.5)'; c.beginPath(); c.ellipse(x + r * .9, y + r * .35, r * 1.1, r * .6, 0, 0, 7); c.fill();
      c.fillStyle = '#17473c'; c.beginPath(); c.arc(x, y - r * .7, r, 0, 7); c.fill(); c.fillStyle = '#28685a'; c.beginPath(); c.arc(x - r * .25, y - r * 1.02, r * .6, 0, 7); c.fill();
    });
    /* lamplight lying on the wider streets, then a lamp every 24 m */
    var lf = Math.sqrt(1 - v.t * v.t), hh = ((v.z || 0) + 5) * v.k * lf, R = 15 * v.k;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = lit ? 'rgba(255,158,70,.13)' : 'rgba(255,176,92,.03)'; [[2, 15], [3, 22], [2, 6], [3, 9]].forEach(function (s) { c.beginPath(); D.e.forEach(function (e) { if (e[2] === s[0]) put(c, e[4], 0, v); }); c.lineWidth = s[1] * v.k; c.stroke(); });
    c.globalAlpha = lit ? .5 : .16;
    lamps(D, function (x, y) { x = x * v.k + v.ox; y = y * v.k * v.t + v.oy; c.drawImage(glow(), x - R, y - (v.z || 0) * v.k * lf - R * v.t, R * 2, R * 2 * v.t); });
    c.restore(); c.fillStyle = lit ? '#FFE9C2' : 'rgba(255,217,160,.42)';
    lamps(D, function (x, y) { c.beginPath(); c.arc(x * v.k + v.ox, y * v.k * v.t + v.oy - hh, 1.15 * v.k, 0, 7); c.fill(); });
  };
  function trees(D) {
    if (D.trees) return D.trees; var o = D.trees = [];
    D.g.forEach(function (p) { var b = box(p); for (var y = b.y; y < b.y + b.h; y += 15) for (var x = b.x; x < b.x + b.w; x += 15) { var h = Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1, X = x + h * 13, Y = y + (h * 7 % 1) * 13; if (h > .25 && RR.inside(X, Y, p) && RR.inside(X + 4, Y + 4, p) && !D.b.some(function (q) { return Math.abs(q[1] - X) < 60 && Math.abs(q[2] - Y) < 60 && RR.inside(X, Y, q.slice(1)); })) o.push([X, Y, 3 + h * 2.4]); } });
    return o.sort(function (a, b) { return a[1] - b[1]; });
  }
  function lamps(D, fn) { D.e.forEach(function (e) { var p = e[4], a = 0; for (var i = 2; i < p.length; i += 2) { var dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], l = Math.hypot(dx, dy); for (; a < l; a += 24) fn(p[i - 2] + dx * a / l, p[i - 1] + dy * a / l); a -= l; } }); }
  var pool; function glow() {
    if (pool) return pool; pool = doc.createElement('canvas'); pool.width = pool.height = 64; var c = pool.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,196,120,.85)'); g.addColorStop(.25, 'rgba(255,166,84,.34)'); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return pool;
  }
  RR.houses = function (c, D, v, lit, keep) {
    var lf = Math.sqrt(1 - v.t * v.t), L = (keep ? D.b.filter(keep) : D.b).map(function (b) { var m = -1e9; for (var i = 2; i < b.length; i += 2) m = Math.max(m, b[i]); return [m, b]; }).sort(function (a, b) { return a[0] - b[0]; });
    /* the shadow each block throws on the ground, away from the moon */
    c.fillStyle = lit ? 'rgba(3,6,18,.5)' : 'rgba(0,0,0,.35)'; c.beginPath();
    L.forEach(function (q) { var b = q[1], w = { k: v.k, t: v.t, z: v.z }; for (var s = 0; s <= b[0]; s += 3) { w.ox = v.ox + s * .62 * v.k; w.oy = v.oy + s * .34 * v.k; put(c, b, 1, w); c.closePath(); } }); c.fill('nonzero');
    L.forEach(function (q) {
      var b = q[1], n = b.length, ar = 0, i, k, X = function (i) { return b[i] * v.k + v.ox; }, Y = function (i) { return b[i + 1] * v.k * v.t + v.oy - (v.z || 0) * v.k * lf; }, H = b[0] * v.k * lf, seed = Math.abs(Math.sin(b[1] * 12.9898 + b[2] * 78.233) * 43758.5453) % 1;
      for (i = 1; i < n; i += 2) { k = i + 2 < n ? i + 2 : 1; ar += b[i] * b[k + 1] - b[k] * b[i + 1]; }
      for (i = 1; i < n; i += 2) {
        k = i + 2 < n ? i + 2 : 1; var nx = (b[k + 1] - b[i + 1]) * (ar > 0 ? 1 : -1), ny = -(b[k] - b[i]) * (ar > 0 ? 1 : -1); if (ny <= 0) continue;
        var len = Math.hypot(nx, ny) || 1, t = nx / len, l = lit ? 38 + 18 * t : 15 + 4 * t, x1 = X(i), y1 = Y(i), x2 = X(k), y2 = Y(k), top = 'rgb(' + (l - 6 | 0) + ',' + (l + 2 | 0) + ',' + (l + (lit ? 34 : 12) | 0) + ')';
        if (lit) { var gr = c.createLinearGradient(0, Math.max(y1, y2), 0, Math.min(y1, y2) - H); gr.addColorStop(0, 'rgb(' + (l + 46 | 0) + ',' + (l + 22 | 0) + ',' + (l + 14 | 0) + ')'); gr.addColorStop(.55, top); c.fillStyle = gr; } else c.fillStyle = top;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x2, y2 - H); c.lineTo(x1, y1 - H); c.fill();
        if (lit && len > 9 && b[0] > 6 && Math.abs(x2 - x1) > 5) {   /* somebody is still up */
          var cols = Math.floor(len / 4.6), rows = Math.floor((b[0] - 2) / 4.2), wx = (x2 - x1) / cols, wy = (y2 - y1) / cols, hh = 1.9 * v.k * lf;
          for (var a = 0; a < cols; a++) for (var r = 0; r < rows; r++) {
            var z = Math.abs(Math.sin((a + 1) * 91.7 + (r + 1) * 37.3 + seed * 517 + i) * 9973) % 1; if (z > .3) continue;
            var px = x1 + wx * (a + .3), py = y1 + wy * (a + .3) - (2.6 + r * 4.2) * v.k * lf; c.fillStyle = z < .07 ? '#FFE7B8' : z < .2 ? 'rgba(255,200,120,.8)' : 'rgba(255,178,96,.42)';
            c.beginPath(); c.moveTo(px, py); c.lineTo(px + wx * .4, py + wy * .4); c.lineTo(px + wx * .4, py + wy * .4 - hh); c.lineTo(px, py - hh); c.fill();
          }
        }
      }
      var u = seed * 16 - 8; c.beginPath(); put(c, b, 1, v, b[0]); c.closePath(); c.fillStyle = lit ? 'rgb(' + (62 + u | 0) + ',' + (80 + u | 0) + ',' + (124 + u * 1.4 | 0) + ')' : '#151c2b'; c.fill(); c.strokeStyle = lit ? 'rgba(186,208,255,.42)' : 'rgba(120,150,200,.12)'; c.lineWidth = Math.max(.5, .6 * v.k); c.stroke();
    });
  };
  /* A solid piece of the city: white cut edge, lamplit streets and houses on top.
     Returns a canvas and where the ground's own 0,0 lies in it (css px).
     o = { k, t, depth: metres, dpr, clear: [x, y, radius] kept free of houses } */
  RR.piece = function (D, polys, o) {
    var k = o.k, t = o.t, lf = Math.sqrt(1 - t * t), dep = o.depth || 46, dpr = o.dpr || 1, all = [].concat.apply([], polys), b = box(all), pad = 34, up = 40 * k * lf;
    var w = b.w * k + pad * 2, h = b.h * k * t + dep * k * lf + up + pad * 2, cv = doc.createElement('canvas'), c = cv.getContext('2d'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); c.scale(dpr, dpr);
    var v = { k: k, t: t, ox: pad - b.x * k, oy: pad + up - b.y * k * t, z: 0 };
    var hit = function (h) { var x = 0, y = 0, n = (h.length - 1) / 2; for (var i = 1; i < h.length; i += 2) { x += h[i]; y += h[i + 1]; } x /= n; y /= n; if (o.clear && Math.hypot(x - o.clear[0], y - o.clear[1]) < o.clear[2]) return false; return polys.some(function (p) { return RR.inside(x, y, p); }); };
    var walls = []; polys.forEach(function (p) { for (var i = 0; i < p.length; i += 2) { var j = (i + 2) % p.length; walls.push([p[i] * k + v.ox, p[i + 1] * k * t + v.oy, p[j] * k + v.ox, p[j + 1] * k * t + v.oy]); } });
    walls.sort(function (a, b) { return a[1] + a[3] - b[1] - b[3]; }).forEach(function (s) {
      var f = Math.abs(s[3] - s[1]) / (Math.hypot(s[2] - s[0], s[3] - s[1]) || 1), H = dep * k * lf, m = 1 - .2 * f; c.fillStyle = c.strokeStyle = 'rgb(' + (255 * m | 0) + ',' + (255 * m | 0) + ',' + Math.min(255, 262 * m | 0) + ')';
      c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.lineTo(s[2], s[3] + H); c.lineTo(s[0], s[1] + H); c.closePath(); c.fill(); c.lineWidth = .6; c.stroke();
    });
    c.beginPath(); polys.forEach(function (p) { put(c, p, 0, v); c.closePath(); }); c.fillStyle = '#141d33'; c.fill();
    c.save(); c.clip(); RR.ground(c, D, v, true); c.restore(); RR.houses(c, D, v, true, hit);
    c.beginPath(); polys.forEach(function (p) { put(c, p, 0, v); c.closePath(); }); c.lineJoin = 'round'; c.strokeStyle = '#00E0FF'; c.lineWidth = Math.max(1.6, 3.6 * k); c.shadowColor = '#00E0FF'; c.shadowBlur = 22 * dpr; c.stroke(); c.shadowBlur = 0; c.stroke();
    return { cv: cv, w: w, h: h, ox: v.ox, oy: v.oy, k: k, t: t, box: b };
  };

  /* ---------- start ---------- */
  /* What lies behind the bar: a picture (map, pinned scenes) or a page of text.
     The stylesheet makes the glass clearer or darker for it. */
  (function () {
    var g = $('#ground'), m = $('#more'), nav = $('#nav'), t = 0;
    function look() { t = 0; [[g, 'at-ground'], [m, 'at-more']].forEach(function (x) { if (!x[0]) return; var r = x[0].getBoundingClientRect(), v = r.top <= 40 && r.bottom >= 40; if (v !== root.classList.contains(x[1])) root.classList.toggle(x[1], v); }); if (nav) nav.classList.toggle('is-text', !root.classList.contains('at-ground') && !root.classList.contains('at-more')); }
    addEventListener('scroll', function () { t = t || requestAnimationFrame(look); }, { passive: true }); look();
  })();
  addEventListener('beforeprint', function () { $$('details:not([open])').forEach(function (d) { d.open = true; d.setAttribute('data-print', ''); }); });
  addEventListener('afterprint', function () { $$('details[data-print]').forEach(function (d) { d.open = false; d.removeAttribute('data-print'); }); });
  /* pictures further down (see html:not(.warm) in the stylesheet) */
  (function () {
    var on = ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown'], t;
    function warm() { root.classList.add('warm'); clearTimeout(t); on.forEach(function (k) { removeEventListener(k, warm); }); }
    on.forEach(function (k) { addEventListener(k, warm, { passive: true }); }); t = setTimeout(warm, 4000); if (location.hash || scrollY > 60) warm();
  })();
  try {
    var kept = JSON.parse(sessionStorage.getItem('rr-run') || 'null');
    if (kept && kept.length === 5 && kept[0] === 'you' && kept[1].length > 7 && kept[2].length && kept[2].every(function (p) { return p.length > 7 && p.every(isFinite); }) && kept[3] >= RR.LEAST && kept[4] > 0) RR.set.apply(RR, kept);
  } catch (e) {}
  write();
  /* The lap in the bar: the loop, and a runner whose place on it is the
     reader's place on the page. */
  var lap = $('.nav-lap'), dot = lap && $('circle', lap), path = $('#rr-loop path');
  if (dot && path.getPointAtLength) {
    var L = 0, busy = false, move = function () { busy = false; var max = root.scrollHeight - innerHeight, p = path.getPointAtLength(L * (RR.reduced.matches ? 0 : RR.clamp(scrollY / (max || 1), 0, 1))); dot.setAttribute('cx', p.x.toFixed(1)); dot.setAttribute('cy', p.y.toFixed(1)); };
    var fresh = function () { L = path.getTotalLength(); move(); }; fresh(); RR.on(fresh);
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(move); } }, { passive: true });
  }
})();
