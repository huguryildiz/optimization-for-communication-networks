/* ==========================================================================
   Scientific plotting primitives (pure SVG, no dependencies)
   Every figure is generated from its mathematical definition, is resolution
   independent, keeps selectable text labels, and follows the signal colour
   semantics of the visual system.
   ========================================================================== */
const PLOT = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  /* plate  — the raised surface a block, a node or a label ring is drawn on
     canvas — the page behind the figure
     rule   — the hairline of a guide that is neither data nor axis
     They follow the palette, so a figure drawn on the dark page is a dark
     figure, not a light figure pasted onto it. */
  /* `noise` and `dec` are what this course needs and a deterministic course does
     not. Noise takes no hue of its own: it is the hairline tone, drawn at low
     opacity behind whatever it disturbs, so the symbol points inside a cloud
     keep their own colour. A decision region is the colour of the symbol it
     decides for, at an opacity low enough to sit under a constellation point
     without competing with it. */
  const LIGHT = {
    axis:'#8A939C', grid:'#E5E1D8', ink:'#232B33', muted:'#616B76',
    in:'#14707F', h:'#C08422', out:'#4A7A46', mid:'#6A5A92', err:'#A63B2A',
    coral:'#A0451C', slate:'#28567E',
    plate:'#FFFFFF', canvas:'#FAF8F4', rule:'#DCD7CC', ruleStrong:'#C2BCB0',
    noise:'#B8B2A6', noiseSoft:'rgba(184,178,166,0.28)',
    /* the six optimization colour roles (DESIGN.md); the same values sit in
       :root of 10_style.css and in build/textclash.js */
    region:'#4A7A46', regionWash:'rgba(74,122,70,0.16)', constraint:'#28567E',
    objective:'#C08422', iterate:'#6A5A92', flow:'#14707F', cut:'#8B3A62',
    dec:{ in:'rgba(20,112,127,0.10)', h:'rgba(192,132,34,0.11)',
          out:'rgba(74,122,70,0.10)', mid:'rgba(106,90,146,0.11)',
          err:'rgba(166,59,42,0.10)' }
  };
  const DARK = {
    axis:'#7C858F', grid:'#223040', ink:'#E6E2D9', muted:'#A29D94',
    in:'#4FBECE', h:'#E5B255', out:'#82C27B', mid:'#AC99DC', err:'#E8785F',
    coral:'#E09A6A', slate:'#8FB8DC',
    plate:'#1A2634', canvas:'#0E1621', rule:'#27333F', ruleStrong:'#3A4754',
    noise:'#44515F', noiseSoft:'rgba(68,81,95,0.34)',
    region:'#82C27B', regionWash:'rgba(130,194,123,0.16)', constraint:'#8FB8DC',
    objective:'#E5B255', iterate:'#AC99DC', flow:'#4FBECE', cut:'#D98CB3',
    dec:{ in:'rgba(79,190,206,0.12)', h:'rgba(229,178,85,0.12)',
          out:'rgba(130,194,123,0.12)', mid:'rgba(172,153,220,0.13)',
          err:'rgba(232,120,95,0.12)' }
  };
  const COL = Object.assign({}, LIGHT);
  let LBLS = 1;   /* label scale  */
  let STRW = 1;   /* stroke scale */
  let EMPH = false; /* lecture slides and laboratories use the back-row scale */
  let FEATHER = false; /* the soft outer edge of a TeX label's halo: the app turns it
                          on through setTheme; the printed notes never call setTheme
                          and leave it off, because a PDF stores every blurred edge
                          as its own raster mask (about a quarter of the notes' size) */
  let CLIPN = 0;
  const MEAS = {};  /* measured label sizes, by size and TeX source */  /* serial number for the data-area clip of each figure */
  function setTheme(o){
    o = o || {};
    Object.assign(COL, o.dark ? DARK : LIGHT);
    LBLS = o.scale || 1;
    STRW = 1 + (LBLS - 1) * 0.75;
    EMPH = !!o.emphasis;
    FEATHER = true;
  }
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

  /* ---------- mathematics inside a figure is typeset ----------
     Axis names and every signal name, formula or symbol drawn inside a figure
     are TeX source, so they read with the same typography as the equations in
     the running text: variables italic, digits and brackets upright, Greek
     letters as \tau, \omega and so on. Words inside a name go in \text{...}.
     The label is laid out in a foreignObject anchored on the position the plain
     label used, so the geometry of the frame is unchanged.
       'n'                          → n
       't\\;(\\text{independent variable})'
       '\\operatorname{Re}\\{x[n]\\}'
     A label that fails to parse falls back to its source text and reports an
     error, so a broken name turns the layout sweep red instead of shipping.
     opts: {xLeft | xMid | xRight, baseline, size, color, role}
     `role` names what the label is for the collision sweep. An axis name carries
     role 'axisname', and `textclash.js` holds those to a stricter standard than
     the rest: an axis name touching the axis line, its arrowhead or a tick mark
     is a collision, where a short label anywhere else is allowed to sit on the
     geometry behind its halo. */
  /* The macros are the ones the running text uses. Without them a figure label
     carrying \d, \Ev or \Od fails to parse, falls back to its source string, and
     prints the backslash on the page — the same mathematics reads as type in a
     paragraph and as source in a figure. The two renderers must agree. */
  const TEXOPT = { throwOnError:true, strict:false, output:'html',
    macros:{ '\\d':'\\mathrm{d}', '\\Ev':'\\mathcal{E}\\mathrm{v}', '\\Od':'\\mathcal{O}\\mathrm{dd}' } };
  /* Safari and every browser on an iPad paint a positioned element inside a
     foreignObject as if the svg were drawn at its own size: the label leaves
     its place whenever the figure is scaled, which it always is. KaTeX places
     the rows of a sub- or superscript with position:relative and a top offset.
     The same rows are laid out here in normal flow, each one moved by a top
     margin equal to the step from the row above (the rows have no height), so
     the label sets exactly as before and holds no positioned element. */
  const FLOW = ['base','vlist','delimcenter','op-symbol','rule','accent-body'];
  function flatTeX(html){
    if(typeof document === 'undefined') return html;
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('.vlist').forEach(v=>{
      let prev = 0;
      for(const row of v.children){
        const m = /top:\s*(-?[\d.]+)em/.exec(row.getAttribute('style')||'');
        const top = m ? +m[1] : 0;
        row.style.removeProperty('top');
        row.style.marginTop = +(top-prev).toFixed(5)+'em';
        row.style.position = 'static';
        prev = top;
      }
    });
    /* an accent is set sideways by a left offset: the same shift as margins
       that give back to the right what they take on the left */
    t.content.querySelectorAll(FLOW.map(c=>'.'+c).join(',')).forEach(e=>{
      /* a top below a hundredth of an em (the lift of a small integral) is not seen */
      if(e.style.top && Math.abs(parseFloat(e.style.top))<0.01) e.style.removeProperty('top');
      if(e.style.top) return;
      const m = /^(-?[\d.]+)em$/.exec(e.style.left);
      if(m){
        const em = v => parseFloat(v)||0;
        e.style.marginLeft = +(em(e.style.marginLeft)+(+m[1])).toFixed(5)+'em';
        e.style.marginRight = +(em(e.style.marginRight)-(+m[1])).toFixed(5)+'em';
        e.style.removeProperty('left');
      } else if(e.style.left) return;
      e.style.position = 'static'; });
    /* a root sign is an svg cut to its box; the svg clips itself, so the box
       needs neither a position nor a clip of its own. Its width is taken from
       the box and never given to it, as when it stood outside the flow. */
    t.content.querySelectorAll('.hide-tail').forEach(e=>{
      e.style.position = 'static'; e.style.overflow = 'visible';
      for(const g of e.children) if(g.tagName.toLowerCase()==='svg'){
        g.style.position = 'static'; g.style.width = '0'; g.style.minWidth = '100%'; }
    });
    return t.innerHTML;
  }
  function texName(src, opts){
    const { xRight, xLeft, xMid, baseline, size } = opts;
    const ink = opts.color || COL.ink;
    const role = opts.role ? ` data-role="${opts.role}"` : '';
    /* The box a formula is laid out in is wide enough for any label used here and
       is then cut back to the width of the figure, because a box reaching past
       the edge of the figure is part of the drawn page: the scene grows, and
       fitScene() answers by scaling the whole scene down. `figW` is the width of
       the figure the label belongs to; without it the box keeps its full width. */
    const figW = opts.figW;
    const BWMAX = 460, BH = (opts.boxHeight||34)*LBLS;
    const fs = size*LBLS;
    let x, BW, just;
    if(xRight!=null){ x = Math.max(0, xRight-BWMAX); BW = xRight-x; just='flex-end'; }
    else if(xMid!=null){
      const half = figW!=null ? Math.max(20, Math.min(BWMAX/2, xMid, figW-xMid)) : BWMAX/2;
      x = xMid-half; BW = 2*half; just='center';
    } else {
      x = xLeft; BW = figW!=null ? Math.max(40, Math.min(BWMAX, figW-xLeft)) : BWMAX; just='flex-start';
    }
    let html;
    try { html = flatTeX(katex.renderToString(String(src), TEXOPT)); }
    catch(e){
      console.error('PLOT: figure label is not valid TeX: ' + src + ' — ' + e.message);
      const x = xRight!=null ? xRight : xMid!=null ? xMid : xLeft;
      return `<text x="${x.toFixed(2)}" y="${baseline.toFixed(2)}" ${halo()}${role} font-size="${fs}"
        font-style="italic" fill="${ink}"
        text-anchor="${xRight!=null?'end':xMid!=null?'middle':'start'}">${esc(src)}</text>`;
    }
    /* the halo of an svg label is a stroke under the glyphs; the same effect for
       laid-out text is an opaque copy offset in eight directions, which every
       engine draws behind the glyphs and never over them */
    const c = 'var(--fig-halo,#FCF9F3)';
    const r = (2.2*LBLS).toFixed(2), d = (1.6*LBLS).toFixed(2);
    const ring = [[r,0],[-r,0],[0,r],[0,-r],[d,d],[d,-d],[-d,d],[-d,-d]]
      .map(([a,b]) => `${a}px ${b}px 0 ${c}`).join(',') + (FEATHER ? `,0 0 ${r}px ${c}` : '');
    return `<foreignObject x="${x.toFixed(2)}" y="${(baseline-BH).toFixed(2)}" width="${BW}" height="${BH}"
      overflow="visible" data-texlabel="1"${role} style="overflow:visible;pointer-events:none">
      <div xmlns="http://www.w3.org/1999/xhtml" style="height:${BH}px;display:flex;align-items:flex-end;
        justify-content:${just};font-size:${fs}px;color:${ink};
        text-shadow:${ring}">${html}</div></foreignObject>`;
  }
  /* Every label in a figure is drawn over a halo in the surrounding page colour.
     A curve, stem or arrow passing behind a label is interrupted by the halo
     rather than running through the glyphs, so both stay readable. The colour
     comes from the page, so it follows the light, dark and navy palettes. */
  const halo = (w=3) => `paint-order="stroke" stroke="var(--fig-halo,#FCF9F3)"`
    + ` stroke-width="${(w*LBLS).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"`;
  const fmt = (v,d=2) => {
    if (!isFinite(v)) return '∞';
    const r = Math.round(v*10**d)/10**d;
    if (Math.abs(r) < 0.5*Math.pow(10,-d)) return '0';
    return String(r);
  };

  /* ---------- axis tick selection: "nice" 1-2-5 steps ---------- */
  /* Stem tip marker: a filled triangle centred on the tip (X,Y), pointing away
     from zero, so a negative sample points down. r is the radius of the dot it
     replaces; attr carries a class or style. */
  const stemTip = (X, Y, r, v, col, attr='') => {
    const d = v<0 ? -1 : 1, f = n => (+n).toFixed(2);
    return `<path${attr} d="M${f(X)},${f(Y-d*r*1.35)} l${f(r*1.2)},${f(d*r*2.1)} h${f(-r*2.4)} Z" fill="${col}"/>`;
  };
  function niceStep(range, target){
    const raw = range/Math.max(1,target);
    const mag = 10**Math.floor(Math.log10(raw));
    const n = raw/mag;
    const m = n<1.5?1 : n<3?2 : n<7?5 : 10;
    return m*mag;
  }
  function ticks(lo,hi,target=6,step){
    const s = step || niceStep(hi-lo,target);
    const out=[]; const start=Math.ceil(lo/s - 1e-9)*s;
    for(let v=start; v<=hi+1e-9; v+=s) out.push(Math.abs(v)<1e-12?0:v);
    return out;
  }

  /* unitTick(v,u) writes v as a multiple of the TeX unit u: 0, u/2, u, 3u/2,
     -2u. Other values keep two decimals in front of the unit. */
  function unitTick(v, u){
    if(Math.abs(v) < 1e-9) return '0';
    const sg = v < 0 ? '-' : '', a = Math.abs(v), h = Math.round(2*a);
    if(Math.abs(2*a-h) < 1e-6){
      if(h % 2 === 0){ const n = h/2; return sg + (n === 1 ? '' : n) + u; }
      return sg + (h === 1 ? '' : h) + u + '/2';
    }
    return sg + fmt(a, 2) + u;
  }
  /* ======================================================================
     Plane geometry of a two-variable linear program.
     A constraint is {a:[a1,a2], rel:'<='|'>='|'=', b}: a1 x1 + a2 x2 rel b.
     Everything here works in data coordinates and is pure, so a scene, a
     laboratory and a practice solution compute the same corners.
     ====================================================================== */
  const GEPS = 1e-9;
  /* the half-planes a constraint stands for, each written a.p <= b */
  const halves = c => c.rel === '>=' ? [[[-c.a[0], -c.a[1]], -c.b]]
                    : c.rel === '=' ? [[c.a, c.b], [[-c.a[0], -c.a[1]], -c.b]]
                    : [[c.a, c.b]];
  /* Sutherland–Hodgman: keep the part of a convex polygon with a.p <= b */
  function clipPoly(poly, a, b){
    const out = [], f = p => a[0]*p[0] + a[1]*p[1] - b;
    for(let i=0;i<poly.length;i++){
      const P = poly[i], Q = poly[(i+1)%poly.length], fp = f(P), fq = f(Q);
      if(fp <= GEPS) out.push(P);
      if((fp < -GEPS && fq > GEPS) || (fp > GEPS && fq < -GEPS)){
        const t = fp/(fp-fq); out.push([P[0]+t*(Q[0]-P[0]), P[1]+t*(Q[1]-P[1])]); }
    }
    return out;
  }
  /* the feasible set inside a box [[xa,xb],[ya,yb]], as a polygon (maybe empty) */
  function feasible(cons, box){
    let poly = [[box[0][0],box[1][0]],[box[0][1],box[1][0]],[box[0][1],box[1][1]],[box[0][0],box[1][1]]];
    cons.forEach(c => halves(c).forEach(([a,b]) => { if(poly.length) poly = clipPoly(poly, a, b); }));
    return poly;
  }
  const satisfies = (cons, p, tol=1e-7) => cons.every(c => {
    const v = c.a[0]*p[0] + c.a[1]*p[1], t = tol*Math.max(1, Math.abs(c.b));
    return c.rel === '>=' ? v >= c.b - t : c.rel === '=' ? Math.abs(v - c.b) <= t : v <= c.b + t; });
  /* The corner points: every crossing of two constraint lines that satisfies
     all constraints, with the indices of the lines through it. Include the
     sign constraints x1 >= 0, x2 >= 0 in `cons` when they apply. */
  function vertices(cons){
    const out = [];
    for(let i=0;i<cons.length;i++) for(let j=i+1;j<cons.length;j++){
      const [a,b] = cons[i].a, [c,d] = cons[j].a, det = a*d - b*c;
      if(Math.abs(det) < GEPS) continue;
      const p = [(cons[i].b*d - b*cons[j].b)/det, (a*cons[j].b - c*cons[i].b)/det]
        .map(v => Math.abs(v) < 1e-12 ? 0 : v);
      if(!satisfies(cons, p)) continue;
      const hit = out.find(q => Math.hypot(q.p[0]-p[0], q.p[1]-p[1]) < 1e-7);
      if(hit){ [i,j].forEach(k => { if(!hit.on.includes(k)) hit.on.push(k); }); }
      else out.push({ p, on:[i,j] });
    }
    return out;
  }
  /* the part of the line a.p = b inside a box, as two end points (or null) */
  function lineBox(a, b, box){
    const [[xa,xb],[ya,yb]] = box, pts = [];
    const add = p => { if(p[0] >= xa-GEPS && p[0] <= xb+GEPS && p[1] >= ya-GEPS && p[1] <= yb+GEPS
      && !pts.some(q => Math.hypot(q[0]-p[0], q[1]-p[1]) < 1e-9)) pts.push(p); };
    if(Math.abs(a[1]) > GEPS){ [xa,xb].forEach(x => add([x, (b - a[0]*x)/a[1]])); }
    if(Math.abs(a[0]) > GEPS){ [ya,yb].forEach(y => add([(b - a[1]*y)/a[0], y])); }
    if(pts.length < 2) return null;
    /* the two points farthest apart */
    let best = [pts[0], pts[1]], d = -1;
    for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++){
      const e = Math.hypot(pts[i][0]-pts[j][0], pts[i][1]-pts[j][1]); if(e > d){ d = e; best = [pts[i], pts[j]]; } }
    return best;
  }

  /* ======================================================================
     Axes — a plotting frame with mathematical coordinates.
     opt: {w,h,xr,yr,xlabel,ylabel,xticks,yticks,pad,grid,xstep,ystep,
           xnameDrop,
           xtickfmt,ytickfmt,zeroAxes,xunit}
     xlabel and ylabel are TeX source — see texName above.
     xunit: a time axis drawn in a unit such as T_b. The x numbers are then
     typeset multiples of that unit (0, T_b/2, T_b, 2T_b), so the axis name
     is plain t rather than t/T_b. An explicit xtickfmt still wins.
     ====================================================================== */
  function Axes(opt){
    /* A slide figure is drawn again, taller, to fill the spare height of its
       column. `PLOT.hOverride` carries that height for exactly one call: it is
       set immediately before a block's svg() runs and cleared here, so a block
       that draws a second figure keeps the height its author gave it. */
    if(opt && API.hOverride){ opt = Object.assign({}, opt, { h: API.hOverride }); API.hOverride = null; }
    const o = Object.assign({
      w:640, h:300, xr:[-1,1], yr:[-1,1], pad:{l:52,r:22,t:20,b:40},
      xlabel:'', ylabel:'', grid:true, zeroAxes:true,
      xtarget:7, ytarget:4, xstep:null, ystep:null,
      xtickfmt:v=>fmt(v,3), ytickfmt:v=>fmt(v,3),
      xticksOverride:null, yticksOverride:null, arrows:true
    }, opt);
    if(o.xunit && !opt.xtickfmt) o.xtickfmt = v => unitTick(v, o.xunit);
    const [xa,xb]=o.xr, [ya,yb]=o.yr;
    /* A scene that carries its own page colour — a navy module opening — needs
       the axis, the tick numbers and the axis names in that page's ink, not in
       the ink of the surrounding theme, or the frame of the figure disappears
       into the background. `chrome` overrides those colours for one figure and
       changes nothing when it is left out. */
    const CH = Object.assign({ axis:COL.axis, tick:COL.muted, name:COL.ink, grid:COL.grid }, o.chrome||{});
    /* Axis names sit outside the data area, so no curve can cross them. The
       margins below reserve the strip each name needs; the data area shrinks
       inside the same figure box, so nothing in the page layout moves. */
    const P = Object.assign({l:52,r:22,t:20,b:40}, o.pad||{}), W=o.w, H=o.h;
    const zeroInside = (ya<=0 && yb>=0);
    /* A typeset name is one line of mathematics tall: everything from the top of
       a tall bracket down to the tail of a parenthesis. NAMEBOX is that height at
       the size axis names use, so the strip reserved above the data area holds the
       whole name and nothing is cut off by the edge of the figure. */
    const NAME_H = W < 500 ? 24 : 26;
    const NAME_GAP = W < 500 ? 9 : 10;
    const NAMEBOX = (EMPH ? NAME_H : 21)*LBLS;
    if(o.ylabel) P.t = Math.max(P.t, EMPH ? NAME_H*LBLS + NAME_GAP*LBLS + 2 : NAMEBOX + 8);
    /* The name of the independent variable sits just under the lower edge of the
       data area, clear of the tick row wherever the zero line happens to fall.
       A tick number is set 20 below the axis it belongs to and reaches about 4
       further down; the name above its own baseline is one line tall. Leaving the
       name 62 below the axis keeps a clear gap between the two, so the last tick
       number and the name never touch even at the right-hand edge, where they
       share the same column.
       Every one of those distances is a label size, so all of them are measured
       in labels: the tick row is set at 20·LBLS and the name is one NAMEBOX
       tall, and a drop left at a flat 45 closes the gap as soon as the labels
       are enlarged. At the ordinary label scale the numbers below are exactly
       the ones above, so nothing on a normal screen or in print moves; what
       they fix is the projected room and the phone, where the labels are
       drawn larger and the name was landing on the last tick number. A slide
       or a laboratory (EMPH) sets its tick numbers and names larger, so its
       name sits lower. */
    const XNAME_DROP = o.xnameDrop ?? (EMPH ? 66 : 45)*LBLS;
    const xnameY = (Pb) => {
      const yy0 = H - Pb;
      if(!zeroInside) return yy0 + XNAME_DROP + 1;
      const zeroPx = (0-ya)/(yb-ya)*(H - P.t - Pb);
      return Math.max(yy0 + 0.72*NAMEBOX + 8*LBLS, yy0 - zeroPx + XNAME_DROP);
    };
    if(o.xlabel){
      P.b = Math.max(P.b, 24);
      for(let k=0;k<5;k++){
        /* room below the baseline for the tail of a parenthesis or a subscript */
        const want = xnameY(P.b) + 0.42*NAMEBOX - H;
        if(want > 0.5) P.b += want; else break;
      }
    }
    const x0=P.l, x1=W-P.r, y0=H-P.b, y1=P.t;
    const sx = v => x0 + (v-xa)/(xb-xa)*(x1-x0);
    const sy = v => y0 - (v-ya)/(yb-ya)*(y0-y1);
    /* A trace stays inside the data area. Without this a signal that runs far
       past the chosen range — 1/2T as T goes to zero, for instance — is drawn
       across the axis names and out of the top of the figure. The area is widened
       by CLIP_PAD so that a trace touching the edge of the range keeps the whole
       width of its stroke; only a genuine excursion is cut. */
    const CLIP_PAD = 4*STRW;
    const clipId = 'pclip'+(++CLIPN);
    const clip = ` clip-path="url(#${clipId})"`;
    const parts=[], underParts=[];
    /* ---- the label placer of the linear-programming primitives ---- */
    const OB = { segs:[], dots:[], boxes:[] }, LQ = [];
    const obstacle = (p, q, w=0) => OB.segs.push([p, q, w]);
    /* the width of a TeX label, estimated from what it prints: a sub- or
       superscript counts as 0.7 of a character, a relation sign as one */
    const texW = (src, size) => {
      const t = String(src).replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\(?:le|ge|to|infty|nabla|Rightarrow|cdot|times|pm)\b/g, '#')
        .replace(/\\[;,:!]/g, '~').replace(/\\(?:quad|qquad)\b/g, '~~').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '');
      let n = 0, sub = false;
      for(const ch of t){ if(ch === '_' || ch === '^'){ sub = true; continue; } n += ch === '~' ? 0.35 : sub ? 0.7 : 1; sub = false; }
      return n*0.64*size*LBLS + 8;
    };
    /* The printed size of a label: measured off a hidden copy when the page
       is there to measure on (once per label and size), else estimated. A
       label is laid out with the foot of its box on the baseline. */
    const texBox = (src, size) => {
      const key = size + '|' + src;
      if(MEAS[key]) return MEAS[key];
      let r = null;
      if(typeof document !== 'undefined' && document.body && typeof katex !== 'undefined'){
        try{ const d = document.createElement('div');
          d.style.cssText = `position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font-size:${size*LBLS}px`;
          d.innerHTML = katex.renderToString(String(src), TEXOPT);
          document.body.appendChild(d); const b = d.getBoundingClientRect(); d.remove();
          if(b.width > 0) r = [b.width + 4, b.height]; }catch(e){ r = null; } }
      if(!r) r = [texW(src, size), 1.2*size*LBLS];
      return (MEAS[key] = r);
    };
    const queue = (src, o) => LQ.push(Object.assign({src}, o));
    /* does the segment u-v cross the rectangle [l,t,r,b], grown by g? */
    function segHits(u, v, R, g){
      const L = [R[0]-g, R[1]-g, R[2]+g, R[3]+g];
      const inside = p => p[0] >= L[0] && p[0] <= L[2] && p[1] >= L[1] && p[1] <= L[3];
      if(inside(u) || inside(v)) return true;
      const d = (a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const cross = (p1,p2,p3,p4) => d(p1,p2,p3)*d(p1,p2,p4) <= 0 && d(p3,p4,p1)*d(p3,p4,p2) <= 0;
      const C = [[L[0],L[1]],[L[2],L[1]],[L[2],L[3]],[L[0],L[3]]];
      return C.some((c,k)=>cross(u, v, c, C[(k+1)%4]));
    }
    /* the box of a label from its anchor point, its baseline and its size */
    const boxOf = (X, Y, anchor, w, h) => {
      const l = anchor === 'end' ? X-w : anchor === 'middle' ? X-w/2 : X;
      return [l, Y-h-1, l+w, Y+1]; };
    /* a label stays inside the data area, clear of the tick numbers around it */
    /* how many things a label box would touch; 0 means a clear spot */
    const cost = R => (R[0] >= x0+3 && R[2] <= W-2 && R[1] >= y1-4 && R[3] <= y0-3 ? 0 : 50)
      + OB.segs.filter(([u,v,w]) => segHits(u, v, R, 3+w/2)).length
      + OB.dots.filter(([X,Y,r]) => X > R[0]-r-3 && X < R[2]+r+3 && Y > R[1]-r-3 && Y < R[3]+r+3).length
      + 2*OB.boxes.filter(B => B[0] < R[2]+4 && R[0] < B[2]+4 && B[1] < R[3]+3 && R[1] < B[3]+3).length;
    function placeLabels(){
      /* labels of points have few good spots, labels of lines have many: points first */
      LQ.sort((a,b) => (b.around!=null) - (a.around!=null));
      LQ.forEach(q=>{
        const [w, h] = texBox(q.src, q.size);
        const tries = [[q.pt[0]+q.dx, q.pt[1]+q.dy, q.anchor]];
        if(!q.fixed && q.line){
          /* spots along the line, on either side, far enough for the box */
          const [u,v] = q.line, L = Math.hypot(v[0]-u[0], v[1]-u[1]) || 1, nx = -(v[1]-u[1])/L, ny = (v[0]-u[0])/L;
          for(const far of [0, 16, 34]) for(const t of [0.88, 0.12, 0.75, 0.25, 0.94, 0.06, 0.62, 0.38, 0.5]) for(const sg of [1,-1]){
            const tk = q.ticks && (nx*q.ticks[0] + ny*q.ticks[1])*sg > 0 ? 9*STRW : 0;
            const e = Math.abs(nx)*w/2 + Math.abs(ny)*h/2 + 7 + tk + far;
            const cx = u[0]+(v[0]-u[0])*t + sg*nx*e, cy = u[1]+(v[1]-u[1])*t + sg*ny*e;
            tries.push([cx, cy + h/2, 'middle']); }
        }
        if(!q.fixed && q.around!=null){
          /* spots around a point: right, left, above, below and the diagonals */
          for(const k of [1, 1.7, 2.6, 3.8, 5.2]) for(const [ux,uy] of [[1,-0.7],[1,0.7],[-1,-0.7],[-1,0.7],[0,-1],[0,1],[1,0],[-1,0]]){
            const r = q.around*k + 4, cx = q.pt[0] + ux*(r + w/2), cy = q.pt[1] + uy*(r + h/2);
            tries.push([cx, cy + h/2, 'middle']); }
        }
        /* the first clear spot, or else the one that touches least */
        let pick = tries[0], best = Infinity;
        for(const t of tries){ const c = cost(boxOf(t[0], t[1], t[2], w, h));
          if(c < best){ best = c; pick = t; } if(c === 0) break; }
        OB.boxes.push(boxOf(pick[0], pick[1], pick[2], w, h));
        const an = pick[2]==='end' ? {xRight:pick[0]} : pick[2]==='middle' ? {xMid:pick[0]} : {xLeft:pick[0]};
        parts.push(texName(q.src, Object.assign({ baseline:pick[1], size:q.size, color:q.color, figW:W }, an)));
      });
      LQ.length = 0;
    }
    const api={
      o, sx, sy, W, H, x0, x1, y0, y1,
      raw(s){ parts.push(s); return api; },
      /* markup drawn above the grid but below the axes and tick numbers */
      under(s){ underParts.push(s); return api; },
      /* ---- continuous curve from a function ---- */
      curve(f, opts={}){
        const n = opts.n||520, col=opts.color||COL.in, wdt=(opts.width||(EMPH?2.4:2.2))*STRW;
        const seg=[]; let cur=[];
        for(let i=0;i<=n;i++){
          const t = xa + (xb-xa)*i/n;
          let v; try{ v=f(t); }catch(e){ v=NaN; }
          if(v==null||!isFinite(v)){ if(cur.length) seg.push(cur); cur=[]; continue; }
          const yv=Math.max(ya-(yb-ya),Math.min(yb+(yb-ya),v));
          cur.push([sx(t),sy(yv)]);
        }
        if(cur.length) seg.push(cur);
        /* a curve is an obstacle to the LP labels, one short piece at a time */
        seg.forEach(sg=>{ for(let i=8;i<sg.length;i+=8) obstacle(sg[i-8], sg[i]); });
        /* opts.anim {delay, sweep}: the trace draws itself in after delay seconds,
           and sweep, a colour, sends a highlight along it on the 7 s cycle */
        const an=opts.anim;
        seg.forEach(s=>{
          if(s.length<2) return;
          const d='M'+s.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join('L');
          const mv=an?` class="mtf-trace" pathLength="1" style="--len:1;animation-delay:${an.delay||0}s"`:'';
          parts.push(`<path d="${d}"${clip}${mv} fill="none" stroke="${col}" stroke-width="${wdt}"
            stroke-linejoin="round" stroke-linecap="round"${opts.dash?` stroke-dasharray="${opts.dash}"`:''}
            ${opts.opacity?` opacity="${opts.opacity}"`:''}/>`);
          if(an && an.sweep)
            parts.push(`<g class="mtf-sparkwrap"${clip}><path class="mtf-sweep" pathLength="1" d="${d}" fill="none"
              stroke="${an.sweep}" stroke-width="${wdt*1.3}" stroke-linejoin="round" stroke-linecap="round"/></g>`);
        });
        return api;
      },
      /* ---- polyline through explicit points ---- */
      poly(pts, opts={}){
        if(pts.length<2) return api;
        const col=opts.color||COL.in, wdt=(opts.width||(EMPH?2.4:2.2))*STRW;
        const d='M'+pts.map(p=>sx(p[0]).toFixed(2)+','+sy(p[1]).toFixed(2)).join('L');
        parts.push(`<path d="${d}"${clip} fill="none" stroke="${col}" stroke-width="${wdt}"
          stroke-linejoin="round" stroke-linecap="round"${opts.dash?` stroke-dasharray="${opts.dash}"`:''}/>`);
        return api;
      },
      /* ---- filled area under a function (overlap highlighting) ---- */
      area(f, a, b, opts={}){
        const n=opts.n||260, col=opts.color||'rgba(20,112,127,.16)';
        const lo=Math.max(a,xa), hi=Math.min(b,xb);
        if(hi<=lo) return api;
        const pts=[];
        for(let i=0;i<=n;i++){ const t=lo+(hi-lo)*i/n; let v=f(t);
          if(!isFinite(v)) v=0; pts.push([sx(t),sy(v)]); }
        const d='M'+sx(lo).toFixed(2)+','+sy(0).toFixed(2)+'L'
          +pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join('L')
          +'L'+sx(hi).toFixed(2)+','+sy(0).toFixed(2)+'Z';
        parts.push(`<path d="${d}" fill="${col}" stroke="${opts.stroke||'none'}"/>`);
        return api;
      },
      rect(xA,yA,xB,yB,opts={}){
        parts.push(`<rect x="${Math.min(sx(xA),sx(xB)).toFixed(2)}" y="${Math.min(sy(yA),sy(yB)).toFixed(2)}"
          width="${Math.abs(sx(xB)-sx(xA)).toFixed(2)}" height="${Math.abs(sy(yB)-sy(yA)).toFixed(2)}"
          fill="${opts.fill||'none'}" stroke="${opts.stroke||'none'}" stroke-width="${opts.width||1.5}"
          ${opts.dash?`stroke-dasharray="${opts.dash}"`:''}/>`);
        return api;
      },
      /* ---- discrete-time stems ---- */
      stem(pairs, opts={}){
        const col=opts.color||COL.in, r=(opts.r||(EMPH?4:3.6))*STRW;
        /* opts.anim {delay, step, tip}: stem i rises at delay + i*step seconds;
           tip makes a pop run along the tips on the 7 s cycle. --i must be set:
           the .mtf-stem rule uses it, and an undefined var drops the animation */
        const an=opts.anim; let i=0;
        pairs.forEach(([n,v])=>{
          if(n<xa-1e-9||n>xb+1e-9) return;
          const X=sx(n).toFixed(2);
          if(an) parts.push(`<g class="mtf-stem" style="--i:0;transform-origin:${X}px ${sy(0).toFixed(2)}px;animation-delay:${((an.delay||0)+i*(an.step??.085)).toFixed(3)}s">`);
          const tip=an&&an.tip?` class="mtf-tip" style="animation-delay:${(2.1+i*(an.step??.085)).toFixed(3)}s"`:'';
          parts.push(`<line x1="${X}" y1="${sy(0).toFixed(2)}" x2="${X}" y2="${sy(v).toFixed(2)}"
            stroke="${col}" stroke-width="${(opts.width||(EMPH?2:1.8))*STRW}"/>`);
          if(Math.abs(v)>1e-12 || opts.showZero)
            parts.push(stemTip(X, sy(v), r, v, col, tip));
          else
            parts.push(`<circle cx="${X}" cy="${sy(0).toFixed(2)}" r="${r*0.62}" fill="${col}" opacity=".55"/>`);
          if(an){ parts.push('</g>'); i++; }
        });
        return api;
      },
      /* ---- impulse (Dirac) arrow with weight label ---- */
      impulse(t, weight, opts={}){
        const col=opts.color||COL.in;
        const top = opts.top!=null?opts.top:(weight>=0?Math.min(yb, Math.abs(weight)):Math.max(ya,-Math.abs(weight)));
        const X=sx(t), Y0=sy(0), Y1=sy(top);
        const dir = Y1<Y0 ? -1 : 1;
        parts.push(`<line x1="${X.toFixed(2)}" y1="${Y0.toFixed(2)}" x2="${X.toFixed(2)}" y2="${(Y1-dir*0).toFixed(2)}"
          stroke="${col}" stroke-width="${(opts.width||2.1)*STRW}"${opts.opacity!=null?` opacity="${opts.opacity}"`:''}/>`);
        parts.push(`<path d="M${X.toFixed(2)},${Y1.toFixed(2)} l${(-5.2*STRW).toFixed(2)},${(-dir*9*STRW).toFixed(2)} l${(10.4*STRW).toFixed(2)},0 Z" fill="${col}"${opts.opacity!=null?` opacity="${opts.opacity}"`:''}/>`);
        if(opts.label!==false)
          parts.push(`<text x="${(X+8).toFixed(2)}" y="${(Y1+(dir<0?-4:14)).toFixed(2)}" ${halo()}
            font-family="var(--sans)" font-size="${(opts.fs||13)*LBLS}" fill="${col}">(${opts.labelText||fmt(weight,3)})</text>`);
        return api;
      },
      vline(t, opts={}){
        parts.push(`<line x1="${sx(t).toFixed(2)}" y1="${y1}" x2="${sx(t).toFixed(2)}" y2="${y0}"
          stroke="${opts.color||COL.muted}" stroke-width="${(opts.width||1)*STRW}"
          stroke-dasharray="${opts.dash||'3 4'}" opacity="${opts.opacity||.8}"/>`);
        return api;
      },
      hline(v, opts={}){
        parts.push(`<line x1="${x0}" y1="${sy(v).toFixed(2)}" x2="${x1}" y2="${sy(v).toFixed(2)}"
          stroke="${opts.color||COL.muted}" stroke-width="${(opts.width||1)*STRW}"
          stroke-dasharray="${opts.dash||'3 4'}" opacity="${opts.opacity||.8}"/>`);
        return api;
      },
      point(t,v,opts={}){
        parts.push(`<circle cx="${sx(t).toFixed(2)}" cy="${sy(v).toFixed(2)}" r="${(opts.r||4)*STRW}"
          fill="${opts.color||COL.coral}" stroke="${opts.ring||'#FCF9F3'}" stroke-width="${opts.ringw||1.4}"/>`);
        return api;
      },
      /* ---- text annotation in data coordinates ----
         An annotation that is mathematics is marked tex:true and typeset by
         texName, so it reads like the equations in the running text. It is
         pushed into `parts`, which is drawn after the axes and outside the
         clip, so an annotation is never cut by the edge of the data area. */
      note(t,v,txt,opts={}){
        const nx = sx(t)+(opts.dx||0), ny = sy(v)+(opts.dy||0);
        if(opts.tex){
          const at = opts.anchor==='end' ? {xRight:nx} : opts.anchor==='middle' ? {xMid:nx} : {xLeft:nx};
          /* the placer of the LP labels keeps clear of a note */
          const tb = texBox(txt, opts.fs||14);
          OB.boxes.push(boxOf(nx, ny+3, opts.anchor||'start', tb[0], tb[1]));
          parts.push(texName(txt, Object.assign({ baseline:ny+3, size:opts.fs||14, figW:W,
            color:opts.color||COL.muted }, at)));
          return api;
        }
        parts.push(`<text x="${nx.toFixed(2)}" y="${ny.toFixed(2)}"
          ${halo(opts.haloW||3.4)} font-size="${(opts.fs||14)*LBLS}" fill="${opts.color||COL.muted}"
          text-anchor="${opts.anchor||'start'}" font-style="${opts.italic?'italic':'normal'}"
          font-weight="${opts.weight||400}">${esc(txt)}</text>`);
        return api;
      },
      /* ---- bracket/span annotation ---- */
      span(tA,tB,v,txt,opts={}){
        const col=opts.color||COL.coral, Y=sy(v);
        parts.push(`<path d="M${sx(tA).toFixed(2)},${(Y-5).toFixed(2)} v5 H${sx(tB).toFixed(2)} v-5"
          fill="none" stroke="${col}" stroke-width="${1.4*STRW}"/>`);
        if(txt){
          if(opts.tex) parts.push(texName(txt,{ xMid:(sx(tA)+sx(tB))/2, baseline:Y-7, figW:W,
            size:opts.fs||13, color:col }));
          else parts.push(`<text x="${((sx(tA)+sx(tB))/2).toFixed(2)}" y="${(Y-10).toFixed(2)}" ${halo()}
            font-size="${(opts.fs||13)*LBLS}" fill="${col}" text-anchor="middle">${esc(txt)}</text>`);
        }
        return api;
      },
      /* ---- linear-programming figures (DESIGN.md, Drawing vocabulary) ----
         Every label these primitives write is placed when the figure is
         finished (`svg()`), not when it is asked for. By then every line,
         tick row, arrow and marker of the figure is known, so a label can be
         moved off anything it would touch: its requested spot is tried first,
         then spots along its line (a constraint, an iso-line) or around its
         point (a vertex, an arrow head). The sweep in textclash.js still
         measures the result; the placer only makes a clash rare. */
      region(cons, opts={}){
        const poly = feasible(cons, [[xa,xb],[ya,yb]]);
        if(poly.length < 3) return api;
        /* drawn under everything else, unless `inline` keeps it in drawing
           order (inside a sketch answer group, for instance) */
        const poly_ = `<polygon points="${poly.map(p=>sx(p[0]).toFixed(2)+','+sy(p[1]).toFixed(2)).join(' ')}"
          fill="${opts.fill||COL.regionWash}" stroke="none"/>`;
        if(opts.inline) parts.push(poly_); else parts.unshift(poly_);
        if(opts.label){ const cx = poly.reduce((s,p)=>s+p[0],0)/poly.length, cy = poly.reduce((s,p)=>s+p[1],0)/poly.length;
          const at = opts.at || [cx, cy];
          queue(opts.label, {pt:[sx(at[0]), sy(at[1])], anchor:'middle', dx:0, dy:5, size:opts.fs||15, color:COL.region}); }
        return api;
      },
      /* A constraint line a.p = b across the data area, with short ticks on
         its feasible side every `every` px and its inequality as a label near
         the data point `at` (anchor 'start' | 'middle' | 'end'). */
      constraint(c, opts={}){
        const seg = lineBox(c.a, c.b, [[xa,xb],[ya,yb]]);
        if(!seg) return api;
        const col = opts.color||COL.constraint, wdt = (opts.width||(EMPH?2.4:2.1))*STRW;
        const [P0,P1] = seg.map(p=>[sx(p[0]), sy(p[1])]);
        parts.push(`<line x1="${P0[0].toFixed(2)}" y1="${P0[1].toFixed(2)}" x2="${P1[0].toFixed(2)}" y2="${P1[1].toFixed(2)}"
          stroke="${col}" stroke-width="${wdt}" stroke-linecap="round"${opts.dash?` stroke-dasharray="${opts.dash}"`:''}/>`);
        obstacle(P0, P1);
        let side = 0;
        if(c.rel !== '=' && opts.ticks !== false){
          /* the feasible side in pixels: -a for <=, +a for >=, with y flipped */
          const s = c.rel === '>=' ? 1 : -1;
          let nx = s*c.a[0]/(xb-xa)*(x1-x0), ny = -s*c.a[1]/(yb-ya)*(y0-y1);
          const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
          const L = Math.hypot(P1[0]-P0[0], P1[1]-P0[1]), every = (opts.every||30)*STRW, tl = 8*STRW;
          const d = [];
          for(let u = every/2; u < L - every/4; u += every){
            const X = P0[0] + (P1[0]-P0[0])*u/L, Y = P0[1] + (P1[1]-P0[1])*u/L;
            d.push(`M${X.toFixed(2)},${Y.toFixed(2)}l${(nx*tl).toFixed(2)},${(ny*tl).toFixed(2)}`); }
          if(d.length) parts.push(`<path d="${d.join('')}" fill="none" stroke="${col}" stroke-width="${(1.6*STRW).toFixed(2)}"
            stroke-linecap="round" opacity=".85"/>`);
          /* the tick row is an obstacle: a segment parallel to the line, one tick away */
          obstacle([P0[0]+nx*tl, P0[1]+ny*tl], [P1[0]+nx*tl, P1[1]+ny*tl]);
          side = [nx, ny];
        }
        if(opts.label){
          const at = opts.at || seg[1];
          queue(opts.label, {pt:[sx(at[0]), sy(at[1])], anchor:opts.anchor||'start', dx:opts.dx||0, dy:opts.dy||0,
            size:opts.fs||15, color:col, line:[P0,P1], ticks:side, fixed:opts.fixed});
        }
        return api;
      },
      /* An iso-objective line c.p = z, dashed in the `objective` role, with its
         value as a label. `solid:true` draws the line through the optimum. */
      iso(c, z, opts={}){
        const seg = lineBox(c, z, [[xa,xb],[ya,yb]]);
        if(!seg) return api;
        const [P0,P1] = seg.map(p=>[sx(p[0]), sy(p[1])]);
        parts.push(`<line x1="${P0[0].toFixed(2)}" y1="${P0[1].toFixed(2)}" x2="${P1[0].toFixed(2)}" y2="${P1[1].toFixed(2)}"
          stroke="${COL.objective}" stroke-width="${((opts.width||(EMPH?2.3:2))*STRW).toFixed(2)}"
          ${opts.solid?'':`stroke-dasharray="${opts.dash||'8 6'}"`} stroke-linecap="round"${opts.opacity!=null?` opacity="${opts.opacity}"`:''}/>`);
        obstacle(P0, P1);
        if(opts.label){
          const at = opts.at || seg[0];
          queue(opts.label, {pt:[sx(at[0]), sy(at[1])], anchor:opts.anchor||'start', dx:opts.dx||0, dy:opts.dy||0,
            size:opts.fs||15, color:COL.objective, line:[P0,P1], fixed:opts.fixed});
        }
        return api;
      },
      /* A segment drawn thick in a role colour: the optimal edge when several
         corners tie, or a highlighted side of the region. */
      edge(p, q, opts={}){
        parts.push(`<line x1="${sx(p[0]).toFixed(2)}" y1="${sy(p[1]).toFixed(2)}" x2="${sx(q[0]).toFixed(2)}" y2="${sy(q[1]).toFixed(2)}"
          stroke="${opts.color||COL.objective}" stroke-width="${((opts.width||6)*STRW).toFixed(2)}" stroke-linecap="round"
          opacity="${opts.opacity||.75}"/>`);
        obstacle([sx(p[0]), sy(p[1])], [sx(q[0]), sy(q[1])], 4);
        return api;
      },
      /* An arrow of `len` px from the data point p along the direction d: the
         direction in which the objective grows. */
      arrow(p, d, opts={}){
        const col = opts.color||COL.objective, X = sx(p[0]), Y = sy(p[1]);
        let ux = d[0]/(xb-xa)*(x1-x0), uy = -d[1]/(yb-ya)*(y0-y1);
        const n = Math.hypot(ux,uy)||1; ux/=n; uy/=n;
        const L = (opts.len||60)*STRW, hx = X+ux*L, hy = Y+uy*L, h = 10*STRW, w = 5*STRW, f = v=>v.toFixed(2);
        parts.push(`<line x1="${f(X)}" y1="${f(Y)}" x2="${f(hx-ux*h*0.8)}" y2="${f(hy-uy*h*0.8)}" stroke="${col}" stroke-width="${(2.2*STRW).toFixed(2)}"/>`);
        parts.push(`<path d="M${f(hx)},${f(hy)}L${f(hx-ux*h-uy*w)},${f(hy-uy*h+ux*w)}L${f(hx-ux*h+uy*w)},${f(hy-uy*h-ux*w)}Z" fill="${col}"/>`);
        obstacle([X,Y], [hx,hy], w);
        if(opts.label) queue(opts.label, {pt:[hx, hy], anchor:opts.anchor||'start', dx:opts.dx!=null?opts.dx:8, dy:opts.dy!=null?opts.dy:-4,
          size:opts.fs||15, color:col, around:6, fixed:opts.fixed});
        return api;
      },
      /* A corner point. kind 'plain' is a dot, 'current' is the iterate ringed,
         'opt' is the optimum as a star; the label is TeX. State is shape as
         well as colour (DESIGN.md, "State is never colour alone"). */
      vertex(x, y, opts={}){
        const X = sx(x), Y = sy(y), k = opts.kind||'plain', f = v=>v.toFixed(2);
        let R;
        if(k === 'opt'){
          const r = 4.1*STRW, pts = []; R = 9.5*STRW;
          for(let i=0;i<10;i++){ const t = -Math.PI/2 + i*Math.PI/5, q = i%2 ? r : R; pts.push(f(X+q*Math.cos(t))+','+f(Y+q*Math.sin(t))); }
          parts.push(`<polygon points="${pts.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="${(1.1*STRW).toFixed(2)}" stroke-linejoin="round"/>`);
        } else if(k === 'current'){
          R = 10*STRW;
          parts.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="none" stroke="${COL.iterate}" stroke-width="${f(2.4*STRW)}"/>`);
          parts.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(4.6*STRW)}" fill="${COL.iterate}"/>`);
        } else if(k === 'hollow'){
          R = 6*STRW;
          parts.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="none" stroke="${opts.color||COL.muted}" stroke-width="${f(2*STRW)}"/>`);
        } else {
          R = (opts.r||4.6)*STRW;
          parts.push(`<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R)}" fill="${opts.color||COL.ink}" stroke="${COL.plate}" stroke-width="${f(1.3*STRW)}"/>`);
        }
        OB.dots.push([X, Y, R+2]);
        if(opts.label){
          queue(opts.label, {pt:[X, Y], anchor:opts.anchor||'start', dx:opts.dx!=null?opts.dx:12, dy:opts.dy!=null?opts.dy:-10,
            size:opts.fs||15, color:opts.labelColor||(k==='opt'?COL.ink:k==='current'?COL.iterate:COL.muted), around:R+3, fixed:opts.fixed});
        }
        return api;
      },
      /* register a drawn segment (pixels) or a dot the placer must keep labels off */
      obstacle(p, q, w){ obstacle(p, q, w); return api; },
      dot(X, Y, r){ OB.dots.push([X, Y, r]); return api; },
      svg(){
        placeLabels();
        const g=[];
        g.push(`<clipPath id="${clipId}"><rect x="${(x0-CLIP_PAD).toFixed(2)}" y="${(y1-CLIP_PAD).toFixed(2)}"
          width="${Math.max(0,x1-x0+2*CLIP_PAD).toFixed(2)}" height="${Math.max(0,y0-y1+2*CLIP_PAD).toFixed(2)}"/></clipPath>`);
        /* grid */
        const xt = o.xticksOverride || ticks(xa,xb,o.xtarget,o.xstep);
        const yt = o.yticksOverride || ticks(ya,yb,o.ytarget,o.ystep);
        if(o.grid){
          xt.forEach(v=>g.push(`<line x1="${sx(v).toFixed(2)}" y1="${y1}" x2="${sx(v).toFixed(2)}" y2="${y0}" stroke="${CH.grid}" stroke-width="1"/>`));
          yt.forEach(v=>g.push(`<line x1="${x0}" y1="${sy(v).toFixed(2)}" x2="${x1}" y2="${sy(v).toFixed(2)}" stroke="${CH.grid}" stroke-width="1"/>`));
        }
        g.push(...underParts);
        /* zero axes */
        const yz = (ya<=0&&yb>=0)? sy(0) : null;
        const xz = (xa<=0&&xb>=0)? sx(0) : null;
        if(o.zeroAxes){
          if(yz!=null) g.push(`<line x1="${x0}" y1="${yz.toFixed(2)}" x2="${x1+(o.arrows?10:0)}" y2="${yz.toFixed(2)}" stroke="${CH.axis}" stroke-width="${1.5*STRW}"/>`);
          if(xz!=null) g.push(`<line x1="${xz.toFixed(2)}" y1="${y0}" x2="${xz.toFixed(2)}" y2="${y1-(o.arrows?8:0)}" stroke="${CH.axis}" stroke-width="${1.5*STRW}"/>`);
          if(o.arrows && yz!=null) g.push(`<path d="M${x1+10},${yz.toFixed(2)} l-8,-4 v8 Z" fill="${CH.axis}"/>`);
          if(o.arrows && xz!=null) g.push(`<path d="M${xz.toFixed(2)},${y1-8} l-4,8 h8 Z" fill="${CH.axis}"/>`);
        }
        /* frame when zero axes are outside the view */
        if(yz==null||xz==null)
          g.push(`<rect x="${x0}" y="${y1}" width="${Math.max(0,x1-x0)}" height="${Math.max(0,y0-y1)}" fill="none" stroke="${CH.axis}" stroke-width="1"/>`);
        /* Tick labels on compact two-up plots stay at the established size.
           A full-width signal plot gets the larger lecture-slide size. */
        const TICK_SIZE = (EMPH ? (W < 500 ? 12.5 : 13.5) : 13) * LBLS;
        const yBase = yz!=null? yz : y0;
        /* x tick numbers sit below the axis, where a negative stem or curve runs.
           They are drawn after the data, so the halo interrupts the trace and the
           number stays readable. */
        const tl=[];
        /* Tick numbers grow with the labels (LBLS) but their spacing does not,
           so where neighbours would touch only every n-th number is written,
           counted from zero when zero is a tick. The tick marks all stay. */
        const TW = L => (o.xunit ? String(L).replace(/[_{}\\]/g,'') : String(L)).length*0.58*TICK_SIZE;
        const thin = (vals, fmt, pos, need) => {
          const k = vals.map((v,i)=>i).filter(i=>fmt(vals[i])!=='');
          let n = 1;
          for(; n < k.length; n++){
            let ok = true;
            for(let j=n; j<k.length && ok; j++){ const a=vals[k[j-n]], b=vals[k[j]];
              if(Math.abs(pos(b)-pos(a)) < need(fmt(a), fmt(b))) ok = false; }
            if(ok) break; }
          const z = vals.findIndex(v=>Math.abs(v)<1e-12), r0 = z>=0 ? z : k[0];
          const keep = new Set(k.filter(i=>((i-r0)%n+n)%n===0));
          return v => keep.has(vals.indexOf(v));
        };
        const showX = thin(xt, o.xtickfmt, sx, (a,b)=>(TW(a)+TW(b))/2+6*LBLS);
        const showY = thin(yt, o.ytickfmt, sy, ()=>TICK_SIZE*1.15);
        const xBoxes=[];
        xt.forEach(v=>{ const L=o.xtickfmt(v); if(L==='')return;
          if(Math.abs(v)<1e-12 && xz!=null && yz!=null) return;
          g.push(`<line x1="${sx(v).toFixed(2)}" y1="${yBase.toFixed(2)}" x2="${sx(v).toFixed(2)}" y2="${(yBase+5).toFixed(2)}" stroke="${CH.axis}" stroke-width="${1.2*STRW}"/>`);
          if(!showX(v)) return;
          xBoxes.push([sx(v)-TW(L)/2, yBase+20*LBLS-TICK_SIZE*0.8, sx(v)+TW(L)/2, yBase+20*LBLS+TICK_SIZE*0.2]);
          if(o.xunit && L !== '0') tl.push(texName(L, { xMid:sx(v), baseline:yBase+22*LBLS+4, size:TICK_SIZE/LBLS*1.1, color:CH.tick, role:'tick', figW:W }));
          else tl.push(`<text x="${sx(v).toFixed(2)}" y="${(yBase+20*LBLS).toFixed(2)}" ${halo(3.4)} font-size="${TICK_SIZE}" fill="${CH.tick}" text-anchor="middle">${esc(L)}</text>`); });
        const xBase = xz!=null? xz : x0;
        yt.forEach(v=>{ const L=o.ytickfmt(v); if(L==='')return;
          if(Math.abs(v)<1e-12 && xz!=null && yz!=null) return;
          g.push(`<line x1="${xBase.toFixed(2)}" y1="${sy(v).toFixed(2)}" x2="${(xBase-5).toFixed(2)}" y2="${sy(v).toFixed(2)}" stroke="${CH.axis}" stroke-width="${1.2*STRW}"/>`);
          if(!showY(v)) return;
          /* a y number that would sit on an x number near the corner is left out */
          const yb = [xBase-10-TW(L), sy(v)+4.5-TICK_SIZE*0.8, xBase-10, sy(v)+4.5+TICK_SIZE*0.2];
          if(xBoxes.some(b=>b[0]<yb[2] && yb[0]<b[2] && b[1]<yb[3] && yb[1]<b[3])) return;
          g.push(`<text x="${(xBase-10).toFixed(2)}" y="${(sy(v)+4.5).toFixed(2)}" ${halo(3.4)} font-size="${TICK_SIZE}" fill="${CH.tick}" text-anchor="end">${esc(L)}</text>`); });
        /* axis names — below the data area for the independent variable, above
           it for the dependent one. They are drawn after the data, so a signal
           that leaves the data area is interrupted by the name rather than
           drawn across it. */
        const names=[];
        const NAME_SIZE = EMPH ? (W < 500 ? 15.5 : 16.5) : 15;
        if(o.xlabel) names.push(texName(o.xlabel, { xRight:x1+(o.xnameRight??8), baseline:xnameY(P.b), size:NAME_SIZE, color:CH.name, role:'axisname', figW:W }));
        /* Keep the dependent-variable name at the upper-left edge of the data
           area. Putting it beside an interior zero axis makes it compete with
           peaks, span labels and impulse weights near the centre. */
        if(o.ylabel) names.push(texName(o.ylabel, EMPH
          ? { xLeft:(o.ynameAtAxis && xz!=null ? xz+14 : x0+14), baseline:y1-NAME_GAP*LBLS, size:NAME_SIZE, boxHeight:NAME_H,
              color:CH.name, role:'axisname', figW:W }
          : { xLeft:(xz!=null?xz+9:x0), baseline:y1-7, size:NAME_SIZE,
              color:CH.name, role:'axisname', figW:W }));
        return `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" font-family="Inter,-apple-system,'Segoe UI',sans-serif">`
          + g.join('') + parts.join('') + tl.join('') + names.join('') + `</svg>`;
      }
    };
    return api;
  }

  /* ======================================================================
     Block-diagram helper (system abstraction, cascades, parallels)
     A label that is mathematics — a signal name, an operator, a formula —
     is written as TeX and marked tex:true, so it is typeset by texName above
     instead of being drawn as an italic string. Plain words stay plain.
     ====================================================================== */
  function blocks(spec){
    const {w=640,h=140,items=[]} = spec;
    const g=[];
    const anchorX = (it, xMid) => it.anchor==='start' ? {xLeft:it.x}
                                : it.anchor==='end'   ? {xRight:it.x}
                                : {xMid: xMid!=null ? xMid : it.x};
    items.forEach(it=>{
      if(it.t==='box'){
        g.push(`<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="none"
          stroke="${it.color||COL.ink}" stroke-width="${1.6*STRW}" rx="2"/>`);
        (it.label||'').split('\n').forEach((L,i,arr)=>{
          const y = it.y+it.h/2+5+(i-(arr.length-1)/2)*18;
          /* the laid-out box puts the glyphs above its foot, so a TeX label is
             lowered by a fifth of its size to sit in the middle of the box */
          if(it.tex){ g.push(texName(L,{xMid:it.x+it.w/2, baseline:y+3+0.22*(it.fs||16)*LBLS, size:it.fs||16, color:COL.ink, figW:w})); return; }
          g.push(`<text x="${it.x+it.w/2}" y="${y}" ${halo()}
            font-size="${(it.fs||16)*LBLS}" fill="${COL.ink}" text-anchor="middle">${esc(L)}</text>`); });
      } else if(it.t==='arrow'){
        if(it.y1===it.y2 && it.x2>it.x1){
          g.push(`<line x1="${it.x1}" y1="${it.y1}" x2="${it.x2-8}" y2="${it.y2}" stroke="${it.color||COL.ink}" stroke-width="${1.5*STRW}"/>`);
          g.push(`<path d="M${it.x2},${it.y2} l-9,-4.5 v9 Z" fill="${it.color||COL.ink}"/>`);
        } else {
          /* any other direction: the same head, turned along the shaft */
          const L=Math.hypot(it.x2-it.x1,it.y2-it.y1), ux=(it.x2-it.x1)/L, uy=(it.y2-it.y1)/L, f=v=>+v.toFixed(2);
          g.push(`<line x1="${it.x1}" y1="${it.y1}" x2="${f(it.x2-8*ux)}" y2="${f(it.y2-8*uy)}" stroke="${it.color||COL.ink}" stroke-width="${1.5*STRW}"/>`);
          g.push(`<path d="M${it.x2},${it.y2} L${f(it.x2-9*ux-4.5*uy)},${f(it.y2-9*uy+4.5*ux)} L${f(it.x2-9*ux+4.5*uy)},${f(it.y2-9*uy-4.5*ux)} Z" fill="${it.color||COL.ink}"/>`);
        }
        if(it.label){
          if(it.tex) g.push(texName(it.label,{xMid:(it.x1+it.x2)/2, baseline:it.y1-7, size:15, color:it.color||COL.muted, figW:w}));
          else g.push(`<text x="${(it.x1+it.x2)/2}" y="${it.y1-10}" ${halo()} font-size="${15*LBLS}" fill="${it.color||COL.muted}" text-anchor="middle" font-style="italic">${esc(it.label)}</text>`);
        }
      } else if(it.t==='text'){
        if(it.tex){ g.push(texName(it.label,Object.assign({baseline:it.y+3, size:it.fs||14, color:it.color||COL.muted, figW:w}, anchorX(it)))); return; }
        g.push(`<text x="${it.x}" y="${it.y}" ${halo()} font-size="${(it.fs||14)*LBLS}" fill="${it.color||COL.muted}"
          text-anchor="${it.anchor||'middle'}" font-style="${it.italic?'italic':'normal'}">${esc(it.label)}</text>`);
      } else if(it.t==='sum'){
        g.push(`<circle cx="${it.x}" cy="${it.y}" r="14" fill="none" stroke="${COL.ink}" stroke-width="1.6"/>`);
        g.push(`<text x="${it.x}" y="${it.y+6}" ${halo()} font-size="${18*LBLS}" fill="${COL.ink}" text-anchor="middle">+</text>`);
      } else if(it.t==='line'){
        g.push(`<path d="${it.d}" fill="none" stroke="${it.color||COL.ink}" stroke-width="${1.5*STRW}"/>`);
      }
    });
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="${NS}" role="img" font-family="Inter,-apple-system,sans-serif">${g.join('')}</svg>`;
  }

  /* An error probability is read on a logarithmic scale, so the curve is
     plotted against log10 of it and the axis is labelled in decades. Tick
     labels are drawn as plain text, so the exponent is written with Unicode
     superscripts rather than markup — "10⁻³" and not "log10 Pe = -3", which is
     what an engineer expects to see on this axis. */
  const SUP = {'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴',
               '5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
  const decade = v => '10' + String(Math.round(v)).split('')
    .map(c => SUP[c] || c).join('');
  /* The integer decades inside [lo, hi], for yticksOverride. */
  const decades = (lo, hi) => {
    const out = [];
    for(let k = Math.ceil(lo - 1e-9); k <= Math.floor(hi + 1e-9); k++) out.push(k);
    return out;
  };

  /* ---- the simplex tableau (Module 3 on) --------------------------------
     A tableau is always a real HTML table, never a drawing. TAB builds its
     markup as a string with `$…$` cell sources and no typesetting, so the
     caller typesets it (md() on a page, M() in a laboratory) and the same
     string can sit inside a practice solution. Numbers are exact fractions
     written as strings: '3', '-1/2'.

     A tableau spec: {cols:['x_1',…], B:['s_1',…] (basic variable of each
     row), z:'-5 -4 0 0 0 | 0' (objective row, RHS after the bar),
     R:['1 0 1 0 0 | 3', …], e:'x_1' (entering column, optional),
     l:'s_1' (leaving basic variable, optional)}. Row 0 is the objective row
     and holds the reduced costs; its RHS is the current z. */
  const TAB = (() => {
    /* exact fractions as [numerator, denominator], denominator > 0 */
    const g = (a, b) => { a = Math.abs(a); b = Math.abs(b); while(b){ [a, b] = [b, a % b]; } return a || 1; };
    const Q = (n, d = 1) => { if(d < 0){ n = -n; d = -d; } const k = g(n, d); return [n / k, d / k]; };
    const q = s => { if(Array.isArray(s)) return s; const t = String(s).trim().split('/');
      return Q(parseInt(t[0], 10), t[1] ? parseInt(t[1], 10) : 1); };
    const add = (a, b) => Q(a[0]*b[1] + b[0]*a[1], a[1]*b[1]);
    const sub = (a, b) => Q(a[0]*b[1] - b[0]*a[1], a[1]*b[1]);
    const mul = (a, b) => Q(a[0]*b[0], a[1]*b[1]);
    const div = (a, b) => Q(a[0]*b[1], a[1]*b[0]);
    const sgn = a => Math.sign(a[0]);
    const cmp = (a, b) => sgn(sub(a, b));
    const str = a => a[1] === 1 ? String(a[0]) : a[0] + '/' + a[1];
    /* TeX of a fraction: 3, -2, \tfrac{1}{2}, -\tfrac{3}{2} */
    const tex = a => { a = q(a); return a[1] === 1 ? String(a[0])
      : (a[0] < 0 ? '-' : '') + '\\tfrac{' + Math.abs(a[0]) + '}{' + a[1] + '}'; };
    /* one row 'a b c | r' as fractions, the RHS last */
    const row = s => String(s).replace('|', ' ').trim().split(/\s+/).map(q);
    const parse = t => ({ cols:t.cols, B:t.B.slice(), z:row(t.z), R:t.R.map(row), e:t.e, l:t.l });

    /* the ratio of every row for the entering column: RHS / entry where the
       entry is positive, null (no limit) where it is zero or negative */
    function ratios(t){
      const P = parse(t), j = P.cols.indexOf(P.e);
      if(j < 0) return P.R.map(() => null);
      return P.R.map(r => sgn(r[j]) > 0 ? { a:r[j], b:r[r.length-1], v:div(r[r.length-1], r[j]) } : null);
    }
    /* the ratio as the slide writes it: 3/1 = 3, or 7/2 ÷ 1/2 = 7 */
    const ratioTeX = x => x.a[1] === 1 && x.b[1] === 1
      ? '\\tfrac{' + x.b[0] + '}{' + x.a[0] + '}=' + tex(x.v)
      : tex(x.b) + '\\div ' + tex(x.a) + '=' + tex(x.v);

    /* the table. o: {ratio:true} adds the ratio column for the entering
       column; {cap:'…'} a caption read by a screen reader and in print */
    function html(t, o = {}){
      const P = parse(t), je = P.cols.indexOf(P.e), il = P.B.indexOf(P.l);
      const show = o.ratio !== false && je >= 0, rs = show ? ratios(t) : [];
      const tag = w => `<span class="tab-tag">${w}</span>`;
      const head = `<tr><th scope="col">Basic</th>${P.cols.map((c, j) =>
          `<th scope="col"${j === je ? ' class="is-in"' : ''}>$${c}$${j === je ? tag('in') : ''}</th>`).join('')
        }<th scope="col" class="tab-rhs">RHS</th>${show ? '<th scope="col" class="tab-ratio">Ratio</th>' : ''}</tr>`;
      const cell = (v, j, i) => `<td${j === je ? ' class="is-in' + (i === il ? ' is-pivot' : '') + '"' : ''}>$${tex(v)}$</td>`;
      const zrow = `<tr class="tab-z"><th scope="row">$z$</th>${P.z.slice(0, -1).map((v, j) => cell(v, j, -1)).join('')
        }<td class="tab-rhs">$${tex(P.z[P.z.length-1])}$</td>${show ? '<td class="tab-ratio"></td>' : ''}</tr>`;
      const body = P.R.map((r, i) => `<tr${i === il ? ' class="is-out"' : ''}><th scope="row">$${P.B[i]}$${i === il ? tag('out') : ''}</th>${
          r.slice(0, -1).map((v, j) => cell(v, j, i)).join('')}<td class="tab-rhs">$${tex(r[r.length-1])}$</td>${
          show ? `<td class="tab-ratio">${rs[i] ? '$' + ratioTeX(rs[i]) + '$' + (i === il ? tag('min') : '') : '<span class="tab-none">no limit</span>'}</td>` : ''}</tr>`).join('');
      return `<div class="tab-scroll"${o.label ? ` role="region" aria-label="${o.label}" tabindex="0"` : ''}><table class="tableau${o.cls ? ' ' + o.cls : ''}">${
        o.cap ? `<caption>${o.cap}</caption>` : ''}<thead>${head}</thead><tbody>${zrow}${body}</tbody></table></div>`;
    }

    /* The row operations of one pivot, as TeX lines. Rows are R_0 (the
       objective row) to R_m. The pivot row is divided by the pivot element
       first; every other row then subtracts its pivot-column entry times
       the new pivot row. A row whose entry is 0 is left out. */
    function ops(t){
      const P = parse(t), j = P.cols.indexOf(P.e), r = P.B.indexOf(P.l);
      if(j < 0 || r < 0) return [];
      const p = P.R[r][j], R = `R_{${r+1}}`, out = [];
      out.push(cmp(p, [1, 1]) === 0 ? `${R}&\\ \\text{stays: the pivot is }1`
        : `${R}&\\leftarrow ${R}\\div ${p[1] === 1 && p[0] < 0 ? '(' + tex(p) + ')' : tex(p)}`);
      const term = (i, f) => { const a = [Math.abs(f[0]), f[1]], m = a[0] === 1 && a[1] === 1 ? '' : tex(a);
        return `R_{${i}}&\\leftarrow R_{${i}}${sgn(f) > 0 ? '-' : '+'}${m}${R}`; };
      const lines = [];
      if(sgn(P.z[j])) lines.push(term(0, P.z[j]));
      P.R.forEach((x, i) => { if(i !== r && sgn(x[j])) lines.push(term(i+1, x[j])); });
      return out.concat(lines);
    }
    /* the same lines as one aligned display */
    const opsTeX = t => '\\begin{aligned}' + ops(t).join('\\\\') + '\\end{aligned}';

    /* One pivot on a parsed tableau, exactly: column j enters, row r leaves.
       Returns a new parsed tableau. The laboratory steps with it. */
    function pivot(P, j, r){
      const p = P.R[r][j];
      const pr = P.R[r].map(v => div(v, p));
      const R = P.R.map((x, i) => i === r ? pr : x.map((v, k) => sub(v, mul(x[j], pr[k]))));
      const z = P.z.map((v, k) => sub(v, mul(P.z[j], pr[k])));
      const B = P.B.slice(); B[r] = P.cols[j];
      return { cols:P.cols, B, z, R };
    }
    /* a parsed tableau back to the string spec */
    const spec = (P, e, l) => ({ cols:P.cols, B:P.B.slice(), z:P.z.slice(0, -1).map(str).join(' ') + ' | ' + str(P.z[P.z.length-1]),
      R:P.R.map(r => r.slice(0, -1).map(str).join(' ') + ' | ' + str(r[r.length-1])), e, l });

    return { Q, q, add, sub, mul, div, cmp, sgn, str, tex, parse, ratios, ratioTeX, html, ops, opsTeX, pivot, spec };
  })();

  /* ---- graphs and networks (Module 6 on) --------------------------------
     A node is a circle with its name inside. An arc (dir:true) carries an
     arrowhead, an edge (dir:false) carries none (DESIGN.md, Drawing
     vocabulary). Every label is TeX on a halo.
     o: {w, h, r (node radius), aria,
         nodes:{id:[x,y]}, names:{id:'TeX'} (optional display names),
         edges:[{u, v, dir, label, at (0..1 along), off (px from the line,
                 signed), size, color, lcolor, width, dash, bend (px, a curved
                 edge, used for the two arcs of a residual pair), op}],
         ring:[ids] (the current node: an outer ring in the iterate role),
         dim:[ids] (a node drawn muted), tags:[{node, label, dx, dy, color, size}],
         cut:{pts:[[x,y],…], label, at:[x,y], anchor}, extra (raw svg)} */
  function graph(o){
    const W = o.w || 640, H = o.h || 440, R = (o.r || 24), N = o.nodes, f = v => (+v).toFixed(1);
    const g = [], L = [];
    /* the point and the tangent of a quadratic curve at t */
    const at = (p, c, q, t) => [(1-t)*(1-t)*p[0] + 2*(1-t)*t*c[0] + t*t*q[0], (1-t)*(1-t)*p[1] + 2*(1-t)*t*c[1] + t*t*q[1]];
    const tan = (p, c, q, t) => { const x = 2*(1-t)*(c[0]-p[0]) + 2*t*(q[0]-c[0]), y = 2*(1-t)*(c[1]-p[1]) + 2*t*(q[1]-c[1]);
      const n = Math.hypot(x, y) || 1; return [x/n, y/n]; };
    (o.edges || []).forEach(e => {
      const p = N[e.u], q = N[e.v]; if(!p || !q) return;
      const dx = q[0]-p[0], dy = q[1]-p[1], n = Math.hypot(dx, dy) || 1, nx = -dy/n, ny = dx/n;
      /* the control point: the midpoint, pushed sideways by `bend` */
      const c = [(p[0]+q[0])/2 + nx*(e.bend||0), (p[1]+q[1])/2 + ny*(e.bend||0)];
      /* the ends sit on the two circles, aimed at the control point */
      const d0 = [c[0]-p[0], c[1]-p[1]], d1 = [c[0]-q[0], c[1]-q[1]];
      const n0 = Math.hypot(d0[0], d0[1]) || 1, n1 = Math.hypot(d1[0], d1[1]) || 1;
      const s = [p[0] + d0[0]/n0*R, p[1] + d0[1]/n0*R], t = [q[0] + d1[0]/n1*(R+1), q[1] + d1[1]/n1*(R+1)];
      const col = e.color || COL.ink, w = (e.width || 1.8)*STRW, hl = 14*STRW, hw = 6.5*STRW;
      /* an arc stops short of its tip, where the head is drawn */
      const ux = -d1[0]/n1, uy = -d1[1]/n1;
      const end = e.dir ? [t[0] - ux*hl*0.8, t[1] - uy*hl*0.8] : t;
      g.push(`<path d="M${f(s[0])},${f(s[1])}Q${f(c[0])},${f(c[1])} ${f(end[0])},${f(end[1])}" fill="none" stroke="${col}"`
        + ` stroke-width="${f(w)}"${e.dash ? ` stroke-dasharray="${e.dash}"` : ''}${e.op != null ? ` opacity="${e.op}"` : ''}/>`);
      if(e.dir) g.push(`<path d="M${f(t[0])},${f(t[1])}L${f(t[0]-ux*hl-uy*hw)},${f(t[1]-uy*hl+ux*hw)}L${f(t[0]-ux*hl+uy*hw)},${f(t[1]-uy*hl-ux*hw)}Z"`
        + ` fill="${col}"${e.op != null ? ` opacity="${e.op}"` : ''}/>`);
      if(e.label != null && e.label !== ''){
        /* the label sits beside the curve at `at`, `off` pixels along its normal */
        const k = e.at != null ? e.at : 0.5, m = at(s, c, t, k), tg = tan(s, c, t, k), size = e.size || 17;
        /* `off` is the gap kept from the line, measured from the side of the
           label box nearest to it: a wide label beside a steep edge sits
           further out than a short one beside a flat edge */
        const raw = e.off != null ? e.off : 16, chars = String(e.label).replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\[a-zA-Z]+|[{}_^]/g, '').length;
        const bw = chars*0.56*size*LBLS + 4, bh = 0.78*size*LBLS, half = (bw/2)*Math.abs(tg[1]) + (bh/2)*Math.abs(tg[0]);
        const off = Math.sign(raw || 1)*(Math.max(0, Math.abs(raw) - 5) + half + ((e.width || 1.8) - 1.8)*0.5)/LBLS;
        L.push(texName(String(e.label), {xMid:m[0] - tg[1]*off*LBLS, baseline:m[1] + tg[0]*off*LBLS + 0.36*size*LBLS,
          size, color:e.lcolor || e.color || COL.ink, figW:W}));
      }
    });
    /* the cut: a dashed curve through its points, with its capacity as a label */
    if(o.cut){
      const P = o.cut.pts;
      let d = `M${f(P[0][0])},${f(P[0][1])}`;
      /* a closed outline around the source side is drawn straight through its points */
      if(o.cut.closed) d += P.slice(1).map(p => `L${f(p[0])},${f(p[1])}`).join('') + 'Z';
      else {
      /* smoothed through the inner points: each one is the control of a curve
         that runs between the midpoints of its two neighbouring segments */
      for(let i = 1; i < P.length - 1; i++)
        d += `Q${f(P[i][0])},${f(P[i][1])} ${f((P[i][0]+P[i+1][0])/2)},${f((P[i][1]+P[i+1][1])/2)}`;
      d += `L${f(P[P.length-1][0])},${f(P[P.length-1][1])}`; }
      g.push(`<path d="${d}" fill="none" stroke="${COL.cut}" stroke-width="${f(2.6*STRW)}" stroke-dasharray="9 6" stroke-linecap="round"/>`);
      if(o.cut.label) L.push(texName(o.cut.label, Object.assign({baseline:o.cut.at[1], size:o.cut.size || 17, color:COL.cut, figW:W},
        o.cut.anchor === 'end' ? {xRight:o.cut.at[0]} : o.cut.anchor === 'start' ? {xLeft:o.cut.at[0]} : {xMid:o.cut.at[0]})));
    }
    /* the nodes, over the edges; the current node is ringed */
    const dim = new Set(o.dim || []);
    Object.entries(N).forEach(([id, p]) => {
      const ring = (o.ring || []).includes(id);
      if(ring) g.push(`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(R + 6*STRW)}" fill="none" stroke="${COL.iterate}" stroke-width="${f(3*STRW)}"/>`);
      g.push(`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(R)}" fill="${COL.plate}" stroke="${dim.has(id) ? COL.muted : COL.ink}"`
        + ` stroke-width="${f(1.8*STRW)}"${dim.has(id) ? ' stroke-dasharray="4 3"' : ''}/>`);
      /* a name given as '' leaves the node blank, for a name tagged beside it */
      const nm = o.names && o.names[id] != null ? o.names[id] : id;
      if(nm !== '') L.push(texName(nm, {xMid:p[0], baseline:p[1] + 7*LBLS, size:18, color:dim.has(id) ? COL.muted : COL.ink, figW:W}));
    });
    /* a tag beside a node: a label, a permanent label, a supply */
    (o.tags || []).forEach(t => { const p = N[t.node]; if(!p) return;
      L.push(texName(t.label, {xMid:p[0] + (t.dx || 0), baseline:p[1] + (t.dy || 0), size:t.size || 17, color:t.color || COL.ink, figW:W})); });
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img"${o.aria ? ` aria-label="${esc(o.aria)}"` : ''} font-family="Inter,-apple-system,sans-serif">`
      + g.join('') + (o.extra || '') + L.join('') + `</svg>`;
  }

  /* ---- search trees (Module 5 on) ---------------------------------------
     A branch-and-bound node is a rounded box with its lines of TeX (its
     number, its bound, its point). A pruned node is dashed, carries a cross
     at its upper right corner and says why under the box; the incumbent
     carries a star at its right; the current node is ringed in the iterate
     role (DESIGN.md, Drawing vocabulary). Each edge carries its branching
     condition beside the line, never on it.
     Layout: leaves take equal slots in the order the children are listed, a
     parent sits over the middle of its children, and depth sets the row.
     o: {w, h, bw, bh (box, px), fs (TeX size), efs (edge label size),
         eat (where along an edge its label sits, 0..1), egap (gap
         between an edge and its label, px), rfs (reason size), aria,
         nodes:[{id, parent, lines:[tex,…], edge:tex, pruned:bool,
                 reason:tex, star:bool, ring:bool, dim:bool, hot:bool}]} */
  function tree(o){
    const W = o.w || 560, H = o.h || 420, N = o.nodes || [], f = v => (+v).toFixed(1);
    const fs = o.fs || 15, bw = (o.bw || 104)*LBLS, bh = (o.bh || 56)*LBLS;
    const by = {}, kids = {};
    N.forEach(n => { by[n.id] = n; kids[n.id] = []; });
    N.forEach(n => { if(n.parent != null && by[n.parent]) kids[n.parent].push(n.id); });
    const roots = N.filter(n => n.parent == null || !by[n.parent]);
    /* the leaf slots, then each parent over its children */
    let slot = 0; const X = {}, D = {};
    const place = (id, d) => { D[id] = d;
      if(!kids[id].length){ X[id] = slot++; return; }
      kids[id].forEach(k => place(k, d+1));
      X[id] = (X[kids[id][0]] + X[kids[id][kids[id].length-1]])/2; };
    roots.forEach(r => place(r.id, 0));
    const depth = Math.max(0, ...Object.values(D)), slots = Math.max(1, slot);
    /* room under the deepest row for a pruned node's reason */
    const top = 10*LBLS, foot = 34*LBLS, rowH = depth ? (H - top - foot - bh)/depth : 0;
    const colW = (W - 8)/slots;
    /* a box never takes more than its slot, less a gap */
    const bwS = Math.min(bw, colW - 10*LBLS);
    const P = {}; Object.keys(X).forEach(id => { P[id] = [4 + colW*(X[id] + 0.5), top + bh/2 + rowH*D[id]]; });
    const g = [], L = [];
    /* the edges, from the foot of a parent to the head of its child */
    N.forEach(n => { if(n.parent == null || !P[n.parent]) return;
      const p = P[n.parent], q = P[n.id], s = [p[0], p[1] + bh/2], t = [q[0], q[1] - bh/2];
      g.push(`<path d="M${f(s[0])},${f(s[1])}L${f(t[0])},${f(t[1])}" stroke="${COL.ink}" stroke-width="${f(1.6*STRW)}" fill="none"`
        + `${n.dim ? ' opacity=".45"' : ''}/>`);
      if(n.edge && !n.dim){
        /* beside the line at its middle: off along the normal by the half
           extent of the label box in that direction, plus a gap */
        const dx = t[0]-s[0], dy = t[1]-s[1], len = Math.hypot(dx, dy) || 1, ux = dx/len, uy = dy/len;
        const side = dx < -0.5 ? -1 : 1, nx = side*uy, ny = -side*ux;
        const size = o.efs || 14, chars = String(n.edge).replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\[a-zA-Z]+|[{}_^]/g, '').length;
        const ew = chars*0.56*size*LBLS + 6, eh = 0.9*size*LBLS;
        const off = (ew/2)*Math.abs(nx) + (eh/2)*Math.abs(ny) + (o.egap != null ? o.egap : 8)*LBLS;
        const k = o.eat != null ? o.eat : 0.5, m = [s[0] + (t[0]-s[0])*k + nx*off, s[1] + (t[1]-s[1])*k + ny*off];
        L.push(texName(n.edge, {xMid:m[0], baseline:m[1] + 0.36*size*LBLS, size, color:COL.cut, figW:W}));
      } });
    /* the boxes, over the edges */
    N.forEach(n => { const p = P[n.id]; if(!p) return;
      const x = p[0]-bwS/2, y = p[1]-bh/2, ink = n.pruned || n.dim ? COL.muted : COL.ink;
      if(n.ring) g.push(`<rect x="${f(x-5*STRW)}" y="${f(y-5*STRW)}" width="${f(bwS+10*STRW)}" height="${f(bh+10*STRW)}" rx="${f(9*STRW)}"`
        + ` fill="none" stroke="${COL.iterate}" stroke-width="${f(3*STRW)}"/>`);
      /* a node not reached yet: a faint dotted outline, so the frames of a
         growing tree keep one layout */
      if(n.dim){ g.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(bwS)}" height="${f(bh)}" rx="${f(6*STRW)}" fill="none"`
        + ` stroke="${COL.muted}" stroke-width="${f(1.3*STRW)}" stroke-dasharray="2 4" opacity=".6"/>`); return; }
      g.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(bwS)}" height="${f(bh)}" rx="${f(6*STRW)}" fill="${COL.plate}"`
        + ` stroke="${n.hot ? COL.iterate : ink}" stroke-width="${f((n.hot ? 2.6 : 1.7)*STRW)}"${n.pruned ? ' stroke-dasharray="6 4"' : ''}/>`);
      const ls = n.lines || [], lh = fs*1.32*LBLS, y0 = p[1] - lh*(ls.length-1)/2 + 0.36*fs*LBLS;
      ls.forEach((t, i) => L.push(texName(t, {xMid:p[0], baseline:y0 + i*lh, size:fs, color:ink, figW:W})));
      if(n.pruned){
        /* the cross sits just outside the upper right corner */
        const c = [x + bwS, y], r = 6*STRW;
        g.push(`<path d="M${f(c[0]-r)},${f(c[1]-r)}L${f(c[0]+r)},${f(c[1]+r)}M${f(c[0]-r)},${f(c[1]+r)}L${f(c[0]+r)},${f(c[1]-r)}"`
          + ` stroke="${COL.ink}" stroke-width="${f(2.2*STRW)}" stroke-linecap="round"/>`);
        if(n.reason) L.push(texName(n.reason, {xMid:p[0], baseline:y + bh + (n.ring ? 7*STRW : 0) + 23*LBLS, size:o.rfs || 14, color:COL.ink, figW:W}));
      }
      if(n.star){
        /* the incumbent: a star on the upper left corner */
        const cx = x, cy = y, R = 10*STRW, r = 4.3*STRW, pts = [];
        for(let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, q = i%2 ? r : R; pts.push(f(cx+q*Math.cos(a))+','+f(cy+q*Math.sin(a))); }
        g.push(`<polygon points="${pts.join(' ')}" fill="${COL.objective}" stroke="${COL.ink}" stroke-width="${f(1.1*STRW)}" stroke-linejoin="round"/>`);
      } });
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img"${o.aria ? ` aria-label="${esc(o.aria)}"` : ''} font-family="Inter,-apple-system,sans-serif">`
      + g.join('') + L.join('') + `</svg>`;
  }

  const API = { Axes, blocks, texName, stemTip, COL, ticks, fmt, niceStep, setTheme, decade, decades, TAB, graph, tree,
    feasible, vertices, lineBox, satisfies, clipPoly,
    hOverride:null, labelScale:()=>LBLS };
  return API;
})();

/* ---- general tableaux: Phase I, Phase II and Big-M (Module 4 on) -----------
   PLOT.TABP extends PLOT.TAB to the tableaux of a general linear program. It
   keeps the maximization convention: every objective row holds reduced costs,
   the most negative entry enters and the row is optimal when no entry is
   negative. Three forms of objective rows:
     - Phase I: a row `w` for max -W (W = sum of the artificial variables),
       shown above the row `z`; the `w` row drives the pivots.
     - Phase II and an ordinary run: the row `z` alone.
     - Big-M: the row `z` is a*M + b in every column, given as two rows of
       numbers, `m` (the coefficients of M) and `z` (the constants). A column
       may enter when its pair is lexicographically negative.
   `zl` labels the row `z`: 'z' for a maximization, '-z' for a minimization
   solved as max(-z). Numbers are exact fractions as in TAB.
   A spec: {cols, B, R:['1 0 1 | 3',…], z:'…', zl, w?, m?, e?, l?}. */
PLOT.TABP = (() => {
  const T = PLOT.TAB;
  /* one row 'a b | r' as fractions, the RHS last; null stays null */
  const row = s => s == null ? null : String(s).replace('|', ' ').trim().split(/\s+/).map(T.q);
  const parse = t => ({ cols:t.cols, B:t.B.slice(), R:t.R.map(row), z:row(t.z), w:row(t.w), m:row(t.m),
    zl:t.zl || 'z', e:t.e, l:t.l });
  /* TeX of a*M + b: 0, 3, M, -M, 2M+4, -M-5, \tfrac{1}{2}M-3 */
  function mTeX(a, b){
    a = T.q(a); b = T.q(b);
    if(!T.sgn(a)) return T.tex(b);
    const k = a[0] === 1 && a[1] === 1 ? '' : a[0] === -1 && a[1] === 1 ? '-' : T.tex(a);
    if(!T.sgn(b)) return k + 'M';
    return k + 'M' + (T.sgn(b) > 0 ? '+' : '-') + T.tex([Math.abs(b[0]), b[1]]);
  }
  /* a pair is negative when a < 0, or a = 0 and b < 0 */
  const lexNeg = (a, b) => T.sgn(a) < 0 || (!T.sgn(a) && T.sgn(b) < 0);
  const lexCmp = (P, j, k) => { const d = T.cmp(P.m[j], P.m[k]); return d ? d : T.cmp(P.z[j], P.z[k]); };
  /* the nonbasic columns that may enter: a negative entry of the driving row */
  function cand(P){
    const out = [];
    for(let j = 0; j < P.cols.length; j++){
      if(P.B.includes(P.cols[j])) continue;
      if(P.w ? T.sgn(P.w[j]) < 0 : P.m ? lexNeg(P.m[j], P.z[j]) : T.sgn(P.z[j]) < 0) out.push(j);
    }
    return out;
  }
  /* the most negative eligible column, ties to the smallest index; -1 if none.
     `allow(j)` can bar a column (an artificial that has left the basis) */
  function best(P, allow){
    const c = cand(P).filter(j => !allow || allow(j));
    const key = P.w ? (j, k) => T.cmp(P.w[j], P.w[k]) : P.m ? (j, k) => lexCmp(P, j, k) : (j, k) => T.cmp(P.z[j], P.z[k]);
    return c.length ? c.reduce((a, j) => key(j, a) < 0 ? j : a, c[0]) : -1;
  }
  /* the ratio test on column j: the smallest RHS / entry over positive
     entries, ties to the smallest column index of the basic variable */
  function leave(P, j){
    let r = -1;
    P.R.forEach((x, i) => {
      if(T.sgn(x[j]) <= 0) return;
      if(r < 0){ r = i; return; }
      const d = T.cmp(T.div(x[x.length-1], x[j]), T.div(P.R[r][P.R[r].length-1], P.R[r][j]));
      if(d < 0 || (!d && P.cols.indexOf(P.B[i]) < P.cols.indexOf(P.B[r]))) r = i;
    });
    return r;
  }
  /* the ratio of each row for column j (null: no limit) */
  const ratios = (P, j) => P.R.map(x => T.sgn(x[j]) > 0 ? { a:x[j], b:x[x.length-1], v:T.div(x[x.length-1], x[j]) } : null);
  /* one exact pivot: column j enters, row r leaves; every objective row is cleared */
  function pivot(P, j, r){
    const p = P.R[r][j], pr = P.R[r].map(v => T.div(v, p));
    const upd = x => x && x.map((v, k) => T.sub(v, T.mul(x[j], pr[k])));
    const R = P.R.map((x, i) => i === r ? pr : upd(x));
    const B = P.B.slice(); B[r] = P.cols[j];
    return { cols:P.cols, B, R, z:upd(P.z), w:upd(P.w), m:upd(P.m), zl:P.zl };
  }
  /* Phase II: the artificial columns and the row w are dropped */
  function drop(P){
    const keep = P.cols.map((c, j) => j).filter(j => !/^a_/.test(P.cols[j]));
    const cut = x => keep.map(j => x[j]).concat([x[x.length-1]]);
    return { cols:keep.map(j => P.cols[j]), B:P.B.slice(), R:P.R.map(cut), z:cut(P.z), w:null, m:null, zl:P.zl };
  }
  /* a parsed tableau back to its string spec */
  const str = x => x && (x.slice(0, -1).map(T.str).join(' ') + ' | ' + T.str(x[x.length-1]));
  function spec(P, e, l){
    const s = { cols:P.cols, B:P.B.slice(), R:P.R.map(str), z:str(P.z), zl:P.zl };
    if(P.w) s.w = str(P.w);
    if(P.m) s.m = str(P.m);
    if(e) s.e = e;
    if(l) s.l = l;
    return s;
  }

  /* The table: a real HTML table with `$…$` cell sources, typeset by the
     caller. o: {ratio:false, cap, label, cls} as in TAB.html. The Phase I
     row carries the class tab-w as well as tab-z. */
  function html(t, o = {}){
    const P = parse(t), je = P.cols.indexOf(P.e), il = P.B.indexOf(P.l);
    const show = o.ratio !== false && je >= 0, rs = show ? ratios(P, je) : [];
    const tag = w => `<span class="tab-tag">${w}</span>`;
    const head = `<tr><th scope="col">Basic</th>${P.cols.map((c, j) =>
        `<th scope="col"${j === je ? ' class="is-in"' : ''}>$${c}$${j === je ? tag('in') : ''}</th>`).join('')
      }<th scope="col" class="tab-rhs">RHS</th>${show ? '<th scope="col" class="tab-ratio">Ratio</th>' : ''}</tr>`;
    const cell = (s, j, i) => `<td${j === je ? ' class="is-in' + (i === il ? ' is-pivot' : '') + '"' : ''}>$${s}$</td>`;
    /* an objective row: its label, one cell a column, the RHS */
    const orow = (cls, lab, f) => `<tr class="${cls}"><th scope="row">$${lab}$</th>${P.cols.map((c, j) => cell(f(j), j, -1)).join('')
      }<td class="tab-rhs">$${f(P.cols.length)}$</td>${show ? '<td class="tab-ratio"></td>' : ''}</tr>`;
    let top = '';
    if(P.w) top += orow('tab-z tab-w', '-W', j => T.tex(P.w[j]));
    top += orow('tab-z', P.zl, P.m ? j => mTeX(P.m[j], P.z[j]) : j => T.tex(P.z[j]));
    const body = P.R.map((r, i) => `<tr${i === il ? ' class="is-out"' : ''}><th scope="row">$${P.B[i]}$${i === il ? tag('out') : ''}</th>${
        r.slice(0, -1).map((v, j) => cell(T.tex(v), j, i)).join('')}<td class="tab-rhs">$${T.tex(r[r.length-1])}$</td>${
        show ? `<td class="tab-ratio">${rs[i] ? '$' + T.ratioTeX(rs[i]) + '$' + (i === il ? tag('min') : '') : '<span class="tab-none">no limit</span>'}</td>` : ''}</tr>`).join('');
    return `<div class="tab-scroll"${o.label ? ` role="region" aria-label="${o.label}" tabindex="0"` : ''}><table class="tableau${o.cls ? ' ' + o.cls : ''}">${
      o.cap ? `<caption>${o.cap}</caption>` : ''}<thead>${head}</thead><tbody>${top}${body}</tbody></table></div>`;
  }

  /* The row operations of one pivot, as TeX lines: the pivot row divided by
     the pivot element, then every other row cleared. The row -W is R_W, the
     row z is R_0, and the constraint rows are R_1 to R_m. A Big-M multiplier
     a*M + b is written in brackets. */
  function ops(t){
    const P = parse(t), j = P.cols.indexOf(P.e), r = P.B.indexOf(P.l);
    if(j < 0 || r < 0) return [];
    const p = P.R[r][j], R = `R_{${r+1}}`, out = [];
    out.push(T.cmp(p, [1, 1]) === 0 ? `${R}&\\ \\text{stays: the pivot is }1`
      : `${R}&\\leftarrow ${R}\\div ${p[1] === 1 && p[0] < 0 ? '(' + T.tex(p) + ')' : T.tex(p)}`);
    const term = (name, f) => { const a = [Math.abs(f[0]), f[1]], m = a[0] === 1 && a[1] === 1 ? '' : T.tex(a);
      return `${name}&\\leftarrow ${name}${T.sgn(f) > 0 ? '-' : '+'}${m}${R}`; };
    if(P.w && T.sgn(P.w[j])) out.push(term('R_W', P.w[j]));
    if(P.m){
      /* no M part: an ordinary multiple */
      if(!T.sgn(P.m[j])){ if(T.sgn(P.z[j])) out.push(term('R_0', P.z[j])); }
      else {
        /* subtracting (aM+b) times the pivot row: shown as + or - the pair */
        const neg = lexNeg(P.m[j], P.z[j]);
        const a = neg ? T.sub([0, 1], P.m[j]) : P.m[j], b = neg ? T.sub([0, 1], P.z[j]) : P.z[j];
        out.push(`R_0&\\leftarrow R_0${neg ? '+' : '-'}(${mTeX(a, b)})${R}`);
      }
    } else if(T.sgn(P.z[j])) out.push(term('R_0', P.z[j]));
    P.R.forEach((x, i) => { if(i !== r && T.sgn(x[j])) out.push(term(`R_{${i+1}}`, x[j])); });
    return out;
  }
  const opsTeX = t => '\\begin{aligned}' + ops(t).join('\\\\') + '\\end{aligned}';

  return { parse, mTeX, lexNeg, cand, best, leave, ratios, pivot, drop, spec, html, ops, opsTeX };
})();
