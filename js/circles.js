// De tre cirkler: træk op/ned eller brug + og −.
import { $, $$, esc, clamp, vibrate } from './util.js';

export const KEYS = ['threat', 'drive', 'soothing'];
export const META = {
  threat: { name: 'Trussel', desc: 'Knyttet til angst, frygt og vrede.' },
  drive: { name: 'Drivkraft', desc: 'Knyttet til motivation, fokus og præstation.' },
  soothing: { name: 'Beroligelse', desc: 'At føle sig jordforbundet, forbundet eller rolig.' }
};
const ORDER = ['drive', 'soothing', 'threat'];
export const POS = { drive: [102, 100], soothing: [298, 100], threat: [200, 274] };
export const R = v => 22 + v * 0.7;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HINT = 'Træk en cirkel op for at gøre den større, ned for mindre — eller brug + og −.';

export function circlePath(k, r, t = 0) {
  const [cx, cy] = POS[k], ph = { threat: 0, drive: 2.1, soothing: 4.2 }[k];
  const rr = r * (1 + 0.014 * Math.sin(t * 1.2 + ph));
  return `M${cx - rr} ${cy}a${rr} ${rr} 0 1 0 ${rr * 2} 0a${rr} ${rr} 0 1 0 ${-rr * 2} 0Z`;
}
export function miniCircles(e) {
  return `<svg viewBox="0 0 400 380" aria-hidden="true" class="mini-c">${ORDER.map(k => `<path d="${circlePath(k, R(e[k]))}" class="c-${k}" stroke-width="6"/>`).join('')}</svg>`;
}

// Live, animerede cirkler. vals er et objekt der muteres; onChange kaldes ved ændring.
export function liveCircles(svgId, vals, { interactive = false, onChange = () => {}, onSelect = () => {} } = {}) {
  const disp = { threat: 0, drive: 0, soothing: 0 }, vel = { threat: 0, drive: 0, soothing: 0 };
  if (RM) KEYS.forEach(k => disp[k] = R(vals[k]));
  const html = `<svg id="${svgId}" class="circles${interactive ? ' live' : ''}" viewBox="0 0 400 380" role="${interactive ? 'group' : 'img'}" aria-label="Tre cirkler">${ORDER.map(k => `<g data-k="${k}" ${interactive ? `tabindex="0" role="slider" aria-label="${META[k].name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${vals[k]}"` : ''}><path class="c-${k}"/>${interactive ? `<path class="arw" d="M${POS[k][0] - 9} ${POS[k][1] - 6}l9-9 9 9M${POS[k][0] - 9} ${POS[k][1] + 6}l9 9 9-9"/>` : ''}</g>`).join('')}</svg>`;
  let raf = 0, drag = null, svg = null;

  function frame(ts) {
    if (!svg || !svg.isConnected) { raf = 0; return; }
    const t = RM ? 0 : ts / 1000;
    for (const k of KEYS) {
      const target = R(vals[k]);
      vel[k] += (target - disp[k]) * 0.085; vel[k] *= 0.76; disp[k] += vel[k];
      svg.querySelector(`g[data-k="${k}"] path`).setAttribute('d', circlePath(k, Math.max(1, disp[k]), t));
    }
    raf = requestAnimationFrame(frame);
  }
  function set(k, v) {
    v = clamp(Math.round(v), 0, 100); if (v === vals[k]) return;
    vals[k] = v; svg?.querySelector(`g[data-k="${k}"]`)?.setAttribute('aria-valuenow', v);
    if (v === 0 || v === 100) vibrate(10);
    onChange(k, v);
  }
  function mount() {
    svg = document.getElementById(svgId);
    if (!raf) raf = requestAnimationFrame(frame);
    if (!interactive) return;
    const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
    svg.addEventListener('pointerdown', e => {
      const g = e.target.closest('g[data-k]'); if (!g) return;
      drag = { k: g.dataset.k, id: e.pointerId, y0: pt(e).y, v0: vals[g.dataset.k] };
      $$('g', svg).forEach(x => x.classList.toggle('on', x === g));
      onSelect(drag.k);
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* */ }
      e.preventDefault();
    });
    svg.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) set(drag.k, drag.v0 + (drag.y0 - pt(e).y) / 1.3); });
    const end = e => { if (drag && e.pointerId === drag.id) { drag = null; $$('g', svg).forEach(x => x.classList.remove('on')); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    $$('g', svg).forEach(g => {
      g.addEventListener('focus', () => onSelect(g.dataset.k));
      g.addEventListener('keydown', e => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key]; if (d) { set(g.dataset.k, vals[g.dataset.k] + d); e.preventDefault(); } });
    });
  }
  const bloom = f => KEYS.forEach(k => disp[k] *= f);
  return { html, mount, set, bloom };
}

// Hele check-in-skærmen.
export function checkinUI(vals, notes) {
  return `
  <div class="stage" id="stage"></div>
  <div class="lab hint" id="lab"><h3 id="ln"></h3><p id="ld">${HINT}</p></div>
  <div class="steps">${KEYS.map(k => `<div class="step" data-c="${k}"><b>${META[k].name}</b><output id="o-${k}">${vals[k]}</output><div><button data-s="${k}" data-d="-5" aria-label="${META[k].name} mindre">−</button><button data-s="${k}" data-d="5" aria-label="${META[k].name} større">+</button></div></div>`).join('')}</div>
  <details class="card notes" id="notes" ${notes.n1 || notes.n2 ? 'open' : ''}><summary>Tilføj en note <span>valgfri</span></summary><div class="nb">
    <label>Hvad fyldte i dag?<textarea id="n1" placeholder="Et par ord er nok …">${esc(notes.n1)}</textarea></label>
    <label>Hvad ville en venlig ven sige til dig lige nu?<textarea id="n2" placeholder="Skriv det, som du ville sige det til en, du holder af …">${esc(notes.n2)}</textarea></label>
  </div></details>`;
}
export function bindCheckin(vals, notes) {
  let lastK = null, swapT;
  const showLabel = k => {
    const lab = $('#lab'); if (!lab) return;
    const fill = () => {
      if (!$('#ln')) return;
      if (k) { lab.classList.remove('hint'); $('#ln').innerHTML = `${META[k].name}<small id="lv">${vals[k]}</small>`; $('#ld').textContent = META[k].desc; }
      else { lab.classList.add('hint'); $('#ln').textContent = ''; $('#ld').textContent = HINT; }
    };
    if (lastK === k) { fill(); return; }
    lastK = k; lab.classList.add('swap'); clearTimeout(swapT);
    swapT = setTimeout(() => { fill(); lab.classList.remove('swap'); }, 170);
  };
  const c = liveCircles('cv', vals, {
    interactive: true,
    onSelect: showLabel,
    onChange: (k, v) => { const o = $('#o-' + k); if (o) o.textContent = v; const lv = $('#lv'); if (lv && lastK === k) lv.textContent = v; }
  });
  $('#stage').innerHTML = c.html; c.mount();
  $$('.step button').forEach(b => {
    const k = b.dataset.s, d = +b.dataset.d; let rep = null;
    const step = () => { showLabel(k); c.set(k, vals[k] + d); };
    const stop = () => { clearTimeout(rep); clearInterval(rep); rep = null; };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); rep = setTimeout(() => { rep = setInterval(step, 110); }, 420); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(x => b.addEventListener(x, stop));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } });
  });
  $('#n1').addEventListener('input', e => notes.n1 = e.target.value);
  $('#n2').addEventListener('input', e => notes.n2 = e.target.value);
  return c;
}

export function reflection(e, prev) {
  const v = { threat: e.threat, drive: e.drive, soothing: e.soothing };
  const s = [...KEYS].sort((a, b) => v[b] - v[a]), top = s[0], spread = v[s[0]] - v[s[2]];
  let change = '';
  if (prev) { const d = e.soothing - prev.soothing; if (Math.abs(d) >= 8) change = ` Beroligelse er ${d > 0 ? 'steget' : 'faldet'} ${Math.abs(d)} siden sidst.`; }
  if (spread < 15) return { c: 'soothing', top: 'balance', title: 'Dine cirkler er i god balance i dag', text: 'Ingen af systemerne tager over. Læg mærke til, hvordan det føles i kroppen — det er værd at huske.' + change, q: 'Hvad har hjulpet dig til at få det sådan i dag?' };
  if (top === 'threat') return { c: 'threat', top, title: 'Trusselssystemet fylder i dag', text: 'Det er kroppens måde at passe på dig — ikke en fejl. Det hjælper ofte at give beroligelsen lidt mere plads.' + change, q: 'Hvis en, der holder af dig, så dig nu — hvad ville de ønske for dig?' };
  if (top === 'drive') return { c: 'drive', top, title: 'Drivkraften kører i dag', text: 'Energi og fokus er gode kræfter. Husk, at også hvile og nærvær er noget, man kan give sig selv.' + change, q: 'Hvad er en lille pause, du kunne unde dig selv i dag?' };
  return { c: 'soothing', top, title: 'Der er plads til ro i dag', text: 'Beroligelsessystemet er stærkt lige nu. Det er her, vi kommer os og føler os trygge.' + change, q: 'Hvem eller hvad gav dig den følelse af tryghed?' };
}
