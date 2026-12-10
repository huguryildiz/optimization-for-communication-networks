/* ==========================================================================
   web/sitecheck.js — what the published site actually renders.

   `build-site.js` asserts over the text of the files it writes. This opens
   them in a browser and asserts over the pages they produce, which is the
   only place the two questions that matter can be answered: does the
   sanitised artifact still run, and can the removed edition be reached.

   Run it the way the other Playwright gates are run:
       cd build && node pw.js ../web/sitecheck.js
   ========================================================================== */

const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const SITE = path.join(__dirname, '..', 'site');
const url = f => 'file://' + path.join(SITE, f);
const problems = [];
const note = m => console.log('  ' + m);

(async () => {
  const browser = await chromium.launch();
  let facts = {};   // what the artifact holds, for the cover's row of facts

  /* ---------------------------------------------------- the artifact ---- */
  {
    const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(url('Optimization_for_Communication_Networks.html'));
    await page.waitForTimeout(1200);

    const scenes = await page.evaluate(() => APP.scenes().map(s => ({ id: s.id, steps: s.steps || 0 })));
    note('artifact loaded · ' + scenes.length + ' scenes');
    facts = await page.evaluate(() => {
      /* the code banks are top-level consts, reached by an indirect eval in global scope */
      const bank = n => { try { return (0, eval)('CODE_BANKS_M' + n); } catch (e) { return {}; } };
      const per = {};
      CONTENT.MODULES.forEach((m, i) => {
        const sc = APP.scenes().filter(s => s.module === m.id);
        per[m.id] = { scenes: sc.length,
          labs: sc.filter(s => /-lab-[a-z]+$/.test(s.id)).length,
          programs: Object.values(bank(i)).reduce((a, v) => a + v.length, 0),
          questions: CONTENT.DRILL.filter(q => q.module === m.id).length };
      });
      const sum = k => Object.values(per).reduce((a, p) => a + p[k], 0);
      return { modules: CONTENT.MODULES.length, scenes: APP.scenes().length,
        labs: sum('labs'), programs: sum('programs'), questions: CONTENT.DRILL.length, per };
    });
    /* every module opens with at least one scene */
    if (scenes.length < facts.modules) problems.push('only ' + scenes.length + ' scenes loaded for ' + facts.modules + ' modules');

    /* The control is gone. */
    if (await page.$('#btn-edition')) problems.push('the edition button is still in the toolbar');

    /* The shortcut does nothing. */
    await page.keyboard.press('i');
    await page.waitForTimeout(200);
    const ed = await page.evaluate(() => document.body.getAttribute('data-edition'));
    if (ed === 'instructor') problems.push('pressing I still enters the instructor edition');
    note('after pressing I the edition is ' + ed);

    /* Forcing the flag by hand reveals nothing, because nothing is there. */
    const forced = await page.evaluate(() => {
      document.body.setAttribute('data-edition', 'instructor');
      const vis = [].concat(
        [...document.querySelectorAll('.instr')],
        [...document.querySelectorAll('.instr-inline')]
      ).filter(e => e.textContent.trim().length);
      const out = vis.slice(0, 3).map(e => e.textContent.trim().slice(0, 80));
      document.body.setAttribute('data-edition', 'student');
      return out;
    });
    if (forced.length) problems.push('instructor material is still in the page: ' + forced.join(' | '));

    /* It still walks. Every scene, at its last reveal state. */
    let steps = 0, katex = 0, literal = 0;
    for (const s of scenes) {
      await page.evaluate(([id, st]) => { APP.goId(id, st); }, [s.id, s.steps]);
      await page.waitForTimeout(6);
      const r = await page.evaluate(() => {
        const host = document.getElementById('scene-host');
        const bad = host.querySelectorAll('.katex-error').length;
        const txt = [...host.querySelectorAll('*')]
          .filter(e => !e.closest('.katex'))
          .map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''))
          .join(' ');
        return { bad, lit: /\$[^$]{1,120}\$/.test(txt) };
      });
      katex += r.bad;
      if (r.lit) literal++;
      steps++;
    }
    note('walked ' + steps + ' scenes · katex errors ' + katex + ' · scenes with literal $...$ ' + literal);
    if (katex) problems.push(katex + ' KaTeX error node(s) in the sanitised artifact');
    if (literal) problems.push(literal + ' scene(s) render mathematics as source text');

    /* The practice questions still carry their solutions, and no question
       carries a teaching note or a source reference. Every module's pager is
       walked from the first question to the last, because it is the opened
       solution that would show a teaching note if one survived. */
    let pages = 0, solutions = 0, teaching = 0, refs = 0;
    const mods = await page.evaluate(() => [...new Set(CONTENT.DRILL.map(q => q.module))].sort());
    const total = await page.evaluate(() => CONTENT.DRILL.length);
    for (const m of mods) {
      await page.evaluate(id => { APP.goId(id, 0); }, m.toLowerCase() + '-drill');
      await page.waitForTimeout(120);
      const n = await page.evaluate(mm => CONTENT.DRILL.filter(q => q.module === mm).length, m);
      if (!n) { problems.push('module ' + m + ' has no practice questions'); continue; }
      for (let i = 0; i < n; i++) {
        const b = await page.$('#scene-host .drill [data-sol]');
        if (b) { await b.click(); await page.waitForTimeout(90); }
        else problems.push('question ' + m + ' #' + (i + 1) + ' has no solution button');
        const r = await page.evaluate(() => {
          const h = document.getElementById('scene-host');
          return {
            sol: h.querySelectorAll('.drill .note.ok').length,
            teach: /Teaching note/i.test(h.textContent),
            ref: /·\s*ref\s|\[ref\s/i.test(h.textContent)
          };
        });
        solutions += r.sol; if (r.teach) teaching++; if (r.ref) refs++;
        pages++;
        const nx = await page.$('#scene-host .dr-pager [data-step="1"]:not([disabled])');
        if (!nx) break;
        await nx.click(); await page.waitForTimeout(90);
      }
    }
    note('walked ' + pages + ' questions · solutions shown ' + solutions
         + ' · teaching notes ' + teaching + ' · source refs ' + refs);
    if (pages < total) problems.push('only ' + pages + ' of ' + total + ' questions were reached');
    if (teaching) problems.push(teaching + ' question(s) still show a teaching note');
    if (refs) problems.push(refs + ' question(s) still show a source reference');

    if (errors.length) problems.push(errors.length + ' console error(s): ' + errors[0]);
    note('console errors ' + errors.length);
    await page.close();
  }

  /* --------------------------------------------------------- the cover -- */
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(url('index.html'));
    /* The document images are lazy and sit below a 300vh pinned frame, so they
       only start loading once the page has been scrolled to them; decode()
       on an image that never starts would wait for ever. */
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(__dirname, '..', 'shots', 'cover-light.png') });

    await page.screenshot({ path: path.join(__dirname, '..', 'shots', 'cover-full.png'),
                            fullPage: true });

    /* Every link on the cover resolves to a file that was published. */
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')));
    const files = hrefs.filter(h => !/^https?:/.test(h) && !h.startsWith('#') && h !== '/');
    const anchors = hrefs.filter(h => h.startsWith('#'));
    const missing = files.filter(h => !fs.existsSync(path.join(SITE, h)));
    const dangling = [];
    for (const a of anchors)
      if (!(await page.$(a))) dangling.push(a);
    note('cover links ' + files.length + ' files (missing ' + missing.length + '), '
         + anchors.length + ' anchors (dangling ' + dangling.length + ')');
    if (missing.length) problems.push('cover links to files that were not published: ' + missing.join(', '));
    if (dangling.length) problems.push('cover links to sections that do not exist: ' + dangling.join(', '));

    /* The row of facts under the figure states what the artifact holds. Each
       number is written into the published index.html by build-site.js and
       counted again here in the browser, so the two counts check each other. */
    const shown = await page.evaluate(() => Object.fromEntries(
      [...document.querySelectorAll('[data-fact]')].map(b => [b.dataset.fact, +b.textContent])));
    const keys = Object.keys(shown);
    note('cover facts ' + keys.map(k => k + ' ' + shown[k] + '/' + facts[k]).join(' · '));
    if (keys.length !== 4) problems.push('the cover shows ' + keys.length + ' facts, not 4');
    for (const k of keys)
      if (shown[k] !== facts[k]) problems.push('the cover says ' + shown[k] + ' ' + k + '; the artifact has ' + facts[k]);
    if (facts.scenes !== Object.values(facts.per).reduce((a, p) => a + p.scenes, 0))
      problems.push('some scenes belong to no module');

    /* Each module's line ("30 scenes · 12 Python programs · 10 questions") is
       read back as numbers, a kind left out counting as zero. */
    const lines = await page.evaluate(() => Object.fromEntries(
      [...document.querySelectorAll('[data-mod]')].map(p => [p.dataset.mod, p.textContent])));
    const KIND = { scenes: /(\d+) scenes?\b/, labs: /(\d+) laborator/, programs: /(\d+) Python program/, questions: /(\d+) questions?\b/ };
    let modBad = 0;
    for (const [id, want] of Object.entries(facts.per)) {
      if (lines[id] == null) { problems.push('the cover has no line for module ' + id); modBad++; continue; }
      for (const [k, re] of Object.entries(KIND)) {
        const m = re.exec(lines[id]), got = m ? +m[1] : 0;
        if (got !== want[k]) { problems.push('the cover says ' + got + ' ' + k + ' for ' + id + '; the artifact has ' + want[k]); modBad++; }
      }
    }
    note('cover module lines ' + Object.keys(lines).length + ' · mismatches ' + modBad);

    /* The three document cards each open a published PDF in a new tab, never the
       instructor edition, and each card's page images load. */
    const cards = await page.evaluate(() => [...document.querySelectorAll('.doc')].map(a => ({
      href: a.getAttribute('href'),
      newTab: a.target === '_blank' && !a.hasAttribute('download'),
      imgs: [...a.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth > 0).length
    })));
    note('cover cards ' + cards.length + ' · with both images ' + cards.filter(c => c.imgs === 2).length);
    if (cards.length !== 3) problems.push('the cover shows ' + cards.length + ' document cards, not 3');
    for (const c of cards) {
      if (/instructor/i.test(c.href)) problems.push('a cover card links the instructor edition');
      if (!/\.pdf$/i.test(c.href) || !c.newTab) problems.push('the ' + c.href + ' card is not a PDF that opens in a new tab');
      if (c.imgs !== 2) problems.push('an image on the ' + c.href + ' card did not load');
    }

    if (errors.length) problems.push('cover console error(s): ' + errors[0]);
    note('cover console errors ' + errors.length);
    await page.close();
  }

  /* --------------------------------------------------- the four editions */
  /* The floor is per document and catches a render that came out empty, not
     a document that is short: the workbook has a cover, a contents page and a
     colophon before any question exists. The laboratory sheets are checked
     once they are published. */
  const FLOOR = {
    'Lecture_Notes.html': 10000,
    'Student_Workbook.html': 500,
    'Formula_Reference.html': 5000,
    'Laboratory_Sheets.html': 5000
  };
  for (const f of Object.keys(FLOOR).filter(f => fs.existsSync(path.join(SITE, f)))) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url(f));
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({
      chars: document.body.innerText.length,
      katex: document.querySelectorAll('.katex-error').length,
      teach: /Teaching note|Not for distribution/i.test(document.body.innerText)
    }));
    note(f + ' · ' + r.chars + ' characters · katex errors ' + r.katex + ' · instructor text ' + r.teach);
    if (r.chars < FLOOR[f]) problems.push(f + ' rendered ' + r.chars
      + ' characters, below its floor of ' + FLOOR[f]);
    if (r.katex) problems.push(f + ' has ' + r.katex + ' KaTeX error node(s)');
    if (r.teach) problems.push(f + ' carries instructor material');
    if (errors.length) problems.push(f + ' console error(s): ' + errors[0]);
    await page.close();
  }

  await browser.close();
  console.log('\nPROBLEMS: ' + (problems.length ? '\n  - ' + problems.join('\n  - ') : 'none'));
  process.exit(problems.length ? 1 : 0);
})();
