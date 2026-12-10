/* ==========================================================================
   web/fig.js — Figure 1 on the cover page, drawn from the scroll position.

   A sensor network from Module 8, in three steps. Twelve sensors on a
   battery each send one packet per round to a base station (the sink).
   Energy model of the course: sending one packet over distance d costs
   E_elec + eps * d^2 = 5 + 10 d^2, receiving one costs 5; a link exists
   when d <= 5. Every battery holds E0 = 640,000.
     1. the network: the sensors appear and the shortest-path tree grows
        towards the base station (each packet takes its least-energy route);
     2. shortest-path routing: rounds run from 0 to 1,000. The sensor next
        to the sink at (7.9, 2.0) relays the packets of nine other sensors,
        spends 640 per round and is empty at round 1,000;
     3. the max-lifetime linear program: the flows split over several
        routes and the rounds run to T* = 640,000 / max drain = 2,189.96,
        shown as 2,190. Seven of the twelve sensors are empty together;
        the lifetime is 2.19 times the shortest-path one.
   The LP flows are the optimum of two stages: the longest lifetime, then
   the least total energy at that lifetime, so no flow runs in a cycle.
   The data block below (between the DATA and END markers) is read and
   re-solved by verify/verify_cover.py, which checks every number above.

   The drawing is a pure function of how far the reader has scrolled through
   #track, so it never runs on its own and needs no reduced-motion branch.
   index.html styles the canvas with CSS custom properties (--cyan, --green,
   --amber, --coral, --red, --fig-axis, --fig-text, --fig-grid) and data
   attributes (data-pad="L,R,T,B", data-glow), and receives the state
   through window.onFig(state) to update the caption and the label.
   ========================================================================== */
(function () {
  var cv = document.getElementById('plot'), ctx = cv.getContext('2d');
  var track = document.getElementById('track'), fig = document.getElementById('fig');
  var W = 0, H = 0, dpr = 1, C = {};
  var pad = (cv.dataset.pad || '40,16,24,40').split(',').map(Number);
  var L = pad[0], R = pad[1], T = pad[2], B = pad[3];
  var GLOW = cv.hasAttribute('data-glow');

  /* the instance: field coordinates, model, shortest-path next hops, LP flows (packets per round) */
  var D = /*DATA*/{"model":{"Eelec":5,"eps":10,"alpha":2,"Erx":5,"range":5.0,"E0":640000},"sink":[9.6,3.6],"sensors":[[7.6,5.4],[7.9,2.0],[6.0,3.6],[5.6,6.2],[5.4,1.2],[3.9,4.6],[3.7,2.4],[2.2,6.0],[1.8,3.6],[2.0,1.0],[0.6,5.2],[0.5,2.2]],"sp":[12,12,1,0,1,2,4,5,6,6,7,9],"lp":[[0,12,3.607316513],[1,12,4.608416754],[2,12,2.129246996],[3,0,0.6683544734],[3,12,1.092372426],[4,1,2.027337602],[4,12,0.5626473109],[5,0,1.938962039],[6,1,1.581079152],[7,3,0.7607268991],[7,5,0.9389620396],[8,2,1.129246996],[8,6,0.1710640653],[9,4,1.589984913],[9,6,0.4100150871],[10,7,0.6996889387],[10,8,0.3003110613],[11,9,1.0]]}/*END*/;
  var M = D.model, N = D.sensors.length, SINK = N;
  var P = D.sensors.concat([D.sink]);                    // node coordinates, the sink last
  var X0 = -0.5, X1 = 10.6, Y0 = 0.15, Y1 = 6.85;       // the plotted window

  function dist(i, j) { var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1]; return Math.sqrt(dx * dx + dy * dy); }
  function etx(i, j) { return M.Eelec + M.eps * Math.pow(dist(i, j), M.alpha); }   // send one packet
  function erx(j) { return j === SINK ? 0 : M.Erx; }                                // receive one

  /* shortest path: the packets each link forwards per round, and each sensor's drain per round */
  var SP = [], spDrain = new Array(N).fill(0), spFlow = {};
  for (var s = 0; s < N; s++) for (var v = s; v !== SINK; v = D.sp[v]) {
    var key = v + '>' + D.sp[v]; spFlow[key] = (spFlow[key] || 0) + 1;
  }
  Object.keys(spFlow).forEach(function (k) {
    var ij = k.split('>').map(Number), f = spFlow[k];
    SP.push([ij[0], ij[1], f]);
    spDrain[ij[0]] += etx(ij[0], ij[1]) * f; if (ij[1] !== SINK) spDrain[ij[1]] += erx(ij[1]) * f;
  });
  /* the LP: the same from the stored flows */
  var LP = D.lp, lpDrain = new Array(N).fill(0);
  LP.forEach(function (a) { lpDrain[a[0]] += etx(a[0], a[1]) * a[2]; if (a[1] !== SINK) lpDrain[a[1]] += erx(a[1]) * a[2]; });
  var T_SP = M.E0 / Math.max.apply(null, spDrain);       // 1,000 rounds
  var T_LP = M.E0 / Math.max.apply(null, lpDrain);       // 2,189.96 rounds
  /* the order the sensors appear in: nearest the sink first */
  var ORDER = P.slice(0, N).map(function (p, i) { return i; }).sort(function (a, b) { return dist(a, SINK) - dist(b, SINK); });

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { return v * v * (3 - 2 * v); }
  function css(n) { return getComputedStyle(cv).getPropertyValue(n).trim(); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  var S = 1, OX = 0, OY = 0;                             // one scale for both axes, so distances stay true
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    S = Math.min((W - L - R) / (X1 - X0), (H - T - B) / (Y1 - Y0));
    OX = L + ((W - L - R) - S * (X1 - X0)) / 2; OY = T + ((H - T - B) - S * (Y1 - Y0)) / 2;
    C = { cyan: css('--cyan'), green: css('--green'), amber: css('--amber'), coral: css('--coral'), red: css('--red'),
          axis: css('--fig-axis'), text: css('--fig-text'), grid: css('--fig-grid'), ink: css('--ink') || '#E6E2D9', bg: css('--bg') || '#070C13' };
  }
  function progress() {
    var r = track.getBoundingClientRect();
    var st = parseFloat(getComputedStyle(fig).top) || 0;
    var span = r.height - fig.offsetHeight;
    return span > 0 ? clamp((st - r.top) / span) : 0;
  }
  /* field coordinates to canvas pixels */
  function px(x) { return OX + (x - X0) * S; }
  function py(y) { return OY + (Y1 - y) * S; }

  function text(txt, x, y, align, color, alpha, font) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.font = font || 'italic 15px "Iowan Old Style", Palatino, Georgia, serif'; ctx.fillText(txt, x, y); ctx.restore();
  }

  /* the faint grid of the field, as on a survey sheet */
  function ground() {
    ctx.save(); ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (var g = 0; g <= 10; g++) { var x = Math.round(px(g)) + .5; ctx.moveTo(x, py(Y0)); ctx.lineTo(x, py(Y1)); }
    for (var h = 1; h <= 6; h++) { var y = Math.round(py(h)) + .5; ctx.moveTo(px(X0), y); ctx.lineTo(px(X1), y); }
    ctx.stroke(); ctx.restore();
  }

  /* one link, grown to fraction f, width by its flow */
  function link(i, j, flow, f, alpha) {
    if (f <= 0) return;
    var a = P[i], b = P[j];
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C.cyan; ctx.lineCap = 'round';
    ctx.lineWidth = 0.9 + 0.55 * flow;
    ctx.beginPath(); ctx.moveTo(px(a[0]), py(a[1]));
    ctx.lineTo(px(a[0] + (b[0] - a[0]) * f), py(a[1] + (b[1] - a[1]) * f)); ctx.stroke(); ctx.restore();
  }
  /* packets on a link: one dot per packet a round, at most five, moving with the scroll phase */
  function packets(i, j, flow, phase, alpha) {
    var n = Math.max(1, Math.min(5, Math.round(flow))), len = dist(i, j), a = P[i], b = P[j];
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = C.amber;
    if (GLOW) { ctx.shadowColor = C.amber; ctx.shadowBlur = 8; }
    for (var k = 0; k < n; k++) {
      var u = (phase / len + k / n) % 1;
      ctx.beginPath(); ctx.arc(px(a[0] + (b[0] - a[0]) * u), py(a[1] + (b[1] - a[1]) * u), 2.5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  /* a sensor: a ring with its battery bar and charge under it */
  function sensor(i, level, alpha) {
    if (alpha <= 0) return;
    var x = px(P[i][0]), y = py(P[i][1]);
    var dead = level < 1e-6, col = dead ? C.red : level > .5 ? C.green : level > .2 ? C.amber : C.red;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = C.bg; ctx.strokeStyle = dead ? C.red : C.cyan; ctx.lineWidth = 1.8;
    if (GLOW && !dead) { ctx.shadowColor = C.cyan; ctx.shadowBlur = 10; }
    ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    if (dead) {                                             // an empty sensor is crossed out
      ctx.beginPath(); ctx.moveTo(x - 3.2, y - 3.2); ctx.lineTo(x + 3.2, y + 3.2); ctx.moveTo(x + 3.2, y - 3.2); ctx.lineTo(x - 3.2, y + 3.2); ctx.stroke();
    }
    var bw = 22, bh = 6, bx = x - bw / 2, by = y + 12;  // the battery
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.strokeRect(bx + .5, by + .5, bw, bh);
    ctx.fillStyle = C.axis; ctx.fillRect(bx + bw + 1, by + 2, 1.6, bh - 3);
    ctx.fillStyle = col; ctx.fillRect(bx + 1.5, by + 1.5, (bw - 2) * Math.max(0, level), bh - 2);
    ctx.fillStyle = dead ? C.red : C.text; ctx.font = '11px Inter, -apple-system, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(Math.max(0, Math.round(level * 100)) + '%', x, by + bh + 12);
    ctx.restore();
  }
  /* the base station: a mast with radio arcs */
  function base(alpha) {
    var x = px(P[SINK][0]), y = py(P[SINK][1]);
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C.coral; ctx.fillStyle = C.coral; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    if (GLOW) { ctx.shadowColor = C.coral; ctx.shadowBlur = 10; }
    ctx.beginPath(); ctx.moveTo(x - 9, y + 14); ctx.lineTo(x, y - 12); ctx.lineTo(x + 9, y + 14);
    ctx.moveTo(x - 5.5, y + 4); ctx.lineTo(x + 5.5, y + 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 12, 3, 0, 7); ctx.fill();
    for (var k = 1; k <= 2; k++) {                       // the radio arcs either side of the tip
      ctx.beginPath(); ctx.arc(x, y - 12, 5 + 5 * k, -Math.PI * .32, Math.PI * .32); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 12, 5 + 5 * k, Math.PI * .68, Math.PI * 1.32); ctx.stroke();
    }
    ctx.restore();
    /* the name sits on a patch of ground, so the links that arrive under it do not cross it */
    ctx.save(); ctx.font = 'italic 15px "Iowan Old Style", Palatino, Georgia, serif';
    var tw = ctx.measureText('base station').width; ctx.globalAlpha = .85 * alpha; ctx.fillStyle = C.bg;
    ctx.fillRect(x - tw / 2 - 4, y + 20, tw + 8, 18); ctx.restore();
    text('base station', x, y + 33, 'center', C.text, alpha);
  }

  function render() {
    if (!W) size();
    var p = progress();
    var sa = .3 + .7 * clamp(p / .34),          // the first sensors are drawn when the page opens
        sb = clamp((p - .36) / .28), sc = clamp((p - .68) / .3);
    var s = p < .35 ? 0 : p < .67 ? 1 : 2;
    var phase = p * 60;                          // the packets move as the reader scrolls
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ground();

    var shown = 0, t = 0, drain = spDrain, Tl = T_SP;
    if (s === 0) {
      /* step 1: sensors appear nearest the sink first, then the tree grows */
      var grow = ease(clamp((sa - .55) / .45));
      SP.forEach(function (a) { link(a[0], a[1], a[2], grow, .55); });
      if (grow > .99) SP.forEach(function (a) { packets(a[0], a[1], a[2], phase, 1); });
      base(1);
      ORDER.forEach(function (i, r) {
        var f = ease(clamp(sa * 2.2 - r * .1)); if (f > .5) shown++;
        sensor(i, 1, f);
      });
    } else {
      /* steps 2 and 3: the rounds advance with the scroll and the batteries drain */
      var arcs = s === 1 ? SP : LP; drain = s === 1 ? spDrain : lpDrain; Tl = s === 1 ? T_SP : T_LP;
      t = Tl * ease(s === 1 ? sb : sc);
      arcs.forEach(function (a) { link(a[0], a[1], a[2], 1, .55); });
      arcs.forEach(function (a) { packets(a[0], a[1], a[2], phase, 1); });
      base(1);
      for (var i = 0; i < N; i++) sensor(i, 1 - t * drain[i] / M.E0, 1);
      shown = N;
    }
    var empty = drain.filter(function (d) { return 1 - t * d / M.E0 < 1e-6; }).length;
    if (window.onFig) window.onFig({
      p: p, s: s, shown: shown, n: N, round: t, rounds: fmt(t), empty: empty,
      life: fmt(Tl), ratio: (T_LP / T_SP).toFixed(2)
    });
  }

  var queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { size(); queue(); });
  size(); render();
})();
