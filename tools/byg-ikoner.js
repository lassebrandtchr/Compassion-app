// Bygger app-ikonerne ud fra logoets vektormærke (samme stier som splash i index.html).
// Kør: node tools/byg-ikoner.js  (kræver Playwright/Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MARK = `<g fill="none" stroke="#E1164F" stroke-width="21" stroke-linecap="round" stroke-linejoin="round">
<path d="M156,287 L77,209 C26,157 37,74 100,40 C155,12 212,42 238,86 C262,46 310,17 360,31 C410,46 424,96 425,125"/>
<circle cx="426" cy="148" r="22"/>
<path d="M156,287 C188,262 248,262 270,306 C278,324 278,342 275,355"/>
<path d="M166,279 C118,308 114,385 190,421"/></g>
<g fill="#E1164F"><circle cx="275" cy="355" r="15"/><circle cx="190" cy="421" r="15"/></g>`;
// skivens centrum i mærkets koordinater: (682-440, 348-130) = (242, 218), r=316
function svg({ rx = 112, disc = 200 }) {
  const s = disc / 316;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="#CDE6F1"/>` +
    `<circle cx="256" cy="256" r="${disc}" fill="#fff"/>` +
    `<g transform="translate(256 262) scale(${s.toFixed(4)}) translate(-242 -218)">${MARK}</g></svg>`;
}
(async () => {
  const normal = svg({ rx: 112, disc: 206 }), maskable = svg({ rx: 0, disc: 180 }), flat = svg({ rx: 0, disc: 206 });
  fs.writeFileSync(path.join(ROOT, 'icons/icon.svg'), normal);
  const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
  const render = async (s, size, out) => {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${s}`);
    await p.screenshot({ path: path.join(ROOT, out), omitBackground: true });
    console.log('skrev', out);
  };
  await render(normal, 192, 'icons/icon-192.png');
  await render(normal, 512, 'icons/icon-512.png');
  await render(maskable, 512, 'icons/maskable-512.png');
  await render(flat, 180, 'icons/apple-touch-icon.png');
  await b.close();
})();
