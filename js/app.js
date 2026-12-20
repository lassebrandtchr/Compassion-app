import { $, $$, esc, md, toast, download, greeting, today, shiftDate, longDate, shortDate, dayTitle, fmtTime, pad, parseDate, noWidows } from './util.js';
import * as store from './store.js';
import { loadContent, allTracks, trackById, courses, courseById, refreshLocal, VOICES } from './content.js';
import * as player from './player.js';
import { KEYS, META, liveCircles, miniCircles, checkinUI, bindCheckin, reflection } from './circles.js';
import { cardsPage } from './cards.js';
import { PHRASES, phraseAt, msToNextChange } from './phrases.js';
import { splash } from './brand.js';
import { workbookPage, loadBook, bookPages } from './workbook.js';
import { onboardingPage, onbSteps } from './onboarding.js';

const view = $('#view');
// Ingen enlige ord: bind de to sidste ord i al ny tekst sammen.
new MutationObserver(ms => { for (const m of ms) for (const nd of m.addedNodes) if (nd.nodeType === 1) noWidows(nd); else if (nd.nodeType === 3 && nd.parentElement) noWidows(nd.parentElement); })
  .observe(document.body, { childList: true, subtree: true });
let cleanup = [];
const onLeave = f => cleanup.push(f);

/* ---------------- tema ---------------- */
async function shrinkImage(file, size) {
  const bmp = await createImageBitmap(file);
  const k = size / Math.min(bmp.width, bmp.height), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(bmp, (size - w) / 2, (size - h) / 2, w, h);
  return c.toDataURL('image/jpeg', .85);
}
function applyTheme() { document.documentElement.dataset.text = store.settings().text || 'normal'; const t = store.settings().theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }

/* ---------------- router ---------------- */
const routes = [
  [/^$/, home], [/^cirkler$/, checkin], [/^cirkler\/dage$/, history], [/^cirkler\/(\d{4}-\d{2}-\d{2})$/, checkin],
  [/^lyt$/, listen], [/^forloeb$/, courseList], [/^forloeb\/([\w-]+)$/, coursePage], [/^forloeb\/([\w-]+)\/([\w-]+)$/, lessonPage],
  [/^oevelser$/, exercises], [/^kort$/, () => cardsPage(view, onLeave)], [/^oevelser\/([\w-]+)$/, exercise], [/^mig$/, me], [/^dagbog$/, journalPage],
  [/^arbejdsbog$/, () => workbookPage(view, onLeave, helpers)], [/^arbejdsbog\/(\d+)$/, i => workbookPage(view, onLeave, helpers, +i)], [/^velkommen$/, () => onboardingPage(view, onLeave)]
];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let firstRoute = true;
// Bløde sideskift: View Transitions, hvor browseren kan; ellers en blød indtoning.
function route() {
  if (!firstRoute && document.startViewTransition && !calm.matches && !document.hidden) {
    document.documentElement.classList.add('vt');
    const t = document.startViewTransition(render);
    t.finished.finally(() => document.documentElement.classList.remove('vt'));
  } else render();
  firstRoute = false;
}
function render() {
  if (!firstRoute) player.close(); // afspilleren lukker ved sideskift; lyden fortsætter i mini-afspilleren
  cleanup.forEach(f => { try { f(); } catch (e) { /* */ } }); cleanup = [];
  const path = location.hash.replace(/^#\/?/, '').replace(/\/$/, '');
  const hit = routes.find(([re]) => re.test(path));
  const [re, fn] = hit || routes[0];
  const first = path.split('/')[0];
  const sec = first === 'kort' ? 'oevelser' : first === 'arbejdsbog' || first === 'velkommen' ? 'forloeb' : first || 'hjem';
  $$('nav.tabs a').forEach(a => a.dataset.sec === sec || (sec === 'dagbog' && a.dataset.sec === 'mig') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  view.classList.remove('enter'); if (!document.documentElement.classList.contains('vt')) { void view.offsetWidth; view.classList.add('enter'); }
  fn(...(path.match(re) || []).slice(1));
  window.scrollTo(0, 0);
  const h = view.querySelector('h1'); document.title = (h ? h.textContent + ' · ' : '') + 'Compassion';
}
const go = h => { if (location.hash === h) route(); else location.hash = h; };

/* ---------------- fælles bidder ---------------- */
const back = (href, label = 'Tilbage') => `<a class="back" href="${href}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${label}</a>`;
function trackRow(t, queue) {
  const p = store.getProgress(t.id), fav = store.isFav(t.id);
  const pct = p && p.dur ? Math.min(100, (p.pos || 0) / p.dur * 100) : 0;
  const meta = p?.done ? '<span class="done-tag">✓ Hørt</span>' : p?.dur ? `<span>${Math.round(p.dur / 60)} min</span>` : t.minutes ? `<span>${t.minutes} min</span>` : '';
  return `<div class="track${player.current()?.id === t.id ? ' now' : ''}" data-t="${esc(t.id)}">
    <button class="track-main" data-play="${esc(t.id)}" data-queue="${esc(queue.join(','))}">${player.cover(t)}<span class="track-txt"><b>${esc(t.title)}</b><small>${t.local ? 'Mine lydfiler' : esc(t.speaker)} ${meta}</small>${pct > 0 && !p?.done ? `<span class="prog"><i style="width:${pct}%"></i></span>` : ''}${t.description ? `<span class="track-desc">${esc(t.description)}</span>` : ''}</span></button>
    <button class="fav${fav ? ' on' : ''}" data-fav="${esc(t.id)}" aria-label="${fav ? 'Fjern fra' : 'Gem i'} favoritter"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
  </div>`;
}
function bindTracks(root = view) {
  // Fjernes ved sideskift; ellers hober lytterne sig op på <main>, og ét tryk både starter og stopper lyden.
  const onClick = e => {
    const pb = e.target.closest('[data-play]');
    if (pb) { const q = (pb.dataset.queue || '').split(',').map(trackById).filter(Boolean); player.play(trackById(pb.dataset.play), q); return; }
    const fb = e.target.closest('[data-fav]');
    if (fb) { const on = store.toggleFav(fb.dataset.fav); fb.classList.toggle('on', on); toast(on ? 'Gemt i favoritter' : 'Fjernet fra favoritter'); }
  };
  root.addEventListener('click', onClick); onLeave(() => root.removeEventListener('click', onClick));
  const upd = () => $$('.track', root).forEach(el => el.classList.toggle('now', player.current()?.id === el.dataset.t));
  addEventListener('playerstate', upd); onLeave(() => removeEventListener('playerstate', upd));
}
const helpers = { trackRow, bindTracks, trackById };
const voicePref = () => store.settings().voice;
function pickVoice(list) {
  const pref = voicePref();
  const m = list.filter(t => pref === 'alle' || t.voice === pref);
  const pool = m.length ? m : list;
  return pool[parseDate(today()).getDate() % pool.length];
}
function suggestion() {
  const last = store.getDay(today()) || store.allDays()[0];
  const r = last ? reflection(last) : null;
  const byTitle = re => allTracks().filter(t => !t.local && re.test(t.title));
  const map = {
    threat: [/åndedræt|fodsål|gestus|stop/i, 'Når trusselssystemet fylder, kan en kort øvelse med åndedrættet hjælpe kroppen ned i tempo.'],
    drive: [/stille vidne|skifte fokus|fokus/i, 'Når drivkraften kører, er det godt at øve sig i at træde et skridt tilbage og bare iagttage.'],
    soothing: [/kærlig|indre balance/i, 'Der er ro i dag — en god dag at styrke venligheden over for dig selv og andre.'],
    balance: [/self-compassion|kærlig/i, 'Dine cirkler er i balance. Styrk den med en øvelse i self-compassion.']
  };
  const [re, why] = map[r?.top || 'threat'];
  const list = byTitle(re);
  return list.length ? { t: pickVoice(list), why: last ? why : 'En god første øvelse: en kort meditation med fokus på åndedrættet.' } : null;
}
function nextLesson() {
  for (const c of courses()) for (const l of c.lessons) if (!store.lessonState(c.id, l.id)?.done) return { c, l };
  return null;
}

/* ---------------- I dag ---------------- */
function home() {
  const s = store.settings(), e = store.getDay(today()), sug = suggestion(), nl = nextLesson();
  const phrase = s.phrase || phraseAt();
  const vals = e ? { ...e } : { threat: 50, drive: 50, soothing: 50 };
  const lc = liveCircles('hc', vals);
  view.innerHTML = `
  <header class="home-head"><div><p class="eyebrow">${esc(longDate(today()))}</p><h1>${greeting()}${s.name ? ', ' + esc(s.name) : ''}</h1></div><a class="avatar" href="#/mig" aria-label="Mig og indstillinger">${s.avatar ? `<img src="${esc(s.avatar)}" alt="">` : s.name ? esc(s.name[0].toUpperCase()) : '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="9" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'}</a></header>
  <a class="hero card" href="#/cirkler">
    <div class="hero-c">${lc.html}</div>
    <div class="hero-t">${e ? `<b>Dagens cirkler</b><p>${KEYS.map(k => `<span class="dot c-${k}"></span>${META[k].name} ${e[k]}`).join('<br>')}</p><span class="pill">Ret dagens check-in</span>` : `<b>Hvordan har dine tre cirkler det i dag?</b><p>Et lille check-in tager under et minut.</p><span class="pill solid">Lav check-in</span>`}</div>
  </a>
  ${ctspCards()}
  ${sug ? `<h2>Dagens forslag</h2><p class="muted">${esc(sug.why)}</p><div class="tracks">${trackRow(sug.t, [sug.t.id])}</div>` : ''}
  ${nl ? `<h2>Fortsæt dit forløb</h2><a class="card lesson-next" href="#/forloeb/${nl.c.id}/${nl.l.id}" data-c="${nl.c.color}"><span class="ring" style="--p:${courseProgress(nl.c)}"></span><span><small>${esc(nl.c.title)}</small><b>${esc(nl.l.title)}</b><em>${nl.l.minutes || 4} min læsning</em></span></a>` : ''}
  <h2>Et øjeblik til dig selv</h2>
  <div class="hscroll">${EXERCISES.map(x => `<a class="ex-chip" data-c="${x.c}" href="#/oevelser/${x.id}">${exIcon(x.id)}<b>${x.title}</b><small>${x.time}</small></a>`).join('')}<a class="ex-chip" data-c="drive" href="#/kort"><span class="ac-stack sm"><i></i><i></i><i></i></span><b>Action Cards</b><small>10 kort</small></a></div>
  <blockquote class="phrase-card" id="hp-phrase" aria-live="polite">${esc(phrase)}</blockquote>
  <div class="stats">${stat(store.practiceStreak(), 'dage i træk')}${stat(store.totalListenMin(), 'minutter lyttet')}${stat(store.lessonsDone(), 'lektioner')}</div>`;
  lc.mount();
  bindTracks();
  if (!s.phrase) {
    // Skift sætningen ved hver hele time (kl. 6–22), også mens siden står åben.
    let tid;
    const swap = () => {
      const el = $('#hp-phrase'); if (!el) return;
      const nyt = phraseAt();
      if (el.textContent !== nyt) { el.classList.add('fade'); setTimeout(() => { el.textContent = nyt; el.classList.remove('fade'); }, 450); }
      tid = setTimeout(swap, msToNextChange());
    };
    tid = setTimeout(swap, msToNextChange());
    const vis = () => { if (!document.hidden) swap(); };
    document.addEventListener('visibilitychange', vis);
    onLeave(() => { clearTimeout(tid); document.removeEventListener('visibilitychange', vis); });
  }
}
const HEART = '<svg viewBox="0 0 480 460" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"><path d="M156,287 L77,209 C26,157 37,74 100,40 C155,12 212,42 238,86 C262,46 310,17 360,31 C410,46 424,96 425,125"/><circle cx="426" cy="148" r="24"/><path d="M156,287 C188,262 248,262 270,306 C278,324 278,342 275,355"/><path d="M166,279 C118,308 114,385 190,421"/></g></svg>';
const BOOK = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 6.5c3-1.5 6-1.5 9 0v14c-3-1.5-6-1.5-9 0zM13 6.5c3-1.5 6-1.5 9 0v14c-3-1.5-6-1.5-9 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
function ctspCards(heading = 'Dit CTSP-forløb', showDone = false) {
  const o = store.onb(), w = store.wb(), n = bookPages(), on = onbSteps();
  const op = o.done ? 100 : Math.round((o.max || 0) / (on - 1) * 100), wp = n ? Math.round((w.max || 0) / (n - 1) * 100) : 0;
  const obCard = !o.done || showDone ? `<a class="ctsp-card card" href="#/velkommen" data-c="threat"><span class="ctsp-ic heart">${HEART}</span><span class="ctsp-t"><small>${o.done ? 'Gennemført ✓' : o.max ? 'Fortsæt, hvor du slap' : 'Start her'}</small><b>CTSP-onboarding</b><em>${o.done ? 'Se den igen når som helst' : o.max ? `Trin ${(o.step || 0) + 1} af ${on}` : 'Ca. 20 min · kolleger, myter og dine værdier'}</em></span><span class="ring" style="--p:${op}"></span></a>` : '';
  const wbCard = `<a class="ctsp-card card" href="#/arbejdsbog" data-c="drive"><span class="ctsp-ic">${BOOK}</span><span class="ctsp-t"><small>${w.page ? 'Fortsæt læsningen' : 'Arbejdsbog'}</small><b>CTSP-arbejdsbogen</b><em>${w.page ? `Side ${w.page + 1}${n ? ` af ${n}` : ''}` : '7 sessioner · med øvelser, du kan skrive i'}</em></span><span class="ring" style="--p:${wp}"></span></a>`;
  return `${heading ? `<h2>${heading}</h2>` : ''}<div class="ctsp">${obCard}${wbCard}</div>`;
}
const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
const courseProgress = c => Math.round(c.lessons.filter(l => store.lessonState(c.id, l.id)?.done).length / c.lessons.length * 100);

/* ---------------- Cirkler ---------------- */
function seg(active) { return `<div class="seg" role="tablist"><a href="#/cirkler" role="tab" aria-selected="${active === 'in'}">Check-in</a><a href="#/cirkler/dage" role="tab" aria-selected="${active === 'dage'}">Mine dage</a></div>`; }
function checkin(date = today()) {
  if (date > today()) date = today();
  const e = store.getDay(date);
  const vals = e ? { threat: e.threat, drive: e.drive, soothing: e.soothing } : { threat: 50, drive: 50, soothing: 50 };
  const notes = { n1: e?.n1 || '', n2: e?.n2 || '' };
  view.innerHTML = `${seg('in')}
  <div class="daynav"><a class="round" href="#/cirkler/${shiftDate(date, -1)}" aria-label="Forrige dag">‹</a><div><b>${esc(dayTitle(date))}</b><span>${esc(longDate(date))}</span></div>${date < today() ? `<a class="round" href="#/cirkler/${shiftDate(date, 1)}" aria-label="Næste dag">›</a>` : '<span class="round off"></span>'}</div>
  <h1 class="center">Hvordan har dine tre cirkler det?</h1>
  <p class="muted center">Privat. Gemmes kun på denne enhed.</p>
  ${checkinUI(vals, notes)}
  ${e ? `<p class="saved">Gemt kl. ${new Date(e.t).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })} — du kan rette det når som helst.</p>` : ''}
  <button class="primary" id="send">${e ? 'Opdatér mine cirkler' : 'Gem mine cirkler'}</button>`;
  bindCheckin(vals, notes);
  $('#send').onclick = () => {
    const saved = store.saveDay({ date, ...vals, n1: notes.n1.trim(), n2: notes.n2.trim() });
    thanks(saved);
  };
}
function thanks(e) {
  const r = reflection(e, store.prevDay(e.date));
  const vals = { threat: e.threat, drive: e.drive, soothing: e.soothing };
  const lc = liveCircles('tc', vals);
  const sug = suggestion();
  view.innerHTML = `<section class="thanks">
    <div class="tc">${lc.html}</div>
    <h1>Tak</h1>
    <p class="muted center">Dine cirkler for ${e.date === today() ? 'i dag' : esc(longDate(e.date))} er gemt.</p>
    <div class="chips">${KEYS.map(k => `<span class="chip"><i class="dot c-${k}"></i>${META[k].name} ${e[k]}</span>`).join('')}</div>
    <div class="reflect" data-c="${r.c}"><b>${r.title}</b><p>${esc(r.text)}</p><p class="q">${r.q}</p></div>
    ${sug ? `<h2>Prøv evt. denne</h2><div class="tracks">${trackRow(sug.t, [sug.t.id])}</div>` : ''}
    <a class="ghost" href="#/cirkler/${e.date}">Ret mit svar</a>
    <a class="link" href="#/cirkler/dage">Se mine dage</a>
  </section>`;
  lc.mount(); bindTracks(); window.scrollTo(0, 0);
}
function history() {
  const days = store.allDays();
  if (!days.length) { view.innerHTML = `${seg('dage')}<h1 class="center">Mine dage</h1><div class="empty"><p>Her samles dine dage, når du har gemt dine første cirkler.</p><a class="primary" href="#/cirkler">Lav dagens check-in</a></div>`; return; }
  const avg = k => Math.round(days.reduce((s, e) => s + e[k], 0) / days.length);
  view.innerHTML = `${seg('dage')}
  <h1 class="center">Mine dage</h1>
  <p class="muted center">${days.length === 1 ? 'Din første dag er gemt.' : `Du har tjekket ind ${days.length} gange.`}</p>
  <div class="stats">${stat(days.length, 'check-ins')}${stat(store.checkinStreak(), 'dage i træk')}${stat(esc(shortDate(days[0].date)), 'seneste')}</div>
  <h2>Gennemsnit</h2>
  <div class="avg">${KEYS.map(k => `<div class="bar" data-c="${k}">${META[k].name}<div><i data-w="${avg(k)}"></i></div><span>${avg(k)}</span></div>`).join('')}</div>
  ${days.length > 1 ? `<h2>Udvikling</h2><div class="card chartbox"><svg id="ch"></svg><div class="legend">${KEYS.map(k => `<span><i class="dot c-${k}"></i>${META[k].name}</span>`).join('')}</div></div>` : ''}
  <h2>Alle dage</h2>
  <div class="days">${days.map((e, i) => `<a class="day card" href="#/cirkler/${e.date}" style="animation-delay:${Math.min(i, 10) * 40}ms">${miniCircles(e)}<span><b>${esc(dayTitle(e.date))}, ${esc(shortDate(e.date))}</b><small>${esc(e.n1 || e.n2 || 'Ingen note')}</small></span><em>${e.threat} · ${e.drive} · ${e.soothing}</em></a>`).join('')}</div>`;
  requestAnimationFrame(() => $$('.bar i').forEach(i => i.style.width = i.dataset.w + '%'));
  const svg = $('#ch');
  if (svg) {
    const draw = () => {
      const ds = store.allDays().slice(0, 30).reverse(), W = svg.clientWidth, H = 200, L = 28, B = 22, T = 8, Rr = 10;
      const x = i => L + (ds.length === 1 ? 0 : i * (W - L - Rr) / (ds.length - 1)), y = v => T + (1 - v / 100) * (H - T - B);
      let s = [0, 50, 100].map(v => `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
      s += `<text x="${L}" y="${H - 4}">${esc(shortDate(ds[0].date))}</text><text x="${W - Rr}" y="${H - 4}" text-anchor="end">${esc(shortDate(ds[ds.length - 1].date))}</text>`;
      KEYS.forEach((k, j) => {
        s += `<path class="ln c-${k}" pathLength="1" style="animation-delay:${j * .15}s" d="${ds.map((e, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(e[k]).toFixed(1)).join('')}"/>`;
        s += ds.map((e, i) => `<circle cx="${x(i)}" cy="${y(e[k])}" r="3.5" class="c-${k}"/>`).join('');
      });
      svg.innerHTML = s;
    };
    const ro = new ResizeObserver(draw); ro.observe(svg); onLeave(() => ro.disconnect());
  }
}

/* ---------------- Lyt ---------------- */
let listenFilter = 'alle', listenQuery = '';
async function listen() {
  await refreshLocal();
  const sessionNames = {};
  (courseById('ctsp')?.lessons || []).forEach((l, i) => sessionNames[i + 1] = l.title.replace(/^Session \d+ · /, ''));
  const render = () => {
    const q = listenQuery.trim().toLowerCase();
    let list = allTracks().filter(t => listenFilter === 'alle' || (listenFilter === 'fav' ? store.isFav(t.id) : t.voice === listenFilter));
    if (q) list = list.filter(t => (t.title + ' ' + t.speaker + ' ' + (t.description || '')).toLowerCase().includes(q));
    const groups = {};
    list.forEach(t => (groups[t.local ? 'mine' : t.session || 0] ||= []).push(t));
    const keys = Object.keys(groups).sort((a, b) => (a === 'mine') - (b === 'mine') || a - b);
    $('#tracklist').innerHTML = keys.length ? keys.map(k => {
      const g = groups[k], ids = g.map(t => t.id);
      const title = k === 'mine' ? 'Mine lydfiler' : +k ? `Session ${k}${sessionNames[k] ? ' · ' + esc(sessionNames[k]) : ''}` : 'Andre';
      return `<section class="group"><h2>${title}</h2><div class="tracks">${g.map(t => trackRow(t, ids) + (t.local ? `<button class="del" data-del="${esc(t.id)}">Slet</button>` : '')).join('')}</div></section>`;
    }).join('') : `<div class="empty"><p>${listenFilter === 'fav' ? 'Tryk på hjertet ved en øvelse for at gemme den her.' : listenFilter === 'mine' ? 'Du har ikke tilføjet egne lydfiler endnu.' : 'Ingen øvelser matcher din søgning.'}</p></div>`;
  };
  view.innerHTML = `
  <h1>Lyt</h1>
  <p class="muted">Guidede meditationer og øvelser. Find et roligt sted, og lyt med eller uden høretelefoner.</p>
  <label class="search"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="q" type="search" placeholder="Søg i øvelser" value="${esc(listenQuery)}" aria-label="Søg i øvelser"></label>
  <div class="filters" role="tablist">${[['alle', 'Alle'], ['inge', 'Inge'], ['lone', 'Lone'], ['fav', 'Favoritter'], ['mine', 'Mine']].map(([v, l]) => `<button role="tab" data-f="${v}" aria-selected="${listenFilter === v}">${l}</button>`).join('')}</div>
  <div id="tracklist"></div>
  <div class="card upload">
    <b>Tilføj din egen lydfil</b>
    <p class="muted">Fx en øvelse du selv har optaget. Den gemmes kun på denne enhed.</p>
    <label class="filebtn"><input type="file" id="up" accept="audio/*">Vælg lydfil</label>
  </div>
  <p class="credit">Lydøvelserne er indtalt af Inge og Lone B. Svenningsen fra Videnssygehuset for Compassion, Esbjerg og Grindsted Sygehus. <a href="${esc(window.__content.sourcePage)}" target="_blank" rel="noopener">Se kilden</a>.</p>`;
  render();
  bindTracks();
  $('#q').addEventListener('input', e => { listenQuery = e.target.value; render(); });
  $$('.filters button').forEach(b => b.onclick = () => { listenFilter = b.dataset.f; $$('.filters button').forEach(x => x.setAttribute('aria-selected', x === b)); render(); });
  $('#tracklist').addEventListener('click', async e => {
    const d = e.target.closest('[data-del]'); if (!d) return;
    if (d.dataset.armed) { await store.deleteLocalAudio(d.dataset.del); await refreshLocal(); render(); toast('Lydfilen er slettet'); }
    else { d.dataset.armed = 1; d.textContent = 'Tryk igen for at slette'; setTimeout(() => { if (d.isConnected) { delete d.dataset.armed; d.textContent = 'Slet'; } }, 3500); }
  });
  $('#up').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { await store.addLocalAudio(f); await refreshLocal(); listenFilter = 'mine'; $$('.filters button').forEach(x => x.setAttribute('aria-selected', x.dataset.f === 'mine')); render(); toast('Lydfilen er tilføjet'); }
    catch (err) { toast('Lydfilen kunne ikke gemmes på enheden'); }
    e.target.value = '';
  });
  const re = () => render(); addEventListener('favs', re); onLeave(() => removeEventListener('favs', re));
}

/* ---------------- Forløb ---------------- */
function courseList() {
  view.innerHTML = `<h1>Forløb</h1><p class="muted">CTSP-kurset og korte lektioner, der guider dig trin for trin. Tag én ad gangen, i dit eget tempo.</p>
  ${ctspCards('CTSP på Esbjerg og Grindsted Sygehus', true)}<h2>Korte forløb i appen</h2>
  <div class="courses">${courses().map(c => { const p = courseProgress(c); return `<a class="course card" href="#/forloeb/${c.id}" data-c="${c.color}"><span class="course-art">${miniCircles({ threat: c.color === 'threat' ? 80 : 40, drive: c.color === 'drive' ? 80 : 45, soothing: c.color === 'soothing' ? 80 : 50 })}</span><span><b>${esc(c.title)}</b><small>${esc(c.subtitle || '')}</small><span class="cbar"><i style="width:${p}%"></i></span><em>${c.lessons.length} lektioner · ${p}% gennemført</em></span></a>`; }).join('')}</div>`;
}
function coursePage(cid) {
  const c = courseById(cid); if (!c) return go('#/forloeb');
  view.innerHTML = `${back('#/forloeb', 'Forløb')}<h1>${esc(c.title)}</h1><p class="muted">${esc(c.subtitle || '')}</p>
  <div class="lessons">${c.lessons.map((l, i) => { const s = store.lessonState(c.id, l.id); return `<a class="lesson card${s?.done ? ' done' : ''}" href="#/forloeb/${c.id}/${l.id}" data-c="${c.color}"><span class="num">${s?.done ? '✓' : i + 1}</span><span><b>${esc(l.title)}</b><small>${l.minutes || 4} min${l.audio?.length ? ` · ${l.audio.length} lydøvelser` : ''}</small></span></a>`; }).join('')}</div>`;
}
function lessonPage(cid, lid) {
  const c = courseById(cid), i = c ? c.lessons.findIndex(l => l.id === lid) : -1;
  if (i < 0) return go('#/forloeb');
  const l = c.lessons[i], s = store.lessonState(cid, lid) || {}, next = c.lessons[i + 1];
  const tracks = (l.audio || []).map(trackById).filter(Boolean);
  view.innerHTML = `${back('#/forloeb/' + cid, esc(c.title))}
  <article class="lesson-body" data-c="${c.color}">
    <p class="eyebrow">Lektion ${i + 1} af ${c.lessons.length} · ${l.minutes || 4} min</p>
    <h1>${esc(l.title)}</h1>
    <div class="prose">${md(l.body || '')}</div>
    ${tracks.length ? `<h2>Lydøvelser</h2><div class="tracks">${tracks.map(t => trackRow(t, tracks.map(x => x.id))).join('')}</div>` : ''}
    ${l.practice ? `<div class="practice card"><b>Øvelse til hverdagen</b><p>${esc(l.practice)}</p></div>` : ''}
    ${l.reflection ? `<div class="card refl"><label for="ans"><b>Refleksion</b><span>${esc(l.reflection)}</span></label><textarea id="ans" placeholder="Skriv frit — kun du kan se det.">${esc(s.answer || '')}</textarea><small class="muted" id="ansnote">${s.answer ? 'Gemt' : 'Gemmes automatisk'}</small></div>` : ''}
    <button class="primary" id="done">${s.done ? (next ? 'Næste lektion' : 'Tilbage til forløbet') : 'Markér som gennemført'}</button>
  </article>`;
  bindTracks();
  const ans = $('#ans'); let t;
  if (ans) ans.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { store.setLesson(cid, lid, { answer: ans.value }); $('#ansnote').textContent = 'Gemt'; }, 400); });
  $('#done').onclick = () => {
    if (ans) store.setLesson(cid, lid, { answer: ans.value });
    if (!s.done) { store.setLesson(cid, lid, { done: true }); celebrate(); toast(next ? 'Godt gået. Næste lektion er klar.' : 'Du har gennemført hele forløbet!'); }
    setTimeout(() => go(next ? `#/forloeb/${cid}/${next.id}` : `#/forloeb/${cid}`), s.done ? 0 : 700);
  };
}
function celebrate() {
  const b = document.createElement('div'); b.className = 'burst';
  b.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${60 + (i % 3) * 30}px" class="c-${KEYS[i % 3]}"></i>`).join('');
  document.body.appendChild(b); setTimeout(() => b.remove(), 1100);
}

/* ---------------- Øvelser ---------------- */
const EXERCISES = [
  { id: 'vejrtraekning', title: 'Rolig vejrtrækning', time: '1–5 min', c: 'soothing', desc: 'Følg en cirkel, der vokser og trækker sig sammen. Udåndingen er længere end indåndingen, hvilket hjælper kroppen til ro.' },
  { id: 'pause', title: 'Self-compassion-pause', time: '2 min', c: 'drive', desc: 'Tre korte trin til et svært øjeblik: se det, husk at du ikke er alene, og vær venlig mod dig selv.' },
  { id: 'gestus', title: '20 sekunders omsorg', time: '20 sek', c: 'threat', desc: 'En hånd på hjertet i 20 sekunder. Varm berøring kan berolige nervesystemet.' },
  { id: 'stop', title: 'STOP', time: '1 min', c: 'drive', desc: 'Stop op, Tag en indånding, Observér, og fortsæt (Proceed) med omtanke. Til travle dage.' },
  { id: 'brev', title: 'Et venligt brev', time: '10 min', c: 'soothing', desc: 'Skriv til dig selv, som en god ven ville skrive til dig. Brevet gemmes i din dagbog.' },
  { id: 'saetninger', title: 'Venlige sætninger', time: 'Når som helst', c: 'threat', desc: 'Sætninger du kan læse langsomt — og din egen sætning, som du kan vende tilbage til.' }
];
function exIcon(id) {
  const p = {
    vejrtraekning: '<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8" opacity=".45"/>',
    pause: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    gestus: '<path d="M7 13V7.5a1.5 1.5 0 0 1 3 0V12m0-5.5v-1a1.5 1.5 0 0 1 3 0V12m0-5a1.5 1.5 0 0 1 3 0V13m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4.6 15a1.5 1.5 0 0 1 2.4-1.8L7 13"/>',
    stop: '<path d="M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z"/><path d="M12 8v5M12 16v.2"/>',
    brev: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M4 7l8 6 8-6"/>',
    saetninger: '<path d="M5 6h14M5 11h14M5 16h8"/>'
  }[id];
  return `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}
function exercises() {
  view.innerHTML = `<div class="seg"><a href="#/oevelser" role="tab" aria-selected="true">Øvelser</a><a href="#/kort" role="tab" aria-selected="false">Action Cards</a></div>
  <h1>Øvelser</h1><p class="muted">Små øvelser uden lyd, du kan bruge midt i hverdagen.</p>
  <a class="card ac-banner" href="#/kort"><span class="ac-stack"><i></i><i></i><i></i></span><span><b>Action Cards</b><small>10 kort med øvelser fra Videnssygehuset for Compassion</small></span></a>
  <div class="ex-grid">${EXERCISES.map(x => `<a class="ex card" data-c="${x.c}" href="#/oevelser/${x.id}"><span class="ex-ic">${exIcon(x.id)}</span><b>${x.title}</b><small>${x.time}</small><p>${x.desc}</p></a>`).join('')}</div>`;
}
function exercise(id) {
  const x = EXERCISES.find(e => e.id === id); if (!x) return go('#/oevelser');
  const head = `${back('#/oevelser', 'Øvelser')}<h1>${x.title}</h1><p class="muted">${x.desc}</p>`;
  if (id === 'vejrtraekning') return breathing(head);
  if (id === 'pause') return stepper(head, [
    ['Det her er et svært øjeblik', 'Læg mærke til, hvad der gør ondt eller er svært lige nu. Sig stille til dig selv: *Det her er svært.*'],
    ['Du er ikke alene', 'Alle mennesker oplever svære øjeblikke. Sig stille: *Det er en del af at være menneske.*'],
    ['Vær venlig mod dig selv', 'Læg en hånd på hjertet, og mærk varmen. Sig: *Må jeg være venlig mod mig selv. Må jeg give mig selv det, jeg har brug for.*']
  ], 25);
  if (id === 'stop') return stepper(head, [
    ['S · Stop', 'Stop op et øjeblik. Læg det, du er i gang med, fra dig.'],
    ['T · Tag en indånding', 'Tag en rolig indånding, og mærk luften strømme ind og ud.'],
    ['O · Observér', 'Hvad mærker du i kroppen? Hvilke tanker og følelser er her? Bare læg mærke til dem.'],
    ['P · Fortsæt', 'Fortsæt med det, du var i gang med — med lidt mere ro og omtanke.']
  ], 15);
  if (id === 'gestus') return gesture(head);
  if (id === 'brev') return letter(head);
  return phrases(head);
}
function breathing(head) {
  let mins = 2, timer = null;
  view.innerHTML = `${head}
  <div class="seg small" id="len">${[1, 2, 5].map(m => `<button data-m="${m}" aria-selected="${m === mins}">${m} min</button>`).join('')}</div>
  <div class="breath"><div class="halo"></div><div class="bc" id="bc"></div><div class="bt" id="bt">Klar?<small>${mins} minutter</small></div></div>
  <button class="primary" id="bstart">Start</button>`;
  const bc = $('#bc'), bt = $('#bt'), btn = $('#bstart');
  const steps = [['Ånd ind', 4000, 1], ['Hold', 1500, 1], ['Ånd ud', 6000, .55]];
  const stop = msg => { clearTimeout(timer); timer = null; bc.style.transition = 'transform 1s'; bc.style.transform = 'scale(.55)'; bt.innerHTML = msg; btn.textContent = 'Start igen'; };
  $$('#len button').forEach(b => b.onclick = () => { if (timer) return; mins = +b.dataset.m; $$('#len button').forEach(x => x.setAttribute('aria-selected', x === b)); bt.innerHTML = `Klar?<small>${mins} minutter</small>`; });
  btn.onclick = () => {
    if (timer) return stop('Godt gået<small>Mærk efter, hvordan du har det nu</small>');
    const end = Date.now() + mins * 60000; let n = 0; btn.textContent = 'Stop';
    const tick = () => {
      if (Date.now() > end) { store.addListen(mins * 60); return stop('Godt gået<small>Mærk efter, hvordan du har det nu</small>'); }
      const [s, ms, sc] = steps[n++ % 3];
      bc.style.transition = `transform ${ms}ms cubic-bezier(.45,0,.55,1)`; bc.style.transform = `scale(${sc})`;
      const left = Math.ceil((end - Date.now()) / 1000); bt.innerHTML = `${s}<small>${Math.floor(left / 60)}:${pad(left % 60)}</small>`;
      timer = setTimeout(tick, ms);
    };
    tick();
  };
  onLeave(() => clearTimeout(timer));
}
function stepper(head, steps, secs) {
  let i = -1, timer = null;
  view.innerHTML = `${head}<div class="stepper card"><div class="dots">${steps.map(() => '<i></i>').join('')}</div><div id="stp" class="stp"><h3>Find en behagelig stilling</h3><p>Når du er klar, så tryk start. Hvert trin varer ca. ${secs} sekunder — du kan også selv gå videre.</p></div><div class="tbar"><i id="tb"></i></div></div><button class="primary" id="go">Start</button>`;
  const show = () => {
    clearTimeout(timer);
    if (i >= steps.length) { $('#stp').innerHTML = '<h3>Tak, fordi du tog dig tid</h3><p>Bliv siddende et øjeblik og mærk efter, hvordan du har det nu.</p>'; $('#go').textContent = 'Start forfra'; $('#tb').style.transition = 'none'; $('#tb').style.width = '0'; i = -1; celebrate(); return; }
    $$('.dots i').forEach((d, j) => d.classList.toggle('on', j <= i));
    const el = $('#stp'); el.classList.remove('in'); void el.offsetWidth;
    el.innerHTML = `<h3>${steps[i][0]}</h3><p>${md(steps[i][1]).replace(/^<p>|<\/p>$/g, '')}</p>`; el.classList.add('in');
    const tb = $('#tb'); tb.style.transition = 'none'; tb.style.width = '0'; void tb.offsetWidth; tb.style.transition = `width ${secs}s linear`; tb.style.width = '100%';
    $('#go').textContent = i < steps.length - 1 ? 'Næste' : 'Afslut';
    timer = setTimeout(() => { i++; show(); }, secs * 1000);
  };
  $('#go').onclick = () => { i++; show(); };
  onLeave(() => clearTimeout(timer));
}
function gesture(head) {
  let timer = null;
  view.innerHTML = `${head}<div class="gest"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="track-c"/><circle cx="60" cy="60" r="52" class="prog-c" id="gc" pathLength="1"/></svg><div class="gest-t" id="gt"><b>20</b><small>sekunder</small></div></div>
  <p class="center muted" id="gtxt">Læg en eller begge hænder på hjertet, på kinden eller om dig selv. Mærk varmen og et let tryk.</p><button class="primary" id="gs">Start</button>`;
  $('#gs').onclick = () => {
    clearInterval(timer); let s = 20; const gc = $('#gc');
    gc.style.transition = 'none'; gc.style.strokeDashoffset = 1; void gc.getBoundingClientRect(); gc.style.transition = 'stroke-dashoffset 20s linear'; gc.style.strokeDashoffset = 0;
    $('#gtxt').textContent = 'Træk vejret roligt. Sig evt. stille: Må jeg være venlig mod mig selv.';
    $('#gs').textContent = 'Starter forfra ved tryk';
    timer = setInterval(() => { s--; $('#gt').innerHTML = `<b>${s}</b><small>sekunder</small>`; if (s <= 0) { clearInterval(timer); $('#gt').innerHTML = '<b>♡</b><small>Godt gået</small>'; $('#gtxt').textContent = 'Læg mærke til, hvordan kroppen føles nu.'; $('#gs').textContent = 'Igen'; celebrate(); } }, 1000);
  };
  onLeave(() => clearInterval(timer));
}
function letter(head) {
  const prompts = ['Hvad er svært for dig lige nu? Beskriv det, som det er, uden at dømme.', 'Forestil dig en ven, der holder ubetinget af dig og kender alle dine sider. Hvad ville vennen sige?', 'Hvad har du brug for at høre? Skriv det til dig selv med varme.'];
  view.innerHTML = `${head}<div class="card letter"><ol class="prompts">${prompts.map(p => `<li>${p}</li>`).join('')}</ol><label for="lt" class="sr">Dit brev</label><textarea id="lt" class="tall" placeholder="Kære …">${esc(sessionStorage.getItem('brev') || '')}</textarea></div><button class="primary" id="ls">Gem i min dagbog</button><a class="link" href="#/dagbog">Se min dagbog</a>`;
  $('#lt').addEventListener('input', e => { try { sessionStorage.setItem('brev', e.target.value); } catch (_) { /* */ } });
  $('#ls').onclick = () => { const v = $('#lt').value.trim(); if (!v) return toast('Skriv et par ord først'); store.addJournal({ type: 'brev', title: 'Et venligt brev', text: v }); try { sessionStorage.removeItem('brev'); } catch (_) { /* */ } $('#lt').value = ''; celebrate(); toast('Brevet er gemt i din dagbog'); };
}
function phrases(head) {
  const own = store.settings().phrase || '';
  view.innerHTML = `${head}<blockquote class="phrase-card big" id="pc">${esc(own || PHRASES[0])}</blockquote>
  <ul class="plist">${PHRASES.map(p => `<li><button data-p="${esc(p)}">${esc(p)}</button></li>`).join('')}</ul>
  <div class="card"><label for="own"><b>Min egen sætning</b></label><p class="muted">Vælg ord, der føles sande og venlige for dig. Den vises på forsiden.</p><textarea id="own" placeholder="Fx: Jeg er god nok, også i dag.">${esc(own)}</textarea><button class="ghost" id="os">Gem min sætning</button></div>`;
  view.querySelector('.plist').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { const pc = $('#pc'); pc.classList.remove('pop'); void pc.offsetWidth; pc.textContent = b.dataset.p; pc.classList.add('pop'); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  $('#os').onclick = () => { store.setSetting('phrase', $('#own').value.trim()); $('#pc').textContent = $('#own').value.trim() || PHRASES[0]; toast('Din sætning er gemt'); };
}

/* ---------------- Dagbog ---------------- */
function journalPage() {
  const notes = store.allDays().filter(d => d.n1 || d.n2).map(d => ({ id: 'd' + d.date, date: d.date, t: d.t, type: 'checkin', title: 'Note til check-in', text: [d.n1, d.n2].filter(Boolean).join('\n\n') }));
  const items = [...store.journal(), ...notes].sort((a, b) => b.t - a.t);
  view.innerHTML = `${back('#/mig', 'Mig')}<h1>Min dagbog</h1><p class="muted">Dine noter, breve og refleksioner samlet ét sted.</p>
  <div class="card"><label for="jn"><b>Skriv en note</b></label><textarea id="jn" placeholder="Hvad har du på hjerte?"></textarea><button class="ghost" id="js">Gem note</button></div>
  <div class="journal">${items.length ? items.map(j => `<article class="card jitem"><header><b>${esc(j.title || 'Note')}</b><small>${esc(dayTitle(j.date))}, ${esc(shortDate(j.date))}</small></header><p>${esc(j.text).replace(/\n/g, '<br>')}</p>${j.type !== 'checkin' ? `<button class="del" data-j="${esc(j.id)}">Slet</button>` : ''}</article>`).join('') : '<div class="empty"><p>Din dagbog er tom endnu.</p></div>'}</div>`;
  $('#js').onclick = () => { const v = $('#jn').value.trim(); if (!v) return; store.addJournal({ type: 'note', title: 'Note', text: v }); toast('Noten er gemt'); journalPage(); };
  view.querySelector('.journal').addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (!b) return; if (b.dataset.armed) { store.deleteJournal(b.dataset.j); journalPage(); } else { b.dataset.armed = 1; b.textContent = 'Tryk igen for at slette'; } });
}

/* ---------------- Mig ---------------- */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function me() {
  const s = store.settings();
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  view.innerHTML = `<h1>Mig</h1>
  <div class="stats four">${stat(store.practiceStreak(), 'dage i træk')}${stat(store.allDays().length, 'check-ins')}${stat(store.totalListenMin(), 'min. lyttet')}${stat(store.lessonsDone(), 'lektioner')}</div>
  <a class="card row-link" href="#/dagbog"><b>Min dagbog</b><span>Noter, breve og refleksioner ›</span></a>
  ${(store.onb().answers?.vaerdier || []).length ? `<div class="card my-vals"><b>Mine værdier</b><div>${store.onb().answers.vaerdier.map(v => `<span>${esc(v)}</span>`).join('')}</div><a href="#/velkommen" id="vals-edit">Skift i onboardingen ›</a></div>` : ''}
  <div class="card profile"><div class="pic">${s.avatar ? `<img src="${esc(s.avatar)}" alt="Dit profilbillede">` : esc((s.name || '?')[0].toUpperCase())}</div>
    <div><b>${esc(s.name || 'Din profil')}</b><p class="muted" style="margin:2px 0 10px">Billedet gemmes kun på denne enhed.</p>
    <div class="acts"><label class="ghost filebtn">${s.avatar ? 'Skift billede' : 'Tilføj billede'}<input type="file" id="av" accept="image/*"></label>${s.avatar ? '<button class="link danger" id="avx">Fjern</button>' : ''}</div></div></div>
  <h2>Indstillinger</h2>
  <div class="card form">
    <label>Dit fornavn <small>vises på forsiden</small><input id="nm" value="${esc(s.name)}" autocomplete="given-name" placeholder="Valgfrit"></label>
    <label>Din egen sætning <small>vises på forsiden i stedet for dagens</small><input id="ph" value="${esc(s.phrase || '')}" placeholder="Fx: Jeg gør mit bedste, og det er nok"></label>
    <label>Tekststørrelse<select id="tx">${[['normal', 'Normal'], ['large', 'Større']].map(([v, l]) => `<option value="${v}"${(s.text || 'normal') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="switch">Små vibrationer ved tryk<input type="checkbox" id="hp"${s.haptics === false ? '' : ' checked'}></label>
    <label>Foretrukken stemme<select id="vc">${[['alle', 'Begge'], ['inge', 'Inge'], ['lone', 'Lone']].map(([v, l]) => `<option value="${v}"${s.voice === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Udseende<select id="th">${[['auto', 'Følg telefonen'], ['light', 'Lyst'], ['dark', 'Mørkt']].map(([v, l]) => `<option value="${v}"${s.theme === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  </div>
  <h2>Påmindelse</h2>
  <div class="card form"><p class="muted">Få en daglig påmindelse i din kalender om at tage et øjeblik til dig selv.</p><label>Tidspunkt<input type="time" id="rt" value="${esc(s.reminder || '20:00')}"></label><button class="ghost" id="ics">Tilføj til min kalender</button></div>
  ${standalone ? '' : `<h2>Installér som app</h2><div class="card"><p class="muted">${ios ? 'På iPhone: tryk på Del-knappen i Safari og vælg <b>Føj til hjemmeskærm</b>.' : 'Læg appen på din hjemmeskærm, så den åbner som en rigtig app — også uden internet.'}</p>${ios ? '' : '<button class="ghost" id="inst">Installér app</button>'}</div>`}
  <h2>Dine data</h2>
  <div class="card"><p class="muted">Alt gemmes kun på denne enhed. Der er intet login, og intet sendes nogen steder hen. Tag en sikkerhedskopi en gang imellem — eller hvis du skifter telefon.</p>
  <div class="row"><button class="ghost" id="bk">Hent sikkerhedskopi</button><label class="ghost filebtn">Indlæs sikkerhedskopi<input type="file" id="rs" accept="application/json,.json"></label></div>
  <button class="link danger" id="wipe">Slet alle mine data</button></div>
  <h2>Om appen</h2>
  <div class="card prose">${md(`Tre cirkler bygger på modellen med de tre følelsessystemer fra compassion-fokuseret terapi (CFT), udviklet af psykologen Paul Gilbert, og på Kristin Neffs arbejde med self-compassion.

Lydøvelserne er indtalt af Inge og Lone B. Svenningsen fra Videnssygehuset for Compassion, Esbjerg og Grindsted Sygehus.

Appen er et refleksions- og træningsværktøj, ikke behandling. Har du det svært, så tal med din læge eller en, du stoler på. **Livslinien** har åben telefon på 70 201 201.`)}<p><a href="${esc(window.__content.sourcePage)}" target="_blank" rel="noopener">Lydfilernes kilde</a> · <a href="admin.html">For administratorer</a></p></div>`;
  $('#vals-edit')?.addEventListener('click', () => store.setOnb({ step: onbSteps() - 4 }));
  $('#nm').addEventListener('change', e => { store.setSetting('name', e.target.value.trim()); toast('Gemt'); me(); });
  $('#ph').addEventListener('change', e => { store.setSetting('phrase', e.target.value.trim().slice(0, 140)); toast('Gemt'); });
  $('#tx').addEventListener('change', e => { store.setSetting('text', e.target.value); applyTheme(); });
  $('#hp').addEventListener('change', e => { store.setSetting('haptics', e.target.checked); });
  $('#av').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { store.setSetting('avatar', await shrinkImage(f, 256)); toast('Billedet er gemt'); me(); } catch { toast('Billedet kunne ikke læses'); } });
  $('#avx')?.addEventListener('click', () => { store.setSetting('avatar', ''); me(); });
  $('#vc').addEventListener('change', e => { store.setSetting('voice', e.target.value); toast('Gemt'); });
  $('#th').addEventListener('change', e => { store.setSetting('theme', e.target.value); applyTheme(); });
  $('#ics').onclick = () => { const t = $('#rt').value || '20:00'; store.setSetting('reminder', t); download('tre-cirkler-paamindelse.ics', ics(t), 'text/calendar'); toast('Åbn filen for at tilføje den til kalenderen'); };
  $('#inst')?.addEventListener('click', async () => { if (installEvt) { installEvt.prompt(); installEvt = null; } else toast('Brug browserens menu: Føj til hjemmeskærm'); });
  $('#bk').onclick = () => download(`tre-cirkler-backup-${today()}.json`, store.exportAll());
  $('#rs').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { const n = store.importAll(await f.text()); toast(n ? `${n} poster indlæst` : 'Intet nyt at indlæse'); me(); } catch (err) { toast('Det ligner ikke en gyldig sikkerhedskopi'); } });
  const w = $('#wipe'); w.onclick = () => { if (!w.dataset.armed) { w.dataset.armed = 1; w.textContent = 'Tryk igen for at slette alt'; setTimeout(() => { if (w.isConnected) { delete w.dataset.armed; w.textContent = 'Slet alle mine data'; } }, 4000); return; } store.wipe(); applyTheme(); toast('Alle data er slettet'); go('#/'); };
}
function ics(time) {
  const [h, m] = time.split(':'), d = today().replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tre cirkler//DA', 'BEGIN:VEVENT', `UID:tre-cirkler-${Date.now()}@app`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${h}${m}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:Et øjeblik til dig selv · Tre cirkler', 'DESCRIPTION:Tag et check-in i Tre cirkler eller lyt til en kort øvelse.', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Et øjeblik til dig selv', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

/* ---------------- start ---------------- */
async function start() {
  applyTheme();
  const ready = (async () => {
    try { window.__content = await loadContent(); }
    catch (e) { view.innerHTML = '<div class="empty"><h1>Indholdet kunne ikke hentes</h1><p>Tjek din internetforbindelse, og prøv igen.</p></div>'; return false; }
    await loadBook().catch(() => {}); // arbejdsbogen: så forsiden kan vise "side x af y"
    addEventListener('hashchange', route);
    // Første besøg: onboardingen tager imod. Man kan altid springe over (krydset øverst).
    const o = store.onb();
    if (!location.hash.replace(/^#\/?/, '') && !o.done && !o.skipped && store.isNew()) window.history.replaceState(null, '', '#/velkommen');
    route();
    return true;
  })();
  await splash(ready);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
