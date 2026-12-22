/* The first section of the home page, and the Live Activity phones.
   Shared state and helpers come from run.js (window.RR).
   Text never lives here: build-locales.py translates HTML, not scripts, so
   every line the scenes speak is read from #scene-text in the page. */

/* =====================================================================
   FLIGHT: the live map (Mapbox GL). One scroll takes the camera from the
   globe down to the Colosseum, and there the map is played on (GROUND,
   below, does the playing). Only with html.has-flight, set by the head
   script; without it, or when the map cannot be built, GROUND draws its
   own city instead.
   ===================================================================== */
(function () {
  'use strict';
  var RR = window.RR, root = document.documentElement; if (!RR || !root.classList.contains('has-flight')) return;
  var sec = RR.$('#ground'), host = RR.$('#seq-map'), poster = RR.$('.g-globe'), coarse = RR.coarse; if (!sec || !host) return;
  var ROME = [12.4915, 41.8915], LAND = [12.4921, 41.8907];
  /* Measured pacing: cumulative on-screen change along the path, blended 65/35
     with uniform time; warp(u) inverts it, so equal scroll steps are equal
     visual steps. Between t .30 and .78 (the dive) the metric is the mean
     displacement of the ground under a 7x7 screen grid. Change the path in
     cam() and these rows must be measured again. */
  var ARC = [[0.0,0.0],[0.01181,0.00352],[0.02362,0.00705],[0.03543,0.01057],[0.04724,0.01425],[0.05906,0.01812],[0.07087,0.02215],[0.08268,0.02635],[0.09449,0.03071],[0.1063,0.03523],[0.11811,0.0399],[0.12992,0.04473],[0.14173,0.04968],[0.15354,0.05476],[0.16535,0.05995],[0.17717,0.06528],[0.18898,0.07065],[0.20079,0.07605],[0.2126,0.08145],[0.22441,0.08681],[0.23622,0.09207],[0.24803,0.09717],[0.25984,0.10202],[0.27165,0.10655],[0.28346,0.11062],[0.29528,0.11414],[0.3,0.116],[0.304,0.1176],[0.308,0.11929],[0.312,0.12107],[0.316,0.12294],[0.32,0.12489],[0.324,0.12693],[0.328,0.12905],[0.332,0.13126],[0.336,0.13355],[0.34,0.13593],[0.344,0.13842],[0.348,0.14101],[0.352,0.14369],[0.356,0.14645],[0.36,0.14937],[0.364,0.1524],[0.368,0.15557],[0.372,0.15884],[0.376,0.16222],[0.38,0.16572],[0.384,0.16931],[0.388,0.17299],[0.392,0.17676],[0.396,0.18061],[0.4,0.18456],[0.404,0.1886],[0.408,0.19272],[0.412,0.19695],[0.416,0.20126],[0.42,0.20568],[0.424,0.21019],[0.428,0.2148],[0.432,0.21952],[0.436,0.22434],[0.44,0.22925],[0.444,0.23427],[0.448,0.23939],[0.452,0.24458],[0.456,0.24983],[0.46,0.25515],[0.464,0.26053],[0.468,0.26598],[0.472,0.27149],[0.476,0.27705],[0.48,0.28267],[0.484,0.28835],[0.488,0.29408],[0.492,0.29987],[0.496,0.3057],[0.5,0.31159],[0.504,0.31753],[0.508,0.32352],[0.512,0.32955],[0.516,0.33563],[0.52,0.34175],[0.524,0.34791],[0.528,0.35411],[0.532,0.36035],[0.536,0.36662],[0.54,0.37293],[0.544,0.37926],[0.548,0.38562],[0.552,0.392],[0.556,0.3984],[0.56,0.40481],[0.564,0.41123],[0.568,0.41765],[0.572,0.42407],[0.576,0.43047],[0.58,0.43686],[0.584,0.44323],[0.588,0.44957],[0.592,0.45587],[0.596,0.46212],[0.6,0.46833],[0.604,0.47447],[0.608,0.48056],[0.612,0.48657],[0.616,0.4925],[0.62,0.49835],[0.624,0.50412],[0.628,0.5098],[0.632,0.51538],[0.636,0.52086],[0.64,0.52625],[0.644,0.53153],[0.648,0.53672],[0.652,0.5418],[0.656,0.54677],[0.66,0.55165],[0.664,0.55643],[0.668,0.5611],[0.672,0.56568],[0.676,0.57015],[0.68,0.57453],[0.684,0.57881],[0.688,0.58299],[0.692,0.58708],[0.696,0.59106],[0.7,0.59495],[0.704,0.59873],[0.708,0.60242],[0.712,0.606],[0.716,0.60949],[0.72,0.61287],[0.724,0.61614],[0.728,0.61931],[0.732,0.62237],[0.736,0.62531],[0.74,0.62815],[0.744,0.63088],[0.748,0.63349],[0.752,0.63598],[0.756,0.63835],[0.76,0.64061],[0.764,0.64274],[0.768,0.64474],[0.772,0.64662],[0.776,0.64838],[0.78,0.65],[0.78616,0.65364],[0.79314,0.66142],[0.80013,0.67073],[0.80711,0.6809],[0.8141,0.69166],[0.82108,0.70287],[0.82807,0.71441],[0.83505,0.72628],[0.84204,0.73844],[0.84902,0.75087],[0.85564,0.76339],[0.8622,0.77599],[0.86877,0.7886],[0.87533,0.80135],[0.88189,0.815],[0.88845,0.82892],[0.89501,0.84273],[0.90157,0.85627],[0.90814,0.86946],[0.9147,0.88222],[0.92126,0.89466],[0.92782,0.90668],[0.93438,0.9183],[0.94094,0.92931],[0.94751,0.93989],[0.95407,0.95006],[0.96063,0.95967],[0.96719,0.96856],[0.97375,0.97665],[0.98031,0.98406],[0.98688,0.99066],[0.99344,0.99612],[1.0,1.0]];
  function warp(u) {
    if (u <= 0) return 0; if (u >= 1) return 1; var lo = 0, hi = ARC.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (ARC[m][1] <= u) lo = m; else hi = m; }
    var a = ARC[lo], b = ARC[hi]; return a[0] + (b[0] - a[0]) * ((u - a[1]) / ((b[1] - a[1]) || 1e-9));
  }
  function ss(t) { return t * t * (3 - 2 * t); }
  /* The map's own size, not the window's: a phone's toolbar comes and goes over it. */
  var bw = 0, bh = 0; function box() { bw = host.clientWidth || innerWidth; bh = host.clientHeight || innerHeight; } addEventListener('resize', box); box();
  function mix(a, b, t) { return a + (b - a) * t; }
  /* The pan is nearly done before the zoom gets deep: a degree left to cross is
     worth 2^zoom pixels. */
  function cam(t) {
    var u, w;
    if (t < .30) { u = ss(t / .30); return { center: [mix(35, 9, u), mix(5, 40, u)], zoom: mix(__hero.zoom(bw, bh), 2.4, u), bearing: 0, pitch: 0 }; }
    if (t < .78) { u = ss((t - .30) / .48); w = 1 - Math.pow(1 - u, 4); return { center: [mix(9, ROME[0], w), mix(40, ROME[1], w)], zoom: mix(2.4, 14.2, u), bearing: 0, pitch: mix(0, 25, u) }; }
    u = ss((t - .78) / .22); return { center: [mix(ROME[0], LAND[0], u), mix(ROME[1], LAND[1], u)], zoom: mix(14.2, 16.15 + Math.log2(bh / 1080), u), bearing: mix(0, -35, u), pitch: mix(25, 62, u) };
  }
  /* The globe hangs beside the headline; by the time the headline has left, the
     camera looks at the middle of the screen. */
  function view(p) {
    var t = warp(p), c = cam(t), k = 1 - (t < .30 ? ss(t / .30) : 1), o = __hero.shift(bw, bh);
    c.padding = { left: Math.max(0, o[0] * 2 * k), right: 0, top: Math.max(0, o[1] * 2 * k), bottom: Math.max(0, -o[1] * 2 * k) }; return c;
  }

  var PAL = ['#8FD3FF', '#FFA9B8', '#9FE8C8', '#C9B3F7', '#FFC98F', '#8FE8E8', '#F5E1A0', '#FFB0DC', '#C5E89A', '#AEBBFF', '#FFB3A7', '#A8CBFF'];
  function tint(key) { var o = ['match', ['get', key]]; PAL.forEach(function (c, i) { o.push(i, c); }); o.push(PAL[0]); return o; }
  /* A failed fetch resolves null: a missing data file costs its layer, not the map. */
  function data(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function within(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); }
  function by(stops) { return ['interpolate', ['linear'], ['zoom']].concat(stops); }

  var F = RR.flight = { LONG: 2.6, map: null, live: false, dead: false, view: view, terr: null, onlive: null, ondead: null }, files, dog, labels = false;
  F.look = function (c) {
    if (!F.map) return;
    /* labels come with the camera, with a gap so a scrub cannot flicker them */
    if (!labels && c.zoom >= 4.7 || labels && c.zoom <= 4.3) { labels = !labels; try { F.map.setConfigProperty('basemap', 'showPlaceLabels', labels); } catch (e) {} }
    F.map.jumpTo(c);
  };

  function build() {
    var map, at = F.at || 0; clearTimeout(dog); box();
    /* gives up only on a chain that is stuck; the picture covers a slow one */
    dog = setTimeout(function () { if (!F.live) { console.warn('hero map: too slow, drawn city instead'); fail(); } }, 45000);
    if (mapboxgl.supported && !mapboxgl.supported()) { fail(); return; }
    mapboxgl.accessToken = RR.TOKEN;
    map = F.map = new mapboxgl.Map(Object.assign({
      container: host, style: 'mapbox://styles/mapbox/standard', projection: 'globe', interactive: false, fadeDuration: 0, maxTileCacheSize: 2048,
      attributionControl: false, logoPosition: 'bottom-right',
      config: { basemap: { lightPreset: 'night', showAdminBoundaries: false, showPlaceLabels: false, showPointOfInterestLabels: false, showTransitLabels: false, showRoadLabels: false, show3dObjects: true } }
    }, { center: [35, 5], zoom: 1.45 }));
    labels = false; map.addControl(new mapboxgl.AttributionControl({ compact: true }), innerWidth <= 900 ? 'bottom-left' : 'bottom-right');
    map.getCanvasContainer().setAttribute('aria-hidden', 'true');
    map.on('style.load', function () {
      map.setConfigProperty('basemap', 'showAdminBoundaries', false);
      map.setFog({ 'space-color': '#050a14', 'star-intensity': .55, 'horizon-blend': .018, 'color': '#cfe2f5', 'high-color': '#2b5c94' });
      Promise.all([within(files.world, 8000), within(files.terr, 6000)]).then(function (r) { if (F.map === map) dress(map, r[0], r[1], at); });
    });
    var began = false; map.once('styledata', function () { began = true; });
    /* only a failure before the style ever arrives is fatal; a lost tile is not */
    map.on('error', function (e) { if (!began && F.map === map) { console.warn('hero map: no style', e && e.error); fail(); } });
    map.on('webglcontextlost', function () { if (F.map === map) { F.rest(); near(); } });
  }

  function dress(map, world, terr, at) {
    var K = bh / 1080, claims = terr ? terr.features : [], dots = [];
    F.terr = claims;
    /* Illustrative claims on real cities. A claim is smaller than a pixel from
       far away, so each is also a dot of constant size, as in the app. */
    if (world) {
      map.addSource('world', { type: 'geojson', data: world, tolerance: .6 });
      map.addLayer({ id: 'world-fill', type: 'fill', source: 'world', paint: { 'fill-color': tint('c'), 'fill-emissive-strength': .85, 'fill-opacity': by([7.5, 0, 9, .22, 10.5, .22, 12.5, 0]) } });
      map.addLayer({ id: 'world-outline', type: 'line', source: 'world', paint: { 'line-color': tint('c'), 'line-emissive-strength': 1, 'line-width': by([7, .5, 10, 1.2]), 'line-opacity': by([6.5, 0, 8.5, .9, 11.5, 0]) } });
      world.features.forEach(function (f) { var r = f.geometry.coordinates[0], x = 0, y = 0, n = r.length - 1; for (var i = 0; i < n; i++) { x += r[i][0]; y += r[i][1]; } dots.push(dot(f.properties.c, [x / n, y / n])); });
    }
    if (terr) {
      map.addSource('terr', { type: 'geojson', data: terr });
      map.addLayer({ id: 'terr-fill', type: 'fill', source: 'terr', paint: { 'fill-color': tint('color_index'), 'fill-opacity': .45, 'fill-emissive-strength': .85 } });
      map.addLayer({ id: 'terr-outline', type: 'line', source: 'terr', paint: { 'line-color': tint('color_index'), 'line-opacity': .95, 'line-emissive-strength': 1, 'line-width': by([8, 1, 12, 2, 16, 3 * K]) }, layout: { 'line-join': 'round', 'line-cap': 'round' } });
      claims.forEach(function (f) { dots.push(dot(f.properties.color_index % 12, [f.properties.cx, f.properties.cy])); });
    }
    function dot(c, at) { return { type: 'Feature', properties: { c: c }, geometry: { type: 'Point', coordinates: at } }; }
    map.addSource('speckle', { type: 'geojson', data: { type: 'FeatureCollection', features: dots } });
    map.addLayer({ id: 'speckle', type: 'circle', source: 'speckle', paint: { 'circle-color': tint('c'), 'circle-emissive-strength': 1, 'circle-radius': by([2, 1.4, 5, 2.1, 9, 2.6]), 'circle-opacity': by([2, .85, 8, .85, 10, 0]) } });
    mine(map);
    /* the opening view is complete: show it once it has been drawn */
    F.look(view(F.at || at)); var done = false;
    function up() { if (done || F.map !== map) return; done = true; clearTimeout(dog); F.live = true; root.classList.add('flight-live'); performance.mark('hero-map-live'); if (F.onlive) F.onlive(); setTimeout(function () { opened = true; ahead(); }, 1200); }
    map.once('idle', up); setTimeout(up, 4000);
    /* the faces are transparent above zoom 13.5: they come after */
    var faces = claims.filter(function (f) { return f.properties.pin; });
    within(Promise.all(faces.map(function (f) { return new Promise(function (ok) { map.loadImage('/assets/pins/pin-' + f.properties.owner + '.png', function (e, im) { if (!e && im && F.map === map && !map.hasImage(f.properties.pin)) map.addImage(f.properties.pin, im, { pixelRatio: 3 }); ok(); }); }); })), 6000).then(function () {
      if (F.map !== map) return;
      map.addSource('pins', { type: 'geojson', data: { type: 'FeatureCollection', features: faces.map(function (f) { return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: [f.properties.cx, f.properties.cy] } }; }) } });
      map.addLayer({ id: 'terr-pins', type: 'symbol', source: 'pins', layout: { 'icon-image': ['get', 'pin'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': by([14, .62 * K, 17, 1.08 * K]) }, paint: { 'icon-opacity': by([13.5, 0, 15, 1]), 'icon-emissive-strength': 1 } }, map.getLayer('run-glow') ? 'run-glow' : undefined);
      if (F.onpins) F.onpins();
    });
  }

  /* What the visitor adds: held ground, the wall of light around the newest,
     and the line being run. GROUND fills these sources. */
  var NONE = { type: 'FeatureCollection', features: [] };
  function mine(map) {
    ['me', 'wall', 'way', 'run', 'pulse'].forEach(function (n) { map.addSource(n, { type: 'geojson', data: NONE, tolerance: 0 }); });
    var line = { 'line-join': 'round', 'line-cap': 'round' }, demo = ['boolean', ['get', 'demo'], false];
    map.addLayer({ id: 'me-dark', type: 'fill', source: 'me', paint: { 'fill-color': '#06121c', 'fill-opacity': 0, 'fill-emissive-strength': 1 } });
    map.addLayer({ id: 'me-fill', type: 'fill', source: 'me', paint: { 'fill-color': '#00E0FF', 'fill-opacity': 0, 'fill-emissive-strength': 1 } });
    map.addLayer({ id: 'me-glow', type: 'line', source: 'me', layout: line, paint: { 'line-color': '#00E0FF', 'line-width': by([13, 6, 16, 26]), 'line-blur': by([13, 5, 16, 22]), 'line-opacity': 0, 'line-emissive-strength': 1 } });
    map.addLayer({ id: 'me-wall', type: 'fill-extrusion', source: 'wall', minzoom: 12, paint: { 'fill-extrusion-color': '#00E0FF', 'fill-extrusion-line-width': 1.6, 'fill-extrusion-height': 0, 'fill-extrusion-base': 0, 'fill-extrusion-opacity': .42, 'fill-extrusion-emissive-strength': 1, 'fill-extrusion-vertical-gradient': false } });
    map.addLayer({ id: 'me-line', type: 'line', source: 'me', layout: line, paint: { 'line-color': '#d9fbff', 'line-width': by([13, 1.6, 16, 4]), 'line-opacity': 0, 'line-emissive-strength': 1 } });
    map.addLayer({ id: 'pulse', type: 'line', source: 'pulse', paint: { 'line-color': '#fff', 'line-width': 2.5, 'line-opacity': 0, 'line-emissive-strength': 1 } });
    map.addLayer({ id: 'way', type: 'line', source: 'way', layout: line, paint: { 'line-color': '#7ef0ff', 'line-width': 3, 'line-opacity': .35, 'line-emissive-strength': 1 } });
    [['run-glow', '#00E0FF', 26, 20, .55], ['run-mid', '#00E0FF', 11, 3, .6], ['run-line', '#fff', 4.5, 0, 1]].forEach(function (l) {
      map.addLayer({ id: l[0], type: 'line', source: 'run', layout: line, paint: { 'line-color': l[1], 'line-width': l[2], 'line-blur': l[3], 'line-opacity': l[4], 'line-emissive-strength': 1 } });
    });
  }

  /* Once the first view is idle and the visitor has moved, the landing view's
     tiles are fetched into the HTTP cache: on a slow line it settles in a
     fraction of the time. Visits that never scroll do not pay for it. */
  var opened = false, moved = false, sent = false, SIGNS = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
  function ahead() { if (sent || !opened || !moved || !F.map) return; sent = true; try { F.map.jumpTo(Object.assign({}, view(1), { preloadOnly: true })); } catch (e) {} }
  function sign() { SIGNS.forEach(function (n) { removeEventListener(n, sign); }); moved = true; ahead(); }
  SIGNS.forEach(function (n) { addEventListener(n, sign, { passive: true }); });

  function clear() { clearTimeout(dog); var m = F.map; F.map = null; F.live = false; root.classList.remove('flight-live'); if (m) try { m.remove(); } catch (e) {} }
  /* Puts the map away while the visitor is far below it (phones have room for
     one map at a time) and brings it back on the way up. */
  F.rest = function () { if (!F.map) return; clear(); F.still(); };
  /* While there is no map, the picture is the one of where the visitor is. */
  var first = poster.getAttribute('src');
  F.still = function () { var e = F.at > .5, u = e ? poster.dataset.end : first; if (poster.getAttribute('src') !== u) poster.src = u; root.classList.toggle('at-end', e); };
  function fail() {
    if (F.dead) return; F.dead = true; clear();
    /* the section gets shorter: keep the visitor where they were */
    RR.hold(function () { root.classList.remove('has-flight', 'at-end'); });
    if (F.ondead) F.ondead();
  }
  function start() { if (F.map || F.dead) return; files = files || { world: data('/assets/world-territory.geojson'), terr: data('/assets/territory-rome.geojson') }; RR.mapbox().then(function () { if (F.map || F.dead) return; if (coarse && below()) near(); else build(); }).catch(fail); }
  /* a deep link lands below: no map unless the visitor comes up here */
  var waits = false;
  function near() { if (waits) return; waits = true; RR.near(sec, function () { waits = false; start(); }, '150% 0px'); }
  function below() { return sec.getBoundingClientRect().bottom < -1.6 * innerHeight; }
  /* every time the second map comes near, not only the first */
  if (coarse && 'IntersectionObserver' in window) { var m = RR.$('#more'); if (m) new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting && F.map && below()) { F.rest(); near(); } }, { rootMargin: '100% 0px' }).observe(m); }
  if (location.hash && !/^#top$/.test(location.hash)) { root.classList.add('at-end'); poster.src = poster.dataset.end; F.at = 1; if (document.readyState === 'complete') near(); else addEventListener('load', near, { once: true }); }
  else start();

  /* A link that crosses the flight is flown, not smeared: eased, through the
     page's own scroll. Any wheel, touch or key hands the page back. */
  var glide = 0, STOP = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  function halt() { if (!glide) return; cancelAnimationFrame(glide); glide = 0; STOP.forEach(function (n) { removeEventListener(n, halt); }); }
  document.addEventListener('click', function (e) {
    if (F.dead || RR.reduced.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]'), h = a && a.getAttribute('href'), el = h && h.length > 1 && document.getElementById(decodeURIComponent(h.slice(1))); if (!el) return;
    var y0 = scrollY, y1 = Math.max(0, Math.min(root.scrollHeight - innerHeight, el.getBoundingClientRect().top + y0 - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0))), end = innerHeight * F.LONG;
    if (Math.min(Math.max(y0, y1), end) - Math.min(y0, y1, end) < innerHeight) return;
    e.preventDefault(); halt(); if (location.hash !== h) history.pushState(null, '', h);
    var ms = h === '#territory' ? 5200 : 2800, t0 = 0, keys = e.detail === 0; STOP.forEach(function (n) { addEventListener(n, halt, { passive: true }); });
    glide = requestAnimationFrame(function f(n) { t0 = t0 || n; var u = Math.min(1, (n - t0) / ms); scrollTo({ top: Math.round(y0 + (y1 - y0) * ss(ss(u) * .5 + u * .5)), behavior: 'instant' }); if (u < 1) { glide = requestAnimationFrame(f); return; } halt(); if (keys) { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } });
  });
})();

(function () {
  'use strict';
  var RR = window.RR; if (!RR) return;
  var $ = RR.$, $$ = RR.$$, T = RR.T, num = RR.num, clamp = RR.clamp, easeOut = RR.out, easeIO = RR.io, reduced = RR.reduced, coarse = RR.coarse, lang = RR.lang;
  function mix(a, b, t) { return a + (b - a) * t; }
  function span(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }

  /* =====================================================================
     1. GROUND: the map to draw on. It is the live map where FLIGHT lands
        (X below, and the parts marked "live"). Without one it is the page's
        own city: a piece of Rome over the hole it was cut from drops back,
        and the city becomes the map
     ===================================================================== */
  (function () {
    var sec = $('#ground'), box = $('#play'), tall = matchMedia('(min-height: 560px)'), began = false; if (!sec) return;
    var X = RR.flight && !RR.flight.dead ? RR.flight : null;
    var root = document.documentElement, stage = $('.g-stage', sec), cv = $('canvas', box), g = cv.getContext('2d'), pic = $('.g-piece', box), shade = $('.g-shade', sec), hero = $('#g-hero'), panel = $('#g-map'), say = $('#play-say'), res = $('#g-res');
    var TILT = .56, LF = Math.sqrt(1 - TILT * TILT), TOP = 40 * LF, HIGH = 160;
    var PAL = ['#8FD3FF', '#FFA9B8', '#9FE8C8', '#C9B3F7', '#FFC98F', '#8FE8E8', '#F5E1A0', '#FFB0DC', '#C5E89A', '#AEBBFF', '#FFB3A7', '#A8CBFF'];
    var D, C, q, dark, lit, slab, dpr = 1, vw = 0, vh = 0, V = {}, cam = { x: 0, y: 0, s: 1 }, home, first;
    var claims = [], path = [], edges = [], live = null, flood = null, mode = 'idle', touched = false, armed = false, landed = false;
    var pins = [], head = new Image(), mask, maskCtx, rivalMask, MQ = .5;
    var p = 0, want = 0, t0 = 0, sink = RR.spring(0, RR.LEAD), mx = RR.spring(0, RR.TRAIL), my = RR.spring(0, RR.TRAIL), over = false, pressed = false;

    /* ---------- the city, twice: dark with the hole in it, and lamplit ---------- */
    function bake(on) {
      var k = on ? q : q * .75, b = document.createElement('canvas'), c = b.getContext('2d'), v = { k: k, t: TILT, ox: 0, oy: TOP * k };
      b.width = Math.ceil(D.w * k); b.height = Math.ceil((D.h * TILT + TOP) * k);
      c.beginPath(); RR.put(c, D.edge, 0, v); c.closePath(); c.fillStyle = on ? '#0d1526' : '#070b14'; c.fill();
      RR.ground(c, D, v, on);
      if (!on) RR.boldi.polys.forEach(function (l) {   /* the hole: black, with a glimpse of its far walls */
        c.save(); c.beginPath(); RR.put(c, l, 0, v); c.closePath(); c.fillStyle = '#000'; c.fill(); c.clip();
        for (var i = 0; i < l.length; i += 2) { var j = (i + 2) % l.length, x1 = l[i] * k, y1 = l[i + 1] * k * TILT + v.oy, x2 = l[j] * k, y2 = l[j + 1] * k * TILT + v.oy, h = 92 * k, gr = c.createLinearGradient(0, Math.min(y1, y2), 0, Math.max(y1, y2) + h); gr.addColorStop(0, '#0a5361'); gr.addColorStop(1, 'rgba(0,12,16,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x2, y2 + h); c.lineTo(x1, y1 + h); c.fill(); }
        c.restore(); c.beginPath(); RR.put(c, l, 0, v); c.closePath(); c.strokeStyle = 'rgba(0,224,255,.6)'; c.lineWidth = 2.2 * k; c.lineJoin = 'round'; c.stroke();
      });
      RR.houses(c, D, v, on, on ? null : function (h) { var x = 0, y = 0, n = (h.length - 1) / 2; for (var i = 1; i < h.length; i += 2) { x += h[i]; y += h[i + 1]; } return !RR.boldi.polys.some(function (l) { return RR.inside(x / n, y / n, l); }); });
      arena(c, k, on);
      /* the known streets end somewhere: the last 170 m go dark */
      c.setTransform(k, 0, 0, k * TILT, 0, TOP * k); c.globalCompositeOperation = 'destination-out';
      for (var i = 0; i < 8; i += 2) {
        var e = D.edge, j = (i + 2) % 8, dx = e[j] - e[i], dy = e[j + 1] - e[i + 1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, gr = c.createLinearGradient(e[i], e[i + 1], e[i] + nx * 170, e[i + 1] + ny * 170);
        dx /= l; dy /= l; gr.addColorStop(0, '#000'); gr.addColorStop(.25, 'rgba(0,0,0,.86)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(e[i] - dx * 90 - nx * 90, e[i + 1] - dy * 90 - ny * 90); c.lineTo(e[j] + dx * 90 - nx * 90, e[j + 1] + dy * 90 - ny * 90); c.lineTo(e[j] + dx * 90 + nx * 170, e[j + 1] + dy * 90 + ny * 170); c.lineTo(e[i] - dx * 90 + nx * 170, e[i + 1] - dy * 90 + ny * 170); c.fill();
      }
      return b;
    }
    /* The Colosseum, lamplit. The map data carries it as a relation the export
       leaves out, so it is drawn: 188 by 156 m, the outer wall 48 m. */
    function arena(c, q, on) {
      var X = D.sun.x * q, Y = (D.sun.y * TILT + TOP) * q, H = 48 * LF * q, rot = D.sun.r, a = 94 * q, b = 78 * q;
      function ring(k, dy) { var o = []; for (var i = 0; i <= 120; i++) { var t = i / 120 * 6.2832, x = Math.cos(t) * a * k, y = Math.sin(t) * b * k; o.push([X + x * Math.cos(rot) - y * Math.sin(rot), Y + (x * Math.sin(rot) + y * Math.cos(rot)) * TILT - dy]); } return o; }
      function trail(o) { o.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
      function wall(lo, hi, front, col) {
        for (var i = 0; i < 120; i++) {
          if ((lo[i][0] > lo[i + 1][0]) !== front) continue;
          var g1 = c.createLinearGradient(0, lo[i][1], 0, hi[i][1]); g1.addColorStop(0, col[0]); g1.addColorStop(1, col[1]); c.fillStyle = c.strokeStyle = g1; c.lineWidth = .7;
          c.beginPath(); c.moveTo(lo[i][0], lo[i][1]); c.lineTo(lo[i + 1][0], lo[i + 1][1]); c.lineTo(hi[i + 1][0], hi[i + 1][1]); c.lineTo(hi[i][0], hi[i][1]); c.closePath(); c.fill(); c.stroke();
        }
      }
      c.save(); if (!on) c.globalAlpha = .92;
      c.save(); c.shadowColor = 'rgba(255,170,90,.8)'; c.shadowBlur = 40 * q; c.beginPath(); trail(ring(1, 0)); c.fillStyle = '#3a2c22'; c.fill(); c.restore();
      c.beginPath(); trail(ring(.5, 0)); c.fillStyle = '#6d5138'; c.fill();
      for (var k = 0; k < 4; k++) wall(ring(.54 + k * .1, k * H * .2), ring(.62 + k * .1, (k + 1) * H * .2), false, ['#4d3a2b', '#8f6b48']);
      wall(ring(.93, H * .5), ring(.93, H), false, ['#8a6543', '#c79a69']);
      c.beginPath(); trail(ring(1, H)); trail(ring(.92, H)); c.fillStyle = '#e0b98a'; c.fill('evenodd');
      wall(ring(1, 0), ring(1, H), true, ['#f4b268', '#a27347']);
      var lo = ring(1, 0); c.fillStyle = 'rgba(48,28,14,.8)';
      for (var i = 0; i < 120; i++) {
        if (lo[i][0] <= lo[i + 1][0]) continue; var x = (lo[i][0] + lo[i + 1][0]) / 2, w = Math.abs(lo[i][0] - lo[i + 1][0]) * .52, y = (lo[i][1] + lo[i + 1][1]) / 2;
        for (var f = 0; f < 3; f++) { var y0 = y - H * (.06 + f * .27), h = H * .17; c.beginPath(); c.moveTo(x - w / 2, y0); c.lineTo(x - w / 2, y0 - h * .6); c.quadraticCurveTo(x, y0 - h * 1.25, x + w / 2, y0 - h * .6); c.lineTo(x + w / 2, y0); c.fill(); }
      }
      c.restore();
    }

    /* Areas are counted, not estimated: one mask pixel is 2 m of ground. */
    function flat(c, p) { c.beginPath(); c.moveTo(p[0] * MQ, p[1] * MQ); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i] * MQ, p[i + 1] * MQ); c.closePath(); c.fill(); }
    function read() { var d = maskCtx.getImageData(0, 0, mask.width, mask.height).data, o = new Uint8Array(d.length / 4); for (var i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] > 127 ? 1 : 0; return o; }
    function paint(list) { maskCtx.clearRect(0, 0, mask.width, mask.height); maskCtx.fillStyle = '#000'; list.forEach(function (x) { flat(maskCtx, x); }); return read(); }
    /* What a run is worth on its own, what it adds to the ground already held,
       and how much of it was somebody else's. */
    function count(ps) {
      var held = paint([].concat.apply([], claims.map(function (c) { return c.ps; }))), mine = paint(ps), all = 0, add = 0, took = 0;
      for (var i = 0; i < mine.length; i++) if (mine[i]) { all++; if (!held[i]) add++; if (rivalMask[i]) took++; }
      var m = 1 / MQ / MQ; return { m2: all * m, add: add * m / 1e6, took: took * m / 1e6 };
    }

    /* ---------- where things are on screen ---------- */
    function size() {
      vw = stage.clientWidth; vh = stage.clientHeight; if (!vw) return; if (X) { kick(); return; } dpr = Math.min(coarse ? 1.75 : 2, devicePixelRatio || 1);
      cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); var small = vw <= 900;
      /* must agree with .g-piece in the stylesheet */
      var s = small ? vw * (vw < 600 ? .8475 : .74) / 918.11 : clamp(vw * .51, 569, 1056) / 918.11;
      first = { s: s, x: C[0] - vw * (small ? 0 : .215) / s, y: C[1] - vh * (small ? vw < 600 ? .09 : .12 : .10) / s / TILT };
      home = small ? { s: s * 1.12, x: C[0], y: C[1] - vh * (vw < 600 ? .085 : .05) / s / 1.12 / TILT } : { s: s * 1.1, x: C[0] - vw * .1 / s / 1.1, y: C[1] - vh * .005 / s / TILT };
      if (mode === 'idle' && !touched) cam = clampCam(home); else cam = clampCam(cam); kick();
    }
    function clampCam(c) { var s = clamp(c.s, home.s * .82, 1.35); return { s: s, x: clamp(c.x, D.w * .14, D.w * .84), y: clamp(c.y, D.h * .2, D.h * .8) }; }
    function fit(p) {
      if (X) return pose(p);
      var b = RR.box(p), small = vw <= 900, s = Math.min(vw * (small ? .84 : .5) / b.w, vh * (small ? .34 : .62) / (b.h * TILT), 1.25);
      return clampCam({ x: b.x + b.w / 2 - (small ? 0 : vw * .09 / s), y: b.y + b.h / 2 - (small ? vh * (vw < 600 ? .085 : .05) / s / TILT : 0), s: s });
    }
    function sx(x) { return (x - V.x) * V.s + vw / 2 + V.gx; }
    function sy(y, z) { return (y - V.y) * V.s * TILT + vh / 2 + V.gy - (z || 0) * V.s * LF; }
    function world(px, py) { if (X) { var o = X.map.unproject([px, py]); return D.loc(o.lng, o.lat); } return [(px - vw / 2) / V.s + V.x, (py - vh / 2) / V.s / TILT + V.y]; }

    /* ---------- frame ---------- */
    var kick = RR.loop(function (dt, now) {
      if (!lit) return false;
      p = reduced.matches ? (want < .5 ? 0 : 1) : Math.abs(want - p) < (X ? .0003 : .0006) ? want : p + (want - p) * (1 - Math.exp(-dt / (X ? .12 : .085)));
      if (X) return aloft(dt, now);
      var a = RR.step(sink, dt), b = RR.step(mx, dt), c = RR.step(my, dt); draw(now); ui();
      return p !== want || a || b || c || mode === 'run' || mode === 'flood' || rising || p < .62 && !reduced.matches;
    }), rising = false;
    function draw(now) {
      var e = easeIO(span(p, .12, .62)), small = vw <= 900, free = 1 - e;
      V.s = Math.exp(mix(Math.log(first.s), Math.log(cam.s), e)); V.x = mix(first.x, cam.x, e); V.y = mix(first.y, cam.y, e); V.gx = -mx.x * 3 * free; V.gy = -my.x * 3 * free;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#04060b'; g.fillRect(0, 0, vw, vh);
      var on = span(p, .62, .82), L = HIGH * (1 - easeIO(span(p, .1, .62))) * (1 - .6 * sink.x), set = span(p, .62, .66), i;
      if (on < 1) sheet(dark);
      if (on > 0) {   /* contact: the lights come on outwards from the piece */
        var r = mix(640, 2100, on * on);
        if (on < 1) { g.save(); ell(r); g.clip(); } sheet(lit);
        if (on < 1) { g.restore(); [[26, .05], [9, .16], [2, .8]].forEach(function (w) { ell(r); g.lineWidth = w[0]; g.strokeStyle = 'rgba(126,240,255,' + w[1] * (1 - on) + ')'; g.stroke(); }); }
      }
      var m = span(p, .74, .92);
      if (m > 0) {
        D.c.forEach(function (l, i) { trace(l, 0); g.globalAlpha = .34 * m; g.fillStyle = PAL[i % 12]; g.fill(); g.globalAlpha = .95 * m; g.strokeStyle = PAL[i % 12]; g.lineWidth = 1.8; g.lineJoin = 'round'; g.stroke(); g.globalAlpha = 1; });
        claims.forEach(function (c) { mine(c, 1, m); }); if (flood) mine(flood.c, flood.t, m, flood.at);
        var me = [].concat.apply([], claims.concat(flood ? [flood.c] : []).map(function (c) { return c.ps; }));
        pins.forEach(function (n) { if (!n.im.naturalWidth || me.some(function (l) { return RR.inside(n.x, n.y, l); })) return; var z = small ? 30 : 42; g.globalAlpha = m; g.drawImage(n.im, sx(n.x) - z / 2, sy(n.y) - z / 2, z, z); g.globalAlpha = 1; });
      }
      if (p < .84) {
        var hang = reduced.matches ? 0 : Math.sin((now - t0) / 6000 * 6.2832) * 3 * free * Math.min(1, (now - t0) / 1600), dip = set > 0 && set < 1 ? Math.sin(set * Math.PI) * 5 : 0;
        if (on > 0) { RR.boldi.polys.forEach(function (l) { trace(l, 0); g.lineJoin = 'round'; g.globalAlpha = 1 - m; g.strokeStyle = 'rgba(0,224,255,.3)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#00E0FF'; g.lineWidth = 3; g.stroke(); }); }
        g.globalAlpha = 1 - span(p, .62, .645); if (g.globalAlpha > 0) raise(slab, RR.boldi.polys, L, mx.x * 10 * free, my.x * 10 * free + hang * (1 - sink.x) + dip); g.globalAlpha = 1;
        if (p < .3 && !reduced.matches) lap(now, L, mx.x * 10 * free, my.x * 10 * free + hang * (1 - sink.x), 1 - span(p, .1, .3));
      }
      if (live && live.length > 3 && m > 0) route(live);
    }
    function sheet(b) { g.drawImage(b, sx(0), sy(0) - TOP * V.s, D.w * V.s, (D.h * TILT + TOP) * V.s); }
    function ell(r) { g.beginPath(); g.ellipse(sx(C[0]), sy(C[1]), r * V.s, r * V.s * TILT, 0, 0, 7); }
    function trace(l, z, x, y) { x = x || 0; y = y || 0; g.beginPath(); g.moveTo(sx(l[0]) + x, sy(l[1], z) + y); for (var i = 2; i < l.length; i += 2) g.lineTo(sx(l[i]) + x, sy(l[i + 1], z) + y); g.closePath(); }
    /* A solid piece at height L. What is still below the street is hidden by
       the street, so the picture is cut along the edge of the hole. */
    function raise(s, polys, L, x, y) {
      var k = V.s / s.k; g.save();
      if (L < s.depth + 6) {
        g.beginPath(); polys.forEach(function (l) {
          var up = RR.area(l) > 0; if (up) { for (var i = 0; i < l.length; i += 2) g[i ? 'lineTo' : 'moveTo'](sx(l[i]), sy(l[i + 1])); } else for (i = l.length - 2; i >= 0; i -= 2) g[i < l.length - 2 ? 'lineTo' : 'moveTo'](sx(l[i]), sy(l[i + 1])); g.closePath();
          for (i = 0; i < l.length; i += 2) { var j = (i + 2) % l.length, a = [sx(l[i]), sy(l[i + 1])], b = [sx(l[j]), sy(l[j + 1])], h = 330 * V.s; if (b[0] < a[0]) { var t = a; a = b; b = t; } g.moveTo(a[0] - .4, a[1] + .5); g.lineTo(a[0] - .4, a[1] - h); g.lineTo(b[0] + .4, b[1] - h); g.lineTo(b[0] + .4, b[1] + .5); g.closePath(); }
        }); g.clip('nonzero');
      }
      g.drawImage(s.cv, sx(0) - s.ox * k + x, sy(0, L) - s.oy * k + y, s.w * k, s.h * k); g.restore();
    }
    /* once in a while somebody runs the edge */
    var LAP = 2600, REST = 5200;
    function lap(now, L, x, y, al) {
      var u = ((now - t0) % (LAP + REST)) / LAP; if (u > 1.12 || now < t0) return; var l = slab.line, all = slab.len[slab.len.length - 1];
      g.save(); g.lineCap = 'round'; for (var i = 0; i < 16; i++) { var a = at(l, slab.len, all * (u - i * .007)), b = at(l, slab.len, all * (u - (i + 1) * .007)), f = Math.min(1, (1.12 - u) * 8) * al; if (!a || !b) continue; g.strokeStyle = 'rgba(255,255,255,' + (1 - i / 16) * f + ')'; g.lineWidth = 4.5 - i * .2; g.beginPath(); g.moveTo(sx(a[0]) + x, sy(a[1], L) + y); g.lineTo(sx(b[0]) + x, sy(b[1], L) + y); g.stroke(); if (!i) { g.fillStyle = 'rgba(190,247,255,' + .35 * f + ')'; g.beginPath(); g.arc(sx(a[0]) + x, sy(a[1], L) + y, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,' + f + ')'; g.beginPath(); g.arc(sx(a[0]) + x, sy(a[1], L) + y, 4.5, 0, 7); g.fill(); } } g.restore();
    }
    function lengths(l) { var o = [0]; for (var i = 2; i < l.length; i += 2) o.push(o[o.length - 1] + Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1])); return o; }
    function at(l, len, d) { if (d < 0 || d > len[len.length - 1]) return null; var k = 1; while (k < len.length - 1 && len[k] < d) k++; var f = (d - len[k - 1]) / (len[k] - len[k - 1] || 1); return [mix(l[k * 2 - 2], l[k * 2], f), mix(l[k * 2 - 1], l[k * 2 + 1], f), k]; }
    /* Held ground is cyan and flat. The newest stands up on its white edge. */
    function mine(c, t, al, from) {
      g.save(); g.globalAlpha = al;
      if (t < 1) { g.beginPath(); g.ellipse(sx(from[0]), sy(from[1]), t * c.r * V.s, t * c.r * V.s * TILT, 0, 0, 7); g.clip(); }
      if (c.s && c.up > 0) { raise(c.s, c.ps, 34 * c.up, 0, 0); c.ps.forEach(function (l) { trace(l, 34 * c.up); g.fillStyle = 'rgba(0,224,255,.13)'; g.fill(); }); }
      else c.ps.forEach(function (l) { trace(l, 0); g.save(); g.clip(); sheet(lit); g.restore(); trace(l, 0); g.fillStyle = 'rgba(0,224,255,.27)'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,224,255,.3)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#7ef0ff'; g.lineWidth = 2.4; g.stroke(); });
      g.restore();
    }
    function route(l) {
      g.save(); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(sx(l[0]), sy(l[1])); for (var i = 2; i < l.length; i += 2) g.lineTo(sx(l[i]), sy(l[i + 1]));
      g.strokeStyle = 'rgba(0,224,255,.16)'; g.lineWidth = 24; g.stroke(); g.strokeStyle = 'rgba(0,224,255,.42)'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(sx(l[0]), sy(l[1]), 7, 0, 7); g.fill(); g.strokeStyle = '#00E0FF'; g.lineWidth = 3; g.stroke();
      var x = sx(l[l.length - 2]), y = sy(l[l.length - 1]);
      if (head.naturalWidth) {
        g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x, y + 2, 11, 5, 0, 0, 7); g.fill();
        g.beginPath(); g.arc(x, y - 28, 24, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(x - 8, y - 8); g.lineTo(x, y + 2); g.lineTo(x + 8, y - 8); g.fill();
        g.beginPath(); g.arc(x, y - 28, 21.5, 0, 7); g.clip(); g.fillStyle = '#23262e'; g.fill(); g.drawImage(head, x - 22, y - 50, 44, 44);
      }
      g.restore();
    }

    /* ---------- words over it ---------- */
    var was = null;
    function ui() {
      var out = reduced.matches ? (p < .5 ? 0 : 1) : X ? span(p, .045, .14) : span(p, .12, .38), map = p > (reduced.matches ? .5 : X ? (was ? .97 : .985) : .84);
      hero.style.opacity = 1 - out; hero.style.transform = out ? 'translateY(' + (-46 * out).toFixed(1) + 'px)' : ''; hero.style.visibility = out === 1 ? 'hidden' : '';
      sec.classList.toggle('is-late', p > .46 || map); if (X) { sec.classList.toggle('is-l1', p > .3); sec.classList.toggle('is-l2', p > .72); sec.classList.toggle('is-away', out === 1 && !map); }
      if (map === was) return; was = map; root.classList.toggle('at-map', map); sec.classList.toggle('is-map', map); hero.inert = map; panel.inert = !map;
      if (map && !landed) { landed = true; if (!touched) { speak.mute = true; speak('demo', { d: num(RR.boldi.km, 1), a: num(RR.boldi.km2, 2) }); speak.mute = false; speak.last = null; } }
      if (!map) arm(false);
    }
    function scroll() { var r = sec.getBoundingClientRect(), h = X ? vh * X.LONG : r.height - vh; want = h > 40 ? clamp(-r.top / h, 0, 1) : 0; if (X) { X.at = want; if (!X.live) X.still(); } if (r.bottom > 0) kick(); }

    /* ---------- playing ---------- */
    function way(a, b, used) {
      if (a === b) return [];
      var dist = {}, prev = {}, open = [a]; dist[a] = 0;
      while (open.length) {
        var bi = 0; for (var i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i; var n = open.splice(bi, 1)[0]; if (n === b) break;
        D.adj[n].forEach(function (l) { var w = dist[n] + l[1] * (used && used[l[2]] ? 7 : 1) * (D.e[l[2]][2] ? 1 : 1.25); if (!(l[0] in dist) || w < dist[l[0]]) { if (open.indexOf(l[0]) < 0) open.push(l[0]); dist[l[0]] = w; prev[l[0]] = [n, l[2]]; } });
      }
      if (!(b in prev)) return null; var r = []; while (b !== a) { r.unshift([b, prev[b][1]]); b = prev[b][0]; } return r;
    }
    function len(es) { return es.reduce(function (s, i) { return s + D.e[i][3]; }, 0); }
    function nearest(w, max) { var b = null, m = max * max; for (var k in D.pos) { var dx = D.pos[k][0] - w[0], dy = D.pos[k][1] - w[1], d = dx * dx + dy * dy; if (d < m) { m = d; b = +k; } } return b; }
    function speak(key, vars) {
      var s = T(key, vars); if (say.textContent === s) return; say.textContent = s; if (speak.last === key) return; speak.last = key;   /* a new thought pops, a new number does not */
      if (!speak.mute) $('#play-live').textContent = s; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
    }
    var token = 0, turn = {}, asked = null;
    function tween(ms, step, done) {
      if (reduced.matches) { step(1); kick(); if (done) done(); return; }
      var from = performance.now(), my = token; (function f(now) { if (my !== token) return; var t = clamp((now - from) / ms, 0, 1); step(t); kick(); if (t < 1) requestAnimationFrame(f); else if (done) done(); })(from);
    }
    function moveCam(to, ms, done) {
      if (X) { steer(to, ms, done); return; } var a = { x: cam.x, y: cam.y, s: cam.s }; tween(ms, function (t) { var e = easeIO(t); cam = clampCam({ x: mix(a.x, to.x, e), y: mix(a.y, to.y, e), s: a.s * Math.pow(to.s / a.s, e) }); }, done); }
    function run(l, ms, done) { var L = lengths(l), all = L[L.length - 1]; tween(ms, function (t) { var a = at(l, L, all * easeIO(t)); live = l.slice(0, a[2] * 2).concat([a[0], a[1]]); }, function () { live = l; done(); }); }
    function close(start, es, who, key) {
      var l = RR.trace(D, start, es), ps = RR.loops(D, start, es), m = len(es), cx = D.pos[start], r = 0, i;
      if (m < RR.LEAST) { giveUp('short'); return; } if (!ps.length) { giveUp('idle'); return; }
      for (i = 0; i < l.length; i += 2) r = Math.max(r, Math.hypot(l[i] - cx[0], l[i + 1] - cx[1]));
      var n = count(ps), c = { ps: ps, r: r * 1.03, up: 0, s: X ? null : block(ps), key: key }; mode = 'flood'; flood = { c: c, t: 0, at: cx, l: l, m: m, m2: n.m2 }; live = l;
      show(m, n.m2, n.took); speak(who === 'boldi' ? 'plan' : n.took > .005 ? 'rival' : 'yours', { d: num(m / 1000, 1), a: num(n.m2 / 1e6, 2), t: num(n.took, 2) });
      claims.forEach(function (o) { if (o.up) sinkDown(o); });
      tween(1250, function (u) { flood.t = easeOut(u); }, land);
    }
    function sinkDown(o) { RR.tween(400, function (u) { o.up = 1 - u; if (u === 1) o.s = null; kick(); }); }
    function block(ps) { var s = RR.piece(D, ps, { k: Math.min(1.25, q), t: TILT, depth: 34, dpr: 1 }); s.depth = 34; return s; }
    /* the new outline leaves the map and takes its place in the bar */
    function fly(ps) {
      var to = $('.nav-lap'); if (!to || reduced.matches || !to.animate || X && !X.map) return; var t = to.getBoundingClientRect(), b = RR.box([].concat.apply([], ps)), r = stage.getBoundingClientRect(), k = X ? 0 : Math.max(b.w, b.h) * V.s / 92, x = X ? 0 : sx(b.x + b.w / 2) + r.left, y = X ? 0 : sy(b.y + b.h / 2, 34) + r.top;
      if (X) { var m = X.map.project(D.geo(b.x + b.w / 2, b.y + b.h / 2)), e = X.map.project(D.geo(b.x + b.w, b.y + b.h / 2)); k = Math.max(.6, Math.hypot(e.x - m.x, e.y - m.y) * 2 / 92); x = m.x + r.left; y = m.y + r.top; }
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'g-fly'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<use href="#rr-loop"/>'; document.body.appendChild(s); to.style.opacity = 0;
      s.animate([{ transform: 'translate(' + (x - 50 * k) + 'px,' + (y - 50 * k * TILT) + 'px) scale(' + k + ',' + k * TILT + ')', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translate(' + t.left + 'px,' + t.top + 'px) scale(' + t.width / 100 + ')', opacity: 1 }], { duration: 900, delay: 420, easing: 'cubic-bezier(.5,0,.12,1)', fill: 'both' }).onfinish = function () { s.remove(); to.style.opacity = ''; to.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }); };
    }
    function show(m, m2, t) { $('[data-v="km"]', res).textContent = num(m / 1000, 1) + ' km'; $('[data-v="a"]', res).textContent = num(m2 / 1e6, 2) + ' km²'; var e = $('[data-v="t"]', res); e.textContent = T('res-taken', { t: num(t, 2) }); e.hidden = t < .005; }
    /* A loop that is still filling when something else starts is finished at once. */
    function stop() { token++; if (mode === 'fly') landed3d(); down = false; if (flood) land(); live = null; path = []; edges = []; mode = 'idle'; }
    function land() {
      var f = flood; flood = null; live = null; mode = 'idle'; claims.push(f.c); if (claims.length > 6) claims.shift(); arm(false); sec.classList.add('has-claim');
      rising = true; RR.tween(X ? 1100 : 700, function (u) { f.c.up = easeOut(u); kick(); }, function () { rising = false; kick(); }); if (RR.set('you', f.l, f.c.ps, f.m, f.m2)) fly(f.c.ps);
    }
    function mineOnly() { if (claims[0] && claims[0].demo) claims.shift(); }
    function giveUp(key) { stop(); if (armed) arm(true); if (!claims.length) wipe(); speak(key); kick(); }
    function plan(km) {
      stop(); touched = true; var set = D.p[km]; if (!set) return; mineOnly(); var k = turn[km] == null ? (km === '3' ? 0 : -1) : turn[km], es, n = 0, key;   /* the first 3 km loop is the example itself */
      do { k = (k + 1) % set.length; es = set[k]; } while (count(RR.loops(D, D.s, es)).add < .02 && ++n < set.length);   /* a loop that wins nothing is not a plan */
      turn[km] = k; key = km + '-' + k; claims = claims.filter(function (c) { return c.key !== key; }); speak('planning', { d: num(+km, 0) }); var l = RR.trace(D, D.s, es); mode = 'run';
      moveCam(fit(l), 900, function () { run(l, 1500 + km * 420, function () { close(D.s, es, 'boldi', key); }); });
    }
    function wipe() { claims = [{ ps: RR.boldi.polys, r: 0, up: 0, demo: true }]; sec.classList.remove('has-claim'); }
    /* A mouse can always draw. A finger also scrolls, so it has to be told: while
       drawing is on, the map holds the page still. It lets go by itself. */
    function arm(on) { clearTimeout(idle); if (on) idle = setTimeout(function () { if (!down) arm(false); }, 9000); if (on === armed) return; armed = on; sec.classList.toggle('is-drawing', on); $('[data-pg="draw"]').setAttribute('aria-pressed', String(on)); }

    /* going back over one's own steps takes them back; going round something does not */
    function round(n, es) { return RR.loops(D, n, es).reduce(function (s, l) { return s + Math.abs(RR.area(l)); }, 0) > 12000; }
    /* drawing: the line keeps to the streets and always finds its way home */
    var down = false, finger = null, idle = 0;
    function spot(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function onPiece(e) { var s = spot(e), w = world(s[0], s[1] + HIGH * V.s * LF); return p < .1 && RR.boldi.polys.some(function (l) { return RR.inside(w[0], w[1], l); }); }
    cv.addEventListener('pointerdown', function (e) {
      if (!lit || !tall.matches || e.button > 0 || down || !e.isPrimary) return;
      if (X ? !was : p < .3) { if (!X && onPiece(e)) { pressed = true; sink.k = RR.LEAD[0]; sink.c = RR.LEAD[1]; sink.to = 1; sec.classList.add('is-down'); kick(); } return; }
      if (mode === 'fly') { stop(); moveCam(fit(lastRun()), 1100); return; }
      if (!was || X && !X.live || !armed && e.pointerType !== 'mouse') return; var s = spot(e), n = nearest(world(s[0], s[1]), 170); if (n == null) return;
      stop(); mineOnly(); touched = true; down = true; finger = e.pointerId; clearTimeout(idle); cv.setPointerCapture(e.pointerId); mode = 'draw'; path = [n]; edges = []; live = D.pos[n].concat(D.pos[n]); speak.last = null; speak('go'); kick(); e.preventDefault();
    });
    function release() { if (!pressed) return; pressed = false; sink.k = RR.THROW[0]; sink.c = RR.THROW[1]; setTimeout(function () { sink.to = 0; kick(); }, sink.x < .6 ? 130 : 0); sec.classList.remove('is-down'); }
    addEventListener('pointerup', release); addEventListener('pointercancel', release);
    if (!coarse) stage.addEventListener('pointermove', function (e) { if (X || !lit || p > .62 || reduced.matches) return; mx.to = e.clientX / vw - .5; my.to = e.clientY / vh - .5; var o = onPiece(e); if (o !== over) { over = o; sec.classList.toggle('is-over', o); } });
    cv.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== finger || !path.length) return; var s0 = spot(e), w = world(s0[0], s0[1]), n = nearest(w, 85); if (n == null) return; var last = path[path.length - 1]; if (n === last) return;
      var j = path.lastIndexOf(n);
      if (j > 0 && path.length - j < 9 && !round(n, edges.slice(j))) { path.length = j + 1; edges.length = j; }
      else {
        /* the shortest way on; if a wrong turn has made that a long detour, the
           line goes back to the last corner it can reasonably go on from */
        var r = null, k = path.length - 1, low = Math.max(0, k - 14);
        for (; k >= low && !r; k--) {
          var used = {}; edges.slice(0, k).forEach(function (i) { used[i] = 1; }); var a = D.pos[path[k]], b = D.pos[n], t = way(path[k], n, used); if (!t) continue;
          var l = t.reduce(function (s, x) { return s + D.e[x[1]][3]; }, 0); if (l <= Math.hypot(a[0] - b[0], a[1] - b[1]) * 3 + 140) r = t;
        }
        if (!r) return; path.length = k + 2; edges.length = k + 1;
        r.forEach(function (x) { path.push(x[0]); edges.push(x[1]); });
      }
      live = edges.length ? RR.trace(D, path[0], edges) : D.pos[n].concat(D.pos[n]); var m = len(edges);
      if (n === path[0] && m > RR.LEAST) { down = false; close(path[0], edges.slice(), 'me'); return; }
      var s = D.pos[path[0]], c = D.pos[n]; speak(m > 600 && Math.hypot(s[0] - c[0], s[1] - c[1]) < 260 ? 'nearly' : 'going', { d: num(m / 1000, 1) }); kick();
    });
    function up(e) {
      if (!down || e.pointerId !== finger) return; down = false; if (len(edges) < 160) { giveUp(edges.length ? 'short' : 'idle'); return; }
      var used = {}; edges.forEach(function (i) { used[i] = 1; }); var r = way(path[path.length - 1], path[0], used), es = edges.slice(), st = path[0]; if (!r) { giveUp('idle'); return; }
      var from = live.slice(), last = path[path.length - 1], more = r.map(function (x) { return x[1]; }), tail = RR.trace(D, last, more), n = tail.length / 2; es = es.concat(more); speak('home'); mode = 'run';
      tween(Math.min(1500, 350 + n * 22), function (t) { live = from.concat(tail.slice(0, Math.max(1, Math.round(n * easeIO(t))) * 2)); }, function () { close(st, es, 'me'); });
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('touchstart', function (e) { if (armed && was) e.preventDefault(); }, { passive: false });
    $$('[data-pg]', sec).forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (!lit) return; var k = b.dataset.pg; speak.mute = false; speak.last = null; asked = null;
        if (X && !X.live) { asked = b; return; }   /* the map is still coming: landing() does it then */
        if (k === 'draw') { stop(); touched = true; if (coarse || e.pointerType === 'touch') arm(!armed); moveCam(X ? pose() : home, X ? 1300 : 700); speak('idle'); }
        else if (k === 'fly') { if (mode === 'fly') { stop(); if (X) moveCam(fit(lastRun()), 1100); } else replay(); }
        else if (k === 'clear') { if (document.activeElement === b) $('[data-pg="draw"]', sec).focus({ preventScroll: true }); stop(); wipe(); RR.reset(); show(RR.boldi.m, RR.boldi.m2, count(RR.boldi.polys).took); touched = true; if (!X) moveCam(home, 700); speak('idle'); }
        else { arm(false); plan(k); }
      });
    });

    /* ---------- live ----------
       The camera is the flight's, until the visitor starts playing: then it
       moves to where the loop can be seen whole. Scrolling back up hands it to
       the flight again. */
    var own = RR.spring(0, RR.TRAIL), seat = null, sent = {}, runner = null, spin = 0, still0 = 0;
    function mixCam(a, b, t) {
      if (t <= 0) return a; var P = function (k) { return mix((a.padding || {})[k] || 0, (b.padding || {})[k] || 0, t); };
      return { center: [mix(a.center[0], b.center[0], t), mix(a.center[1], b.center[1], t)], zoom: mix(a.zoom, b.zoom, t), bearing: mix(a.bearing, b.bearing, t), pitch: mix(a.pitch, b.pitch, t), padding: { left: P('left'), right: P('right'), top: P('top'), bottom: P('bottom') } };
    }
    function pose(l) {   /* where a line, or all the known streets, can be seen between the words */
      if (!X.map) return seat || X.view(1);   /* the map has just been lost */
      var b = l ? RR.box(l) : { x: D.w * .33, y: D.h * .3, w: D.w * .36, h: D.h * .36 }, small = vw <= 900, s = new mapboxgl.LngLatBounds();
      for (var i = 0; l && i < l.length; i += 2) s.extend(D.geo(l[i], l[i + 1]));
      if (!l) [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (q) { s.extend(D.geo(b.x + b.w * q[0], b.y + b.h * q[1])); });
      var pad = small ? { top: vh * .32, bottom: vh * .33, left: 16, right: 16 } : { top: vh * .16, bottom: vh * .16, left: vw * .2, right: vw * .27 };
      var c = X.map.cameraForBounds(s, { bearing: -35, pitch: 48, padding: pad, maxZoom: 16.4 }) || X.view(1), at = mapboxgl.LngLat.convert(c.center);
      return { center: [at.lng, at.lat], zoom: Math.max(13.6, c.zoom), bearing: -35, pitch: 48, padding: pad };
    }
    function steer(to, ms, done) {
      var a = mixCam(X.view(p), seat || X.view(p), seat ? own.x : 0); seat = a; own.x = own.to = 1; own.v = 0;
      tween(ms * 1.3, function (t) { seat = mixCam(a, to, easeIO(t)); }, done);
    }
    function aloft(dt, now) {
      if (mode === 'fly' && (p < .95 || !X.live)) stop();
      if (seat) { own.to = p > .97 ? 1 : 0; if (own.to === 0 && own.x === 0) seat = null; } var moving = RR.step(own, dt), c;
      /* at rest at the top the globe turns, for a minute */
      if (X.live && p < .02 && now - still0 < 60000) spin += dt * 2.4; var turning = X.live && p < .02 && now - still0 < 60000;
      if (X.live) { c = X.view(p); c.center[0] -= ((spin + 180) % 360 - 180) * (1 - easeIO(span(p, 0, .09))); X.look(seat ? mixCam(c, seat, own.x) : c); if (lit) sync(now); }
      ui(); return p !== want || moving || turning || mode === 'fly' || mode === 'run' || mode === 'flood' || rising;
    }
    /* 3D Replay, as in the app: a camera behind the runner, over the route just
       run. The line it follows is the route with its corners taken off, and the
       heading is averaged over the next stretch, so street corners do not jerk. */
    var veil = 0;
    function follow(l) {
      var L = lengths(l), all = L[L.length - 1], n = 260, q = [], o = [], i, k;
      function spot(d) { var a = at(l, L, clamp(d, 0, all)); return [a[0], a[1]]; }
      for (i = 0; i <= n; i++) { var x = 0, y = 0; for (k = -6; k <= 6; k++) { var s = spot(all * i / n + k * 13); x += s[0]; y += s[1]; } q.push([x / 13, y / 13]); }
      var last = null; for (i = 0; i <= n; i++) {
        var a = D.geo(q[Math.max(0, i - 3)][0], q[Math.max(0, i - 3)][1]), b = D.geo(q[Math.min(n, i + 7)][0], q[Math.min(n, i + 7)][1]), h = Math.atan2((b[0] - a[0]) * .7443, b[1] - a[1]) * 57.2958;
        if (last != null) h = last + ((h - last + 540) % 360 - 180); last = h; o.push(h);
      }
      var w = o.map(function (_, i) { var s = 0, c = 0; for (var k = -14; k <= 14; k++) { var j = clamp(i + k, 0, n), g = 15 - Math.abs(k); s += o[j] * g; c += g; } return s / c; });
      return { l: l, L: L, all: all, cam: function (u) { var f = clamp(u, 0, 1) * n, i = Math.min(n - 1, f | 0), t = f - i, c = D.geo(mix(q[i][0], q[i + 1][0], t), mix(q[i][1], q[i + 1][1], t)); return { center: c, zoom: vw <= 900 ? 16.5 : 16.9, bearing: mix(w[i], w[i + 1], t), pitch: 64, padding: { left: 0, right: 0, top: vh * .22, bottom: 0 } }; } };
    }
    function replay() {
      var l = lastRun(); stop(); if (!X || !X.live || !l) return;
      var r = follow(l), a = mixCam(X.view(p), seat || X.view(p), seat ? own.x : 0), b = r.cam(0), way = a.bearing + ((b.bearing - a.bearing + 540) % 360 - 180), turnBy = way - b.bearing, ms = clamp(r.all * 4.4, 9000, 20000);
      mode = 'fly'; sec.classList.add('is-flying'); $('[data-pg="fly"]', sec).setAttribute('aria-pressed', 'true'); $('[data-pg="fly"]', sec).setAttribute('aria-label', $('[data-pg="fly"] .g-on', sec).textContent.trim());
      function cam3(u) { var c = r.cam(u); c.bearing += turnBy; return c; }
      feed('way', 'way' + r.all, function () { var o = ringGeo(l); o.pop(); return [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: o } }]; });
      seat = a; own.x = own.to = 1; own.v = 0; live = l.slice(0, 2).concat(l.slice(0, 2));
      tween(1700, function (t) { veil = t; seat = mixCam(a, cam3(0), easeIO(t)); }, function () {
        tween(ms, function (t) {
          var e = glideTo(t);
          var q = at(r.l, r.L, r.all * e); if (q) live = r.l.slice(0, q[2] * 2).concat([q[0], q[1]]); seat = cam3(e);
        }, function () {
          live = l; var z = seat, end = fit(l); end.bearing = z.bearing + ((end.bearing - z.bearing + 540) % 360 - 180);
          tween(2200, function (t) { var e = easeIO(t); seat = mixCam(z, end, e); veil = 1 - clamp((t - .35) / .65, 0, 1); }, function () { stop(); });
        });
      });
    }
    /* even pace, with a short start and a short stop */
    function glideTo(t) { var a = .08, n = 1 / (1 - a); return t < a ? t * t / (2 * a) * n : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a) * n : (t - a / 2) * n; }
    function lastRun() { return (RR.run.who === 'you' && RR.run.pts && RR.run.pts.length > 7 ? RR.run : RR.boldi).pts; }
    function landed3d() { veil = 0; sec.classList.remove('is-flying'); var b = $('[data-pg="fly"]', sec); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', $('.g-off', b).textContent.trim()); if (X && X.live) feed('way', '', function () { return []; }); if (seat) seat.bearing = (seat.bearing + 540) % 360 - 180; }
    function ringGeo(l) { var o = []; for (var i = 0; i < l.length; i += 2) o.push(D.geo(l[i], l[i + 1])); o.push(o[0]); return o; }
    function feed(id, key, make) { if (sent[id] === key) return; var s = X.map.getSource(id); if (!s) return; sent[id] = key; s.setData({ type: 'FeatureCollection', features: make() }); }
    function dye(l, k, v) { var id = l + k; v = Math.round(v * 1000) / 1000; if (sent[id] === v) return; sent[id] = v; if (X.map.getLayer(l)) X.map.setPaintProperty(l, k, v); }
    function area2(ps, extra) { return ps.map(function (l) { return { type: 'Feature', properties: extra || {}, geometry: { type: 'Polygon', coordinates: [ringGeo(l)] } }; }); }
    var tag = 0;
    function sync(now) {
      var all = claims.concat(flood ? [flood.c] : []), top = flood ? flood.c : claims[claims.length - 1], m = span(p, .8, .985), demo = !!(claims[0] && claims[0].demo) && !flood, up = (flood ? flood.t : 1) * (1 - veil), i;
      all.forEach(function (c) { c.id = c.id || ++tag; }); var key = all.map(function (c) { return c.id; }).join();
      feed('me', key, function () { return [].concat.apply([], all.map(function (c) { return area2(c.ps); })); });
      feed('wall', top ? top.id : 0, function () { return top ? area2(top.ps) : []; });
      dye('me-dark', 'fill-opacity', (demo ? 0 : .5) * m * up); dye('me-fill', 'fill-opacity', (demo ? .22 : .28) * m * up); dye('me-glow', 'line-opacity', .55 * m * up); dye('me-line', 'line-opacity', m * up);
      dye('me-wall', 'fill-extrusion-height', top ? 34 * (1 - veil) * (top.demo ? m : Math.max(top.up || 0, 0)) : 0);
      /* a ring runs out from where the loop was closed */
      if (flood) { var r = flood.c.r * flood.t, n = Math.round(flood.t * 200); feed('pulse', flood.c.id + '-' + n, function () { var o = []; for (i = 0; i < 48; i++) o.push(flood.at[0] + Math.cos(i / 48 * 6.2832) * r, flood.at[1] + Math.sin(i / 48 * 6.2832) * r); return [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ringGeo(o) } }]; }); }
      dye('pulse', 'line-opacity', flood ? 1 - flood.t : 0);
      var l = live && live.length > 3 ? live : null, end = l && [l[l.length - 2], l[l.length - 1]];
      feed('run', l ? l.length + ':' + end[0].toFixed(1) + ':' + end[1].toFixed(1) : '', function () { var o = l ? ringGeo(l) : []; o.pop(); return l ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: o } }] : []; });
      if (l && !runner) { var e = document.createElement('div'); e.className = 'g-runner'; e.appendChild(head); runner = new mapboxgl.Marker({ element: e, anchor: 'bottom' }).setLngLat(D.geo(end[0], end[1])).addTo(X.map); }
      if (runner) { if (l) runner.setLngLat(D.geo(end[0], end[1])); else { runner.remove(); runner = null; } }
      /* faces stand only on ground that is still theirs */
      if (sent.faces !== key + demo && X.map.getLayer('terr-pins')) { sent.faces = key + demo; var gone = []; if (!demo) X.terr.forEach(function (f) { var q = D.loc(f.properties.cx, f.properties.cy); if (f.properties.pin && all.some(function (c) { return c.ps.some(function (l) { return RR.inside(q[0], q[1], l); }); })) gone.push(f.properties.owner); }); X.map.setFilter('terr-pins', ['!', ['in', ['get', 'owner'], ['literal', gone]]]); }
    }
    function landing() {   /* the map is up (again) */
      sent = {}; runner = null; still0 = performance.now(); if (!lit) { kick(); return; }
      if (X.terr && X.terr.length) { rivalMask = paint(X.terr.map(function (f) { var o = []; f.geometry.coordinates[0].forEach(function (c) { var q = D.loc(c[0], c[1]); o.push(q[0], q[1]); }); return o; })); if (mode === 'idle') tell(); }
      kick(); if (asked) { var b = asked; asked = null; if (was) b.click(); }
    }
    /* No live map after all: the page's own city takes over. */
    function drawn() { X = null; lit = null; seat = null; runner = null; stop(); claims = []; was = null; ['is-l1', 'is-l2', 'is-away', 'is-ready'].forEach(function (c) { sec.classList.remove(c); }); if (tall.matches) begin(); }

    /* for RR.hold: how far through the pinned part, 0 to 1 */
    function travel(r) { var h = stage.clientHeight; return !tall.matches || !root.classList.contains('has-ground') ? 0 : root.classList.contains('has-flight') && X ? h * X.LONG : r.height - h; }
    RR.spot.ground = { get: function (r) { var h = travel(r); return h > 40 ? clamp(-r.top / h, 0, 1) : 0; }, set: function (v, r) { return r.top + v * Math.max(0, travel(r)); } };

    /* ---------- start ---------- */
    var heard = false;
    function listen() {
      if (heard) return; heard = true;
      addEventListener('resize', function () { if (tall.matches) { size(); scroll(); } }); addEventListener('scroll', function () { if (tall.matches) scroll(); }, { passive: true });
      RR.seen(sec, function () { if (tall.matches) kick.sleep(false); }, function () { kick.sleep(true); }, .001);
    }
    function ready() {
      mask = document.createElement('canvas'); mask.width = Math.ceil(D.w * MQ); mask.height = Math.ceil(D.h * MQ); maskCtx = mask.getContext('2d', { willReadFrequently: true }); rivalMask = paint(D.c);
      wipe(); if (RR.run.who === 'you' && RR.run.polys) { claims = [{ ps: RR.run.polys, r: 0, up: 1, s: X ? null : block(RR.run.polys) }]; touched = true; say.textContent = T('idle'); sec.classList.add('has-claim'); }
      tell();
    }
    function tell() { var r = RR.run.who === 'you' && RR.run.polys ? RR.run : RR.boldi; show(r.m, r.m2, count(r.polys, true).took); }
    function off() { sec.classList.add('is-off'); root.classList.remove('has-ground'); hero.inert = false; }
    /* Lower than 560 px the section is one plain screen with the picture (see the
       stylesheet). The map starts, rests and comes back with the window. */
    function still() { kick.sleep(true); sec.classList.remove('is-ready', 'is-drawn', 'is-map', 'is-late'); root.classList.remove('at-map'); hero.style.opacity = hero.style.transform = hero.style.visibility = ''; hero.inert = panel.inert = false; was = null; }
    function awake() { if (X) { size(); scroll(); p = want; kick.sleep(false); if (X.map) X.map.resize(); return; } if (!lit) { if (!began) begin(); return; } size(); scroll(); p = want; kick.sleep(false); sec.classList.add('is-ready', 'is-drawn'); }
    tall.addEventListener('change', function () { if (sec.classList.contains('is-off')) return; if (tall.matches) awake(); else still(); });
    if (X) {   /* the two lines of the heading arrive one after the other */
      X.onlive = landing; X.ondead = drawn; var h2 = $('.g-h2', sec), line = h2.innerHTML.split(/<br\s*\/?>/i); if (line.length === 2) h2.innerHTML = '<span>' + line.join(' </span><span>') + '</span>';
    }
    if (tall.matches) begin();
    function begin() { began = true; panel.inert = true;
    if (X) {
      RR.city().then(function (d) { D = d; ready(); head.src = box.dataset.head; lit = true; if (X.live) landing(); }).catch(function (e) { console.warn('ground', e); });
      size(); listen(); scroll(); p = want; requestAnimationFrame(function () { sec.classList.add('is-ready'); }); return;
    }
    RR.city().then(function (d) {
      D = d; q = coarse ? 1.3 : 1.9; var b = RR.box(RR.boldi.polys[0]); C = [b.x + b.w / 2, b.y + b.h / 2];
      slab = { cv: pic, w: 918.11, h: 704.36, ox: 34 - b.x, oy: 34 + TOP - b.y * TILT, k: 1, depth: 46, line: RR.boldi.polys[0].concat(RR.boldi.polys[0].slice(0, 2)) }; slab.len = lengths(slab.line);
      ready();
      head.src = box.dataset.head; head.onload = kick;
      D.c.forEach(function (c, i) { var im = new Image(); im.src = box.dataset.pins + 'pin-rival' + (i + 1) + '.png'; im.onload = kick; var x = 0, y = 0, n = c.length / 2; for (var k = 0; k < c.length; k += 2) { x += c[k]; y += c[k + 1]; } pins.push({ im: im, x: x / n, y: y / n }); });
      return pic.decode ? pic.decode().catch(function () {}) : 0;
    }).then(function () {
      /* two bakes, each in its own quiet moment */
      return new Promise(function (ok) { dark = bake(false); setTimeout(function () { lit = bake(true); ok(); }, 30); });
    }).then(function () {
      if (!pic.naturalWidth) { slab.cv = RR.piece(D, RR.boldi.polys, { k: 1, t: TILT, depth: 46, dpr: 1 }).cv; }
      size(); t0 = performance.now() + 700; scroll(); p = want; kick(); requestAnimationFrame(function () { sec.classList.add('is-ready'); setTimeout(function () { sec.classList.add('is-drawn'); }, 560); });
      listen();
      if (!tall.matches) still();
    }).catch(function (e) { console.warn('ground', e); off(); }); }
  })();

  /* =====================================================================
     LIVE ACTIVITY: one run shown on two phones, and it can be paused
     ===================================================================== */
  (function () {
    var st = $('#live-stage'); if (!st) return;
    var isl = $('#isl'), open = $('.isl-open', st), t = 1002, tick = 0, shown = false, touched = false;
    function two(n) { return (n < 10 ? '0' : '') + n; }
    function put(k, v) { $$('[data-run="' + k + '"]', st).forEach(function (e) { if (e.textContent !== v) e.textContent = v; }); }
    function paint() {
      var km = t / 316;   /* 5'16" a kilometre */
      put('t', Math.floor(t / 60) + ':' + two(t % 60)); put('km', num(km, 2)); put('km1', num(km, 1)); put('kcal', String(Math.round(km * 73)));
    }
    function clock() {
      var d = new Date(); $$('[data-clock]', st).forEach(function (e) { e.textContent = d.getHours() + ':' + two(d.getMinutes()); });
      $('[data-date]', st).textContent = d.toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' });
    }
    function expand(on) { isl.classList.toggle('is-open', on); open.setAttribute('aria-expanded', String(on)); }
    st.addEventListener('click', function (e) {
      var b = e.target.closest('[data-la]'); touched = true;
      if (!b) { if (!isl.contains(e.target)) expand(false); return; }
      if (b.dataset.la === 'open') { expand(true); $('[data-la="toggle"]', isl).focus({ preventScroll: true }); }
      if (b.dataset.la === 'toggle') st.classList.toggle('is-paused');
      if (b.dataset.la === 'boldi') { var on = b.getAttribute('aria-pressed') !== 'true'; $$('[data-la="boldi"]', st).forEach(function (x) { x.setAttribute('aria-pressed', String(on)); }); }
    });
    st.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isl.classList.contains('is-open')) { expand(false); open.focus({ preventScroll: true }); } });
    if (!coarse && !reduced.matches) {
      st.addEventListener('pointermove', function (e) {
        var r = st.getBoundingClientRect(); var k = (e.clientX - r.left) / r.width - .5; st.style.setProperty('--ry', k * 11 + 'deg'); st.style.setProperty('--g', (k * 26).toFixed(1)); st.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 5 + 'deg');
      });
      st.addEventListener('pointerleave', function () { st.style.setProperty('--ry', '0deg'); st.style.setProperty('--rx', '0deg'); });
    }
    clock(); paint();
    RR.seen($('.live'), function () { document.documentElement.classList.add('at-live'); }, function () { document.documentElement.classList.remove('at-live'); }, .12);
    RR.seen(st, function () {
      clearInterval(tick); clock(); tick = setInterval(function () { if (!st.classList.contains('is-paused')) { t++; paint(); } }, 1000);
      if (!shown && !reduced.matches) { shown = true; setTimeout(function () { if (!touched) expand(true); }, 1100); setTimeout(function () { if (!touched) expand(false); }, 5200); }
    }, function () { clearInterval(tick); }, .35);
  })();

  /* Pictures, clips and the drawn map have no context menu and cannot be
     dragged out. Text and links keep theirs. */
  ['contextmenu', 'dragstart'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var el = e.target.closest ? e.target : e.target.parentElement;
      if (el && el.closest('main, .nav, footer') && el.closest('img, video, canvas, svg, .ph, .s1-ph')) e.preventDefault();
    });
  });

  /* The language offer has been read or it has not: after 12 s it stops
     covering the page. Not remembered as an answer, so it may return. */
  (function () {
    var hint = $('#lang-hint'); if (!hint || !window.MutationObserver) return;
    var mo = new MutationObserver(function () {
      if (!hint.classList.contains('is-in')) return; mo.disconnect();
      setTimeout(function hide() { if (hint.matches(':hover, :focus-within')) { setTimeout(hide, 3000); return; } hint.classList.remove('is-in'); setTimeout(function () { hint.classList.remove('is-shown'); }, 300); }, 12000);
    });
    mo.observe(hint, { attributes: true, attributeFilter: ['class'] });
  })();
})();
