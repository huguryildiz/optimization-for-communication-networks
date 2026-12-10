/* ==========================================================================
   web/fig.js — Figure 1 on the cover page, drawn from the scroll position.

   The opening linear program of the course, in three steps:
     maximize z = 3x1 + 2x2
     subject to x1 + x2 <= 4,  x1 + 3x2 <= 6,  x1 <= 3.5,  x1, x2 >= 0.
     1. the three constraints are drawn one after another, and the feasible
        region they leave is shaded; its corners are (0,0), (3.5,0),
        (3.5,0.5), (3,1) and (0,2);
     2. the iso-profit line 3x1 + 2x2 = z slides from z = 0 to z = 11.5,
        the last value at which it still touches the region;
     3. the simplex method walks the corners from the origin: x1 enters and
        the ratio test (4, 6, 3.5) stops it at (3.5,0), z = 10.5; then x2
        enters and the ratio test (0.5, 0.83) stops it at (3.5,0.5),
        z* = 11.5. Two pivots, and no reduced cost is negative after them.

   The drawing is a pure function of how far the reader has scrolled through
   #track, so it never runs on its own and needs no reduced-motion branch.
   index.html styles the canvas with CSS custom properties (--cyan, --green,
   --amber, --coral, --fig-axis, --fig-text, --fig-grid) and data attributes
   (data-pad="L,R,T,B", data-glow), and receives the state through
   window.onFig(state) to update the caption and the label.
   ========================================================================== */
(function () {
  var cv = document.getElementById('plot'), ctx = cv.getContext('2d');
  var track = document.getElementById('track'), fig = document.getElementById('fig');
  var W = 0, H = 0, dpr = 1, C = {};
  var pad = (cv.dataset.pad || '40,16,24,40').split(',').map(Number);
  var L = pad[0], R = pad[1], T = pad[2], B = pad[3];
  var GLOW = cv.hasAttribute('data-glow');

  /* the model: constraints a1 x1 + a2 x2 <= b, the objective, the corners */
  /* each constraint line is drawn between its two ends in the first quadrant,
     and named at `at` (data coordinates) on its feasible side's far edge */
  var CONS = [
    { a: [1, 1], b: 4,   seg: [[0, 4], [4, 0]],     at: [0.2, 2.7],   name: 'x₁ + x₂ ≤ 4' },
    { a: [1, 3], b: 6,   seg: [[0, 2], [6, 0]],     at: [4.25, 0.75], name: 'x₁ + 3x₂ ≤ 6' },
    { a: [1, 0], b: 3.5, seg: [[3.5, 0], [3.5, 4.3]], at: [3.62, 3.9], name: 'x₁ ≤ 3.5' }
  ];
  var OBJ = [3, 2], ZSTAR = 11.5;
  var CORNERS = [[0, 0], [3.5, 0], [3.5, 0.5], [3, 1], [0, 2]];
  var PATH = [[0, 0], [3.5, 0], [3.5, 0.5]];          // the simplex walk
  var X0 = -0.35, X1 = 6.3, Y0 = -0.35, Y1 = 4.5;       // the plotted window

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { return v * v * (3 - 2 * v); }
  function css(n) { return getComputedStyle(cv).getPropertyValue(n).trim(); }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    C = { cyan: css('--cyan'), green: css('--green'), amber: css('--amber'), coral: css('--coral'),
          axis: css('--fig-axis'), text: css('--fig-text'), grid: css('--fig-grid') };
  }
  function progress() {
    var r = track.getBoundingClientRect();
    var st = parseFloat(getComputedStyle(fig).top) || 0;
    var span = r.height - fig.offsetHeight;
    return span > 0 ? clamp((st - r.top) / span) : 0;
  }
  /* data coordinates to canvas pixels */
  function px(x) { return L + (x - X0) / (X1 - X0) * (W - L - R); }
  function py(y) { return T + (1 - (y - Y0) / (Y1 - Y0)) * (H - T - B); }

  function stroke(pts, color, width, alpha, glow, dash) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    if (glow && GLOW) { ctx.shadowColor = color; ctx.shadowBlur = 10; }
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) i ? ctx.lineTo(px(pts[i][0]), py(pts[i][1])) : ctx.moveTo(px(pts[i][0]), py(pts[i][1]));
    ctx.stroke(); ctx.restore();
  }
  function text(txt, x, y, align, color, alpha, font) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.font = font || 'italic 15px "Iowan Old Style", Palatino, Georgia, serif'; ctx.fillText(txt, x, y); ctx.restore();
  }
  function dot(x, y, r, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    if (GLOW) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
    ctx.beginPath(); ctx.arc(px(x), py(y), r, 0, 7); ctx.fill(); ctx.restore();
  }
  function axes() {
    ctx.save(); ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (var g = 1; g <= 6; g++) { var x = Math.round(px(g)) + .5; ctx.moveTo(x, py(0)); ctx.lineTo(x, py(Y1)); }
    for (var h = 1; h <= 4; h++) { var y = Math.round(py(h)) + .5; ctx.moveTo(px(0), y); ctx.lineTo(px(X1), y); }
    ctx.stroke();
    ctx.strokeStyle = C.axis; ctx.beginPath();
    ctx.moveTo(px(0), py(Y1)); ctx.lineTo(px(0), py(0)); ctx.lineTo(px(X1), py(0)); ctx.stroke();
    ctx.fillStyle = C.text; ctx.font = '12px Inter, -apple-system, sans-serif'; ctx.textAlign = 'center';
    for (var t = 1; t <= 6; t++) ctx.fillText(t, px(t), py(0) + 17);
    ctx.textAlign = 'right';
    for (var u = 1; u <= 4; u++) ctx.fillText(u, px(0) - 8, py(u) + 4);
    ctx.restore();
    text('x₁', W - R, py(0) + 34, 'right', C.text, 1);
    text('x₂', px(0) + 8, T + 2, 'left', C.text, 1);
  }

  /* step 1: each constraint grows along its line, then the region fills */
  function drawConstraints(sa) {
    for (var i = 0; i < CONS.length; i++) {
      var f = ease(clamp(sa * 3.4 - i * 0.9));
      if (f <= 0) continue;
      var e = CONS[i].seg;
      var end = [e[0][0] + (e[1][0] - e[0][0]) * f, e[0][1] + (e[1][1] - e[0][1]) * f];
      stroke([e[0], end], C.text, 1.2, .75, false, [5, 5]);
      text(CONS[i].name, px(CONS[i].at[0]), py(CONS[i].at[1]), 'left', C.text, .95 * f);
    }
    return ease(clamp((sa - .78) / .22));
  }
  function region(alpha) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = .16 * alpha; ctx.fillStyle = C.green; ctx.beginPath();
    CORNERS.forEach(function (c, i) { i ? ctx.lineTo(px(c[0]), py(c[1])) : ctx.moveTo(px(c[0]), py(c[1])); });
    ctx.closePath(); ctx.fill(); ctx.restore();
    stroke(CORNERS.concat([CORNERS[0]]), C.green, 2, alpha, true);
    CORNERS.forEach(function (c) { dot(c[0], c[1], 3.2, C.green, alpha); });
  }

  /* step 2: the iso-profit line 3x1 + 2x2 = z for the current z */
  function iso(z, alpha, solid) {
    /* the line runs from where it enters the first quadrant to the x1-axis */
    var top = z / OBJ[1] <= Y1 ? [0, z / OBJ[1]] : [(z - OBJ[1] * Y1) / OBJ[0], Y1];
    var foot = [z / OBJ[0], 0];
    stroke([top, foot], C.amber, solid ? 2.4 : 1.8, alpha, solid, solid ? null : [8, 6]);
    /* the value sits beside the line's upper end, on the side away from it */
    var onAxis = top[0] === 0;
    text('z = ' + z.toFixed(1), px(top[0]) + (onAxis ? 10 : -10), py(top[1]) + 18, onAxis ? 'left' : 'right', C.amber, alpha);
  }

  /* step 3: the simplex walk, corner to corner, with the value at each */
  function walk(sc) {
    var legs = PATH.length - 1, t = ease(clamp(sc / .8)) * legs;
    var pts = [PATH[0]];
    for (var k = 0; k < legs; k++) {
      var f = clamp(t - k); if (f <= 0) break;
      pts.push([PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * f, PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * f]);
    }
    stroke(pts, C.coral, 2.6, 1, true);
    var head = pts[pts.length - 1];
    dot(head[0], head[1], 6, C.coral, 1);
    return { x: head, z: OBJ[0] * head[0] + OBJ[1] * head[1], pivots: Math.min(legs, Math.floor(t + 1e-6)) };
  }

  function render() {
    if (!W) size();
    var p = progress();
    var sa = .3 + .7 * clamp(p / .34),          // the first constraint is drawn when the page opens
        sb = clamp((p - .36) / .28), sc = clamp((p - .68) / .3);
    var s = p < .35 ? 0 : p < .67 ? 1 : 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    axes();
    var shade = s === 0 ? drawConstraints(sa) : drawConstraints(1);
    region(shade);
    var z = s === 0 ? 0 : s === 1 ? ZSTAR * ease(sb) : ZSTAR;
    if (s === 1) iso(z, 1, false);
    var w = null;
    if (s === 2) { iso(ZSTAR, .55, true); w = walk(sc); }
    if (window.onFig) window.onFig({
      p: p, s: s, drawn: CONS.filter(function (c, i) { return sa * 3.4 - i * 0.9 > 0; }).length, ncons: CONS.length,
      z: s === 2 ? w.z : z, x: s === 2 ? w.x : null, pivots: s === 2 ? w.pivots : 0
    });
  }

  var queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { size(); queue(); });
  size(); render();
})();
