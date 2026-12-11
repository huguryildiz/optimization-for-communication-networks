/* Lecture notes — block renderer */
(function(){
  /* Mathematics that does not parse is reported to the console before it falls
     back, so that a broken formula shows up in the build instead of on the page. */
  const OPT={strict:false,macros:{'\\d':'\\mathrm{d}','\\Ev':'\\mathcal{E}\\mathrm{v}','\\Od':'\\mathcal{O}\\mathrm{d}'}};
  const T=(s,d)=>{ try{ return katex.renderToString(s,Object.assign({displayMode:!!d,throwOnError:true},OPT)); }
      catch(e){ console.error('NOTES: mathematics is not valid TeX: '+s+' — '+e.message);
                try{ return katex.renderToString(s,Object.assign({displayMode:!!d,throwOnError:false},OPT)); }
                catch(e2){ return '<code>'+s+'</code>'; } } };
  const md = t => String(t==null?'':t)
      .replace(/\$\$([^$]+)\$\$/g,(m,a)=>T(a,true))
      /* a short formula and the punctuation after it never break apart (.mp in the
         stylesheet); a longer one is left free to wrap, so it cannot spill on a phone */
      .replace(/\$([^$]+)\$([.,;:?!)]?)/g,(m,a,p)=>p && a.length<=14 ? '<span class="mp">'+T(a,false)+p+'</span>' : T(a,false)+p);

  /* The course name, printed in the colophon of every document. */
  const COURSE = 'Optimization for Communication Networks';

  /* One version history for every printed document, newest first. It is set as
     a table on the last page of each. Add a row here for each new release. */
  window.DOC_HISTORY = [
    ['v0.1', 'December 2026', 'Working draft.']
  ];

  /* Cover artwork in page millimetres (210 x 297), drawn from what the course
     does: the wireless sensor network of Figure 1 on the course web page.
     Twelve battery-powered sensors send their packets to a base station
     (coral mast). The amber links carry the traffic of the max-lifetime linear
     program, wider where more packets flow; the faint links are the other
     radio links in range. Each battery shows the charge left at 60% of the
     network lifetime, so the drain is visibly shared.
     The data block (between the DATA and END markers) is a copy of the one in
     web/fig.js; verify/verify_cover.py checks the two are the same.
     Everything is plain vector with constant-opacity strokes and fills, so PDF
     viewers draw the cover at once: fades are stepped opacities, not masks. */
  const COVER_ART = ()=>{
    const f=v=>v.toFixed(2), f3=v=>v.toFixed(3);
    const lerp=(st,t)=>{ for(let i=1;i<st.length;i++) if(t<=st[i][0]){ const [t0,v0]=st[i-1],[t1,v1]=st[i];
      return v0+(v1-v0)*(t-t0)/(t1-t0); } return st[st.length-1][1]; };
    const vw=y=>lerp([[0,.25],[148.5,.6],[237.6,1],[297,.2]],y);                 /* grid fade */

    /* ---- the network, in model units: origin (ox,oy) in mm, k mm per unit */
    const D = /*DATA*/{"model":{"Eelec":5,"eps":10,"alpha":2,"Erx":5,"range":5.0,"E0":640000},"sink":[9.6,3.6],"sensors":[[7.6,5.4],[7.9,2.0],[6.0,3.6],[5.6,6.2],[5.4,1.2],[3.9,4.6],[3.7,2.4],[2.2,6.0],[1.8,3.6],[2.0,1.0],[0.6,5.2],[0.5,2.2]],"sp":[12,12,1,0,1,2,4,5,6,6,7,9],"lp":[[0,12,3.607316513],[1,12,4.608416754],[2,12,2.129246996],[3,0,0.6683544734],[3,12,1.092372426],[4,1,2.027337602],[4,12,0.5626473109],[5,0,1.938962039],[6,1,1.581079152],[7,3,0.7607268991],[7,5,0.9389620396],[8,2,1.129246996],[8,6,0.1710640653],[9,4,1.589984913],[9,6,0.4100150871],[10,7,0.6996889387],[10,8,0.3003110613],[11,9,1.0]]}/*END*/;
    const M=D.model, n=D.sensors.length, P=D.sensors.concat([D.sink]);      /* the sink last */
    const ox=24, oy=233, k=14, X=x=>ox+k*x, Y=y=>oy-k*y;
    const dist=(i,j)=>Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]);
    /* energy each sensor spends per round under the LP flows */
    const drain=new Array(n).fill(0);
    D.lp.forEach(([i,j,q])=>{ drain[i]+=(M.Eelec+M.eps*Math.pow(dist(i,j),M.alpha))*q; if(j<n) drain[j]+=M.Erx*q; });
    const life=M.E0/Math.max(...drain), level=drain.map(d=>1-d*.6*life/M.E0);  /* charge left at 60% of the lifetime */

    /* the other radio links in range, faint */
    const used=new Set(D.lp.map(([i,j])=>i+'-'+j));
    let radio='';
    for(let i=0;i<=n;i++) for(let j=i+1;j<=n;j++)
      if(dist(i,j)<=M.range && !used.has(i+'-'+j) && !used.has(j+'-'+i))
        radio+=`<line x1="${f(X(P[i][0]))}" y1="${f(Y(P[i][1]))}" x2="${f(X(P[j][0]))}" y2="${f(Y(P[j][1]))}"/>`;
    /* the LP links, wider where more packets flow, with one packet dot at the middle */
    let flow='', dots='';
    D.lp.forEach(([i,j,q])=>{ const x0=X(P[i][0]),y0=Y(P[i][1]),x1=X(P[j][0]),y1=Y(P[j][1]);
      flow+=`<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke-width="${f(.3+.16*q)}" stroke-opacity="${f3(.45+.1*Math.min(q,4))}"/>`;
      if(q>=.9) dots+=`<circle cx="${f((x0+x1)/2)}" cy="${f((y0+y1)/2)}" r=".75"/>`; });
    /* the sensors: a ring, and a battery under it filled to the charge left */
    let nodes='', bats='', fills='';
    for(let i=0;i<n;i++){ const x=X(P[i][0]), y=Y(P[i][1]), bw=7, bh=2, bx=x-bw/2, by=y+4;
      nodes+=`<circle cx="${f(x)}" cy="${f(y)}" r="2.3"/>`;
      bats+=`<rect x="${f(bx)}" y="${f(by)}" width="${bw}" height="${bh}" rx=".3"/><rect x="${f(bx+bw)}" y="${f(by+.55)}" width=".5" height=".9"/>`;
      fills+=`<rect x="${f(bx+.35)}" y="${f(by+.35)}" width="${f((bw-.7)*level[i])}" height="${f(bh-.7)}" fill="${level[i]>.5?'#8FD18A':'#E0B070'}"/>`; }
    /* the base station: a mast with radio arcs either side of the tip */
    const sx=X(D.sink[0]), sy=Y(D.sink[1]), tx=sx, ty=sy-4.2;
    let arcs='';
    for(const r of [3.2,5.6]){ const a=.32*Math.PI, c=Math.cos(a)*r, s=Math.sin(a)*r;
      arcs+=`<path d="M${f(tx+c)} ${f(ty-s)}A${r} ${r} 0 0 1 ${f(tx+c)} ${f(ty+s)}M${f(tx-c)} ${f(ty-s)}A${r} ${r} 0 0 0 ${f(tx-c)} ${f(ty+s)}"/>`; }
    const mast=`<path d="M${f(sx-3.2)} ${f(sy+5)}L${f(tx)} ${f(ty)}L${f(sx+3.2)} ${f(sy+5)}M${f(sx-1.9)} ${f(sy+1.4)}H${f(sx+1.9)}"/>${arcs}`;

    let grid='';
    for(let x=0;x<=210;x+=7.5) for(let y=0;y<297;y+=15)
      grid+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${Math.min(297,y+15)}" stroke-opacity="${f3(.07*vw(y+7.5))}"/>`;
    for(let y=oy%7.5;y<=297;y+=7.5) grid+=`<line x1="0" y1="${f(y)}" x2="210" y2="${f(y)}" stroke-opacity="${f3(.07*vw(y))}"/>`;

    return `<svg class="cv-art" viewBox="0 0 210 297" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<radialGradient id="cv-bg" cx="55%" cy="70%" r="78%"><stop offset="0" stop-color="#15384F"/><stop offset=".55" stop-color="#0D2337"/><stop offset="1" stop-color="#07111C"/></radialGradient>
</defs>
<rect width="210" height="297" fill="url(#cv-bg)"/>
<g stroke="#9FB6CC" stroke-width=".18">${grid}</g>
<g stroke="#C9D4DE" stroke-opacity=".16" stroke-width=".3" stroke-dasharray="1 1.2">${radio}</g>
<g stroke="#E0B070" stroke-linecap="round">${flow}</g>
<g fill="#F2C98A">${dots}</g>
<g fill="#07111C" stroke="#8AD6E0" stroke-width=".5">${nodes}</g>
<g fill="none" stroke="#C9D4DE" stroke-opacity=".6" stroke-width=".25">${bats}</g>
<g>${fills}</g>
<g fill="none" stroke="#E09A6A" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round">${mast}</g>
<circle cx="${f(tx)}" cy="${f(ty)}" r="1" fill="#E09A6A"/>
</svg>`;
  };

  /* State of one renderNotes call: the open chapter and section, the sections
     of each chapter for the contents, and the numbered figures and tables. */
  let S = null;
  const pg = id => `<span class="pg" data-target="${id}"></span>`;
  /* A list entry is the caption's first sentence: the caption explains the
     figure, the list only names it. The cut is made in the source text and
     never inside $...$, so no formula is split. `short` overrides it. */
  const firstSentence = s => { s=String(s); let m=false;
    for(let i=0;i<s.length;i++){ if(s[i]==='$') m=!m;
      else if(!m && s[i]==='.' && (i===s.length-1 || s[i+1]===' ')) return s.slice(0,i+1); }
    return s; };
  const caption = (it, kind) => {
    if(!S || !S.captions || !S.ch) return {id:'', html:it.cap?`<figcaption>${md(it.cap)}</figcaption>`:''};
    const L = kind==='Figure' ? S.lof : S.lot, n = L.filter(e=>e.ch===S.ch).length + 1,
          num = S.ch+'.'+n, id = (kind==='Figure'?'fig-':'tab-')+S.ch+'-'+n;
    if(!it.cap) console.warn('NOTES: '+kind+' '+num+' has no caption');
    L.push({ch:S.ch, num, id, text: it.short || (it.cap ? firstSentence(it.cap) : S.sec)});
    return {id:` id="${id}"`, html:`<figcaption><span class="fl">${kind} ${num}</span>${it.cap?' '+md(it.cap):''}</figcaption>`};
  };
  /* Callout and worked-example icons: one 24-unit stroke set, drawn in the
     colour of the title they sit in. */
  const ICONS = {
    note: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.6v.01"/>',
    warn: '<path d="M12 3.6 2.6 20h18.8z"/><path d="M12 10v4.6M12 17.4v.01"/>',
    err:  '<circle cx="12" cy="12" r="9.5"/><path d="m8.6 8.6 6.8 6.8m0-6.8-6.8 6.8"/>',
    ok:   '<circle cx="12" cy="12" r="9.5"/><path d="m7.6 12.4 3 3 5.8-6.2"/>',
    ex:   '<path d="M4 20h4L19.2 8.8l-4-4L4 16z"/><path d="m13.4 6.6 4 4"/>'
  };
  const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;

  const R = {
    page:   ()=>'</div><div class="page">',
    /* The mark comes from `assets/icon.svg`, injected by whichever builder
       made this page. One drawing, three documents. */
    title:  b=>`<div class="title"><div class="mark">${window.ICON_SVG||''}</div><p class="kicker">${md(b.kicker)}</p>
       <h1 class="doc">${md(b.text)}</h1>${b.sub?`<p class="lead">${md(b.sub)}</p>`:''}
       ${b.meta?`<div class="meta">${b.meta.map(([k,v])=>`<div><b>${md(k)}</b>${md(v)}</div>`).join('')}</div>`:''}</div>`,
    /* The front cover is a full-bleed page of its own (named page `cover`, no
       margins, so no running footer). Its artwork is COVER_ART above. */
    cover:  b=>`<div class="cover">${COVER_ART()}
       <div class="cv-top"><div class="mark">${window.ICON_SVG||''}</div><p class="kicker">${md(b.kicker)}</p></div>
       <div class="cv-title"><h1 class="doc">${md(b.text)}</h1><div class="cv-rule"></div>
       ${b.sub?`<p class="cv-sub">${md(b.sub)}</p>`:''}</div>
       <div class="cv-author"><p class="cv-name">Hüseyin Uğur Yıldız</p>
       <p>IEEE Senior Member</p><p>Associate Professor of Electrical and Electronics Engineering</p>
       <p>TED University, Ankara, Türkiye</p></div>
       <div class="cv-foot">${b.foot?`<div class="cv-ed">${md(b.foot)}</div>`:''}
       <div class="cv-credit">© 2026 <a href="https://huguryildiz.com/">huguryildiz.com</a> · Course content: <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></div></div></div>`,
    /* Last-page colophon: document name, version, licence. */
    colophon: b=>`<div class="colophon"><div class="mark">${window.ICON_SVG||''}</div>
       <p class="cl-doc">${COURSE} &middot; ${md(b.doc)}</p>
       <table class="cl-hist"><tr><th>Version</th><th>Date</th><th>Changes</th></tr>${
         window.DOC_HISTORY.map(([v,d,c])=>`<tr><td>${md(v)}</td><td>${md(d)}</td><td>${md(c)}</td></tr>`).join('')}</table>
       <p>© 2026 <a href="https://huguryildiz.com/">huguryildiz.com</a> · Course content: <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></p></div>`,
    /* A numbered heading opens a chapter: its key is the last word of `num`
       (CHAPTER 1 -> 1, APPENDIX A -> A), its id is `ch-<key>`, and the figure
       and table counters restart. A numbered h2 gets the id `sec-<num>`. The
       contents rows, the lists and the PDF bookmarks all point at these ids. */
    h1:     b=>{ let num='', id='';
       if(b.num){ const w=String(b.num).trim().split(/\s+/), k=w.pop();
         if(S){ S.ch=k; S.sec=b.text; S.secs[k]=[]; S.chs.push({k,w:w.join(' '),text:b.text}); }
         id=` id="ch-${k}"`; num=`<span class="num"><span class="w">${md(w.join(' '))}</span><span class="k">${md(k)}</span></span>`; }
       return `<h1${b.num?' class="ch"':''}${id}>${num}${md(b.text)}</h1>${b.rule!==false?'<hr class="thick">':''}`; },
    h2:     b=>{ if(S){ S.sec=b.text; if(b.num&&S.ch) S.secs[S.ch].push({num:b.num,text:b.text}); }
       return `<h2${b.num?` id="sec-${b.num}"`:''}>${b.num?`<span class="num">${b.num}</span>`:''}${md(b.text)}</h2>`; },
    h3:     b=>`<h3>${md(b.text)}</h3>`,
    p:      b=>`<p${b.lead?' class="lead"':''}>${md(b.text)}</p>`,
    ul:     b=>`<ul>${b.items.map(i=>`<li>${md(i)}</li>`).join('')}</ul>`,
    ol:     b=>`<ol>${b.items.map(i=>`<li>${md(i)}</li>`).join('')}</ol>`,
    eq:     b=>`<div class="eq ${b.big?'big':''}">${T(b.tex,true)}</div>`,
    eqbox:  b=>`<div class="eqbox">${b.cap?`<div class="cap">${md(b.cap)}</div>`:''}
       ${(Array.isArray(b.tex)?b.tex:[b.tex]).map(t=>`<div class="eq ${b.big?'big':''}">${T(t,true)}</div>`).join('')}
       ${b.after?`<div class="after">${md(b.after)}</div>`:''}</div>`,
    box:    b=>{ const i=ico(ICONS[b.kind]?b.kind:'note'), body=md(b.html);
       return `<div class="box ${b.kind||''}">${b.hd?`<span class="t">${i}${md(b.hd)}</span>${body}`:body.replace('<span class="t">','<span class="t">'+i)}</div>`; },
    ex:     b=>`<div class="ex"><div class="h">${ico('ex')}${md(b.hd||'Example')}</div><dl>${
       b.rows.map(([k,v])=>`<dt>${md(k)}</dt><dd>${md(v)}</dd>`).join('')}</dl></div>`,
    fig:    b=>{ const c=caption(b,'Figure');
       return `<figure${c.id}>${typeof b.svg==='function'?b.svg():b.svg}
       ${c.html}</figure>`; },
    figrow: b=>`<div class="figrow ${b.n===3?'three':'two'}">${b.items.map(it=>{ const c=caption(it,'Figure');
       return `<figure${c.id}>${typeof it.svg==='function'?it.svg():it.svg}${c.html}</figure>`; }).join('')}</div>`,
    /* A table's caption sits above it, as a table's caption does in print. */
    table:  b=>{ const c=caption(b,'Table'), t=`<table>${b.head?`<tr>${b.head.map(h=>`<th>${md(h)}</th>`).join('')}</tr>`:''}
       ${b.rows.map(r=>`<tr>${r.map(c=>`<td>${md(c)}</td>`).join('')}</tr>`).join('')}</table>`;
       return c.html?`<figure class="tbl"${c.id}>${c.html}${t}</figure>`:t; },
    /* A contents row is number, title, summary and — where the same material is
       developed at length in the course textbook — an anchor into it. The anchor
       always carries its `PO` marker: these chapter numbers and the textbook's do
       not agree, and a bare section mark would read as one of these.
       The anchor is written before the summary so that grid auto-placement puts
       it on the title line; the summary then spans the two columns beneath.
       Each row links to its chapter and carries an empty page-number slot that
       notes/topdf.js fills when it prints; the sections of the chapter are
       listed under it once the whole document has been rendered. */
    toc:    b=>`<div class="toc"><!--TOCFRONT-->${b.items.map(([n,t,s,a])=>{ const k=String(n).trim();
       return `<div class="c"><div class="n">${md(n)}</div><a class="t" href="#ch-${k}">${md(t)}</a>${
         `<div class="a">${a?md(a):''}</div>`}${pg('ch-'+k)}<div class="s">${md(s)}</div><!--TOCSEC:${k}--></div>`; }).join('')}</div>`,
    lists:  ()=>'<!--LISTS-->',
    hr:     ()=>'<hr>',
    q:      b=>`<div class="q"><span class="n">${b.n}</span> ${md(b.text)}${
       b.ans?`<div class="ans">Answer: ${md(b.ans)}</div>`:''}</div>`,
    raw:    b=>b.html
  };

  /* The three document editions build their own blocks from CONTENT, so they need
     the same inline renderer the block types use. One renderer, one behaviour. */
  window.renderInline = md;

  /* With `captions` on (the lecture notes), every figure and table inside a
     chapter is numbered by chapter, and a List of Figures and a List of Tables
     are set on their own pages between the contents and Chapter 1. */
  window.renderNotes = function(blocks, host, opts){
    opts = opts || {};
    S = {captions:!!opts.captions, ch:null, sec:'', chs:[], secs:{}, lof:[], lot:[]};
    const first = blocks.findIndex(b=>b.t==='h1' && b.num);
    if(S.captions && first>0) blocks = blocks.slice(0,first).concat([{t:'lists'},{t:'page'}], blocks.slice(first));
    let html = '<div class="page">' + blocks.map(b=>{
      const f=R[b.t]; return f?f(b):'';
    }).join('') + '</div>';
    const row = (cls,n,text,id) => `<a class="${cls}" href="#${id}"><span class="ln">${n}</span><span class="lt">${md(text)}</span><span class="ld"></span>${pg(id)}</a>`;
    const list = (L,id,title) => `<h1 id="${id}">${title}</h1><hr class="thick"><div class="lol">${S.chs.map(c=>{
      const e=L.filter(x=>x.ch===c.k); return e.length?`<div class="lg">${md(c.w)} ${md(c.k)} &middot; ${md(c.text)}</div>`+
        e.map(x=>row('lr',x.num,x.text,x.id)).join(''):''; }).join('')}</div>`;
    const front = [S.lof.length&&['lof','List of Figures'], S.lot.length&&['lot','List of Tables']].filter(Boolean);
    html = html
      .replace(/<!--TOCSEC:([^>]*?)-->/g, (m,k)=>(S.secs[k]||[]).map(x=>row('sr',x.num,x.text,'sec-'+x.num)).join(''))
      .replace('<!--TOCFRONT-->', S.captions ? front.map(([id,t])=>
        `<div class="c fm"><div class="n"></div><a class="t" href="#${id}">${t}</a><div class="a"></div>${pg(id)}</div>`).join('') : '')
      .replace('<!--LISTS-->', front.map(([id,t])=>list(id==='lof'?S.lof:S.lot,id,t)).join(R.page()));
    host.innerHTML = html;
    S = null;
  };
})();
