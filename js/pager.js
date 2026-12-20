// Fælles bladre-visning til arbejdsbogen og onboardingen.
// Vandret scroll-snap: på mobil swiper man til næste side, på computer bruges knapper eller piletaster.
// Hver side kan scrolles lodret for sig selv.
import { $, $$, esc } from './util.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * @param {HTMLElement} view
 * @param {object} o
 *   pages: array af { html, label, c } (c = farve: threat | drive | soothing)
 *   start: startside
 *   close: href til luk-knappen
 *   title: overskrift i toppen
 *   onPage(i): kaldes når siden skifter
 *   last: { label, onClick } knap på sidste side
 * @returns {{ go(i, smooth?), index(): number, destroy() }}
 */
export function pager(view, o) {
  const n = o.pages.length;
  let cur = Math.max(0, Math.min(n - 1, o.start || 0));
  view.innerHTML = `<div class="pg" data-c="${esc(o.pages[cur].c || 'drive')}">
    <header class="pg-top">
      <a class="pg-x" href="${esc(o.close)}" aria-label="Luk"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></a>
      <div class="pg-meta"><b>${esc(o.title)}</b><small id="pg-lbl"></small></div>
      <span class="pg-count" id="pg-count" aria-live="polite"></span>
      <div class="pg-bar" role="progressbar" aria-label="Hvor langt du er" aria-valuemin="1" aria-valuemax="${n}"><i></i></div>
    </header>
    <div class="pg-track" tabindex="-1">${o.pages.map((p, i) => `<section class="pg-page" data-i="${i}" data-c="${esc(p.c || 'drive')}" aria-roledescription="side" aria-label="Side ${i + 1} af ${n}"${i === cur ? '' : ' aria-hidden="true"'}><div class="pg-in">${p.html}</div></section>`).join('')}</div>
    <footer class="pg-nav">
      <button class="pg-btn" id="pg-prev" aria-label="Forrige side"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Forrige</span></button>
      <span class="pg-hint" id="pg-hint">Swipe for at bladre</span>
      <button class="pg-btn next" id="pg-next"><span>Næste</span><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </footer>
  </div>`;
  document.body.classList.add('reader');
  const root = $('.pg', view), track = $('.pg-track', root), bar = $('.pg-bar', root), barI = $('.pg-bar i', root);
  const pages = $$('.pg-page', root);
  const width = () => track.clientWidth || 1;

  function paint(i) {
    const p = o.pages[i];
    root.dataset.c = p.c || 'drive';
    $('#pg-lbl', root).textContent = p.label || '';
    $('#pg-count', root).textContent = `${i + 1} / ${n}`;
    bar.setAttribute('aria-valuenow', i + 1); bar.setAttribute('aria-valuetext', `Side ${i + 1} af ${n}`);
    barI.style.width = `${(i + 1) / n * 100}%`;
    $('#pg-prev', root).disabled = i === 0;
    const nx = $('#pg-next', root);
    nx.querySelector('span').textContent = i === n - 1 ? (o.last?.label || 'Færdig') : 'Næste';
    nx.classList.toggle('done', i === n - 1);
    pages.forEach((el, k) => { if (k === i) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true'); el.inert = k !== i; });
  }
  function settle(i) {
    if (i === cur) return;
    cur = i; paint(i); o.onPage?.(i);
    if (i > 0) $('#pg-hint', root).classList.add('gone');
  }
  function go(i, smooth = true) {
    i = Math.max(0, Math.min(n - 1, i));
    track.scrollTo({ left: i * width(), behavior: smooth && !calm.matches && Math.abs(i - cur) === 1 ? 'smooth' : 'auto' });
    settle(i);
  }

  let raf = 0;
  const onScroll = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!track.isConnected) return; // siden er skiftet: et fjernet element læser altid 0
      const i = Math.round(track.scrollLeft / width());
      if (Math.abs(track.scrollLeft - i * width()) < width() * .35) settle(Math.max(0, Math.min(n - 1, i)));
    });
  };
  track.addEventListener('scroll', onScroll, { passive: true });
  $('#pg-prev', root).addEventListener('click', () => go(cur - 1));
  $('#pg-next', root).addEventListener('click', () => { if (cur === n - 1) o.last?.onClick?.(); else go(cur + 1); });
  const onKey = e => {
    if (e.target.closest('input,textarea,select,[contenteditable]') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
  };
  document.addEventListener('keydown', onKey);
  // Bliv på samme side, når vinduet ændrer størrelse (fx telefonen drejes).
  const onResize = () => { track.scrollTo({ left: cur * width(), behavior: 'auto' }); };
  addEventListener('resize', onResize);

  paint(cur);
  if (cur > 0) $('#pg-hint', root).classList.add('gone');
  requestAnimationFrame(() => { track.scrollLeft = cur * width(); });

  return {
    go, index: () => cur, root,
    destroy() {
      cancelAnimationFrame(raf); track.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
      document.body.classList.remove('reader');
    }
  };
}
