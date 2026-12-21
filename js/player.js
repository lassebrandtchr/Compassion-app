// Lydafspiller: mini-afspiller over menuen og en fuld afspiller, der glider op.
import { $, esc, fmtTime, toast, today } from './util.js';
import * as store from './store.js';
import { trackById, VOICES } from './content.js';

const audio = new Audio();
audio.preload = 'metadata';
let cur = null, queue = [], lastT = 0, saveTick = 0, sleepAt = 0, sleepIdx = 0, objUrl = null;
const SPEEDS = [1, 1.25, 0.8], SLEEP = [0, 15, 30, 45];
let speedIdx = 0, shuffle = false;

export const voiceColor = v => v === 'inge' ? 'soothing' : v === 'lone' ? 'drive' : 'threat';
// Lille udgave af billedet til lister (img/ovelser/x.jpg -> img/ovelser/x-lille.jpg).
const thumb = src => src.replace(/\.(jpe?g|png|webp)$/i, '-lille.$1');
export function cover(t, cls = 'cover') {
  const img = t.image ? `<img src="${esc(thumb(t.image))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
  return `<span class="${cls}${t.image ? ' has-img' : ''}" data-c="${voiceColor(t.voice)}" aria-hidden="true">${img}<i></i><i></i><i></i></span>`;
}
const tag = t => t.local ? 'Mine lydfiler' : `${t.session ? 'Session ' + t.session + ' · ' : ''}${esc(VOICES[t.voice] ? t.speaker : t.speaker)}`;

function build() {
  const root = $('#player-root');
  root.innerHTML = `
  <div class="mini" id="mini" hidden>
    <div class="mini-bar"><i id="mini-prog"></i></div>
    <button class="mini-open" id="mini-open" aria-label="Åbn afspiller"><span id="mini-cover"></span><span class="mini-txt"><b id="mini-title"></b><small id="mini-sub"></small></span></button>
    <button class="mini-play" id="mini-play" aria-label="Afspil">${icon('play')}</button>
    <button class="mini-x" id="mini-x" aria-label="Stop og luk afspilleren">${icon('x')}</button>
  </div>
  <section class="sheet" id="sheet" aria-hidden="true" aria-label="Afspiller" role="dialog">
    <div class="sheet-in">
      <div class="sheet-top"><button class="icon-btn" id="sh-close" aria-label="Luk afspiller">${icon('down')}</button><span id="sh-tag"></span><button class="icon-btn" id="sh-fav" aria-label="Favorit">${icon('heart')}</button></div>
      <div class="ap" id="ap">
        <div class="ap-cover" id="ap-cover"><img class="ap-img" id="ap-img" alt="" decoding="async"><div class="orb-wrap" id="orb"><div class="orb-ring r1"></div><div class="orb-ring r2"></div><div class="orb-ring r3"></div><div class="orb-core"></div></div></div>
        <h2 class="ap-title" id="sh-title"></h2>
        <p class="ap-desc" id="sh-desc"></p>
        <div class="ap-scrub"><input type="range" id="sh-seek" min="0" max="1000" value="0" aria-label="Position i lydfilen"><div class="ap-times"><span id="sh-cur">0:00</span><span id="sh-dur">–:––</span></div></div>
        <div class="ap-ctrls">
          <button class="ap-btn" id="sh-shuf" aria-label="Bland rækkefølgen" aria-pressed="false">${icon('shuffle')}</button>
          <button class="ap-btn" id="sh-prev" aria-label="Forrige">${icon('prev')}</button>
          <button class="ap-btn play" id="sh-play" aria-label="Afspil">${icon('play')}</button>
          <button class="ap-btn" id="sh-next" aria-label="Næste">${icon('next')}</button>
          <button class="ap-btn" id="sh-rep" aria-label="Gentag øvelsen" aria-pressed="false">${icon('repeat')}</button>
        </div>
      </div>
      <div class="ap-extra">
        <button class="ap-chip" id="sh-speed" aria-label="Hastighed">1×</button>
        <button class="ap-chip" id="sh-back" aria-label="15 sekunder tilbage">${icon('back15')}</button>
        <button class="ap-chip" id="sh-fwd" aria-label="15 sekunder frem">${icon('fwd15')}</button>
        <button class="ap-chip" id="sh-sleep" aria-label="Sluk automatisk">${icon('moon')}</button>
      </div>
      <p class="sleep-note" id="sh-sleepnote"></p>
      <div class="sh-queue" id="sh-queue"></div>
      <p class="credit" id="sh-credit"></p>
    </div>
  </section>`;
  $('#mini-open').onclick = open;
  $('#mini-play').onclick = toggle;
  $('#mini-x').onclick = dismiss;
  $('#sh-close').onclick = close;
  $('#sh-play').onclick = toggle;
  $('#sh-back').onclick = () => skip(-15);
  $('#sh-fwd').onclick = () => skip(15);
  $('#sh-prev').onclick = prev;
  $('#sh-next').onclick = next;
  $('#sh-shuf').onclick = () => { shuffle = !shuffle; $('#sh-shuf').setAttribute('aria-pressed', shuffle); toast(shuffle ? 'Blandet rækkefølge' : 'Rækkefølge som listen'); };
  $('#sh-rep').onclick = () => { audio.loop = !audio.loop; $('#sh-rep').setAttribute('aria-pressed', audio.loop); toast(audio.loop ? 'Øvelsen gentages' : 'Gentag slået fra'); };
  $('#sh-speed').onclick = () => { speedIdx = (speedIdx + 1) % SPEEDS.length; audio.playbackRate = SPEEDS[speedIdx]; $('#sh-speed').textContent = String(SPEEDS[speedIdx]).replace('.', ',') + '×'; };
  $('#sh-sleep').onclick = () => {
    sleepIdx = (sleepIdx + 1) % SLEEP.length; sleepAt = SLEEP[sleepIdx] ? Date.now() + SLEEP[sleepIdx] * 60000 : 0;
    $('#sh-sleep').classList.toggle('on', !!sleepAt);
    $('#sh-sleepnote').textContent = sleepAt ? `Afspilleren stopper om ${SLEEP[sleepIdx]} minutter` : '';
  };
  $('#sh-fav').onclick = () => { if (cur) { const f = store.toggleFav(cur.id); $('#sh-fav').classList.toggle('on', f); toast(f ? 'Gemt i favoritter' : 'Fjernet fra favoritter'); dispatchEvent(new Event('favs')); } };
  const seek = $('#sh-seek');
  seek.addEventListener('input', () => { if (audio.duration) { audio.currentTime = seek.value / 1000 * audio.duration; paint(); } });
  $('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) play(trackById(b.dataset.q), queue); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').classList.contains('open')) close(); });
  // Swipe ned for at lukke
  let y0 = null; const sh = $('#sheet');
  sh.addEventListener('touchstart', e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sh.addEventListener('touchend', e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 110) close(); y0 = null; });
}

function icon(n) {
  const p = {
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
    down: '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="var(--fill,none)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    back15: '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" font-family="system-ui">15</text>',
    fwd15: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" font-family="system-ui">15</text>',
    shuffle: '<path d="M4 7h3.5c2 0 3.2 1 4.3 2.7l2.4 4.6c1 1.7 2.3 2.7 4.3 2.7H20M4 17h3.5c1.4 0 2.5-.5 3.3-1.4M14.2 8.4C15 7.5 16 7 17.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    prev: '<path d="M18 6v12l-9-6zM6 6v12" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
    next: '<path d="M6 6v12l9-6zM18 6v12" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
    repeat: '<path d="M5 11V9.5A2.5 2.5 0 0 1 7.5 7H19l-2.5-2.5M19 13v1.5a2.5 2.5 0 0 1-2.5 2.5H5l2.5 2.5M19 7l-2.5 2.5M5 17l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
  }[n];
  return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${p}</svg>`;
}

export async function play(t, q = []) {
  if (!t) return;
  if (cur && cur.id === t.id) { toggle(); open(); return; }
  cur = t; queue = q.length ? q : [t];
  if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; }
  let src = t.url;
  if (t.local) { src = objUrl = await store.localAudioUrl(t.id); if (!src) { toast('Lydfilen findes ikke længere'); return; } }
  audio.src = src;
  audio.playbackRate = SPEEDS[speedIdx];
  const p = store.getProgress(t.id);
  audio.addEventListener('loadedmetadata', () => {
    if (p && p.pos > 10 && !p.done && audio.duration && p.pos < audio.duration - 10) { audio.currentTime = p.pos; toast(`Fortsætter fra ${fmtTime(p.pos)}`); }
    store.setProgress(t.id, { dur: audio.duration });
  }, { once: true });
  audio.play().catch(() => {});
  store.setProgress(t.id, { pos: p?.pos || 0 });
  fill(); open(); media();
}

export function toggle() { if (!cur) return; audio.paused ? audio.play().catch(() => toast('Kunne ikke afspille lyden')) : audio.pause(); }
function prev() {
  if (!cur) return;
  if (audio.currentTime > 4 || queue.length < 2) { audio.currentTime = 0; return; }
  const i = queue.findIndex(x => x.id === cur.id);
  play(queue[(i - 1 + queue.length) % queue.length], queue);
}
function next() {
  if (!cur || queue.length < 2) return;
  const i = queue.findIndex(x => x.id === cur.id);
  let j = (i + 1) % queue.length;
  if (shuffle) { do { j = Math.floor(Math.random() * queue.length); } while (j === i); }
  play(queue[j], queue);
}
function skip(s) { if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, audio.currentTime + s)); }
export function open() { if (!cur) return; const s = $('#sheet'); s.classList.add('open'); s.setAttribute('aria-hidden', 'false'); document.body.classList.add('sheet-open'); $('#sh-close').focus({ preventScroll: true }); }
export function close() { const s = $('#sheet'); s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); document.body.classList.remove('sheet-open'); }
// Stop lyden og fjern afspilleren helt fra skærmen. Stedet i lydfilen huskes til næste gang.
export function dismiss() {
  if (cur) store.setProgress(cur.id, { pos: audio.currentTime });
  audio.pause(); close();
  const m = $('#mini'); m.classList.add('out');
  setTimeout(() => {
    m.hidden = true; m.classList.remove('out'); document.body.classList.remove('has-mini');
    cur = null; queue = []; audio.removeAttribute('src'); audio.load();
    if (objUrl) { URL.revokeObjectURL(objUrl); objUrl = null; }
    dispatchEvent(new Event('playerstate'));
  }, 320);
}
export const current = () => cur;
export const isPlaying = () => !!cur && !audio.paused;

function fill() {
  const t = cur;
  $('#mini').hidden = false; document.body.classList.add('has-mini');
  $('#mini-cover').innerHTML = cover(t, 'cover sm');
  $('#mini-title').textContent = t.title; $('#mini-sub').innerHTML = tag(t);
  $('#sh-tag').innerHTML = tag(t); $('#sh-title').textContent = t.title;
  $('#sh-desc').textContent = t.description || '';
  $('#orb').dataset.c = $('#ap-cover').dataset.c = $('#sheet').dataset.c = voiceColor(t.voice);
  const apImg = $('#ap-img'), apc = $('#ap-cover');
  apc.classList.remove('has-img', 'img-ok');
  if (t.image) { apc.classList.add('has-img'); apImg.onload = () => apc.classList.add('img-ok'); apImg.onerror = () => apc.classList.remove('has-img'); apImg.src = t.image; }
  else apImg.removeAttribute('src');
  $('#sh-prev').disabled = $('#sh-next').disabled = $('#sh-shuf').disabled = queue.length < 2;
  const ap = $('#ap'); ap.classList.remove('in'); void ap.offsetWidth; ap.classList.add('in');
  $('#sh-fav').classList.toggle('on', store.isFav(t.id));
  $('#sh-credit').innerHTML = t.local ? 'Gemt på denne enhed.' : `Indtalt af ${esc(t.speaker)}. ${esc(t.source || '')}`;
  $('#sh-queue').innerHTML = queue.length > 1 ? `<h3>Næste</h3>${queue.map(x => `<button class="q-item${x.id === t.id ? ' on' : ''}" data-q="${esc(x.id)}">${cover(x, 'cover xs')}<span><b>${esc(x.title)}</b><small>${tag(x)}</small></span></button>`).join('')}` : '';
  paint(); state();
}
function paint() {
  const d = audio.duration, c = audio.currentTime;
  const pct = d ? c / d : 0;
  $('#mini-prog').style.width = (pct * 100).toFixed(2) + '%';
  const seek = $('#sh-seek');
  if (document.activeElement !== seek) seek.value = Math.round(pct * 1000);
  seek.style.setProperty('--p', (pct * 100).toFixed(2) + '%');
  $('#sh-cur').textContent = fmtTime(c);
  $('#sh-dur').textContent = d && isFinite(d) ? '-' + fmtTime(d - c) : '–:––';
}
function state() {
  const playing = !audio.paused;
  $('#sh-play').innerHTML = icon(playing ? 'pause' : 'play'); $('#mini-play').innerHTML = icon(playing ? 'pause' : 'play');
  $('#sh-play').setAttribute('aria-label', playing ? 'Pause' : 'Afspil'); $('#mini-play').setAttribute('aria-label', playing ? 'Pause' : 'Afspil');
  $('#orb').classList.toggle('playing', playing); $('#ap-cover').classList.toggle('playing', playing); $('#mini').classList.toggle('playing', playing);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  dispatchEvent(new Event('playerstate'));
}
function media() {
  if (!('mediaSession' in navigator) || !cur) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: cur.title, artist: cur.speaker, album: 'Tre cirkler · Compassion', artwork: cur.image ? [{ src: thumb(cur.image), sizes: '320x320', type: 'image/jpeg' }, { src: cur.image, sizes: '1024x1024', type: 'image/jpeg' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  const h = { play: () => audio.play(), pause: () => audio.pause(), seekbackward: () => skip(-15), seekforward: () => skip(15), previoustrack: prev, nexttrack: next };
  for (const [k, f] of Object.entries(h)) { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { /* */ } }
}

audio.addEventListener('play', () => { lastT = audio.currentTime; state(); });
audio.addEventListener('pause', () => { state(); if (cur) store.setProgress(cur.id, { pos: audio.currentTime }); });
audio.addEventListener('timeupdate', () => {
  paint();
  if (!cur || audio.paused) return;
  const dt = audio.currentTime - lastT; lastT = audio.currentTime;
  if (dt > 0 && dt < 2) { store.addListen(dt / audio.playbackRate); }
  if (++saveTick % 20 === 0) store.setProgress(cur.id, { pos: audio.currentTime, day: today() });
  if (audio.duration && audio.currentTime / audio.duration > 0.95) store.setProgress(cur.id, { done: true });
  if (sleepAt && Date.now() > sleepAt) { audio.pause(); sleepAt = 0; sleepIdx = 0; $('#sh-sleep').classList.remove('on'); $('#sh-sleepnote').textContent = 'Sov godt.'; }
});
audio.addEventListener('ended', () => {
  if (!cur) return;
  store.setProgress(cur.id, { pos: 0, done: true });
  state();
  toast('Godt gået. Tag et øjeblik, før du går videre.');
});
audio.addEventListener('error', () => { if (cur && audio.getAttribute('src')) toast('Lydfilen kunne ikke hentes. Tjek din internetforbindelse.'); state(); });
audio.addEventListener('waiting', () => $('#orb')?.classList.add('loading'));
audio.addEventListener('playing', () => $('#orb')?.classList.remove('loading'));

build();
