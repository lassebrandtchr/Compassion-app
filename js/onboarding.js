// CTSP-onboarding (Esbjerg og Grindsted Sygehus), bygget ind i appen.
// Indholdet følger sygehusets Articulate-kursus i seks dele. Alle svar gemmes på enheden (store.onb).
import { $, $$, esc, toast, vibrate } from './util.js';
import * as store from './store.js';
import { pager } from './pager.js';

export const KILDE = 'https://share.articulate.com/--JUEs65vKjOKOn3QBMhI';

const DELE = ['Intro', 'Del 1 · Hvad siger dine kolleger?', 'Del 2 · Tager compassion længere tid?', 'Del 3 · Myter om compassion', 'Del 4 · Hvad siger forskningen?', 'Del 5 · Hvordan ville du reagere?', 'Del 6 · Hvad tager du med dig?'];
const CITATER = ['Jeg tror, jeg er blevet mindre kritisk over for mig selv.', 'Jeg er blevet mere opmærksom på egne og andres reaktioner i det daglige ved konflikter.', 'Men også det, at jeg lytter mere til mine kolleger og ikke afbryder.', 'At se på mig selv og andre med mildere øjne.', 'Tager 3 dybe vejrtrækninger, når jeg trænger til ro/overblik.'];
const TOG = [['Mere ro', 'At stoppe op, trække vejret og finde fokus i pressede situationer.', 'soothing'], ['Selv-compassion', 'At møde sig selv mindre kritisk og mere venligt.', 'threat'], ['Forståelse', 'At blive mere nysgerrig på andres reaktioner.', 'drive'], ['Nærvær', 'At lytte mere og reagere mindre automatisk.', 'soothing']];
const VIDEOER = [['Selv-compassion', 'Sofie blev utryg, da hun glemte at skrive et notat på en patient. Compassion gjorde hende bevidst om at håndtere utrygheden i stedet for at lade den ligge og ulme …'], ['Blot at lytte var nok', 'I et øjeblik, hvor der var mindre travlt end normalt, satte hun sig ned hos patienten …'], ['At sætte grænser', 'Compassion giver styrke til at sætte grænser på en imødekommende måde, fx over for en kollega, patient eller pårørende.'], ['At sætte sig en intention for dagen', ''], ['Forsøg at være åben', 'For det kommer mangfoldigt tilbage.']];
const TEMAER = ['Bevidsthed om egne reaktioner', 'Selv-compassion', 'Mere ro i pressede situationer', 'Nærvær', 'At stoppe op, før man reagerer', 'Forståelse af andre', 'At lytte mere'];
const MYTER = [['Compassion er kun relevant for sygeplejersker', 'Deltagere fra både kliniske og ikke-kliniske faggrupper har deltaget i CTSP-evalueringerne, og mange beskriver udbytte af forløbet.'],
  ['Compassion handler bare om at være sød', 'Der findes mange definitioner på compassion. På Esbjerg og Grindsted Sygehus arbejder vi med denne: <q>Compassion er at blive opmærksom på sin egen eller andres lidelse — og mærke et ønske eller en motivation til at lindre den lidelse.</q> Compassion er også at kunne sætte grænser. CTSP-deltagere fortæller, at de er blevet mere opmærksomme på og øver sig i at respektere egne følelser og sige fra over for andre, når det er relevant — og at de passer mere på sig selv i pressede situationer.'],
  ['Jeg har ikke tid til compassion', 'Mange deltagere fremhæver de helt små handlinger som de mest anvendelige: 3 dybe vejrtrækninger, et kort stop og opmærksom lytning.'],
  ['Jeg gør allerede det, som CTSP handler om', 'Mange CTSP-deltagere oplever, at forløbet gav sprog, bevidsthed eller ny forståelse af det, de allerede gjorde. Hjernen er plastisk, og når compassion trænes, skaber det positive forandringer, uanset hvor god du er i forvejen. Forskningen peger på, at compassion kan trænes, og at træningen hjælper mennesker med at møde andres lidelse uden selv at blive overvældet. I modsætning til empatisk resonans er compassion forbundet med øget trivsel, mindre omsorgstræthed og større psykisk modstandskraft (Hansen, 2022; Kirby, 2017; Kirby m.fl., 2017).']];
const SORTER = [['3 dybe vejrtrækninger kan gøre en forskel', 'erfaring'], ['Selv-compassion handler om at være venlig og omsorgsfuld over for sig selv', 'erfaring'], ['Compassion kræver mindst 5 minutters meditation', 'myte'], ['Compassion er kun relevant ved patientkontakt', 'myte']];
const FORSKNING = [['Selv-compassion hos sundhedsprofessionelle', 'Kristin Neff har undersøgt træning i selv-compassion for sundhedsprofessionelle. Kontinuerlig træning øger evnen til at tage sig omsorgsfuldt af sig selv i svære situationer, øger trivslen og mindsker udbrændthed — også tre måneder senere.', 'https://pubmed.ncbi.nlm.nih.gov/33683334/', 'drive'],
  ['Pårørende i Danmark', 'Nanja Holland Hansen (Aarhus Universitet, Center for Mindfulness) undersøgte compassion-træning for pårørende til psykisk syge: bedre mentalt helbred og færre symptomer på stress, angst og depression — også seks måneder senere.', 'https://pubmed.ncbi.nlm.nih.gov/32627192/', 'soothing'],
  ['40 sekunder kan mindske angst', 'Kvinder med brystkræft, der mødte personale med en compassion-baseret tilgang, oplevede tydeligt mindre angst end dem, der mødte en mere standardiseret tilgang.', 'https://pubmed.ncbi.nlm.nih.gov/10458256/', 'threat'],
  ['Færre besøg på skadestuen', 'Når hjemløse blev mødt med compassion af personalet, faldt deres besøg på skadestuen med en tredjedel.', 'https://www.sciencedirect.com/science/article/pii/S0140673695909753', 'drive'],
  ['Mere end mindfulness', 'Sammenlignet med mindfulness gør compassion-træning os bedre til at være i det svære og til at regulere os selv, når vi møder det.', 'https://pubmed.ncbi.nlm.nih.gov/30684917/', 'soothing']];
const SCENER = [['En kollega reagerer mere skarpt end normalt. Hvad tænker du først?', ['Det er uprofessionelt', 'Hvad er der galt?', 'Gad vide, hvad der ligger bag?'], 'Flere CTSP-deltagere beskriver større nysgerrighed på, hvorfor mennesker reagerer, som de gør.'],
  ['Du laver en fejl. Hvad siger du typisk til dig selv?', ['Det burde jeg have gjort bedre', 'Alle kan lave fejl', 'Hvordan kunne jeg være så dum?'], 'Mange deltagere beskriver, at arbejdet med selv-compassion har gjort dem mindre selvkritiske og bedre i stand til at komme videre efter fejl.'],
  ['Du kommer lige fra en følelsesmæssigt krævende situation, og næste opgave venter. Hvad gør du?', ['Fortsætter uden pause', 'Taler med en kollega', 'Stopper kort op'], 'Mange CTSP-deltagere beskriver, at korte pauser eller få dybe vejrtrækninger hjælper dem til at finde ro og fokus igen.']];
const VAERDIER = ['Omsorg', 'Ærlighed', 'Respekt', 'Tryghed', 'Nærvær', 'Faglighed', 'Ansvar', 'Fællesskab', 'Tillid', 'Venlighed', 'Retfærdighed', 'Familie', 'Frihed', 'Balance', 'Humor', 'Mod', 'Udvikling', 'Samarbejde', 'Taknemlighed', 'Tålmodighed', 'Loyalitet', 'Glæde', 'Kreativitet', 'Ro'];
const LINKS = [['Mål din selv-compassion', 'Et kort spørgeskema, der scorer din selv-compassion.', 'https://www.survey-xact.dk/LinkCollector?key=K8W2P1FML19K'],
  ['TEDx: 40 sekunders compassion', 'Stephen Trzeciak har fundet ud af, at blot 40 sekunders compassion kan være et stærkt redskab — for både modtageren og giveren.', 'https://www.youtube.com/watch?v=elW69hyPUuI&t=106s'],
  ['Podcast om compassion på EGS', 'Hvorfor er compassion-uddannelse valgt som strategisk indsats på Esbjerg og Grindsted Sygehus — og hvilke effekter er allerede dokumenteret?', 'https://play2.qbrick.com/qplayer/index.html?accountId=AccjH5gwd9lLEaj5M7owJGgRQ&mediaId=018017c1-0e7e-4758-b44c-d89617d38eae&configId=979390ef-24ed-4d79-84ee-c3de3439bfc9'],
  ['Bliv compassion-ambassadør', 'Har du særlig interesse i at styrke en fælles kultur præget af nærvær, empati og arbejdsglæde i din afdeling?', 'https://rsd.plan2learn.dk/kursusvalg.aspx?id=145472&catalog=85e8b878-edf7-4734-938d-ff0f562e930d'],
  ['Compassion på sygehusets hjemmeside', 'Baggrund og kursets lydfiler under “Compassion lydfiler”.', 'https://esbjerggrindstedsygehus.dk/uddannelse/videreuddannelse-for-medarbejdere-og-karriereveje/generelt-for-alle-medarbejdere/compassion'],
  ['Kontakt og baggrundsviden (intranet)', 'Kræver adgang til sygehusets intranet.', 'https://rsyd.sharepoint.com/sites/intra-egs/SitePages/Compassion.aspx'],
  ['Personalets egne beretninger (intranet)', 'Fx jordemoder og AMIR Dorthe Fredlev Thomsen om at blive compassion-ambassadør.', 'https://rsyd.sharepoint.com/sites/intra-egs/SitePages/Capstone-projekter.aspx']];

const ext = (href, txt) => `<a class="ghost" href="${esc(href)}" target="_blank" rel="noopener">${txt}</a>`;
const kick = d => `<p class="eyebrow ob-kick">${esc(DELE[d])}</p>`;

function steps() {
  const a = store.onb().answers || {};
  const S = [];
  S.push({ d: 0, c: 'soothing', html: `<div class="ob-hero"><img class="ob-logo" src="icons/logo.png" alt="Videnssygehus for Compassion" width="260" height="89">
    <p class="eyebrow">Onboarding · ca. 20 minutter</p><h1>Velkommen til CTSP</h1>
    <p class="lead">På Esbjerg og Grindsted Sygehus gennemfører alle medarbejdere CTSP — Compassion Træning for SundhedsProfessionelle — i perioden 2024–2027. Her får du et kort indblik i de erfaringer, som mange hundrede kolleger allerede har gjort sig.</p>
    <ul class="ob-meet"><li><span data-c="drive"></span>Citater og erfaringer fra kolleger</li><li><span data-c="threat"></span>Myter om compassion</li><li><span data-c="soothing"></span>Spørgsmål til dine reaktioner i krævende situationer</li></ul>
    <p class="muted">Swipe eller tryk <b>Næste</b> for at gå videre. Dine svar gemmes undervejs, så du kan holde pause og fortsætte senere.</p></div>` });
  S.push({ d: 1, c: 'drive', html: `${kick(1)}<h1>Ord fra dine kolleger</h1><div class="ob-quotes">${CITATER.map((q, i) => `<blockquote class="ob-q" style="--d:${i}"><p>${esc(q)}</p><cite>CTSP-deltager</cite></blockquote>`).join('')}</div>` });
  S.push({ d: 1, c: 'soothing', html: `${kick(1)}<h1>Hvad tog deltagerne med sig?</h1><p class="lead">Mere end halvdelen fortæller, at de efter CTSP-forløbet reagerer anderledes i hverdagen. Tryk på kortene.</p>
    <div class="ob-flips">${TOG.map(([t, d, c]) => `<button class="ob-flip" data-c="${c}" aria-pressed="false"><span class="f"><b>${t}</b><small>Tryk for at vende</small></span><span class="b">${esc(d)}</span></button>`).join('')}</div>` });
  S.push({ d: 1, c: 'drive', html: `${kick(1)}<h1>KBU-læge om compassion i arbejdsdagen</h1><p class="lead">I fem korte videoer fortæller Sofie, KBU-læge på Esbjerg Sygehus, om den gavn og glæde, compassion skaber i hendes arbejdsdag — for hende selv og for andre.</p>
    <ol class="ob-vids">${VIDEOER.map(([t, d], i) => `<li><span class="n">${i + 1}</span><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></li>`).join('')}</ol>
    <div class="row">${ext(KILDE, 'Se videoerne i sygehusets kursus')}</div><p class="muted small">Videoerne ligger hos sygehuset og åbner i et nyt vindue.</p>` });
  S.push({ d: 1, c: 'soothing', html: `${kick(1)}<h1>Hvad kan du forvente af CTSP-forløbet?</h1>
    <ul class="ob-facts"><li><b>7 sessioner</b> á 2 timer, fordelt på 8 uger. Kurset er uden forplejning.</li><li>Du får tildelt <b>CTSP-kursusplanen</b>, hvor du finder hjemmeopgaver og lydfiler.</li><li>Til første session får du et <b>arbejdshæfte</b>, som du medbringer hver gang. <a href="#/arbejdsbog">Det ligger også her i appen.</a></li><li>Til sessionerne får du <b>Action Cards</b> med forskellige øvelser. <a href="#/kort">Se dem i appen.</a></li><li>Både før og efter kurset får du et <b>spørgeskema</b>.</li><li>Det er en god idé at medbringe noget at skrive med!</li></ul>
    <blockquote class="wb-quote"><p>Det bevidst at være opmærksom på egen og andres lidelse og lade os berøre af dette og samtidig have et dybfølt ønske om at prøve at lindre det og forebygge yderligere lidelse.</p><cite>Paul Gilbert</cite></blockquote>` });
  const vt = a.videnstjek || [];
  S.push({ d: 1, c: 'drive', html: `${kick(1)}<h1>Videnstjek</h1><p class="lead">Hvilke af disse temaer tror du fylder i mange CTSP-deltageres evalueringer? Vælg alle dem, du tror på.</p>
    <div class="ob-checks" data-q="videnstjek">${TEMAER.map((t, i) => `<label class="ob-check"><input type="checkbox" value="${i}"${vt.includes(i) ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
    <button class="primary" data-act="tjek">Tjek mit svar</button><div class="ob-fb" id="fb-vt" ${a.videnstjekTjekket ? '' : 'hidden'}><b>Alle temaerne går igen i mange evalueringer.</b> Du valgte ${vt.length} af ${TEMAER.length}.</div>` });
  S.push({ d: 2, c: 'soothing', html: `${kick(2)}<h1>Tager compassion længere tid?</h1><p class="lead">Det er så lidt, der skal til — og ofte tager det ikke ekstra tid.</p><p>I sygehusets kursus viser en kort video to eksempler på den samme situation mellem to kolleger: uden og med compassion. Videoen handler ikke om, hvad der er sandt eller falsk, men om at compassion kan gavne en situation mellem to kolleger — og sprede sig som ringe i vandet til patienter, pårørende og kolleger.</p>
    <div class="ob-ripple" aria-hidden="true"><i></i><i></i><i></i></div><div class="row">${ext(KILDE, 'Se videoen i sygehusets kursus')}</div>` });
  S.push({ d: 3, c: 'threat', html: `${kick(3)}<h1>Fire myter om compassion</h1><p class="lead">Tryk på en myte for at se, hvad deltagerne og forskningen siger.</p>
    <div class="ob-myths">${MYTER.map(([t, d], i) => `<details class="ob-myth"${i === 0 ? ' open' : ''}><summary><span class="tag">Myte</span>${esc(t)}</summary><div>${d}</div></details>`).join('')}</div>` });
  const so = a.sorter || {};
  S.push({ d: 3, c: 'drive', html: `${kick(3)}<h1>Myte eller erfaring?</h1><p class="lead">Sortér udsagnene: Er det en myte, eller er det deltagernes erfaring?</p>
    <div class="ob-sort">${SORTER.map(([t, rig], i) => `<div class="ob-sort-i${so[i] ? (so[i] === rig ? ' ok' : ' no') : ''}" data-i="${i}"><p>${esc(t)}</p><div class="ob-sort-b"><button data-sort="erfaring" aria-pressed="${so[i] === 'erfaring'}">Erfaring</button><button data-sort="myte" aria-pressed="${so[i] === 'myte'}">Myte</button></div><small class="ob-sort-fb">${so[i] ? (so[i] === rig ? 'Rigtigt' : `Ikke helt — det er ${rig === 'myte' ? 'en myte' : 'deltagernes erfaring'}`) : ''}</small></div>`).join('')}</div>` });
  S.push({ d: 4, c: 'soothing', html: `${kick(4)}<h1>Er der evidens for, at compassion virker?</h1><p class="lead">Ja — der er stærk evidens for, at compassion-træning virker. Her er fem af de studier, der ligger bag.</p>
    <div class="ob-research">${FORSKNING.map(([t, d, u, c]) => `<a class="ob-r card" data-c="${c}" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t)}</b><p>${esc(d)}</p><small>Læs studiet ↗</small></a>`).join('')}</div>` });
  SCENER.forEach(([q, opts, fb], si) => {
    const v = a['scene' + si];
    S.push({ d: 5, c: ['threat', 'drive', 'soothing'][si], html: `${kick(5)}${si === 0 ? '<p class="muted">Du bliver præsenteret for tre scenarier. Der er ingen rigtige eller forkerte svar — formålet er at give dig noget at tænke over.</p>' : ''}<p class="ob-scene-n">Scene ${si + 1} af 3</p><h1>${esc(q)}</h1>
      <div class="ob-opts" data-scene="${si}">${opts.map((o, i) => `<button class="ob-opt" data-opt="${i}" aria-pressed="${v === i}">${esc(o)}</button>`).join('')}</div>
      <div class="ob-fb" ${v == null ? 'hidden' : ''}>${esc(fb)}</div>` });
  });
  const va = a.vaerdier || [];
  S.push({ d: 5, c: 'soothing', html: `${kick(5)}<h1>Hvilke værdier er vigtige for dig?</h1><p class="lead">Vores værdier har betydning for, hvordan vi møder os selv og andre, og hvordan vi handler i hverdagen. Ofte er vi ikke bevidste om, hvilke værdier der betyder mest for os.</p><p>Vælg <b>de tre værdier, du vægter højest</b> — både som menneske og i dit arbejde. Der er ingen rigtige eller forkerte svar.</p>
    <div class="ob-vals" role="group" aria-label="Vælg tre værdier">${VAERDIER.map(v => `<button class="ob-val" data-val="${esc(v)}" aria-pressed="${va.includes(v)}">${esc(v)}</button>`).join('')}</div>
    <p class="ob-valn" aria-live="polite">${va.length ? `Valgt: ${va.map(esc).join(', ')}` : 'Vælg tre'}</p>
    <p class="muted">At blive bevidst om, hvad der er vigtigt for dig, er et lille skridt mod at forstå dig selv og dine handlinger bedre.</p>` });
  S.push({ d: 6, c: 'drive', html: `${kick(6)}<h1>Det handler ikke om at blive et andet menneske</h1><p class="lead">Mange CTSP-deltagere beskriver i stedet, at de er blevet:</p>
    <ul class="wb-check"><li>Mere opmærksomme på sig selv</li><li>Mere opmærksomme på deres kolleger</li><li>Bedre til at finde ro i pressede situationer</li><li>Mindre hårde ved sig selv</li></ul><p>Små handlinger kan gøre en stor forskel i en travl hverdag.</p>
    <label class="wb-field"><span><b>Hvad tager du med dig?</b> Skriv en tanke, du vil huske.</span><textarea data-onb="tagMed" rows="4" placeholder="Kun du kan se det">${esc(a.tagMed || '')}</textarea><small class="wb-saved" aria-live="polite">${a.tagMed ? 'Gemt' : ''}</small></label>` });
  S.push({ d: 6, c: 'soothing', html: `${kick(6)}<h1>Mere viden og inspiration</h1><div class="ob-links">${LINKS.map(([t, d, u]) => `<a class="ob-link card" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(t)} ↗</b><small>${esc(d)}</small></a>`).join('')}</div>
    <p class="muted small">Plan2learn findes også som web-app på din telefon. Vejledningen ligger på intranettet.</p>` });
  S.push({ d: 6, c: 'soothing', html: `<div class="ob-hero ob-end"><div class="ob-heart" aria-hidden="true"><svg viewBox="0 0 480 460"><g fill="none" stroke="#e1164f" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"><path d="M156,287 L77,209 C26,157 37,74 100,40 C155,12 212,42 238,86 C262,46 310,17 360,31 C410,46 424,96 425,125"/><circle cx="426" cy="148" r="22"/><path d="M156,287 C188,262 248,262 270,306 C278,324 278,342 275,355"/><path d="M166,279 C118,308 114,385 190,421"/></g><g fill="#e1164f"><circle cx="275" cy="355" r="13"/><circle cx="190" cy="421" r="13"/></g></svg></div>
    <h1>Tak for din tid</h1><p class="lead">Alle medarbejdere på EGS gennemfører CTSP i perioden 2024–2027. Dette modul har givet et lille indblik i de erfaringer, dine kolleger har gjort sig.</p>
    <div class="ob-sum card" id="ob-sum"></div>
    <p class="muted">Du kan altid finde onboardingen igen under <b>Forløb</b>.</p></div>` });
  return S;
}

function summary() {
  const a = store.onb().answers || {};
  const v = a.vaerdier || [];
  return `<b>Dine valg</b>${v.length ? `<p>Dine vigtigste værdier: <strong>${v.map(esc).join(', ')}</strong></p>` : '<p class="muted">Du har ikke valgt værdier endnu.</p>'}${a.tagMed ? `<p>Det tager du med dig: <em>${esc(a.tagMed)}</em></p>` : ''}`;
}

export function onboardingPage(view, onLeave, startAt) {
  const S = steps();
  const o = store.onb();
  const start = startAt != null ? startAt : Math.min(o.step || 0, S.length - 1);
  const pg = pager(view, {
    pages: S.map(s => ({ html: s.html, label: DELE[s.d], c: s.c })), start, close: '#/', title: 'CTSP-onboarding',
    onPage: i => { store.setOnb({ step: i }); if (i === S.length - 1) $('#ob-sum', pg.root).innerHTML = summary(); },
    last: { label: 'Gå til appen', onClick: () => { store.setOnb({ done: true, step: 0 }); toast('Onboardingen er gennemført'); location.hash = '#/'; } }
  });
  $('#ob-sum', pg.root).innerHTML = summary();
  onLeave(() => { pg.destroy(); if (!store.onb().done) store.setOnb({ skipped: true }); store.flush(); });
  const root = pg.root;

  root.addEventListener('click', e => {
    const t = e.target;
    const flip = t.closest('.ob-flip');
    if (flip) { const on = flip.getAttribute('aria-pressed') !== 'true'; flip.setAttribute('aria-pressed', on); vibrate(8); return; }
    if (t.closest('[data-act=tjek]')) {
      const vals = $$('[data-q=videnstjek] input:checked', root).map(x => +x.value);
      store.setOnbAnswer('videnstjek', vals); store.setOnbAnswer('videnstjekTjekket', true);
      const fb = $('#fb-vt', root); fb.innerHTML = `<b>Alle temaerne går igen i mange evalueringer.</b> Du valgte ${vals.length} af ${TEMAER.length}.`; fb.hidden = false; vibrate(10);
      return;
    }
    const sb = t.closest('[data-sort]');
    if (sb) {
      const box = sb.closest('.ob-sort-i'), i = +box.dataset.i, val = sb.dataset.sort, rig = SORTER[i][1];
      store.setOnbAnswer('sorter', { ...(store.onb().answers.sorter || {}), [i]: val });
      $$('[data-sort]', box).forEach(b => b.setAttribute('aria-pressed', b === sb));
      box.classList.toggle('ok', val === rig); box.classList.toggle('no', val !== rig);
      $('.ob-sort-fb', box).textContent = val === rig ? 'Rigtigt' : `Ikke helt — det er ${rig === 'myte' ? 'en myte' : 'deltagernes erfaring'}`;
      vibrate(val === rig ? 10 : [8, 40, 8]);
      return;
    }
    const op = t.closest('[data-opt]');
    if (op) {
      const box = op.closest('[data-scene]'), si = +box.dataset.scene;
      store.setOnbAnswer('scene' + si, +op.dataset.opt);
      $$('[data-opt]', box).forEach(b => b.setAttribute('aria-pressed', b === op));
      const fb = box.nextElementSibling; fb.hidden = false; vibrate(8);
      return;
    }
    const vb = t.closest('[data-val]');
    if (vb) {
      let v = [...(store.onb().answers.vaerdier || [])];
      const name = vb.dataset.val;
      if (v.includes(name)) v = v.filter(x => x !== name);
      else if (v.length >= 3) { toast('Du har allerede valgt tre — fravælg én først'); return; }
      else v.push(name);
      store.setOnbAnswer('vaerdier', v);
      $$('[data-val]', root).forEach(b => b.setAttribute('aria-pressed', v.includes(b.dataset.val)));
      $('.ob-valn', root).textContent = v.length ? `Valgt: ${v.join(', ')}${v.length < 3 ? ` — vælg ${3 - v.length} mere` : ''}` : 'Vælg tre';
      vibrate(8);
    }
  });
  let tm;
  root.addEventListener('input', e => {
    const ta = e.target.closest('[data-onb]'); if (!ta) return;
    const s = ta.parentElement.querySelector('.wb-saved'); s.textContent = 'Gemmer …';
    clearTimeout(tm); tm = setTimeout(() => { store.setOnbAnswer(ta.dataset.onb, ta.value.trim()); s.textContent = ta.value.trim() ? 'Gemt' : ''; }, 450);
  });
  root.addEventListener('change', e => {
    const ta = e.target.closest('[data-onb]'); if (ta) { clearTimeout(tm); store.setOnbAnswer(ta.dataset.onb, ta.value.trim()); return; }
    if (e.target.closest('[data-q=videnstjek]')) store.setOnbAnswer('videnstjek', $$('[data-q=videnstjek] input:checked', root).map(x => +x.value));
  });
  onLeave(() => { clearTimeout(tm); const ta = $('[data-onb]', root); if (ta) store.setOnbAnswer('tagMed', ta.value.trim()); });
}

export const onbSteps = () => steps().length;
