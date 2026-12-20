// Arbejdsbogen (CTSP 2025.5) som bladre-bog. Indholdet ligger i content/arbejdsbog.json,
// som bygges af tools/byg-arbejdsbog.py. Svar og læseposition gemmes på enheden (store.wb).
import { $, $$, esc, toast } from './util.js';
import * as store from './store.js';
import { pager } from './pager.js';

let book = null;
export async function loadBook() {
  if (book) return book;
  const r = await fetch('content/arbejdsbog.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('arbejdsbog');
  book = await r.json();
  return book;
}
export const bookPages = () => (book ? book.pages.length + 1 : 0); // +1 = forsiden

const FARVE = ['soothing', 'drive', 'threat', 'soothing', 'drive', 'threat', 'soothing', 'drive'];
const kort = id => `<a class="wb-chip" href="#/kort">${esc(id)}</a>`;

const FIG = {
  tresystemer: () => `<figure class="wb-fig tre">
    <div class="tre-grid">
      ${[['drive', 'Drivesystemet', 'Søge tilfredsstillelse / nå mål', 'Vitalitet, begejstring, spænding, engagement', 'Præstation, konkurrere, nå mål, søge anerkendelse, forbrug, misbrug', 'Dopamin'],
         ['soothing', 'Det beroligende system', 'Tilknytning / tryghed', 'Ro, glæde, samhørighed, medfølelse, velvære', 'Væren, natur, latter, berøring, nærende samvær, meditation', 'Oxytocin, endorfiner'],
         ['threat', 'Trusselsystemet', 'Overlevelse / selvbeskyttelse', 'Vrede, angst, afsky (magtesløshed)', 'Kamp, flugt, stivnen, handlingslammelse, undgåelse', 'Adrenalin, kortisol']]
        .map(([c, t, m, f, h, k]) => `<div class="tre-c" data-c="${c}"><b>${t}</b><dl><dt>Motivation</dt><dd>${m}</dd><dt>Følelser</dt><dd>${f}</dd><dt>Handling</dt><dd>${h}</dd><dt>Kemi</dt><dd>${k}</dd></dl></div>`).join('')}
    </div><figcaption>De 3 følelsesregulerende systemer · modificeret fra Paul Gilbert</figcaption></figure>`,
  elementer: () => `<figure class="wb-fig elem"><div class="elem-ring"><span class="elem-mid">Compassion</span>${['Fokuseret opmærksomhed', 'Evne til at rumme og tolerere lidelse og ubehag', 'Bevidst nærvær', 'Taknemlighed', 'Kærlig-venlighed', 'Empati', 'Værdier', 'Fælles menneskelighed', 'Interoception / kropsbevidsthed', 'Psykologisk fleksibilitet', 'Bevidst intention og valg', 'At være åben og ikke-dømmende', 'Aktiv lytning', 'Følelsesregulering'].map((t, i) => `<span class="elem-chip" data-c="${FARVE[i % 3 + 1]}">${t}</span>`).join('')}</div><figcaption>Visdom og bevidsthed rammer det hele ind · modificeret efter Paul Gilbert</figcaption></figure>`,
  hjerne: () => `<figure class="wb-fig hjerne"><div class="hj-lag"><div class="hj l1" data-c="drive"><b>Neocortex</b><span>Tanker</span><div class="hj l2" data-c="threat"><b>Limbisk</b><span>Følelser</span><div class="hj l3" data-c="soothing"><b>Reptil</b><span>Sanser</span></div></div></div></div><figcaption>Den tredelte hjerne · efter Paul D. MacLean</figcaption></figure>`,
  fokus: () => `<figure class="wb-fig fokus"><h3>Fokusøvelse i par</h3>
    <div class="fk-roller"><div><b>Lytter</b><ol><li>Holder strukturen og siger det, der står i citat</li><li>Lytter i stilhed — nærværende og med venlig nysgerrighed</li><li>Passer tiden</li></ol></div><div><b>Fortæller</b><ol><li>Fortæller efter anvisning fra lytteren</li><li>Fokuserer på, hvordan det føles i kroppen</li></ol></div></div>
    <ol class="fk-tid">
      <li><span class="fk-t">Start</span><q>Hej … (navn på makker). Planen er, at vi sidder i stilhed sammen i et minut — gerne med lukkede øjne. Vi starter med 3 dybe vejrtrækninger og holder intentionen om at være venlige og nærværende over for hinanden.</q></li>
      <li><span class="fk-t">1 min</span><em>Stilhed</em></li>
      <li><span class="fk-t">2½ min</span><q>Fortæl mig om en situation eller oplevelse, du har haft inden for de sidste 24 timer, hvor du havde en svær eller udfordrende følelse. Læg vægt på beskrivelsen af, hvordan det føles i kroppen.</q></li>
      <li><span class="fk-t">2½ min</span><q>Fortæl mig nu om en situation eller oplevelse, du har haft inden for de sidste 24 timer, hvor du følte taknemlighed. Læg vægt på beskrivelsen af, hvordan det føles i kroppen.</q></li>
      <li><span class="fk-t">Tak</span>Lytteren siger <b>tak</b> og derefter: <q>Vi sidder nu 1 minut i stilhed — til at forlade det, der er delt, og gøre klar til at skifte roller.</q> Fortælleren siger også <b>tak</b>.</li>
      <li><span class="fk-t">1 min</span><em>Stilhed</em></li>
      <li><span class="fk-t">Skift</span>Byt roller og gentag.</li>
      <li><span class="fk-t">Slut</span>Hele seancen afsluttes med 1 minuts stilhed.</li>
    </ol></figure>`
};

function block(b, ctx) {
  switch (b.t) {
    case 'p': return `<p>${b.h}</p>`;
    case 'h': return `<h3>${b.h}</h3>`;
    case 'kilde': return `<p class="wb-kilde">${b.h}</p>`;
    case 'bog': return `<p>${b.h}</p>`; // samles i en "Fra bogen"-boks af render()
    case 'quote': return `<blockquote class="wb-quote"><p>${b.h}</p>${b.by ? `<cite>${esc(b.by)}</cite>` : ''}</blockquote>`;
    case 'ul': return `<ul class="${ctx.kind === 'pointer' ? 'wb-check' : ''}">${b.items.map(x => `<li>${x}</li>`).join('')}</ul>`;
    case 'ol': return `<ol>${b.items.map(x => `<li>${x}</li>`).join('')}</ol>`;
    case 'field': {
      const v = store.wbAnswer(b.id);
      return `<label class="wb-field"><span>${b.label}</span><textarea data-wb="${esc(b.id)}" rows="${b.rows || 3}" placeholder="Skriv her — det gemmes kun på din enhed">${esc(v)}</textarea><small class="wb-saved" aria-live="polite">${v ? 'Gemt' : ''}</small></label>`;
    }
    case 'grid': return `<div class="wb-grid">${b.rows.map((r, ri) => `<fieldset class="wb-row"><legend>${esc(r)}</legend>${b.cols.map((c, ci) => { const id = `${b.id}-${ri + 1}-${ci + 1}`, v = store.wbAnswer(id); return `<label class="wb-field"><span>${esc(c)}</span><textarea data-wb="${esc(id)}" rows="2">${esc(v)}</textarea><small class="wb-saved" aria-live="polite">${v ? 'Gemt' : ''}</small></label>`; }).join('')}</fieldset>`).join('')}</div>`;
    case 'fig': return FIG[b.name] ? FIG[b.name]() : '';
    case 'p2l': return `<aside class="wb-p2l"><b>Plan2learn</b><p>Hjemmearbejde og lydfiler ligger også i Plan2learn. Søg på <em>plan2learn Region Syddanmark</em>, og log ind med din rsyd-mail. Lydfilerne kan du også høre her i appen.</p><div class="row"><a class="ghost" href="https://rsd.plan2learn.dk/" target="_blank" rel="noopener">Åbn Plan2learn</a><a class="ghost" href="#/lyt">Lydfilerne i appen</a></div></aside>`;
    case 'tjekin': return `<a class="wb-try card" href="#/cirkler"><span class="wb-try-c"><i class="c-drive"></i><i class="c-soothing"></i><i class="c-threat"></i></span><span><b>Prøv det her i appen</b><small>Lav et check-in, og se dine tre cirkler i dag</small></span></a>`;
    default: return '';
  }
}

function pageHtml(p, i, n, helpers) {
  const sess = book.sessions.find(s => s.n === p.s);
  const kicker = p.s ? `Session ${p.s} · ${esc(sess?.title || '')}` : 'Introduktion';
  let body = '', bog = [];
  const flush = () => { if (bog.length) { body += `<aside class="wb-bog"><span class="wb-bog-t">Fra bogen</span>${bog.map(b => `<p>${b.h.replace(/<\/?em>/g, '')}</p>`).join('')}</aside>`; bog = []; } };
  for (const b of p.blocks) { if (b.t === 'bog') { bog.push(b); continue; } flush(); body += block(b, p); }
  flush();
  const tracks = (p.lyd || []).map(helpers.trackById).filter(Boolean);
  const extra = (tracks.length ? `<h3>Lyt her i appen</h3><div class="tracks">${tracks.map(t => helpers.trackRow(t, tracks.map(x => x.id))).join('')}</div>` : '')
    + (p.kort?.length ? `<h3>Action Cards</h3><div class="wb-chips">${p.kort.map(kort).join('')}</div>` : '');
  if (p.kind === 'session') {
    // Oversigt over sessionens sider, så forsiden kan bruges som indholdsfortegnelse
    const sider = book.pages.map((q, j) => [q, j + 1]).filter(([q, j]) => q.s === p.s && j !== i);
    const oversigt = sider.length ? `<h3>I denne session</h3><ol class="wb-in">${sider.map(([q, j], k) => `<li><button data-goto="${j}"><span class="wb-in-n">${k + 1}</span><span>${esc(q.title)}</span><small>s. ${j + 1}</small></button></li>`).join('')}</ol>` : '';
    return `<header class="wb-cover-s"><span class="wb-num">${p.s}</span><p class="eyebrow">Session ${p.s} af 7</p><h1>${esc(p.title)}</h1></header>${body}${oversigt}${extra}`;
  }
  return `<p class="eyebrow wb-kick">${kicker}</p><h1 class="wb-h">${esc(p.title)}</h1>${p.kind === 'pointer' ? `<div class="wb-pointer card">${body}</div>` : p.kind === 'hjemme' ? `<div class="wb-home">${body}</div>` : body}${extra}`;
}

function coverHtml() {
  const max = store.wb().max || 0, at = store.wb().page || 0;
  const first = s => book.pages.findIndex(p => p.s === s) + 1;
  return `<div class="wb-cover">
    <img class="wb-logo" src="icons/logo.png" alt="Videnssygehus for Compassion" width="260" height="89">
    <p class="eyebrow">Arbejdsbog · udgave ${esc(book.edition)}</p>
    <h1>Compassion Træning for SundhedsProfessionelle</h1>
    <p class="muted">Swipe til siden for at bladre. Dine svar gemmes automatisk — kun på denne enhed.</p>
    ${at > 0 ? `<button class="primary" data-goto="${at}">Fortsæt på side ${at + 1}</button>` : '<button class="primary" data-goto="1">Begynd at læse</button>'}
    <h2>Indhold</h2>
    <ol class="wb-toc">${book.sessions.map(s => `<li><button data-goto="${first(s.n)}" data-c="${FARVE[s.n]}"><span class="wb-toc-n">${s.n || 'i'}</span><span><b>${esc(s.n ? s.title : 'Introduktion')}</b><small>${s.n ? `Session ${s.n}` : 'Om kurset og meditation'}</small></span>${max >= first(s.n) ? '<em>✓</em>' : ''}</button></li>`).join('')}</ol>
    <p class="wb-kilde">${esc(book.credit)}</p>
  </div>`;
}

export async function workbookPage(view, onLeave, helpers, startAt) {
  view.innerHTML = '<p class="muted center" style="padding:40px 0">Henter arbejdsbogen …</p>';
  try { await loadBook(); } catch (e) { view.innerHTML = '<div class="empty"><h1>Arbejdsbogen kunne ikke hentes</h1><p>Tjek din internetforbindelse, og prøv igen.</p></div>'; return; }
  if (!view.isConnected) return;
  const n = book.pages.length + 1;
  const pages = [{ html: coverHtml(), label: 'Forside', c: 'soothing' }].concat(book.pages.map((p, i) => ({ html: pageHtml(p, i + 1, n, helpers), label: p.s ? `Session ${p.s}` : 'Introduktion', c: FARVE[p.s] })));
  const start = startAt != null ? startAt : store.wb().page || 0;
  const pg = pager(view, {
    pages, start, close: '#/forloeb', title: 'Arbejdsbog',
    onPage: i => store.setWbPage(i),
    last: { label: 'Færdig', onClick: () => { toast('Godt gået — du er nået hele vejen igennem'); location.hash = '#/forloeb'; } }
  });
  store.setWbPage(pg.index()); // også når bogen åbnes direkte på en side
  onLeave(() => pg.destroy());
  helpers.bindTracks(pg.root);
  pg.root.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) pg.go(+b.dataset.goto); });
  // Autogem: lille pause efter sidste tastetryk, og altid når feltet forlades.
  const timers = new Map();
  const save = ta => { store.setWbAnswer(ta.dataset.wb, ta.value.trim() ? ta.value : ''); const s = ta.parentElement.querySelector('.wb-saved'); if (s) s.textContent = ta.value.trim() ? 'Gemt' : ''; };
  pg.root.addEventListener('input', e => { const ta = e.target.closest('[data-wb]'); if (!ta) return; clearTimeout(timers.get(ta)); const s = ta.parentElement.querySelector('.wb-saved'); if (s) s.textContent = 'Gemmer …'; timers.set(ta, setTimeout(() => save(ta), 500)); });
  pg.root.addEventListener('change', e => { const ta = e.target.closest('[data-wb]'); if (ta) { clearTimeout(timers.get(ta)); save(ta); } });
  onLeave(() => { $$('[data-wb]', pg.root).forEach(ta => { if (timers.has(ta)) { clearTimeout(timers.get(ta)); save(ta); } }); store.flush(); });
}
