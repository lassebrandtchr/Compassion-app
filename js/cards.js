// Action Cards i glasmapper.
// Mappe-effekten er genskabt i ren JS/CSS efter "Glass Folder Cards" fra 21st.dev
// (bagside, kort i lommen og en frostet glasforside, der vipper ud), i appens egne farver.
import { $, $$, esc, md, toast } from './util.js';
import * as store from './store.js';
import { actionCards, allTracks } from './content.js';
import * as player from './player.js';

const W = 340, H = 272, HEADROOM = 54, FRONT_TOP = 74, FRONT_H = H - FRONT_TOP, MAX_VISIBLE = 4;
const BACK_PATH = 'M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z';
const FRONT_PATH = `M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ${FRONT_H - 22}A22 22 0 0 1 318 ${FRONT_H}L22 ${FRONT_H}A22 22 0 0 1 0 ${FRONT_H - 22}Z`;

// Lille seedbar tilfældighed, så hvert korts skæve placering er den samme hver gang.
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rng = seed => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function sheet(c, v, n, color, drop) {
  const slot = n <= 1 ? 0 : (v / (n - 1)) * 2 - 1, r = rng(hash(c.id));
  return `<button type="button" class="gf-sheet${drop ? ' gf-sheet--drop' : ''}" data-card="${esc(c.id)}" data-c="${color}" style="--gf-slot:${slot};--gf-depth:${n - 1 - v};--gf-jx:${((r() - .5) * 10).toFixed(2)}px;--gf-jr:${((r() - .5) * 3.2).toFixed(2)}deg;z-index:${v + 1}">
    <span class="gf-sheet-band"></span><span class="gf-sheet-tag">${c.own ? 'Mit kort' : 'CTSP'}</span>
    <span class="gf-sheet-name">${esc(c.title)}</span><span class="gf-sheet-when">${esc((c.when || [])[0] || '')}</span>
    <span class="gf-lines" aria-hidden="true"><i style="width:86%"></i><i style="width:92%"></i><i style="width:64%"></i></span></button>`;
}
function folder(f, cards, { add = false, delay = 0, drop = null } = {}) {
  const start = Math.max(0, cards.length - MAX_VISIBLE), vis = cards.slice(start);
  const count = `${cards.length} ${cards.length === 1 ? 'kort' : 'kort'}`;
  return `<div class="gf" data-c="${f.color}" data-f="${esc(f.id)}" style="--delay:${delay}ms">
  <div class="gf-stage"><div class="gf-tilt">
    <div class="gf-shadow" aria-hidden="true"></div>
    <div class="gf-back" style="clip-path:path('${BACK_PATH}')" aria-hidden="true"><div class="gf-art"><i></i><i></i><i></i></div><div class="gf-back-sheen"></div></div>
    <svg class="gf-rim gf-back-rim" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${BACK_PATH}"/></svg>
    <div class="gf-front" style="clip-path:path('${FRONT_PATH}')">
      <div class="gf-tint" aria-hidden="true"></div><div class="gf-spec" aria-hidden="true"></div>
      <svg class="gf-rim gf-front-rim" viewBox="0 0 ${W} ${FRONT_H}" aria-hidden="true"><path d="${FRONT_PATH}"/></svg>
      <button type="button" class="gf-hit" aria-expanded="false" aria-label="Åbn ${esc(f.title)}, ${count}"></button>
      <div class="gf-label"><span class="gf-title">${esc(f.title)}</span><span class="gf-meta">${esc(f.sub ? f.sub + ' · ' : '')}${count}</span></div>
    </div>
    <div class="gf-files" role="list" aria-label="${esc(f.title)}" inert>${vis.map((c, v) => `<div role="listitem" class="gf-slot">${sheet(c, v, vis.length, f.color, drop === c.id)}</div>`).join('')}</div>
    ${add ? `<button type="button" class="gf-key" aria-label="Lav dit eget kort"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5v15M4.5 12h15"/></svg></button>` : ''}
  </div></div></div>`;
}

function allCards() {
  const ac = actionCards();
  return [...ac.cards, ...store.myCards().map(c => ({ ...c, own: true, folder: 'mine' }))];
}

export function cardsPage(view, onLeave) {
  const ac = actionCards();
  const folders = [...ac.folders, { id: 'mine', title: 'Mine kort', sub: 'Skriv dine egne', color: 'drive' }];
  const draw = drop => {
    $('#folders').innerHTML = folders.map((f, i) => folder(f, allCards().filter(c => c.folder === f.id), { add: f.id === 'mine', delay: i * 120, drop })).join('');
    size(); enter();
  };
  view.innerHTML = `<div class="seg"><a href="#/oevelser" role="tab" aria-selected="false">Øvelser</a><a href="#/kort" role="tab" aria-selected="true">Action Cards</a></div>
  <h1>Action Cards</h1>
  <p class="muted">Små kort med øvelser, du kan tage frem, når du har brug for dem. Tryk på en mappe for at åbne den, og vælg et kort.</p>
  <div class="folders" id="folders"></div>
  <p class="credit">Action Cards fra Videnssygehuset for Compassion (CTSP), Esbjerg og Grindsted Sygehus. Udarbejdet af overlæge Lone B. Svenningsen og Helle L. Lisle.</p>`;
  draw();

  function size() {
    const w = Math.min(340, $('#folders').clientWidth);
    const k = w / W;
    $$('.gf').forEach(g => { g.style.width = w + 'px'; g.style.height = (H + HEADROOM) * k + 'px'; g.querySelector('.gf-stage').style.transform = `translateY(${HEADROOM * k}px) scale(${k})`; });
  }
  function enter() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const g = e.target; setTimeout(() => g.dataset.entered = '', parseInt(g.style.getPropertyValue('--delay')) || 0); io.unobserve(g); } }), { threshold: 0.2 });
    $$('.gf').forEach(g => io.observe(g));
    onLeave(() => io.disconnect());
  }
  const setOpen = (g, open) => {
    $$('.gf[data-open]').forEach(x => { if (x !== g) { delete x.dataset.open; x.querySelector('.gf-files').inert = true; x.querySelector('.gf-hit').setAttribute('aria-expanded', 'false'); } });
    if (open) g.dataset.open = ''; else delete g.dataset.open;
    g.querySelector('.gf-files').inert = !open; g.querySelector('.gf-hit').setAttribute('aria-expanded', String(open));
  };
  const box = $('#folders');
  box.addEventListener('click', e => {
    const g = e.target.closest('.gf'); if (!g) return;
    if (e.target.closest('.gf-hit')) return setOpen(g, !('open' in g.dataset));
    const s = e.target.closest('[data-card]'); if (s) return showCard(s.dataset.card, () => draw());
    if (e.target.closest('.gf-key')) return newCard(id => { draw(id); const m = $('.gf[data-f="mine"]'); m.querySelector('.gf-front').classList.add('gf-front--bump'); setTimeout(() => setOpen(m, true), 700); });
  });
  // Lys og parallakse følger musen (ikke på touch).
  box.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const g = e.target.closest('.gf'); if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--gf-px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    g.style.setProperty('--gf-py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  });
  box.addEventListener('pointerout', e => { const g = e.target.closest('.gf'); if (g && !g.contains(e.relatedTarget)) { g.style.setProperty('--gf-px', 0); g.style.setProperty('--gf-py', 0); } });
  const outside = e => { if (!e.target.closest('.gf') && !e.target.closest('.ac-modal')) $$('.gf[data-open]').forEach(g => setOpen(g, false)); };
  const esc_ = e => { if (e.key === 'Escape' && !$('.ac-modal')) $$('.gf[data-open]').forEach(g => setOpen(g, false)); };
  document.addEventListener('pointerdown', outside); document.addEventListener('keydown', esc_);
  const ro = new ResizeObserver(size); ro.observe($('#folders'));
  onLeave(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc_); ro.disconnect(); $('.ac-modal')?.remove(); });
}

/* ---------- et kort, stort ---------- */
function face(c, back) {
  const color = c.own ? 'drive' : (actionCards().folders.find(f => f.id === c.folder)?.color || 'soothing');
  if (back) {
    return `<div class="ac-face ac-back" data-c="${color}"><span class="ac-tag">CTSP · side 2</span><h2>${esc(c.back.title)}</h2>
      ${c.back.touches ? `<div class="touches">${c.back.touches.map((t, i) => `<div class="touch">${touchIcon(i)}<span>${esc(t)}</span></div>`).join('')}</div>` : ''}
      ${c.back.steps ? `<ol class="ac-steps">${c.back.steps.map(s => `<li>${md(s).replace(/^<p>|<\/p>$/g, '')}</li>`).join('')}</ol>` : ''}
      ${c.back.note ? `<p class="ac-note">${esc(c.back.note)}</p>` : ''}
      <p class="ac-credit">${esc(c.credit || '')}</p></div>`;
  }
  return `<div class="ac-face ac-front" data-c="${color}"><span class="ac-tag">${c.own ? 'Mit kort' : 'CTSP'}</span><h2>${esc(c.title)}</h2>
    ${c.when?.length ? `<div class="ac-when"><b>Hvornår</b>${c.when.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}
    ${c.lead ? `<p class="ac-lead">${esc(c.lead)}</p>` : ''}
    <ol class="ac-steps">${(c.steps || []).map(s => `<li>${md(s).replace(/^<p>|<\/p>$/g, '')}</li>`).join('')}</ol>
    ${c.phrases ? `<ul class="ac-phrases">${c.phrases.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    ${c.quote ? `<p class="ac-qlead">${esc(c.quoteLead || '')}</p><blockquote class="ac-quote">${esc(c.quote)}</blockquote>` : ''}
    ${c.intention ? `<div class="ac-int"><b>Intention</b><p>${esc(c.intention)}</p></div>` : ''}
    ${c.duration ? `<p class="ac-dur">Varighed: ${esc(c.duration)}</p>` : ''}
    ${c.credit ? `<p class="ac-credit">${esc(c.credit)}</p>` : ''}</div>`;
}
function touchIcon(i) {
  const p = [
    '<circle cx="24" cy="12" r="6"/><path d="M12 44V30c0-6 5-10 12-10s12 4 12 10v14M10 30l26 6M38 30l-26 6"/>',
    '<circle cx="24" cy="12" r="6"/><path d="M12 44V30c0-6 5-10 12-10s12 4 12 10v14"/><path d="M24 36s-6-3.5-6-7.5a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z"/>',
    '<circle cx="24" cy="14" r="8"/><path d="M14 10c-2 4-2 8 0 12M34 10c2 4 2 8 0 12M12 44V34c0-5 5-8 12-8s12 3 12 8v10"/>',
    '<circle cx="24" cy="12" r="6"/><path d="M12 44V30c0-6 5-10 12-10s12 4 12 10v14"/><rect x="17" y="27" width="7" height="7" rx="3"/><path d="M24 29h8"/>'
  ][i % 4];
  return `<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}
function showCard(id, onDeleted) {
  const c = allCards().find(x => x.id === id); if (!c) return;
  const track = c.audio ? allTracks().find(t => !t.local && t.title.toLowerCase().includes(c.audio) && (store.settings().voice === 'alle' || t.voice === store.settings().voice)) || allTracks().find(t => t.title.toLowerCase().includes(c.audio)) : null;
  const m = document.createElement('div');
  m.className = 'ac-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', c.title);
  m.innerHTML = `<div class="ac-scrim"></div><div class="ac-wrap">
    <button class="icon-btn ac-close" aria-label="Luk kortet"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    <div class="ac-card${c.back ? ' two' : ''}"><div class="ac-inner">${face(c)}${c.back ? face(c, true) : ''}</div></div>
    <div class="ac-actions">
      ${c.back ? '<button class="ghost" id="ac-flip">Vend kortet</button>' : ''}
      ${c.try ? `<a class="primary" href="${esc(c.try)}">Prøv øvelsen nu</a>` : ''}
      ${track ? `<button class="primary" id="ac-play">Lyt til øvelsen</button>` : ''}
      ${c.own ? '<button class="link danger" id="ac-del">Slet mit kort</button>' : ''}
    </div></div>`;
  document.body.appendChild(m); document.body.classList.add('sheet-open');
  requestAnimationFrame(() => m.classList.add('in'));
  const close = () => { m.classList.remove('in'); document.body.classList.remove('sheet-open'); document.removeEventListener('keydown', key); setTimeout(() => m.remove(), 350); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  m.querySelector('.ac-scrim').onclick = close; m.querySelector('.ac-close').onclick = close;
  m.querySelector('.ac-close').focus({ preventScroll: true });
  m.querySelectorAll('a.primary').forEach(a => a.addEventListener('click', close));
  const flip = m.querySelector('#ac-flip');
  if (flip) flip.onclick = () => { const card = m.querySelector('.ac-card'); card.classList.toggle('flipped'); flip.textContent = card.classList.contains('flipped') ? 'Vend tilbage' : 'Vend kortet'; };
  const pl = m.querySelector('#ac-play'); if (pl) pl.onclick = () => { close(); player.play(track, [track]); };
  const del = m.querySelector('#ac-del');
  if (del) del.onclick = () => { if (!del.dataset.armed) { del.dataset.armed = 1; del.textContent = 'Tryk igen for at slette'; return; } store.deleteCard(c.id); close(); toast('Kortet er slettet'); onDeleted(); };
}
function newCard(done) {
  const m = document.createElement('div');
  m.className = 'ac-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Nyt kort');
  m.innerHTML = `<div class="ac-scrim"></div><div class="ac-wrap"><form class="card form ac-form" id="acf">
    <h2>Dit eget kort</h2><p class="muted">Lav et kort med noget, der hjælper dig. Det gemmes kun på denne enhed.</p>
    <label>Titel<input name="title" required maxlength="60" placeholder="Fx Gåtur i haven"></label>
    <label>Hvornår? <small>en pr. linje</small><textarea name="when" placeholder="Når jeg er træt"></textarea></label>
    <label>Hvad gør du? <small>et trin pr. linje</small><textarea name="steps" required placeholder="Tag jakken på&#10;Gå langsomt, og mærk luften"></textarea></label>
    <label>Intention<input name="intention" maxlength="160" placeholder="Fx At komme ud af hovedet og ind i kroppen"></label>
    <button class="primary" type="submit">Læg kortet i mappen</button><button class="link" type="button" id="acx">Annullér</button></form></div>`;
  document.body.appendChild(m); document.body.classList.add('sheet-open');
  requestAnimationFrame(() => m.classList.add('in'));
  const close = () => { m.classList.remove('in'); document.body.classList.remove('sheet-open'); setTimeout(() => m.remove(), 350); };
  m.querySelector('.ac-scrim').onclick = close; m.querySelector('#acx').onclick = close;
  m.querySelector('input').focus();
  m.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), lines = k => String(f.get(k) || '').split('\n').map(s => s.trim()).filter(Boolean);
    const c = store.addCard({ title: String(f.get('title')).trim(), when: lines('when'), steps: lines('steps'), intention: String(f.get('intention') || '').trim() });
    close(); toast('Kortet ligger nu i Mine kort'); done(c.id);
  });
}
