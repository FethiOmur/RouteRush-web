/* The rooms of the home page below the map: the coach,
   the share prints, the league wall, the badges, the questions
   and the ending. Shared state and helpers come from run.js. */
/* ---------- the coach: a light runs the loop at his feet, and he is mostly quiet ---------- */
(function () {
  var st = RR.$('#co-stage'); if (!st) return;
  var far = RR.$('.co-far', st), near = RR.$('.co-near', st), fc = far.getContext('2d'), nc = near.getContext('2d'); if (!fc || !nc) return;
  var fig = RR.$('.co-boldi', st), img = RR.$('img', fig), say = RR.$('.co-say', st), dot = RR.$('.co-dot', st), list = RR.$('.co-lines', st), lis = RR.$$('li', list);
  var clamp = RR.clamp, still = RR.reduced.matches, ring0 = function () { return RR.run.thin ? RR.boldi.d.match(/-?[\d.]+/g).map(Number) : RR.ring(); }, video, D, G, lines = [], N = 480;
  var p = 0, v = 0, next = 0, hush = 1, cur = null, dueAt = 0, now = 0, held = false, drag = false, shown = false, first = true, ending = 0;
  var voice = RR.spring(0, RR.TRAIL), whole = RR.spring(0, [40, 11]), label = RR.spring(0, RR.TRAIL), fade = RR.spring(1, [60, 15.5]);
  st.classList.add('is-live');
  function sheet(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* ---------- what he says, and where on the run ---------- */
  /* As the released app does it: a greeting when his voice is switched on, an
     answer whenever the runner asks, and one check-in when the third kilometre
     is done (about 18 minutes at this pace). Three minutes at least lie between
     what he says unasked, and he says nothing at the finish. */
  function plan() {
    var r = RR.body(), km = r.km, ask = km < 4.2 ? .5 : .9, at = { start: 0, ask: ask, check: 3 / km }, one = function (v) { return Math.round(v * 10) / 10; };
    st.classList.toggle('is-thin', !!RR.run.thin); lines = [];
    lis.forEach(function (li) {
      var id = li.dataset.at, on = id !== 'check' || km > 3.05, d = at[id] * km, b = RR.$('b', li), s = RR.$('span', li); li.hidden = !on; if (!on) return;
      if (id === 'ask') { b.textContent = RR.T('co-km', { d: RR.num(d, 1) }); s.textContent = RR.T('co-left', { d: RR.num(Math.max(.1, one(km) - one(d)), 1) }); }
      lines.push({ p: at[id], li: li, km: id === 'ask' ? RR.T('co-ask', { d: RR.num(d, 1) }) : b.textContent, text: s.textContent });
    });
    lines.sort(function (a, b) { return a.p - b.p; }).forEach(function (l) { list.appendChild(l.li); }); lines.push({ p: 1, mute: true });
  }
  function speak(l) {
    if (l && l.mute) l = null; if (cur === l) return 0; cur = l; lis.forEach(function (li) { var b = RR.$('button', li); if (l && l.li === li) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (!l) { say.classList.add('is-off'); voice.to = 0; return 0; }
    var s = RR.$('span', say), w = l.text.split(/\s+/); RR.$('b', say).textContent = l.km; s.textContent = '';
    w.forEach(function (t, i) { var e = document.createElement('i'); e.textContent = t; e.style.animationDelay = i * 70 + 'ms'; s.appendChild(e); s.appendChild(document.createTextNode(' ')); });
    say.classList.remove('is-off'); voice.to = 1; return w.length * .07 + 3;
  }

  /* ---------- the ground, through a real camera ----------
     The feet stand at the origin, near the front edge of the loop, so the light
     passes right in front of the toes and far behind the knees. */
  function build() {
    var S = st.getBoundingClientRect(), f = fig.getBoundingClientRect(), W = document.documentElement.clientWidth, q = parseFloat(getComputedStyle(fig).width) / 359, small = RR.narrow.matches; if (!q || !S.width) return;
    /* offsets, not rects: the figure may be mid-slide */
    var tx = small ? 24 * parseFloat(getComputedStyle(fig).width) / 222 : 0, fx = S.left + fig.offsetLeft + tx + fig.offsetWidth * .508, fy = fig.offsetTop + fig.offsetHeight * .938;
    var up = 350 * q, down = Math.min(S.height - fy, 190 * q), H = up + down, dpr = Math.min(small ? 1.75 : 2, devicePixelRatio || 1), ring = ring0(), n = ring.length, i, j;
    [far, near].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.height = H + 'px'; c.style.bottom = S.height - fy - down + 'px'; });
    var F = 1150 * q, C = 345 * q, b = RR.box(ring), cx = fx, cy = up;
    /* where he stands: over the middle of the front of the loop */
    var yb = b.y + b.h * .91, cut = []; for (i = 0; i < n; i += 2) { j = (i + 2) % n; if ((ring[i + 1] > yb) !== (ring[j + 1] > yb)) cut.push(ring[i] + (ring[j] - ring[i]) * (yb - ring[i + 1]) / (ring[j + 1] - ring[i + 1])); }
    cut.sort(function (a, b) { return a - b; }); var X0 = cut.length > 1 ? (cut[0] + cut[cut.length - 1]) / 2 : b.x + b.w / 2;
    var edge = function (x) { var m = -1e9; for (i = 0; i < n; i += 2) { j = (i + 2) % n; if ((ring[i] > x) !== (ring[j] > x)) m = Math.max(m, ring[i + 1] + (ring[j + 1] - ring[i + 1]) * (x - ring[i]) / (ring[j] - ring[i])); } return m; };
    var P, wide = function (k) {
      var a = 88 * q / k, e = Math.min.apply(null, [edge(X0 - a), edge(X0 - a / 2), edge(X0), edge(X0 + a / 2), edge(X0 + a)].map(function (v) { return v < b.y + b.h * .6 ? 1e9 : v; })); if (e > 1e8) e = b.y + b.h;
      var Y0 = e - 60 * q / k; P = function (x, y, z) { var d = Math.max(.2, 1 - (y - Y0) * k / F), s = 1 / d; return [cx + (x - X0) * k * s, cy - C + (C - (z || 0) * k) * s, s]; };
      var lo = 1e9, hi = -1e9, dn = 0; for (i = 0; i < n; i += 2) { var o = P(ring[i], ring[i + 1]); lo = Math.min(lo, o[0]); hi = Math.max(hi, o[0]); dn = Math.max(dn, o[1] - cy); } return Math.max((hi - lo) / ((small ? 352 : 1010) * (small ? q * 359 / 222 : q)), (hi - cx) / (W - cx - 14), (cx - lo) / (cx - 14), dn / (down - 26 * q));
    };
    var a = 40 * q; while (a > q && wide(a) > 1) a *= .985;   /* the largest that fits */
    /* the line, in equal steps of distance */
    var per = [0], tot = 0, pt = []; for (i = 0; i < n; i += 2) { j = (i + 2) % n; tot += Math.hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]); per.push(tot); }
    for (i = 0, j = 0; i <= N; i++) { var t = i / N * tot; while (j < per.length - 2 && per[j + 1] < t) j++; var u = (t - per[j]) / (per[j + 1] - per[j] || 1), e0 = j * 2, e1 = (j * 2 + 2) % n, o = P(ring[e0] + (ring[e1] - ring[e0]) * u, ring[e0 + 1] + (ring[e1 + 1] - ring[e0 + 1]) * u); o.push(o[1] > cy); pt.push(o); }
    G = { W: W, H: H, q: q, dpr: dpr, cx: cx, cy: cy, pt: pt, ring: ring, P: P, k: a, b: b, drawn: 0, left: S.left, lw: small ? 1.25 : 1, top: fy - up };
    G.dimF = sheet(far.width, far.height); G.dimN = sheet(far.width, far.height); G.litF = sheet(far.width, far.height); G.litN = sheet(far.width, far.height);
    [G.dimF, G.dimN, G.litF, G.litN].forEach(function (c) { var g = c.g = c.getContext('2d'); wipe(c); });
    tube(G.dimF, G.dimN, 0, N, .2); floor(); G.lamp = sheet(320 * q * dpr, 150 * q * dpr);
    paint();
  }
  function wipe(c) { var g = c.g; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.lineCap = g.lineJoin = 'round'; }
  /* A tube of light. Every layer is opaque and only ever brightens what is under
     it, so pieces can be added as the runner goes without any seams. */
  var LAY = [], w; for (w = 118; w > 7.6; w *= .9) LAY.push([w, .05 * Math.pow(1 - w / 122, 2) + 2.6 / Math.pow(w + 1.4, 1.35) * (1 - w / 122)]); LAY.push([7.6, .85], [4.6, 2]);
  function tube(cf, cn, i0, i1, gain) {
    var pt = G.pt, step = 6; [cf, cn].forEach(function (c) { c.g.globalCompositeOperation = 'lighten'; });
    for (var i = i0; i < i1; i += step) {
      var e = Math.min(i1, i + step), s = pt[(i + e) >> 1][2], g = (pt[(i + e) >> 1][3] ? cn : cf).g, a = gain * (.42 + .58 * clamp((s - .45) / .55, 0, 1));
      LAY.forEach(function (l) { var x = l[1] * a, w = l[1] > 1; g.strokeStyle = w ? 'rgb(' + (235 * a | 0) + ',' + (252 * a | 0) + ',' + (255 * a | 0) + ')' : 'rgb(0,' + (224 * x | 0) + ',' + (255 * x | 0) + ')'; g.lineWidth = l[0] * Math.pow(s, .8) * G.q * G.lw; g.beginPath(); g.moveTo(pt[i][0], pt[i][1]); for (var k = i + 1; k <= e; k++) g.lineTo(pt[k][0], pt[k][1]); g.stroke(); });
    }
  }
  /* The streets of Rome inside the loop, asleep; the runner's light wakes them. */
  function floor() {
    var c = G.floor = sheet(far.width, far.height), g = c.getContext('2d'), q = G.q; c.g = g; wipe(c); g.save();
    g.beginPath(); for (var i = 0; i <= N; i++) g[i ? 'lineTo' : 'moveTo'](G.pt[i][0], G.pt[i][1]); g.closePath(); g.clip();
    var h = g.createRadialGradient(G.cx, G.cy, 0, G.cx, G.cy, 640 * q); h.addColorStop(0, '#0a3a4c'); h.addColorStop(.3, '#072734'); h.addColorStop(1, '#03121b'); g.fillStyle = h; g.fillRect(0, 0, G.W, G.H);
    var polys = RR.body().polys;
    if (D && polys) {
      var big = polys.slice().sort(function (a, b) { return Math.abs(RR.area(b)) - Math.abs(RR.area(a)); })[0], b = RR.box(big), k = 92 / Math.max(b.w, b.h);
      var U = function (x) { return (x - b.x - b.w / 2) * k + 50; }, V = function (y) { return (y - b.y - b.h / 2) * k + 50; }, at = function (x, y, z) { return G.P(U(x), V(y), (z || 0) * k); }, hit = function (x, y) { return x > b.x - 30 && x < b.x + b.w + 30 && y > b.y - 30 && y < b.y + b.h + 30; };
      D.e.forEach(function (e) { var l = e[4]; for (var i = 2; i < l.length; i += 2) if (hit(l[i], l[i + 1])) { var a = at(l[i - 2], l[i - 1]), z = at(l[i], l[i + 1]); g.strokeStyle = '#155a72'; g.lineWidth = [2, 5, 8, 11][e[2]] * k * G.k * z[2] * .62; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(z[0], z[1]); g.stroke(); } });
      var L = []; D.b.forEach(function (o) { var x = 0, y = 0, n = (o.length - 1) / 2, i; for (i = 1; i < o.length; i += 2) { x += o[i]; y += o[i + 1]; } x /= n; y /= n; if (!hit(x, y) || !RR.inside(x, y, big)) return; var s = at(x, y), dx = s[0] - G.cx, dy = (s[1] - G.cy) * 2.6; if (Math.hypot(dx, dy) < 150 * q) return; L.push([y, o]); });
      L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
        var o = r[1], z = o[0] * .8, n = o.length, i, j, ar = 0; for (i = 1; i < n; i += 2) { j = i + 2 < n ? i + 2 : 1; ar += o[i] * o[j + 1] - o[j] * o[i + 1]; }
        for (i = 1; i < n; i += 2) { j = i + 2 < n ? i + 2 : 1; if ((o[j] - o[i]) * (ar > 0 ? 1 : -1) >= 0) continue; var a = at(o[i], o[i + 1]), d = at(o[j], o[j + 1]), e = at(o[j], o[j + 1], z), f = at(o[i], o[i + 1], z); g.fillStyle = '#0b2f42'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.lineTo(f[0], f[1]); g.fill(); }
        g.beginPath(); for (i = 1; i < n; i += 2) { var t = at(o[i], o[i + 1], z); g[i > 1 ? 'lineTo' : 'moveTo'](t[0], t[1]); } g.closePath(); g.fillStyle = '#1c6a86'; g.fill(); g.strokeStyle = '#4bb4d0'; g.lineWidth = .7; g.stroke();
      });
      g.fillStyle = '#ffe2b0'; D.e.forEach(function (e) { var l = e[4], a = 0; for (var i = 2; i < l.length; i += 2) { var dx = l[i] - l[i - 2], dy = l[i + 1] - l[i - 1], w = Math.hypot(dx, dy); for (; a < w; a += G.lw > 1 ? 64 : 30) { var x = l[i - 2] + dx * a / w, y = l[i - 1] + dy * a / w; if (!hit(x, y)) continue; var s = at(x, y, 4); g.beginPath(); g.arc(s[0], s[1], 1.25 * q * s[2], 0, 7); g.fill(); } a -= w; } });
    }
    g.restore();
  }
  function spot(g, x, y, r, sq, col, a) { g.save(); g.translate(x, y); g.scale(1, sq); var h = g.createRadialGradient(0, 0, 0, 0, 0, r); h.addColorStop(0, 'rgba(' + col + ',' + a + ')'); h.addColorStop(.35, 'rgba(' + col + ',' + a * .36 + ')'); h.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = h; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
  var shoe = sheet(104, 24), sg = shoe.getContext('2d'), haze = sheet(30, 14), hg = haze.getContext('2d');
  /* Contact: only the part of him that touches the ground, taken from the frame
     on screen, so a lifted foot loses its shadow. */
  function contact(g) {
    var q = G.q, el = video && video.readyState > 1 && !video.paused ? video : img, w = 359 * q, x = G.cx - w * .508, h = el.videoHeight || el.naturalHeight, ww = el.videoWidth || el.naturalWidth, sole = .9;
    if (!h) return; sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, 104, 24); try { sg.drawImage(el, 0, h * sole, ww, h * .055, 0, 0, 104, 24); } catch (e) { return; }
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#38d8ff'; sg.fillRect(0, 0, 104, 24); hg.clearRect(0, 0, 30, 14); hg.drawImage(shoe, 3, 4, 24, 6);   /* so small that drawing it large again is the blur */
    var i, o = .3 + .4 * voice.x + .3 * whole.x, top = G.cy - .038 * 621 * q, tall = .055 * 621 * q; g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
    for (i = 0; i < 3; i++) { g.globalAlpha = o * (1 - i * .28); g.drawImage(haze, x - w * (.125 + i * .05), top - tall * (.55 + i * .5), w * (1.25 + i * .1), tall * (2.3 + i * 1.1)); }
    g.globalCompositeOperation = 'source-over'; sg.fillStyle = '#000'; sg.fillRect(0, 0, 104, 24); hg.clearRect(0, 0, 30, 14); hg.drawImage(shoe, 3, 4, 24, 6);
    for (i = 0; i < 2; i++) { g.globalAlpha = .62; g.drawImage(haze, x - w * .125, top - tall * .62 + 3 * q, w * 1.25, tall * 2.33); } g.globalAlpha = .4; g.drawImage(shoe, x, top + 2 * q, w, tall); g.globalAlpha = 1;
  }
  function at(p) { var f = clamp(p, 0, 1) * N, i = Math.min(N - 1, f | 0), a = G.pt[i], b = G.pt[i + 1], u = f - i; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3]]; }
  function paint() {
    if (!G) return; var q = G.q, i = Math.round(p * N), r = at(p), front = r[1] > G.cy, s = r[2], a = fade.x;
    if (i < G.drawn) { wipe(G.litF); wipe(G.litN); G.drawn = 0; } if (i > G.drawn) { tube(G.litF, G.litN, G.drawn, i, 1); G.drawn = i; }
    fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-over'; fc.globalAlpha = 1; fc.fillStyle = '#000'; fc.fillRect(0, 0, far.width, far.height);
    fc.globalAlpha = .2 + .3 * voice.x + .5 * whole.x; fc.drawImage(G.floor, 0, 0); fc.globalAlpha = 1;
    /* the streets around the runner wake up */
    var lw = G.lamp.width, lh = G.lamp.height, lg = G.lamp.g || (G.lamp.g = G.lamp.getContext('2d')), sx = r[0] * G.dpr - lw / 2, sy = r[1] * G.dpr - lh * .5; lg.globalCompositeOperation = 'source-over'; lg.fillStyle = '#000'; lg.fillRect(0, 0, lw, lh); lg.drawImage(G.floor, -sx, -sy); lg.globalCompositeOperation = 'destination-in';
    lg.save(); lg.translate(lw / 2, lh / 2); lg.scale(1, lh / lw); var h = lg.createRadialGradient(0, 0, 0, 0, 0, lw / 2); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.4, 'rgba(0,0,0,.55)'); h.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = h; lg.fillRect(-lw / 2, -lw / 2, lw, lw); lg.restore();
    fc.globalCompositeOperation = 'lighter'; fc.drawImage(G.lamp, sx, sy); fc.drawImage(G.lamp, sx, sy);
    fc.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); contact(fc); fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'lighten'; fc.drawImage(G.dimF, 0, 0); fc.globalAlpha = a; fc.drawImage(G.litF, 0, 0); fc.globalAlpha = 1;
    nc.setTransform(1, 0, 0, 1, 0, 0); nc.globalCompositeOperation = 'source-over'; nc.globalAlpha = 1; nc.fillStyle = '#000'; nc.fillRect(0, 0, near.width, near.height); nc.globalCompositeOperation = 'lighten'; nc.drawImage(G.dimN, 0, 0); nc.globalAlpha = a; nc.drawImage(G.litN, 0, 0); nc.globalAlpha = 1;
    /* the runner */
    var g = front ? nc : fc, R = q * G.lw * Math.pow(s, .8), y = r[1] - 7 * R; g.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); g.globalCompositeOperation = 'lighter';
    spot(g, r[0], r[1], 170 * R, .34, '0,190,235', .5); spot(g, r[0], y, 84 * R, 1, '0,224,255', .55); spot(g, r[0], y - 20 * R, 26 * R, 3.4, '150,240,255', .3); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#00E0FF'; g.beginPath(); g.arc(r[0], y, 13.5 * R, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(r[0], y, 8.6 * R, 0, 7); g.fill();
    var words = label.x > .01;
    if (words) { g.globalAlpha = label.x; g.font = '640 ' + (RR.narrow.matches ? 14 : Math.max(15, 17 * q)) + 'px ' + getComputedStyle(st).fontFamily; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(RR.T('co-km', { d: RR.num(p * RR.body().km, 2) }), r[0], front ? y + 34 * R + 16 : y - 30 * R - 6); g.globalAlpha = 1; }
    dot.style.transform = 'translate(' + (r[0] - G.left) + 'px,' + (G.top + y) + 'px)';
  }

  /* ---------- time ----------
     A lap is a run cut short. Between two lines there are always at least 2.6
     seconds in which nobody says anything. The clock counts drawn frames only,
     so a hidden tab stops it. */
  function lead(from) { next = 0; while (next < lines.length - 1 && lines[next].p <= from + .001) next++; }
  function frame(dt, t) {
    now += dt; var busy = false;
    if (!held && !drag && !still && shown) {
      busy = true;
      if (ending) { v = 0; if (now > ending) { ending = 0; speak(null); whole.to = 0; fade.to = 0; label.to = 0; dueAt = now + 1.5; } }
      else if (fade.to === 0) { if (now > dueAt) { p = 0; wipe(G.litF); wipe(G.litN); G.drawn = 0; fade.x = fade.to = 1; v = 0; next = 0; dueAt = now + .9; } }
      else {
        if (cur && now > hush) speak(null); label.to = cur ? 0 : 1;
        var l = lines[next], want = Math.max(.012, (l.p - p) / Math.max(.35, dueAt - now)); v += (want - v) * Math.min(1, dt * 2.2); p = Math.min(l.p, p + v * dt);
        if (p >= l.p - 1e-4 && (l.p || now >= dueAt)) {
          if (next === lines.length - 1) { speak(null); ending = now + 3; whole.to = 1; label.to = 1; } else { next++; dueAt = Math.max(now + (lines[next].p - l.p) * 24, hush + 2.6); }
        }
      }
    } else label.to = drag && !cur ? 1 : 0;
    [voice, whole, label, fade].forEach(function (s) { if (RR.step(s, dt)) busy = true; });
    paint(); return busy || (shown && video && !video.paused);
  }
  var kick = RR.loop(frame);
  function jump(l) { held = true; ending = 0; p = l.p; fade.x = fade.to = 1; whole.to = 0; speak(l); label.to = 0; if (still) { voice.x = 1; whole.x = whole.to; } kick(); }
  lis.forEach(function (li) { RR.$('button', li).addEventListener('click', function () { lines.forEach(function (l) { if (l.li === li) jump(l); }); }); });
  /* the runner can be taken by hand to any place on the loop */
  dot.addEventListener('pointerdown', function (e) { if (e.button) return; if (e.pointerType === 'mouse') e.preventDefault(); drag = true; ending = 0; whole.to = 0; fade.x = fade.to = 1; try { dot.setPointerCapture(e.pointerId); } catch (x) {} kick(); });
  dot.addEventListener('pointermove', function (e) {
    if (!drag || !G) return; var r = far.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = 0, bd = 1e9, i; for (i = 0; i <= N; i++) { var d = Math.hypot(G.pt[i][0] - x, (G.pt[i][1] - y) * 1.6) + Math.abs(i / N - p) * 60 * G.q; if (d < bd) { bd = d; best = i; } }
    p = best / N; var hit = null; lines.forEach(function (l) { if (!l.mute && Math.abs(l.p - p) < .022) hit = l; }); if (hit !== cur) speak(hit); whole.to = p > .985 ? 1 : 0; kick();
  });
  function drop() { if (!drag) return; drag = false; if (still) { held = true; return; } held = false; v = 0; whole.to = 0; if (p > .99) { ending = now + 3; whole.to = 1; } else { lead(p); hush = now + (cur ? 2.6 : 0); dueAt = Math.max(now + (lines[next].p - p) * 24, hush + 2.6); } kick(); }
  dot.addEventListener('pointerup', drop); dot.addEventListener('pointercancel', drop);

  function fresh() { plan(); cur = undefined; drag = false; if (still) { build(); jump(lines[1]); return; } speak(null); held = false; ending = 0; whole.to = 0; fade.x = fade.to = 1; first = true; if (G) build(); if (shown) start(); }
  function start() { if (first) { first = false; p = v = next = 0; dueAt = now + .9; } else { hush = now + .4; dueAt = Math.max(dueAt, hush + 1.5); if (held) { held = false; speak(null); if (p > .99) { p = 0; fade.x = fade.to = 1; whole.to = 0; } lead(p); dueAt = hush + 2; } } }
  plan();
  RR.near(st, function () { build(); fresh(); try { RR.city().then(function (d) { D = d; if (G) { floor(); kick(); } }).catch(function () {}); } catch (e) {} if (img.complete) kick(); else img.addEventListener('load', function () { kick(); }); }, '900px');
  function warm() { if (!video) video = RR.clip(img, true); if (video) video.style.display = ''; RR.play(video); }
  RR.reduced.addEventListener('change', function () {
    still = RR.reduced.matches; if (still) { if (video) { video.pause(); video.style.display = 'none'; img.style.opacity = ''; } } else if (shown) warm();
    if (G) { fresh(); kick(); }
  });
  RR.seen(st, function () { shown = true; if (!G) build(); if (!still) { start(); warm(); } kick.sleep(false); }, function () { shown = false; if (video) video.pause(); kick.sleep(true); }, .2);
  RR.on(function () { fresh(); kick(); });
  var w0 = 0, h0 = 0; if (window.ResizeObserver) new ResizeObserver(function () { if (!G || (st.clientWidth === w0 && st.clientHeight === h0)) return; w0 = st.clientWidth; h0 = st.clientHeight; build(); kick(); }).observe(st);
})();
/* SHARE: thermal paper, printed by the scroll. The sheets are HTML; the script
   copies them onto textures and hangs them from the slot as a strip that bends,
   sways, can be pulled and torn off. No WebGL: the HTML sheets themselves. */
(function () {
  var st = RR.$('#share'); if (!st) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');   /* only listened to: Chrome drops the event of a query whose .matches was read first */
  var press = RR.$('.sh-press', st), cv = RR.$('.sh-gl', st), grab = RR.$('.sh-grab', st), sheets = RR.$$('.sh-sheet', st), says = RR.$$('.sh-say', st), btn = RR.$('.sh-tear', st), wet = RR.$('.sh-wet', st);
  var now = new Date(); RR.$$('.sh-date', st).forEach(function (e) { e.textContent = now.toLocaleDateString(RR.lang, e.hasAttribute('data-short') ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); });

  var N = 40, gl, P, U = {}, tex = [], cur = 0, W = 0, dpr = 1, pad = 150, CW = 0, CH = 0, lead = 0, dirty = true, fall = null, seen = false, auto = false, reach = 0;
  function strip() { return { i: cur, a: new Float32Array(N + 1), v: new Float32Array(N + 1), f: new Float32Array(N + 1), w: new Float32Array(N + 1), T: sheets[cur].offsetHeight, L: 0, torn: 0, rz: 0, vz: 0, rx: 0, vx: 0, x: 0, y: 0, vy: 0, free: 0 }; }
  var S, swing = RR.spring(0, [120, 10]), pull = RR.spring(0, [300, 20]), tilt = RR.spring(0, [200, 20]);
  function show(i) { cur = i; sheets.forEach(function (e, k) { e.classList.toggle('is-on', k === i); }); says.forEach(function (e, k) { e.hidden = k !== i; }); }

  /* ---------- printing a sheet of HTML onto a texture ---------- */
  function paint(i) {
    var e = sheets[i], b = e.getBoundingClientRect(), k = 2, w = e.offsetWidth, h = e.offsetHeight, em = w / 42, c = document.createElement('canvas'), g = c.getContext('2d'), M = 3;
    c.width = (w + M * 2) * k; c.height = (h + M * 2) * k; g.scale(k, k); g.translate(M, M);
    g.beginPath();
    if (i === 0) { g.moveTo(0, -M); var n = 35, z = .62 * em; for (var q = 0; q <= n * 2; q++) g.lineTo(w * q / (n * 2), h - (q % 2 ? 0 : z) - ((q * 7) % 5) * .05 * em); g.lineTo(w, -M); }
    else { var r = (i === 1 ? 2 : 2.2) * em; g.moveTo(0, -M); g.lineTo(0, h - r); g.arcTo(0, h, r, h, r); g.lineTo(w - r, h); g.arcTo(w, h, w, h - r, r); g.lineTo(w, -M); }
    g.closePath(); g.fillStyle = i === 2 ? '#101114' : '#fafafa'; g.fill();
    if (i === 2) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.stroke(); }
    RR.$$('[data-ink]', e).forEach(function (d) {
      var q = d.getBoundingClientRect(), x = q.left - b.left, y = q.top - b.top, col = getComputedStyle(d).color, t = d.dataset.ink, j; if (!q.width) return; g.fillStyle = g.strokeStyle = col;
      if (t === 'band') { g.fillStyle = '#00E0FF'; g.fillRect(0, y, w, q.height); }
      if (t === 'dash') for (j = 0; j < q.width - em * .3; j += 1.4 * em) g.fillRect(x + j, y, Math.min(.8 * em, q.width - j), q.height);
      if (t === 'bars') { var u = q.width / 187, at = 0, o = 0; while (at < 187) { var bw = +'2113122131121431211321131221411231'[o % 34], sp = +'1212113112211121312'[o % 19]; g.fillRect(x + at * u, y, Math.min(bw, 187 - at) * u, q.height); at += bw + sp; o++; } }
      if (t === 'loop') { g.save(); g.translate(x, y); g.scale(q.width / 100, q.width / 100); g.lineJoin = 'round'; g.lineWidth = i === 2 ? 2.4 : 1.54; var p = new Path2D(RR.$('#rr-loop path').getAttribute('d')); if (i === 2) { g.shadowColor = '#00E0FF'; g.shadowBlur = 1.5 * em * k; g.stroke(p); g.shadowBlur = 0; } g.stroke(p); g.restore(); }
    });
    /* letter by letter where the browser set them, so every language and font lands right */
    var walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), t, R = document.createRange(); g.textBaseline = 'alphabetic';
    while ((t = walk.nextNode())) {
      if (!t.nodeValue.trim() || !t.parentNode.getClientRects().length) continue; var s = getComputedStyle(t.parentNode), m; g.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; g.fillStyle = s.color; m = g.measureText('H'); var fs = parseFloat(s.fontSize), up = m.fontBoundingBoxAscent || fs * .93, dn = m.fontBoundingBoxDescent || fs * .24;   /* Firefox before 116 does not know them */
      for (var o = 0; o < t.length; o++) { if (!t.nodeValue[o].trim()) continue; R.setStart(t, o); R.setEnd(t, o + 1); var B = R.getBoundingClientRect(); if (B.width) g.fillText(t.nodeValue[o], B.left - b.left, B.top - b.top + (B.height - up - dn) / 2 + up); }
    }
    g.globalCompositeOperation = 'destination-out'; var hole = function (x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (i === 1) [[2.4, 7.3], [39.6, 7.3], [2.4, 34.4], [39.6, 34.4]].forEach(function (q) { hole(q[0] * em, q[1] * em, .75 * em); });
    if (i === 2) { var y = 44.2 * em; hole(0, y, 1.5 * em); hole(w, y, 1.5 * em); for (var x = 2.7 * em; x < w - 2.4 * em; x += .92 * em) hole(x, y, .26 * em); }
    var T = tex[i] = tex[i] || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
  }

  /* ---------- the strip in space ---------- */
  var VS = 'attribute vec2 p;uniform vec4 r[41];uniform vec4 b;uniform vec4 q;uniform vec3 s;uniform vec2 c;uniform vec2 e;varying vec2 t;varying vec3 n;varying float y;varying float X;' +
    'void main(){vec4 k=r[int(p.y+.5)];float w=s.x+6.,x=(p.x-.5)*w,u=p.x-.5,bow=e.x;' +
    'vec3 o=vec3(x*cos(k.w)+e.y*k.x*k.x/s.y,k.x,k.y+x*sin(k.w)+bow*u*u*4.);n=normalize(vec3(-sin(k.w)-bow*u*8./w,-sin(k.z),cos(k.z)));' +
    'float d=o.y-s.y*.5,a=cos(q.w),g=sin(q.w);o.yz=vec2(s.y*.5+d*a-o.z*g,d*g+o.z*a);n.yz=vec2(n.y*a-n.z*g,n.y*g+n.z*a);' +
    'vec2 v=o.xy-vec2(s.x*.5,0.);a=cos(q.z);g=sin(q.z);o.xy=vec2(s.x*.5,0.)+vec2(v.x*a-v.y*g,v.x*g+v.y*a)+q.xy;n.xy=vec2(n.x*a-n.y*g,n.x*g+n.y*a);' +
    'float f=1500./(1500.-o.z);vec2 z=vec2(o.x*f,b.w+(o.y-b.w)*f);y=o.y;X=p.x;t=vec2(p.x,(b.z+p.y/40.*s.y+3.)/(s.z+6.));gl_Position=vec4((z.x+c.x*.5)/c.x*2.-1.,1.-z.y/c.y*2.,0.,1.);}';
  var FS = 'precision highp float;uniform sampler2D m;uniform vec4 b;uniform vec3 s;uniform vec2 h;varying vec2 t;varying vec3 n;varying float y;varying float X;' +
    'float R(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec4 c=texture2D(m,t);vec3 N=normalize(n);float back=N.z<0.?1.:0.;if(back>.5)N=-N;float px=t.x*s.x,py=t.y*(s.z+6.)-3.-b.z;' +
    'float k=clamp(dot(N,normalize(vec3(-.34,-.62,.86))),0.,1.),dark=h.x;vec3 col=c.rgb;' +
    'float ink=1.-smoothstep(.1,.9,col.r);if(dark<.5)col+=ink*c.a*.04;if(s.z>s.x*1.7)col+=ink*c.a*.07*R(vec2(floor(py*.5),1.));' +          /* thermal ink is never quite even */
    'if(back>.5)col=mix(vec3(dark<.5?.86:.09)*c.a,c.rgb,.1);' +
    'float g=(R(floor(gl_FragCoord.xy*.7))-.5)*.022;vec3 L=vec3(.98,.99,1.)*(mix(.38,1.02,smoothstep(.3,.95,k))+g);' +
    'float slot=1.-.8*exp(-max(y,0.)/h.y);if(b.x>.5)slot=1.;L*=slot;col*=L;' +
    'float lamp=pow(clamp(1.-X,0.,1.),5.)*smoothstep(80.,330.,y);col+=vec3(1.,.62,.26)*lamp*c.a*(dark<.5?-.0:.16);if(dark<.5)col*=mix(vec3(1.),vec3(1.,.86,.68),lamp*.75);' +
    'vec3 H=normalize(vec3(-.3,-.35,1.7));col+=pow(max(dot(N,H),0.),dark<.5?60.:26.)*(dark<.5?.02:.075)*c.a*slot;' +
    'float z=abs(fract(px/8.)-.5)*2.,cut=2.+3.5*z+1.6*R(vec2(floor(px/2.7),4.)),on=step(t.x,b.y),v=mix(1.,smoothstep(cut-.7,cut+.7,py),on);' +
    'float fib=on*(1.-smoothstep(cut,cut+2.2,py));col+=fib*.12*c.a;gl_FragColor=vec4(min(col,vec3(c.a)),c.a)*v;}';
  function setup() {
    if (gl) return true;
    gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return false;
    P = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(P, s); });
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { gl = null; return false; } gl.useProgram(P);
    'r b q s c e h'.split(' ').forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
    var v = [], C = 12; for (var i = 0; i < N; i++) for (var j = 0; j < C; j++) [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].forEach(function (q) { v.push((j + q[0]) / C, i + q[1]); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); var a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U.n = v.length / 2;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
  }
  function size() {
    var a = press.getBoundingClientRect(), b = st.getBoundingClientRect(); W = press.offsetWidth; lead = W * .0953; dpr = Math.min(devicePixelRatio || 1, RR.narrow.matches ? 1.75 : 2); pad = Math.min(150, a.left, innerWidth - a.right);
    CW = W + pad * 2; CH = b.bottom - a.top; cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr); cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; cv.style.left = -pad + 'px';
    if (gl) gl.viewport(0, 0, cv.width, cv.height); dirty = true;
  }
  var rows = new Float32Array((N + 1) * 4);
  function draw(s, sw) {
    var len = s.L, d = len / N, y = 0, z = 0, u = W / 420, stiff = s.i ? .45 : 1, i;
    for (i = 0; i <= N; i++) {
      var x = i * d, e = len - x, taut = 1 - Math.min(1, pull.x / 60) * (s === S ? .8 : 0);   /* roll memory: out of the slot leaning forward, a slow belly, the end curling up */
      var th = (.2 * Math.exp(-x / (90 * u)) + stiff * (.95 * Math.exp(-e / (62 * u)) - .15 * Math.exp(-Math.pow((e - 175 * u) / (95 * u), 2)) + .05 * Math.sin(x / (120 * u)))) * taut + s.a[i] + s.free * (.62 * Math.sin(x / len * 5.2 + 2.4 + s.free * 3) - .12);
      rows[i * 4] = y; rows[i * 4 + 1] = z; rows[i * 4 + 2] = th; rows[i * 4 + 3] = s.f[i]; y += Math.cos(th) * d; z += Math.sin(th) * d;
    }
    gl.bindTexture(gl.TEXTURE_2D, tex[s.i]); gl.uniform4fv(U.r, rows); gl.uniform4f(U.b, s.vy ? 1 : 0, s.torn, s.T - len, 380 * u); gl.uniform4f(U.q, s.x, s.y, s.rz, s.rx);
    gl.uniform3f(U.s, W, len, s.T); gl.uniform2f(U.c, CW, CH); gl.uniform2f(U.e, (s.i ? 5 : 11) * u, sw); gl.uniform2f(U.h, s.i === 2 ? 1 : 0, 24 * u);
    gl.drawArrays(gl.TRIANGLES, 0, U.n);
  }
  function relax(s, dt) {   /* the strip as a row of joints: each pulls on its neighbours, gravity straightens it */
    var n = Math.max(1, Math.round(dt * 240)), h = dt / n, hot = 0, i; while (n--) for (var q = 0; q < 2; q++) { var a = q ? s.f : s.a, v = q ? s.w : s.v, g = s.free ? 0 : q ? 22 : 34; for (i = 1; i <= N; i++) { v[i] += (1500 * (a[i - 1] - 2 * a[i] + (i < N ? a[i + 1] : a[i])) - g * a[i] - 3.6 * v[i]) * h; } for (i = 1; i <= N; i++) a[i] += v[i] * h; }
    for (i = 1; i <= N; i++) hot = Math.max(hot, Math.abs(s.v[i]), Math.abs(s.w[i]), Math.abs(s.a[i]) * 8, Math.abs(s.f[i]) * 8); if (hot < .012) { s.a.fill(0); s.v.fill(0); s.f.fill(0); s.w.fill(0); } return hot >= .012;
  }
  function shove(s, a, f, from) { for (var i = 1; i <= N; i++) { var k = Math.pow(i / N, from || 1); s.v[i] += a * k; s.w[i] += f * k; } }

  var printed = false, rip = null, hold = null, wait = 0;
  function full() { return S.T - lead; }
  var kick = RR.loop(function (dt) {
    if (!S) return false; if (dirty) { paint(S.i); if (fall) paint(fall.i); dirty = false; }
    var go = false, stp = 14 * W / 420, goal = auto ? full() : Math.min(full(), Math.floor(reach * full() / stp + .001) * stp); if (reach >= 1) goal = full();
    if (wait > 0) { wait -= dt; go = true; }
    else if (S.L < goal && !rip) {   /* the motor: one line of paper at a time, each one a small knock */
      var was = Math.floor(S.L / stp); S.L = Math.min(goal, S.L + full() / .9 * dt); if (Math.floor(S.L / stp) !== was) shove(S, .16 + Math.random() * .14, (Math.random() - .5) * .22);
      if (S.L >= full()) { printed = true; swing.v += 22; shove(S, -1.1, .7); } go = true;
    }
    go = RR.step(swing, dt) || go; if (!hold) go = RR.step(pull, dt) || go; else go = true; go = RR.step(tilt, dt) || go; go = relax(S, dt) || go;
    if (rip) {   /* the tear runs along the cutter from one corner to the other, then the sheet lets go */
      rip.t += dt; go = true; S.torn = Math.min(1, Math.max(0, (rip.t - rip.wait) / .17)); if (rip.t < rip.wait) pull.x += (46 - pull.x) * Math.min(1, dt * 26);
      S.rz = -.07 * S.torn * S.torn;
      if (S.torn === 1) { fall = S; fall.L += pull.x * .5; fall.vy = 260; fall.vz = -.13; fall.vx = -.55; fall.sw = swing.x + tilt.x; fall.free = .001; shove(fall, 1.6, 1.1); rip = null; pull.x = pull.v = pull.to = 0; tilt.x = tilt.to = tilt.v = 0; swing.x = swing.v = 0; show((cur + 1) % 3); paint(cur); S = strip(); auto = true; printed = false; wait = .16; }
    }
    if (fall) { fall.free = Math.min(1, fall.free + dt * 4); fall.vy += 2600 * dt; fall.y += fall.vy * dt; fall.rz = Math.max(-.157, fall.rz + fall.vz * dt); fall.rx += fall.vx * dt; relax(fall, dt); if (fall.y > CH + 60) fall = null; go = true; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); var L0 = S.L; S.L += pull.x * .5; if (S.L > 2) draw(S, (swing.x + tilt.x) / 57.3 * W / 420 * Math.min(1, S.L / full())); S.L = L0; if (fall) draw(fall, fall.sw / 57.3 * W / 420);
    wet.style.opacity = Math.min(1, Math.pow(S.L / (W * 1.7), 3)).toFixed(3); grab.style.height = (S.L + pull.x * .5).toFixed(0) + 'px'; return go;
  });

  function tear(quick) {
    if (rip) return;
    if (!st.classList.contains('is-live') || RR.reduced.matches) { var el = gl && S ? cv : sheets[cur].parentNode; el.style.opacity = 0; setTimeout(function () { show((cur + 1) % 3); if (gl && S) { paint(cur); S = strip(); S.L = full(); kick(); } el.style.opacity = ''; }, 170); return; }
    if (S.L < full()) { if (fall || wait > 0) return; auto = true; if (S.L < full() * .6) return kick(); }
    rip = { t: 0, wait: quick ? 0 : .13 }; if (!quick) shove(S, 1.4, 0); kick();
  }
  btn.addEventListener('click', function () { tear(false); });

  /* ---------- hands ----------
     The mouse pulls the paper; a finger on it scrolls the page, and has the button. */
  var px = 0, py = 0;
  grab.addEventListener('pointerdown', function (e) { if (rip || !printed || RR.reduced.matches || e.pointerType !== 'mouse' || e.button) return; hold = { x: e.clientX, y: e.clientY }; try { grab.setPointerCapture(e.pointerId); } catch (_) {} grab.classList.add('is-held'); kick(); });
  grab.addEventListener('pointermove', function (e) {
    if (!S || rip || RR.reduced.matches) return;
    if (hold) { var d = e.clientY - hold.y; pull.x = Math.max(0, d); pull.v = 0; tilt.to = RR.clamp(-(hold.x - e.clientX) * .03, -4, 4); if (d > 60) { let_go(); tear(true); } kick(); return; }
    if (e.pointerType === 'mouse' && px) { var dx = RR.clamp(e.clientX - px, -30, 30), dy = RR.clamp(e.clientY - py, -30, 30); shove(S, -Math.abs(dx) * .011 - dy * .006, dx * .016, 1.6); kick(); } px = e.clientX; py = e.clientY;
  });
  function let_go() { if (!hold) return; hold = null; grab.classList.remove('is-held'); pull.to = 0; tilt.to = 0; kick(); }
  grab.addEventListener('pointerup', let_go); grab.addEventListener('pointercancel', let_go); grab.addEventListener('pointerleave', function () { px = 0; });

  /* ---------- the scroll feeds it ---------- */
  function read() { if (!S) return; var b = press.getBoundingClientRect().top - 120, p = RR.clamp((innerHeight * .75 - b) / (innerHeight * (RR.narrow.matches ? .5 : .6)), 0, 1); if (p > reach) { reach = p; if (S.L < full()) kick(); } }
  RR.near(st, function () {
    show(0); size(); if (!setup()) return; gl.viewport(0, 0, cv.width, cv.height); S = strip(); st.classList.add('is-live');
    if (RR.reduced.matches) { reach = 1; S.L = full(); printed = true; }
    read(); kick(); addEventListener('scroll', read, { passive: true });
    if (document.fonts && document.fonts.load) document.fonts.load('20px Splash', 'RouteRush').then(function () { dirty = true; kick(); });
    var busy = 0; new ResizeObserver(function () { clearTimeout(busy); busy = setTimeout(function () { if (!S) return; var r = S.L / full(); size(); S.T = sheets[cur].offsetHeight; S.L = Math.min(1, r) * full(); fall = null; read(); kick(); }, 120); }).observe(st);
    RR.seen(st, function () { kick.sleep(false); seen = true; if (st._again) { st._again = false; again(); } }, function () { seen = false; kick.sleep(true); }, .01);
    /* the graphics chip may take the paper away: the HTML sheet stands in until it is given back */
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); st.classList.remove('is-live'); let_go(); gl = S = rip = fall = null; tex = []; });
    cv.addEventListener('webglcontextrestored', function () { if (!setup()) return; size(); S = strip(); S.L = full(); printed = true; reach = 1; pull.x = pull.v = wait = 0; st.classList.add('is-live'); kick(); });
    calm.addEventListener('change', function () { if (!S || !RR.reduced.matches) return; let_go(); rip = fall = null; S = strip(); S.L = full(); printed = true; reach = 1; wait = 0; kick(); });
    RR.on(function () { if (seen) again(); else st._again = true; });
  }, '600px');
  /* a new run: the receipt is printed again the next time it is seen */
  function again() { if (!S) return; rip = null; fall = null; show(0); S = strip(); dirty = true; if (RR.reduced.matches) S.L = full(); else { printed = false; auto = reach >= 1; } kick(); }
})();
/* The league wall. Thirty names, set like a poster: every row runs edge to edge
   and a higher place is a bigger name. A run never changes the layout in
   flight: the next wall is measured, set, and the names travel to it by
   transform. "You" goes first and everybody it passes is pushed out of its way. */
(function () {
  var st = RR.$('#leagues'); if (!st || !st.animate) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');   /* only listened to: Chrome drops the event of a query whose .matches was read first */
  var $ = function (s) { return RR.$(s, st); }, wall = $('.lg2-wall'), ol = $('.lg2-names'), lamp = $('.lg2-lamp'), seam = $('.lg2-seam'), beam = RR.$('i', seam);
  var go = $('.lg2-go'), say = $('.lg2-say'), map = $('.lg2-map'), big = $('.lg2-pts b'), of = $('.lg2-of'), live = $('.lg2-live'), loops = RR.$$('.lg2-loops svg', st);
  var all = RR.$$('li', ol).map(function (e) { return { e: e, n: RR.$('i', e), p: +RR.$('i', e).textContent, o: 1 }; });
  var you = all.filter(function (a) { return a.e.className; })[0], rivals = all.filter(function (a) { return a !== you; });
  var run = 1, W = 0, H = 0, L = null, seen = false, timer = 0, touched = false, stop = null, shown = 0, anims = [];
  var WIDE = [1, 2, 2, 4, 5, 5, 6, 5], SLIM = [1, 1, 1, 1, 1, 2, 3, 3, 3, 3, 3, 3, 2, 3], TINY = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3];

  function points(r) { return RR.run.rp + (r - 1) * RR.run.rpd; }        /* the ground is already yours, so only the distance counts again */
  function order(p) { var i = 0; while (i < 29 && rivals[i].p > p) i++; var a = rivals.slice(); a.splice(i, 0, you); return a; }
  function top5(p) { return order(p).indexOf(you) < 5; }

  /* One finished wall: size and place of every name. Widths are read at the size
     they are used at, since the system font changes its shape with size. */
  function plan(p, won) {
    var a = order(p), rows = W >= 560 ? WIDE : W >= 330 ? SLIM : TINY, wide = rows === WIDE, i = 0, base = function (z) { return z > 1 ? 100 : wide ? (z ? 40 : 18) : (z ? 16 : 13); }, y = wide ? 10 : 6, prev = wide ? W * .125 : W * .15, out = [], set = [];
    you.n.textContent = RR.num(p);
    rows.forEach(function (n) { set.push(a.slice(i, i += n)); }); i = 0;
    var first = set.map(function (r) { var z = i < 5 ? 2 : i < 25 ? 1 : 0; i += r.length; r.forEach(function (m) { m.e.classList.toggle('up', z > 1); m.e.style.fontWeight = z > 1 || m === you ? 720 : 620; m.e.style.fontSize = base(z) + 'px'; }); return z; });
    var w1 = set.map(function (r) { return r.reduce(function (s, m) { return s + m.e.offsetWidth; }, 0); });
    var size = set.map(function (r, k) {
      var z = first[k], s = W / (w1[k] / base(z) + (r.length - 1) * (wide ? .34 : .42)); s = Math.min(s, prev * (k ? (wide ? .93 : z > 1 ? .95 : .975) : 1));
      if (!z) s = Math.min(s, wide ? Math.max(13, W * .0155) : 13); else if (z < 2 && !wide) s = Math.min(s, W * (r.length > 2 ? .05 : .066));
      prev = s; r.forEach(function (m) { m.e.style.fontSize = s.toFixed(2) + 'px'; }); return s;
    });
    var read = function () { return set.map(function (r) { return r.map(function (m) { return m.e.getBoundingClientRect().width; }); }); }, sum = function (r) { return r.reduce(function (x, b) { return x + b; }, 0); }, w2 = read(), tight = false;
    set.forEach(function (r, k) { var room = W - (r.length - 1) * size[k] * .44, w = sum(w2[k]); if (w > room) { tight = true; size[k] *= room / w * .995; } if (k) size[k] = Math.min(size[k], size[k - 1]); r.forEach(function (m) { m.e.style.fontSize = size[k].toFixed(2) + 'px'; }); });
    if (tight) w2 = read();
    set.forEach(function (r, k) {
      var s = size[k], z = first[k], gap = r.length > 1 ? (W - sum(w2[k])) / (r.length - 1) : 0, x = 0;
      if (k && z < first[k - 1]) { if (z) out.seam = y + (wide ? 15 : 9); y += z ? (wide ? 34 : 20) : (wide ? 14 : 8); }
      r.forEach(function (m, j) { out.push({ m: m, x: x, y: y - (won && z > 1 ? (wide ? 10 : 6) : 0), s: s, w: w2[k][j], row: k, o: m === you ? 1 : z > 1 ? 1 : z ? .6 : .5 }); x += w2[k][j] + gap; });
      y += s * (z > 1 ? .97 : wide ? 1.12 : 1.3);
    });
    out.h = y; out.p = p; out.place = a.indexOf(you) + 1; return out;
  }
  function set(l) { l.forEach(function (q) { var c = q.m.e.style; c.left = q.x.toFixed(2) + 'px'; c.top = q.y.toFixed(2) + 'px'; c.fontSize = q.s.toFixed(2) + 'px'; c.opacity = q.o; q.m.q = q; }); }
  function sort(l) { l.forEach(function (q) { ol.appendChild(q.m.e); }); }
  function light(q) { return 'translate(' + (q.x + q.w / 2).toFixed(1) + 'px,' + (q.y + q.s * .5).toFixed(1) + 'px) scale(' + (W < 560 ? .3 + q.s / 160 : .55 + q.s / 130).toFixed(3) + ')'; }

  function words() {
    var p = points(run), place = L.place, won = run === 3 && place <= 5;
    say.textContent = RR.T(run === 1 ? 'lg2-first' : run === 2 ? 'lg2-same' : won ? 'lg2-up' : 'lg2-stay', { p: place });
    of.textContent = RR.T('lg2-of', { n: run }); go.textContent = RR.T(run < 3 ? 'lg2-go' : 'lg2-again'); map.hidden = !(run === 3 && !won);
    loops.forEach(function (s, i) { s.classList.toggle('on', i < run); });
    return { p: p, won: won, place: place };
  }
  function halt() { anims.forEach(function (a) { a.cancel(); }); anims = []; if (stop) stop(); stop = null; }
  function anim(e, k, o) { var a = e.animate(k, o); anims.push(a); return a; }

  function show(next, quick) {
    var old = L, was = null, slow = !quick && !RR.reduced.matches && old, r0;
    if (slow) { r0 = wall.getBoundingClientRect(); was = all.map(function (a) { var b = a.e.getBoundingClientRect(); return { x: b.left - r0.left, y: b.top - r0.top, k: b.height, o: +getComputedStyle(a.e).opacity }; }); var lit = getComputedStyle(lamp).transform; }
    halt(); run = next;
    var p = points(run), won = run === 3 && top5(p), focus = document.activeElement;
    L = plan(p, won); sort(L); set(L); if (focus === go) go.focus({ preventScroll: true });
    seam.style.transform = 'translateY(' + (L.seam - (won ? 5 : 0)) + 'px)'; beam.style.opacity = won ? 1 : 0; lamp.style.transform = light(you.q);
    words(); if (touched && !quick) live.textContent = say.textContent + ' ' + RR.T('lg2-live', { n: RR.num(p) });   /* only when asked: the wall also plays by itself */
    if (!slow) { shown = p; you.n.textContent = big.textContent = RR.num(p); return; }

    var q = you.q, from = was[all.indexOf(you)], climb = old.place - L.place, D = 940;
    /* You: a slightly loose spring, carried a little closer to the reader on the way */
    var sp = RR.spring(0, RR.THROW), fr = [], N = 48, k0 = from.k / you.e.offsetHeight, i; sp.to = 100;
    for (i = 0; i <= N; i++) {
      var t = i / N, u = i === N ? 1 : sp.x / 100, up = Math.sin(Math.PI * Math.min(1, t * 1.7)) * (climb > 0 ? .2 : 0), k = (k0 + (1 - k0) * u) * (1 + up);
      fr.push({ transform: 'translate(' + ((from.x - q.x) * (1 - u) - q.w * up * .5).toFixed(2) + 'px,' + ((from.y - q.y) * (1 - u) - q.s * up * .7).toFixed(2) + 'px) scale(' + k.toFixed(4) + ')' }); RR.step(sp, D / N / 1000);
    }
    anim(you.e, fr, { duration: D });
    anim(lamp, [{ transform: lit }, { transform: light(q) }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
    /* everybody else: passed names go when You reaches them, then the shove runs on through the wall */
    L.forEach(function (n, j) {
      if (n.m === you) return; var w = was[all.indexOf(n.m)], dx = w.x - n.x, dy = w.y - n.y, k = w.k / n.m.e.offsetHeight, far = Math.abs(dy) > 8 && Math.abs(dx) > W * .3;
      var wait = climb > 0 ? 60 + (j < old.place ? (old.place - j) * 14 : (j - old.place) * 10) : j * 10;
      if (Math.abs(dx) + Math.abs(dy) < .5 && Math.abs(k - 1) < .003 && w.o === n.o) return;
      var a = 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
      anim(n.m.e, far ? [{ transform: a, opacity: w.o }, { opacity: .12, offset: .28 }, { transform: 'none', opacity: n.o }] : [{ transform: a, opacity: w.o }, { transform: 'none', opacity: n.o }], { duration: 780, delay: wait, easing: 'cubic-bezier(.3,.9,.25,1)', fill: 'backwards' });
    });
    if (run > 1) loops[run - 1].animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.25)', offset: .5 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (won) win(q);
    var a = shown; stop = RR.tween(780, function (t) { shown = Math.round(a + (p - a) * RR.out(t)); you.n.textContent = big.textContent = RR.num(shown); });
  }
  /* Over the line: it lights up from where You came through, the light swells
     and the four beside You jump with the landing. */
  function win(q) {
    beam.style.transformOrigin = (100 * (q.x + q.w / 2) / W).toFixed(1) + '% 50%';
    anim(beam, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    var m = light(q);
    anim(lamp, [{ transform: m, opacity: 1 }, { transform: m + ' scale(1.9)', opacity: 1, offset: .3 }, { transform: m, opacity: 1 }], { duration: 1500, delay: 560, easing: 'ease-out' });
    L.slice(0, 5).forEach(function (n) {
      if (n.m === you) return; var d = Math.hypot(n.x + n.w / 2 - q.x - q.w / 2, n.y - q.y);
      anim(n.m.e, [{ transform: 'none' }, { transform: 'translateY(' + (-n.s * .11).toFixed(1) + 'px)', easing: 'cubic-bezier(.5,0,.75,0)', offset: .38 }, { transform: 'none' }], { duration: 460, delay: 900 + d * .22, easing: 'cubic-bezier(.2,.8,.4,1)' });
    });
    anim(say, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }

  /* the wall keeps the height of its tallest state, so nothing below it moves */
  function build() {
    var w = wall.clientWidth; if (!w) return; W = w; halt(); H = 0;
    [1, 2, 3].forEach(function (r) { H = Math.max(H, plan(points(r), r === 3).h); });
    wall.style.height = Math.ceil(H) + 'px'; show(run, true);
  }
  function later(ms) { clearTimeout(timer); if (!touched && seen && run < 3 && !RR.reduced.matches) timer = setTimeout(function () { if (document.hidden) return later(1000); show(run + 1); later(4000); }, ms); }
  st.classList.add('is-live'); go.hidden = false; if (RR.reduced.matches) run = 3; build();
  go.addEventListener('click', function () { touched = true; clearTimeout(timer); show(run < 3 ? run + 1 : 1); });
  RR.seen(wall, function () { seen = true; later(900); }, function () { seen = false; clearTimeout(timer); }, .5);
  calm.addEventListener('change', function () { clearTimeout(timer); if (RR.reduced.matches && !touched) run = 3; show(run, true); later(900); });
  RR.on(function () { run = RR.reduced.matches ? 3 : 1; touched = false; build(); later(900); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(wall.clientWidth - W) > .5) build(); }).observe(wall); else addEventListener('resize', build);
})();
/* BADGES: solid pieces in a heap. Each picture becomes a thick cut-out (its own
   outline, stacked), so it can turn and show its white edge; on the back is the
   page's loop. Bodies are a few circles each, solved with friction. One canvas
   draws, invisible round buttons on top take the pointer and the keyboard. */
(function () {
  var st = RR.$('#badges'); if (!st || !window.requestAnimationFrame) return;
  /* what touches, in the picture's 198 px: x, y, r; light streaks and dust are left out */
  var SOLID = {
    boldiBuddy: [50, 117, 31, 116, 131, 43, 107, 74, 53], century: [110, 56, 42, 112, 133, 50, 80, 150, 31, 148, 150, 32],
    consistentRunner: [96, 113, 69, 122, 34, 19], distanceHalfMarathon: [95, 125, 61, 128, 55, 40, 158, 90, 22],
    distanceMarathon: [100, 114, 54, 100, 48, 22], earlyBird: [99, 104, 54, 73, 57, 25, 130, 57, 25, 62, 153, 12, 122, 156, 12],
    empire: [62, 150, 25, 99, 158, 28, 136, 150, 25, 99, 105, 40, 99, 62, 38, 110, 28, 14], firstRun: [46, 142, 22, 85, 130, 34, 123, 112, 37, 103, 62, 24],
    nightOwl: [40, 88, 28, 118, 104, 38, 158, 72, 20, 100, 70, 24], onFire: [98, 128, 55, 100, 66, 30, 95, 28, 13, 145, 95, 16, 62, 65, 14],
    teamPlayer: [50, 142, 24, 84, 114, 23, 118, 85, 23, 152, 55, 24], twoWheels: [92, 55, 42, 82, 98, 64, 78, 138, 46]
  };
  var N = 198, Q = 0, PAD = 30, TAU = Math.PI * 2, FIT = .95;
  var list = RR.$('.bd-list', st), say = RR.$('.bd-say', st), nameEl = RR.$('.bd-name', st), ruleEl = RR.$('.bd-rule', st);
  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.className = 'bd-cv'; cv.setAttribute('aria-hidden', 'true'); st.insertBefore(cv, list);
  var W = 0, H = 0, dpr = 1, size = 168, s = 1, th = 26, floor = 0, wall = 68, showY = 0;
  var order = [], held = null, up = null, want = null, live = false, quiet = 0, seed = 19, back;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }

  var all = RR.$$('li', list).map(function (li, i) {
    var c = SOLID[li.dataset.b] || [99, 99, 70], a = 0, x = 0, y = 0, k, b = document.createElement('button');
    b.type = 'button'; b.className = 'bd-hit'; while (li.firstChild) b.appendChild(li.firstChild); li.appendChild(b);
    for (k = 0; k < c.length; k += 3) { var q = c[k + 2] * c[k + 2]; a += q; x += c[k] * q; y += c[k + 1] * q; }
    return { i: i, el: b, img: RR.$('img', b), name: RR.$('b', b).textContent, rule: RR.$('span', b).textContent, src: c, cx: x / a, cy: y / a, area: a,
      x: 0, y: -999, vx: 0, vy: 0, a: 0, w: 0, a0: (rnd() - .5) * .42, z: (i * 5) % 3 - 1, yaw: 0, yv: 0, yaw0: (i % 2 ? 1 : -1) * (.16 + rnd() * .2), pit: .3, pit0: .24 + rnd() * .12,
      lift: RR.spring(1, RR.LEAD), ox: 0, oy: 0, oa: 0, px: RR.spring(0, RR.TRAIL), py: RR.spring(0, RR.TRAIL), on: false, born: 0, key: '' };
  });
  st.classList.add('is-live');

  /* ---------- the solid: outline, lit side, soft shadow ---------- */
  function blur(a, w, h, r) {
    var t = new Float32Array(a.length), p, x, y, sum, k = 1 / (2 * r + 1);
    for (y = 0; y < h; y++) { sum = 0; p = y * w; for (x = -r; x < w; x++) { if (x + r < w) sum += a[p + x + r]; if (x - r - 1 >= 0) sum -= a[p + x - r - 1]; if (x >= 0) t[p + x] = sum * k; } }
    for (x = 0; x < w; x++) { sum = 0; for (y = -r; y < h; y++) { if (y + r < h) sum += t[(y + r) * w + x]; if (y - r - 1 >= 0) sum -= t[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = sum * k; } }
  }
  function build(b) {
    Q = Q || Math.round(RR.clamp(size * dpr * 1.05, N * .5, N * 2));   /* near the size on screen, so edges stay smooth */
    var f1 = Math.max(2, Math.round(Q / 80));
    var c = canvas(Q), x = c.getContext('2d', { willReadFrequently: true }), i, n = Q * Q, A = new Float32Array(n), q = Q / N;
    x.imageSmoothingQuality = 'high'; x.drawImage(b.pic, 0, 0, Q, Q);
    var d = x.getImageData(0, 0, Q, Q), p = d.data, R = x.createImageData(Q, Q), o = R.data;
    for (i = 0; i < n; i++) A[i] = RR.clamp((p[i * 4 + 3] - 118) / 50, 0, 1);      /* a clean cut, twice as fine as the picture */
    var S = A.slice(), V = A.slice(), f2 = Math.round(Q / 24); blur(S, Q, Q, f1); blur(S, Q, Q, f1); blur(V, Q, Q, f2); blur(V, Q, Q, f2);
    function lit(F, i) {   /* how much of the light a rounded edge here would take, from the upper left */
      var X = i % Q, gx = X && X < Q - 1 ? F[i - 1] - F[i + 1] : 0, gy = i >= Q && i < n - Q ? F[i - Q] - F[i + Q] : 0, m = Math.sqrt(gx * gx + gy * gy) || 1, l = m < .004 ? .7 : .5 - .5 * (gx * .42 + gy * .9) / m; return l * l * (3 - 2 * l);
    }
    for (i = 0; i < n; i++) {
      /* the drawing's white outline takes light and shade, and its body rounds off towards the far side */
      var l = lit(V, i), low = Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]), near = RR.clamp((.97 - V[i]) / .3, 0, 1), white = RR.clamp((low - 176) / 50, 0, 1) * near;
      o[i * 4] = 10; o[i * 4 + 1] = 17; o[i * 4 + 2] = 42; o[i * 4 + 3] = 255 * Math.max(white * (.07 + .5 * (1 - l)), near * (1 - l) * (1 - l) * .5);
      l = lit(S, i); p[i * 4] = 58 + 132 * l; p[i * 4 + 1] = 68 + 128 * l; p[i * 4 + 2] = 92 + 116 * l; p[i * 4 + 3] = A[i] * 255;
    }
    b.dusk = canvas(Q); b.dusk.getContext('2d').putImageData(R, 0, 0);
    x.putImageData(d, 0, 0); b.side = c;
    b.cut = canvas(Q); x = b.cut.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, Q, Q);
    var w = N / 2 + PAD * 2, D = new Float32Array(w * w), e, f; c = canvas(w); x = c.getContext('2d'); d = x.createImageData(w, w);
    for (f = 0; f < N / 2; f++) for (e = 0; e < N / 2; e++) D[(f + PAD) * w + e + PAD] = A[(f * 2 * q | 0) * Q + (e * 2 * q | 0)];
    blur(D, w, w, 5); blur(D, w, w, 4); for (i = 0; i < w * w; i++) d.data[i * 4 + 3] = D[i] * 255;
    x.putImageData(d, 0, 0); b.shade = c; b.face = canvas(Q); b.key = '';
  }
  function mint() {   /* the loop pressed into the back */
    if (!Q) return; var p = RR.ring(), x, i; back = canvas(Q); x = back.getContext('2d'); if (!p.length) return;
    x.translate(Q * .5, Q * .53); x.scale(-Q / 264, Q / 264); x.lineJoin = 'round'; x.beginPath();
    for (i = 0; i < p.length; i += 2) x.lineTo(p[i] - 50, p[i + 1] - 50); x.closePath();
    x.lineWidth = 4.4; x.strokeStyle = '#fff'; x.save(); x.translate(-.9, 1.1); x.stroke(); x.restore(); x.strokeStyle = '#A9B1C0'; x.stroke(); all.forEach(function (b) { b.key = ''; });
  }
  function clipOf(b) {   /* the frame to draw now, if this browser keeps the clip's transparency */
    var v = b.clip; if (!v || v.paused || v.ended || v.readyState < 2 || !v.currentTime) return null;
    if (b.clear == null) { var t = canvas(8), x = t.getContext('2d'); try { x.drawImage(v, 0, 0, 8, 8); b.clear = x.getImageData(0, 0, 1, 1).data[3] < 60; } catch (e) { b.clear = false; } }
    return b.clear ? v : null;
  }
  function paint(b, rear) {   /* one side of the piece with its light */
    var v = rear ? null : clipOf(b), front = b === held || b === up, sh = front ? 0 : [.2, .07, 0][b.z + 1], gl = Math.round(b.yaw * 24) / 24, k = rear + '|' + sh + '|' + gl;
    if (!v && b.key === k) return; b.key = v ? '' : k;
    var x = b.face.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, Q, Q); x.drawImage(b.cut, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    if (rear) { var r = x.createLinearGradient(0, 0, Q, Q); r.addColorStop(0, '#F6F8FB'); r.addColorStop(1, '#C6CDD9'); x.fillStyle = r; x.fillRect(0, 0, Q, Q); x.drawImage(back, 0, 0); }
    else {
      x.imageSmoothingQuality = 'high'; x.drawImage(v || b.pic, 0, 0, Q, Q); x.globalAlpha = v ? .35 : front ? .6 : 1; x.drawImage(b.dusk, 0, 0); x.globalAlpha = 1;
      var o = Q * (.5 + Math.sin(gl) * 1.5), y = x.createLinearGradient(o - Q * .3, 0, o + Q * .15, Q * .28);
      y.addColorStop(0, 'rgba(255,255,255,0)'); y.addColorStop(.35, 'rgba(255,255,255,.13)'); y.addColorStop(.6, 'rgba(255,255,255,.13)'); y.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = y; x.fillRect(0, 0, Q, Q);
    }
    if (sh) { x.fillStyle = 'rgba(4,8,18,' + sh + ')'; x.fillRect(0, 0, Q, Q); }
  }
  /* A turned slab seen straight on is only a slanted picture plus its thickness. */
  function draw(b, F, mirror) {
    var L = b.lift.x, sc = s * L, cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), cp = Math.cos(b.pit), sp = Math.sin(b.pit), ca = Math.cos(b.a), sa = Math.sin(b.a);
    var ux = ca * cy, uy = ca * sy * sp + sa * cp, vx = -sa * cy, vy = -sa * sy * sp + ca * cp, nx = sy * th * L, ny = -cy * sp * th * L, rear = cy * cp < 0, k = N / Q * sc;
    var x = b.x, y = b.y + b.z * 7, A = b.born, e = mirror ? -1 : 1, y0 = mirror ? 2 * F : 0;
    function at(t, m) { g.setTransform(dpr * ux * m, dpr * e * uy * m, dpr * vx * m, dpr * e * vy * m, dpr * (x + nx * t - (ux * b.cx + vx * b.cy) * sc), dpr * (y0 + e * (y + ny * t - (uy * b.cx + vy * b.cy) * sc))); }
    if (!mirror) {
      var far = (L - 1) * 90; g.globalAlpha = A * .8; at(rear ? .5 : -.5, sc * 2);
      var m = g.getTransform(); g.setTransform(m.a, m.b, m.c, m.d, m.e + dpr * (4 + far * .5), m.f + dpr * (9 + far)); g.drawImage(b.shade, -PAD, -PAD);
    }
    g.globalAlpha = A * (mirror ? .3 : 1);
    var n = Math.max(2, Math.ceil(Math.sqrt(nx * nx + ny * ny) * (mirror ? .5 : Math.min(dpr, 1.5)))), i, t;
    for (i = 0; i < n; i++) { t = i / n - .5; at(rear ? -t : t, k); g.drawImage(b.side, 0, 0); }
    paint(b, rear); at(rear ? -.5 : .5, k); g.drawImage(b.face, 0, 0);
  }
  function frame() {
    var F, i, b, r = size * .42;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    order.sort(function (a, c) { return (a === held || a === up) - (c === held || c === up) || a.z - c.z || a.t - c.t; });
    for (i = 0; i < order.length; i++) { b = order[i]; F = floor + b.z * 7; if (b.y > floor - size * 1.15) draw(b, F, true); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    var m = g.createLinearGradient(0, floor - 10, 0, H); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    for (i = 0; i < order.length; i++) { b = order[i]; draw(b, 0, false);
      b.el.style.transform = 'translate(' + (b.x - r).toFixed(1) + 'px,' + (b.y + b.z * 7 - r).toFixed(1) + 'px)'; if (b.zi !== i) b.el.style.zIndex = b.zi = i; }
    g.globalAlpha = 1;
  }

  /* ---------- weight and contact ---------- */
  function free(b) { return b !== held && b !== up; }
  function touch(C, a, b, x, y, nx, ny, pen) {
    var c = { a: a, b: b, nx: nx, ny: ny, pen: pen, ax: x - a.x, ay: y - a.y, bx: b ? x - b.x : 0, by: b ? y - b.y : 0, jn: 0, jt: 0 };
    var ia = a === held ? 0 : a.im, ib = b && b !== held ? b.im : 0, ja = ia ? a.ii : 0, jb = ib ? b.ii : 0; c.ia = ia; c.ib = ib; c.ja = ja; c.jb = jb;
    var ra = c.ax * ny - c.ay * nx, rb = c.bx * ny - c.by * nx; c.mn = 1 / (ia + ib + ja * ra * ra + jb * rb * rb || 1);
    ra = c.ax * nx + c.ay * ny; rb = c.bx * nx + c.by * ny; c.mt = 1 / (ia + ib + ja * ra * ra + jb * rb * rb || 1);
    var v = rel(c); c.up = v[0] < -170 ? -.24 * v[0] : 0; C.push(c);
  }
  function rel(c) {   /* speed of b against a, along the normal and across it */
    var a = c.a, b = c.b, x = -(a.vx - a.w * c.ay), y = -(a.vy + a.w * c.ax); if (b) { x += b.vx - b.w * c.by; y += b.vy + b.w * c.bx; }
    return [x * c.nx + y * c.ny, -x * c.ny + y * c.nx];
  }
  function push(c, x, y) {
    var a = c.a, b = c.b; a.vx -= x * c.ia; a.vy -= y * c.ia; a.w -= (c.ax * y - c.ay * x) * c.ja;
    if (b) { b.vx += x * c.ib; b.vy += y * c.ib; b.w += (c.bx * y - c.by * x) * c.jb; }
  }
  function step(h) {
    var C = [], i, j, k, l, a, b, c, o = order;
    for (i = 0; i < o.length; i++) {
      a = o[i]; if (free(a)) { a.vy += 2200 * h; var q = a.a - a.a0, lim = Math.abs(a.a) > .36 ? 420 : 34; a.w += (-lim * q - (lim > 99 ? 16 : 5) * a.w) * h; a.vx += (W / 2 - a.x) / W * 1500 * h; a.vx *= 1 - .4 * h; }   /* the floor dips a little, so the heap finds itself again */
      var ca = Math.cos(a.a), sa = Math.sin(a.a); for (k = 0; k < a.c.length; k += 3) { a.p[k] = a.x + a.c[k] * ca - a.c[k + 1] * sa; a.p[k + 1] = a.y + a.c[k] * sa + a.c[k + 1] * ca; a.p[k + 2] = a.c[k + 2]; }
    }
    for (i = 0; i < o.length; i++) {
      a = o[i]; if (a === up) continue;
      for (k = 0; k < a.p.length; k += 3) {
        var x = a.p[k], y = a.p[k + 1], r = a.p[k + 2];
        if (y + r > floor) touch(C, a, null, x, floor, 0, 1, y + r - floor); if (x - r < wall) touch(C, a, null, wall, y, -1, 0, wall - x + r); if (x + r > W - wall) touch(C, a, null, W - wall, y, 1, 0, x + r - W + wall);
      }
      for (j = i + 1; j < o.length; j++) {
        b = o[j]; if (b === up) continue; var X = b.x - a.x, Y = b.y - a.y, R = a.R + b.R; if (X * X + Y * Y > R * R) continue;
        for (k = 0; k < a.p.length; k += 3) for (l = 0; l < b.p.length; l += 3) {
          var dx = b.p[l] - a.p[k], dy = b.p[l + 1] - a.p[k + 1], rr = a.p[k + 2] + b.p[l + 2], d = dx * dx + dy * dy; if (d >= rr * rr) continue;
          d = Math.sqrt(d) || .01; dx /= d; dy /= d; touch(C, a, b, a.p[k] + dx * a.p[k + 2], a.p[k + 1] + dy * a.p[k + 2], dx, dy, rr - d);
        }
      }
    }
    for (l = 0; l < 10; l++) for (i = 0; i < C.length; i++) {
      c = C[i]; var v = rel(c), J = c.jn; c.jn = Math.max(0, J - (v[0] - c.up) * c.mn); J = c.jn - J; push(c, J * c.nx, J * c.ny);
      v = rel(c); var T = c.jt, mx = c.jn * .62; c.jt = RR.clamp(T - v[1] * c.mt, -mx, mx); T = c.jt - T; push(c, -T * c.ny, T * c.nx);
    }
    for (i = 0; i < o.length; i++) { a = o[i]; a.hit = 0; if (!free(a)) continue; var sp = Math.sqrt(a.vx * a.vx + a.vy * a.vy); if (sp > 3200) { a.vx *= 3200 / sp; a.vy *= 3200 / sp; } a.x += a.vx * h; a.y += a.vy * h; a.w = RR.clamp(a.w, -9, 9); a.a += a.w * h; }
    for (i = 0; i < C.length; i++) { c = C[i]; k = Math.min(3, Math.max(0, c.pen - .6) * .2) / (c.ia + c.ib || 1); c.a.x -= c.nx * k * c.ia; c.a.y -= c.ny * k * c.ia; c.a.hit = 1; if (c.b) { c.b.x += c.nx * k * c.ib; c.b.y += c.ny * k * c.ib; c.b.hit = 1; } }
    for (i = 0; i < o.length; i++) { a = o[i]; if (!free(a)) continue; sp = Math.abs(a.vx) + Math.abs(a.vy) + Math.abs(a.w) * 30; if (a.hit && sp < 40) { a.vx *= .9; a.vy *= .9; a.w *= .86; } }
  }
  function pose(b, dt, now) {   /* turning about the upright axis is light and play, not contact */
    var ty = b === up ? Math.sin(now / 900) * .2 : b === held ? RR.clamp(b.vx / 800, -.8, .8) : b.yaw0, tp = b === up ? .16 : b === held ? .16 - RR.clamp(b.vy / 1500, -.4, .4) : b.pit0, h = dt / 4, i;
    for (i = 0; i < 4; i++) { b.yv += ((ty - b.yaw) * 46 - b.yv * 9.5) * h; b.yaw += b.yv * h; }
    b.pit += (tp - b.pit) * (1 - Math.exp(-dt * 9)); b.lift.to = b === held || b === up ? 1.1 : 1; RR.step(b.lift, dt);
    b.born = Math.min(1, b.born + dt * 3.4); return Math.abs(b.yv) + Math.abs(ty - b.yaw) > .012 || Math.abs(tp - b.pit) > .004 || b.lift.x !== b.lift.to || b.born < 1;
  }
  var kick = RR.loop(function (dt, now) {
    if (!live) return false; if (RR.reduced.matches) { lie(); return false; } dt = Math.min(dt, .034);
    rest += dt; var h = 1 / 120, n = Math.floor(rest / h), i, turning = false;
    if (held) { var hx = held.x, hy = held.y, q = reach(held); held.vx = RR.clamp((q.x - hx) / dt, -700, 700); held.vy = RR.clamp((q.y - hy) / dt, -700, 700); held.w = 0; held.a += (held.a0 * .3 - held.a) * (1 - Math.exp(-dt * 10)); }
    rest -= n * h;
    for (i = 1; i <= n; i++) { if (queue.length && --next < 0) { spawn(queue.shift()); next = 9; } if (held) { held.x = hx + (q.x - hx) * i / n; held.y = hy + (q.y - hy) * i / n; } step(h); }
    if (up) {
      up.px.to = W / 2; up.py.to = showY + Math.sin(now / 700) * 5; RR.step(up.px, dt); RR.step(up.py, dt); up.x = up.px.x; up.y = up.py.x; up.vx = up.vy = up.w = 0; up.a += (0 - up.a) * (1 - Math.exp(-dt * 8));
      if (!up.stay && now > up.until) letgo();
    }
    order.forEach(function (b) { if (pose(b, dt, now)) turning = true; if (clipOf(b)) turning = true; });
    frame(); if (turning || queue.length || held || up) quiet = 0; else quiet += dt;
    if (quiet > .4) {   /* asleep once nothing has gone anywhere for a while */
      var far = 0; order.forEach(function (b) { far = Math.max(far, Math.abs(b.x - b.ox), Math.abs(b.y - b.oy), Math.abs(b.a - b.oa) * 60); b.ox = b.x; b.oy = b.y; b.oa = b.a; }); if (far < .7) return false; quiet = .001;
    }
    return true;
  });

  /* ---------- a hand in the heap ---------- */
  var queue = [], next = 0, rest = 0, top = 1, tx = 0, ty = 0;
  function spawn(b, x, y) {
    var c = b.src, k; b.c = []; b.p = []; b.R = 0; for (k = 0; k < c.length; k += 3) { b.c.push((c[k] - b.cx) * s * FIT, (c[k + 1] - b.cy) * s * FIT, c[k + 2] * s * FIT); b.R = Math.max(b.R, Math.sqrt(b.c[k] * b.c[k] + b.c[k + 1] * b.c[k + 1]) + b.c[k + 2]); }
    b.im = 6000 / (b.area * s * s); b.ii = b.im / (b.R * b.R * .42); if (b.on) return;
    b.on = true; b.t = top++; b.x = x == null ? W / 2 + (rnd() - .5) * Math.min(W - 2 * wall - size, size * 2.3) : x; b.y = y == null ? size * .2 : y; b.vy = 500; b.vx = (rnd() - .5) * 120; b.a = b.a0 + (rnd() - .5) * .5; b.w = (rnd() - .5) * 3; b.yaw = b.yaw0 + (b.i % 2 ? 1 : -1) * (3.5 + rnd() * 3); order.push(b);
    if (want === b) { want = null; pick(b, b.focus); }
  }
  function reach(b) {   /* the pointer's place, kept inside the room */
    var l = 1e9, r = -1e9, d = -1e9, k; for (k = 0; k < b.c.length; k += 3) { l = Math.min(l, b.c[k] - b.c[k + 2]); r = Math.max(r, b.c[k] + b.c[k + 2]); d = Math.max(d, b.c[k + 1] + b.c[k + 2]); }
    return { x: RR.clamp(tx, wall - l, W - wall - r), y: RR.clamp(ty, size * .4, floor - d) };
  }
  function tell(b) {
    if (nameEl.textContent === b.name) return; say.setAttribute('aria-hidden', 'true'); nameEl.textContent = b.name; ruleEl.textContent = b.rule;
    if (!RR.reduced.matches && say.animate) say.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  function wake(b) { b.clip = RR.clip(b.img); if (b.clip) { try { b.clip.currentTime = 0; } catch (e) {} RR.play(b.clip); } }
  function letgo() { if (up) { up.vx = (rnd() - .5) * 260; up.vy = 0; up.t = top++; up = null; } }
  function pick(b, stay) {   /* a tap or a key: it comes up, turns once, and falls back */
    tell(b); if (!b.on) { want = b; return; }
    if (RR.reduced.matches) { if (up) up.lift.x = up.lift.to = 1; up = b; b.lift.x = b.lift.to = 1.12; b.key = ''; frame(); return; }
    if (up !== b) { letgo(); up = b; b.px.x = b.x; b.py.x = b.y; b.px.v = 0; b.py.v = -300; }
    b.stay = stay; b.until = performance.now() + 2600; b.yv = 0; b.yaw = b.yaw % TAU - TAU; wake(b); kick();
  }
  all.forEach(function (b) {
    var el = b.el, id = null, x0, y0, ox, oy, trail = [], moved = false;
    function at(e) { var r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function grab(e) {
      if (!b.on || RR.reduced.matches) return; if (up === b) up = null; else letgo();
      var p = at(e); held = b; ox = b.x - p[0]; oy = b.y - p[1]; tx = b.x; ty = b.y; trail = []; tell(b); wake(b); try { el.setPointerCapture(e.pointerId); } catch (_) {} kick();
    }
    el.addEventListener('pointerdown', function (e) { if (e.button || held) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; moved = false; if (e.pointerType !== 'touch') grab(e); });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return; var dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
      if (held !== b) { if (e.pointerType === 'touch' && dx > 8 && dx > dy) grab(e); return; }   /* up and down stays the page's */
      if (dx + dy > 6) moved = true; var p = at(e); tx = p[0] + ox; ty = p[1] + oy; trail.push([e.timeStamp, tx, ty]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift(); kick();
    });
    function end(e) {
      if (e.pointerId !== id) return; id = null; if (held !== b) return; held = null; b.t = top++;
      var a = trail[0], z = trail[trail.length - 1], t = a && z[0] - a[0]; b.vx = b.vy = 0;
      if (t > 8 && e.timeStamp - z[0] < 80) { b.vx = RR.clamp((z[1] - a[1]) / t * 1000, -2400, 2400); b.vy = RR.clamp((z[2] - a[2]) / t * 1000, -2000, 2400); }
      b.yv += b.vx * .012; b.w = b.vx * .002; kick();
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('touchmove', function (e) { if (held === b && e.cancelable) e.preventDefault(); }, { passive: false });   /* taken sideways, it may then go up */
    el.addEventListener('click', function () { if (moved) { moved = false; return; } pick(b, b.focus); var y = say.getBoundingClientRect().top; if (y < 76) scrollBy({ top: y - 84, behavior: RR.reduced.matches ? 'instant' : 'smooth' }); });   /* a low window: its words may be above it */
    el.addEventListener('focus', function () { var k = false; try { k = el.matches(':focus-visible'); } catch (e) {} if (k && !held) { b.focus = true; if (!live || queue.length) { seen = hurry = true; if (live) settle(); else go(); } face(); pick(b, true); } });
    el.addEventListener('blur', function () { b.focus = false; if (want === b) want = null; if (up === b && !RR.reduced.matches) { letgo(); kick(); } });
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  /* ---------- room ---------- */
  function layout() {
    var w = st.clientWidth, h = st.clientHeight, n = RR.narrow.matches, ow = W, of = floor, os = size; if (w === W && h === H) return false;
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, n ? 1.75 : 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    size = n ? RR.clamp(W * .31, 98, 156) : RR.clamp(Math.min(W * .15, H * .28), 150, 226); s = size / N; th = size * .155; floor = H - (n ? 64 : 84); wall = n ? 12 : Math.max(40, parseFloat(getComputedStyle(say.parentNode).paddingLeft) || 0);
    var r = st.getBoundingClientRect(), q = say.getBoundingClientRect(); showY = q.bottom - r.top + size * .66;
    all.forEach(function (b) { b.el.style.width = b.el.style.height = size * .84 + 'px'; if (b.on) { spawn(b); b.x = W / 2 + (b.x - ow / 2) * size / os; b.y = floor + (b.y - of) * size / os; } }); return true;
  }
  function face() {   /* the keyboard is here: its words stay under the bar, whatever the browser scrolled to */
    var n = 0; (function f() {
      var y = st.getBoundingClientRect().top, low = y + showY + size * .8; if (y < -16 || low > innerHeight) scrollBy({ top: y, behavior: 'instant' });
      if (++n < 4) requestAnimationFrame(f);
    })();
  }
  function settle() { var n = RR.clamp(Math.floor((W - 2 * wall) / size / .9), 3, 5); queue.splice(0).forEach(function (b, i) { spawn(b, W / 2 + (i % n - (n - 1) / 2) * size * .9, floor - size * (.6 + Math.floor(i / n))); b.born = 1; b.yaw = b.yaw0; b.pit = b.pit0; }); for (var i = 0; i < 700; i++) step(1 / 120); order.forEach(function (b) { b.vx = b.vy = b.w = b.yv = 0; b.yaw = b.yaw0; b.pit = b.pit0; b.born = 1; }); frame(); }
  layout(); addEventListener('resize', function () { if (!layout() || !live) return; if (RR.reduced.matches) { for (var i = 0; i < 400; i++) step(1 / 120); frame(); } else { quiet = 0; kick(); } });
  RR.on(function () { mint(); if (live) kick(); }, true);
  /* Motion switched off in mid-visit: everything lies down. The frame loop asks
     too, as the event can come late on a quiet page. */
  var calm = false;
  function lie() { if (calm) return; calm = true; held = up = null; all.forEach(function (b) { if (b.clip) b.clip.pause(); b.lift.x = b.lift.to = 1; b.lift.v = b.yv = 0; }); settle(); }
  RR.reduced.addEventListener('change', function (e) { if (!e.matches) calm = false; if (!live) return; if (e.matches) lie(); else { quiet = 0; kick(); } });
  var ready = false, seen = false, hurry = false;
  function go() { if (live || !ready || !seen) return; live = true; queue = all.filter(function (b) { return b.side; }); if (RR.reduced.matches || hurry) settle(); kick(); }
  RR.near(st, function () {
    var left = all.length; all.forEach(function (b) {
      var im = new Image(); im.onload = function () { b.pic = im; build(b); done(); }; im.onerror = function () { b.el.hidden = true; done(); };
      im.src = b.img.getAttribute('src');
    });
    function done() { if (!--left) { layout(); mint(); ready = true; go(); } }
  }, '700px');
  RR.seen(st, function () { seen = true; go(); }, null, .35);
  RR.seen(st, function () { kick.sleep(false); }, function () { kick.sleep(true); }, .01);
})();

/* Questions: pressing one cuts the page open. The slit runs to both edges of
   the screen, then the two black sheets part and the answer lies between them.
   Without this the native <details> still opens and closes. */
(function () {
  var st = RR.$('.qa'); if (!st || !Element.prototype.animate) return;
  var all = RR.$$('details', st), S = [], root = document.documentElement;
  function rest() { root.style.overflowAnchor = S.some(function (q) { return q.stop; }) ? 'none' : ''; }   /* the browser must not steer while a sheet moves */
  function part(q, open) {
    var d = q.d, c = q.c, sum = d.firstElementChild, h0 = d.open ? c.offsetHeight : 0; if (q.stop) q.stop(); q.open = open;
    if (RR.reduced.matches) { d.open = open; return; }
    var line = null, a, dead = false, kill = [];
    if (open) d.open = true;
    q.stop = function () { dead = true; kill.forEach(function (x) { x.cancel(); }); if (line) line.remove(); c.style.height = ''; q.stop = null; rest(); }; rest();
    var full = c.firstElementChild.offsetHeight;
    c.style.height = h0 + 'px';
    var move = function () {
      if (dead) return; var to = open ? full : 0; if (line) { line.remove(); line = null; }
      a = c.animate([{ height: h0 + 'px' }, { height: to + 'px' }], { duration: open ? 480 : 280, easing: open ? 'cubic-bezier(.3,0,.1,1)' : 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); kill.push(a);
      a.onfinish = function () { if (!open) d.open = false; q.stop(); };
    };
    if (open && !h0) {   /* the slit first */
      line = document.createElement('i'); line.className = 'qa-line'; c.before(line);
      var w = line.offsetWidth, cs = getComputedStyle(sum, '::after'), r = parseFloat(cs.right) || 0, sw = parseFloat(cs.width) || 60, ox = w - r - sw / 2;
      line.style.transformOrigin = ox + 'px 50%'; kill.push(line.animate([{ transform: 'scaleX(' + sw / w + ')' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' })); kill[0].onfinish = move;
    } else move();
  }
  /* An answer closing above would pull the pressed question away: scroll by
     exactly what it lost since the last frame, so the reader's own scrolling adds up. */
  function hold(shut) {
    var sum = function () { return shut.reduce(function (a, q) { return a + (q.d.open ? q.c.getBoundingClientRect().height : 0); }, 0); }, h = sum(), left = 0;
    requestAnimationFrame(function f() {
      var n = sum(), y = n - h + left, r = Math.round(y); h = n; left = y - r; if (r) scrollBy({ top: r, behavior: 'instant' });
      if (shut.some(function (q) { return q.stop && !q.open; })) requestAnimationFrame(f);
    });
  }
  all.forEach(function (d) {
    d.removeAttribute('name');   /* the browser would shut the other one in one frame */
    var q = { d: d, c: RR.$('.qa-cut', d), open: d.open, stop: null }; S.push(q);
    d.firstElementChild.addEventListener('click', function (e) {
      e.preventDefault(); S.forEach(function (x) { if (!x.stop) x.open = x.d.open; });   /* find in page opens them too */
      var o = !q.open, y = this.getBoundingClientRect().top, shut = o ? S.filter(function (x) { return x !== q && x.open; }) : [];
      shut.forEach(function (x) { part(x, false); }); part(q, o); shut = shut.filter(function (x) { return x.stop && S.indexOf(x) < S.indexOf(q); }); if (shut.length) hold(shut);
      if (RR.reduced.matches) scrollBy({ top: this.getBoundingClientRect().top - y, behavior: 'instant' });
    });
  });
  RR.reduced.addEventListener('change', function (e) { if (e.matches) S.forEach(function (q) { if (q.stop) { q.stop(); q.d.open = q.open; } }); });
})();
/* The ending: the page's piece of ground comes up out of the floor with Boldi
   on it. Lengths are in the 1440 px layout, measured from his feet. */
(function () {
  var st = RR.$('#download'), at = st && RR.$('.en-at', st); if (!at) return;
  var cv = RR.$('canvas', at), c = cv.getContext('2d'), rig = RR.$('.en-rig', at), img = RR.$('.en-piece', at), dot = RR.$('.en-dot', at), him = RR.$('.en-boldi img', at), yours = RR.$('#en-yours'), store = RR.$('.en-store', st);
  var W = 1120, H = 810, X0 = -560, Y0 = -350, T = .42, DEEP = 84, UP = 144;   /* wall, and how far the ground stands above its hole */
  var G = null, u = 1, s = RR.spring(UP, RR.TRAIL), light = 0, hover = false, down = false, seen = false, done = false, vis = false, lap = 0, clip;
  function make(w, h) { var e = document.createElement('canvas'); e.width = Math.round(w); e.height = Math.round(h); return e; }
  function path(x, p, dy) { x.moveTo(p[0], p[1] + dy); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1] + dy); x.closePath(); }
  /* the ground plus everything straight below it: what the floor hides */
  function below(x, p, dy, h) {
    var i, j, n = p.length; x.beginPath();
    for (i = 0; i < n; i += 2) { j = (i + 2) % n; var a = i, b = j; if (p[i] > p[j]) { a = j; b = i; } x.moveTo(p[a], p[a + 1] + dy); x.lineTo(p[b], p[b + 1] + dy); x.lineTo(p[b], p[b + 1] + dy + h); x.lineTo(p[a], p[a + 1] + dy + h); x.closePath(); }
    x.fill(); x.beginPath(); path(x, p, dy); x.fill();
  }
  /* a piece ready to draw: polys around his feet, the lit picture, the same in the dark, the hole */
  function ready(src, x, y, w, h, polys, dx) {
    var f = make(W * 1.25, H * 1.25), d = f.getContext('2d'), k = make(src.naturalWidth || src.width, src.naturalHeight || src.height), z = k.getContext('2d');
    z.drawImage(src, 0, 0); z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(0,3,10,.84)'; z.fillRect(0, 0, k.width, k.height);
    d.scale(1.25, 1.25); d.translate(-X0, -Y0); d.lineJoin = 'round';
    d.beginPath(); polys.forEach(function (p) { path(d, p, UP); }); d.shadowColor = 'rgba(0,205,250,.5)'; d.shadowBlur = 110; d.fillStyle = '#031a22'; d.fill(); d.shadowBlur = 30; d.fill(); d.shadowBlur = 0;
    d.save(); d.clip(); var g = d.createLinearGradient(0, UP - 200, 0, UP + 230); g.addColorStop(0, '#0b5a68'); g.addColorStop(.55, '#04222b'); g.addColorStop(1, '#010a0e'); d.fillStyle = g; d.fillRect(X0, Y0, W, H); d.restore();
    d.beginPath(); polys.forEach(function (p) { path(d, p, UP); }); d.strokeStyle = 'rgba(0,224,255,.2)'; d.lineWidth = 9; d.stroke(); d.strokeStyle = 'rgba(0,224,255,.62)'; d.lineWidth = 2; d.stroke();
    var big = polys.slice().sort(function (a, b) { return Math.abs(RR.area(b)) - Math.abs(RR.area(a)); })[0], len = [0], i, n = big.length;
    for (i = 0; i < n; i += 2) len.push(len[i / 2] + Math.hypot(big[(i + 2) % n] - big[i], (big[(i + 3) % n] - big[i + 1]) / T));
    G = { src: src, dark: k, x: x, y: y, w: w, h: h, polys: polys, floor: f, ring: big, len: len }; at.style.setProperty('--dx', (dx || 0).toFixed(1) + 'px'); size();
  }
  function size() { var w = cv.offsetWidth || at.parentNode.offsetWidth, d = Math.min(devicePixelRatio || 1, RR.narrow.matches ? 1.75 : 2); st.classList.add('is-live'); w = cv.offsetWidth; u = w / W; cv.width = Math.round(w * d); cv.height = Math.round(w * d * H / W); draw(); }
  function land(dy) {   /* light comes in from the left, over a soft edge */
    if (light >= 1) { c.drawImage(G.src, G.x, G.y + dy, G.w, G.h); return; }
    c.drawImage(G.dark, G.x, G.y + dy, G.w, G.h); if (!light) return;
    var sw = G.src.naturalWidth || G.src.width, sh = G.src.naturalHeight || G.src.height, q = sw / G.w, edge = light * (G.w + 260) - 260, n = 26;
    if (edge > 0) c.drawImage(G.src, 0, 0, edge * q, sh, G.x, G.y + dy, edge, G.h);
    for (var i = 0; i < n; i++) { var a = edge + i * 10, b = Math.min(G.w, a + 10); a = Math.max(0, a); if (b <= a) continue; c.globalAlpha = 1 - (i + .5) / n; c.drawImage(G.src, a * q, 0, (b - a) * q, sh, G.x + a, G.y + dy, b - a, G.h); }
    c.globalAlpha = 1;
  }
  function draw() {
    if (!G) return; var k = cv.width / W, dy = s.x;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    land(dy);
    if (dy > UP - DEEP - 2) {   /* part of it is still in the hole */
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; G.polys.forEach(function (p) { below(c, p, UP, 300); }); c.globalCompositeOperation = 'source-over';
      c.save(); c.beginPath(); G.polys.forEach(function (p) { path(c, p, UP); }); c.clip(); land(dy); c.restore();
    }
    c.globalCompositeOperation = 'destination-over'; c.drawImage(G.floor, X0, Y0, W, H); c.globalCompositeOperation = 'source-over';
    rig.style.transform = 'translate3d(0,' + (dy * u).toFixed(2) + 'px,0)';
  }
  function runner(now) {
    var L = G.len, n = L.length - 1, d = ((now / 15000) % 1) * L[n], i = 0; while (L[i + 1] < d) i++;
    var t = (d - L[i]) / (L[i + 1] - L[i] || 1), p = G.ring, a = i * 2, b = (a + 2) % p.length;
    dot.style.transform = 'translate3d(' + ((p[a] + (p[b] - p[a]) * t) * u).toFixed(1) + 'px,' + ((p[a + 1] + (p[b + 1] - p[a + 1]) * t) * u).toFixed(1) + 'px,0)';
  }
  var kick = RR.loop(function (dt, now) {
    if (!G) return false; if (RR.reduced.matches) { calm(); return false; } var was = lap, m = RR.step(s, dt); if (m || light !== was) draw(); lap = light; if (done && !RR.reduced.matches) runner(now); return m || (vis && done && !RR.reduced.matches) || (light > 0 && light < 1);
  });
  function wave() { if (RR.reduced.matches) return; if (!clip) clip = RR.clip(him, false); if (clip) { try { clip.currentTime = 0; } catch (e) {} RR.play(clip); } }
  function aim(sp) { s.k = sp[0]; s.c = sp[1]; s.to = down ? 86 : hover ? -14 : 0; kick(); if (RR.reduced.matches) { s.x = 0; draw(); } }
  function rise() {
    if (done || !seen || !G) return; done = true;
    if (RR.reduced.matches) { s.x = s.to = 0; light = 1; st.classList.add('is-lit'); draw(); return; }
    aim(RR.TRAIL); setTimeout(function () { RR.tween(900, function (t) { light = t; if (t > .42) st.classList.add('is-lit'); kick(); }, function () { light = 1; draw(); }); }, 160); setTimeout(wave, 620);
  }
  /* Boldi's loop: the exported picture, and its edge from the page's outline */
  function usual() {
    var go = function () { if (RR.body() !== RR.boldi) return; var r = RR.boldi.d.match(/-?[\d.]+/g).map(Number), S = 850.1136 * 1.08221 / .776, p = r.map(function (v, i) { return (v - 50) * S / 100 * (i % 2 ? T : 1); }); ready(img, -494, -302.6, 988, 650, [p]); rise(); };
    img.loading = 'eager'; if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }
  /* the visitor's: most open point near the middle, houses cleared around it */
  function bake() {
    var run = RR.body(); if (run === RR.boldi) { usual(); return; }
    st.classList.add('is-live');   /* Boldi's picture must not flash first */
    new Promise(function (ok) { ok(RR.city()); }).then(function (D) {
      if (RR.body() !== run) return;
      var b = RR.box([].concat.apply([], run.polys)), mx = b.x + b.w / 2, my = b.y + b.h / 2, g = Math.max(b.w, b.h) / 60, best = -1e9, fx = mx, fy = my, x, y;
      for (y = b.y; y < b.y + b.h; y += g) for (x = b.x; x < b.x + b.w; x += g) run.polys.forEach(function (p) {
        if (!RR.inside(x, y, p)) return; var d = 1e9;
        for (var i = 0; i < p.length; i += 2) { var j = (i + 2) % p.length, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], t = RR.clamp(((x - p[i]) * dx + (y - p[i + 1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - p[i] - dx * t, y - p[i + 1] - dy * t)); }
        d = Math.min(d, 200) - .35 * Math.hypot(x - mx, y - my); if (d > best) { best = d; fx = x; fy = y; }
      });
      var L = fx - b.x, R = b.x + b.w - fx, k = Math.min(1.8, 240 / T / Math.max(b.y + b.h - fy, 1), 270 / T / Math.max(fy - b.y, 1)), dx = 0, one = (cv.offsetWidth || at.parentNode.offsetWidth) / W;
      if (innerWidth > 1160) k = Math.min(k, 920 / b.w, 500 / Math.max(L, R));
      else {   /* a narrow screen: the whole outline fits, and he steps aside for it */
        var half = st.clientWidth / 2 / one, room = half - 20 / one, far = Math.max(0, half - him.offsetWidth / 2 / one - 8); k = Math.min(k, 2 * room / b.w, 530 / Math.max(L, R)); dx = RR.clamp((L - R) * k / 2, -far, far); k = Math.min(k, (room + dx) / L, (room - dx) / R);
      }
      var q = RR.piece(D, run.polys, { k: k, t: T, depth: DEEP / k / Math.sqrt(1 - T * T), dpr: Math.min(2, Math.max(1.5, devicePixelRatio || 1)), clear: [fx, fy, Math.min(90, 97 / k)] });
      ready(q.cv, -q.ox - fx * k, -q.oy - fy * k * T, q.w, q.h, run.polys.map(function (p) { return p.map(function (v, i) { return i % 2 ? (v - fy) * k * T : (v - fx) * k; }); }), dx * one); rise();
    }).catch(function () { if (!G) st.classList.remove('is-live'); });
  }
  var due = false;
  RR.near(st, function () { due = true; bake(); }, '900px');
  RR.on(function (r) {
    yours.textContent = r.thin ? RR.$('.en-cap.if-b', st).textContent : RR.T('end-yours', { a: RR.num(r.km2, 2) });   /* too narrow to stand on: it is Boldi's ground, and says so */
    if (due) { done = false; light = 0; s.x = s.to = UP; s.v = 0; st.classList.remove('is-lit'); bake(); }
  }, true);
  RR.seen(at.parentNode, function () { vis = seen = true; rise(); kick(); }, function () { vis = false; seen = false; }, .3);
  /* the store button lifts it, a press pushes it back into its hole */
  ['pointerenter', 'focus'].forEach(function (e) { store.addEventListener(e, function () { if (done) { hover = true; aim(RR.LEAD); } }); });
  ['pointerleave', 'blur'].forEach(function (e) { store.addEventListener(e, function () { if (hover) { hover = false; aim(RR.THROW); } }); });
  function hit(e) {
    if (!done || !G) return false; var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / u + X0, y = (e.clientY - r.top) / u + Y0 - s.x, b = him.getBoundingClientRect();
    return (e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) || G.polys.some(function (p) { return RR.inside(x, y, p) || RR.inside(x, y - DEEP * .6, p); });
  }
  at.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') at.style.cursor = hit(e) ? 'pointer' : ''; });
  at.addEventListener('pointerdown', function (e) { if (e.button || !hit(e)) return; down = true; aim(RR.LEAD); });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { if (!down) return; down = false; aim(RR.THROW); if (n === 'pointerup') wave(); }); });
  var w0 = innerWidth, later; addEventListener('resize', function () {
    if (innerWidth === w0) return; w0 = innerWidth; if (!G) return; size(); if (RR.body() !== RR.boldi) { clearTimeout(later); later = setTimeout(bake, 200); }
  });
  function calm() {   /* motion switched off in mid-visit; asked by the loop too, as the event can come late */
    if (clip) { clip.pause(); clip.style.display = 'none'; him.style.opacity = ''; }
    if (done) { light = 1; s.x = s.to; s.v = 0; st.classList.add('is-lit'); draw(); }
  }
  RR.reduced.addEventListener('change', function (e) { if (e.matches) calm(); else { if (clip) clip.style.display = ''; kick(); } });
})();
/* How far this visit ran down the page, on a 96 px inch. */
(function () {
  var e = RR.$('.ft-lap'); if (!e) return; var far = scrollY + innerHeight, on = false;
  function say() { e.textContent = RR.T('foot-lap', { m: RR.num(Math.max(2, Math.round(far / 96 * .0254))), km: RR.num(RR.run.km, 1) }); }
  addEventListener('scroll', function () { var y = scrollY + innerHeight; if (y > far) { far = y; if (on) say(); } }, { passive: true });
  e.hidden = false; RR.on(say, true); RR.seen(e, function () { on = true; say(); }, function () { on = false; }, .01);
})();
