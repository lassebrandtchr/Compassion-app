// Finder tekstlinjer med ét enkelt ord (enlige ord) i appens overskrifter og tekst.
// Kør: node tools/tjek-enlige-ord.js [url]   (kræver Playwright og en kørende server)
const { chromium, devices } = require('playwright');
const B = process.argv[2] || 'http://localhost:8765/';
const RUTER = ['#/', '#/cirkler', '#/lyt', '#/forloeb', '#/oevelser', '#/mig', '#/velkommen', '#/arbejdsbog'];
const SEL = 'h1,h2,h3,h4,legend,p,li,b,blockquote p,figcaption,.lead,.ctsp-t em,label>span,.track-txt small';
async function scan(p) {
  return p.evaluate(SEL => {
    const ud = [];
    const els = document.querySelectorAll(SEL);
    for (const el of els) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      if (el.closest('[aria-hidden="true"], .splash, nav.tabs, [hidden], details:not([open]) > div')) continue;
      const br = el.getBoundingClientRect(); if (br.right < 0 || br.left > innerWidth || !br.width) continue;
      if (el.querySelector('h1,h2,h3,p,li,div,button,small')) continue;
      const tekst = el.textContent.trim().replace(/\s+/g, ' ');
      const ord = tekst.split(' ');
      if (getComputedStyle(el).display === 'inline' && el.parentElement.closest('p,li,h1,h2,h3')) continue; // del af en større tekst
      if (ord.length < 3) continue;
      // mål hvert ords linje
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const linjer = new Map(); let n;
      while ((n = walker.nextNode())) {
        const re = /\S+/g; // hårde mellemrum skiller også ord ad: de står jo stadig på samme linje let m;
        while ((m = re.exec(n.data))) {
          const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
          const rs = r.getClientRects(), rc = rs[rs.length - 1]; // et ord med bindestreg kan deles: tæl det, hvor det slutter if (!rc || !rc.width) continue;
          const k = Math.round(rc.top / 4);
          linjer.set(k, (linjer.get(k) || []).concat(m[0]));
        }
      }
      const L = [...linjer.values()];
      if (L.length < 2) continue;
      const overskrift = /^H[1-4]$|LEGEND|^B$/.test(el.tagName);
      L.forEach((l, i) => {
        // Overskrift: et kort ord (≤4 bogstaver) må ikke stå alene. Tekst: sidste linje må ikke være ét ord.
        // Et langt ord alene kan ikke undgås på en smal skærm; et kort ord alene er en fejl.
        if (l.length === 1 && ((overskrift && l[0].replace(/[^\p{L}\d]/gu, '').length <= 4) || (!overskrift && i === L.length - 1 && l[0].replace(/[^\p{L}\d]/gu, '').length <= 11)) && !/^[\d–—-]+$/.test(l[0]))
          ud.push(`${el.tagName.toLowerCase()} linje ${i + 1}/${L.length}: »${l[0]}« i »${tekst.slice(0, 70)}«`);
      });
    }
    return ud;
  }, SEL);
}
(async () => {
  const b = await chromium.launch(); let alt = 0;
  for (const [navn, opt] of [['mobil 390', devices['iPhone 13']], ['lille mobil 360', { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }], ['pc 1440', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext({ ...opt, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    await p.goto(B); await p.evaluate(() => sessionStorage.setItem('splash', '1'));
    const fund = new Set();
    for (const r of RUTER) {
      await p.goto(B + r); await p.waitForTimeout(1500);
      const pages = await p.$$('.pg-page');
      if (pages.length) {
        for (let i = 0; i < pages.length; i++) {
          await p.evaluate(i => { document.querySelectorAll('.pg-page').forEach((s, k) => { if (k === i) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); }); document.querySelector('.pg-track').scrollLeft = i * document.querySelector('.pg-track').clientWidth; }, i);
          await p.waitForTimeout(60);
          (await scan(p)).forEach(x => fund.add(`${r} s${i + 1}: ${x}`));
        }
      } else (await scan(p)).forEach(x => fund.add(`${r}: ${x}`));
    }
    console.log(`\n== ${navn}: ${fund.size} enlige ord`); [...fund].forEach(x => console.log('  ' + x)); alt += fund.size;
    await ctx.close();
  }
  await b.close(); process.exit(alt ? 1 : 0);
})();
