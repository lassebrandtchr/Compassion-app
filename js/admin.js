// Admin: skriver lydfiler og indhold direkte i GitHub-repoet via GitHubs Contents API.
// Intet sker uden at administratoren trykker og bekræfter. Nøglen ligger kun i denne browser.
import { $, $$, esc, md, toast } from './util.js';

const CFG = 'compassion:admin';
let cfg = {};
try { cfg = JSON.parse(localStorage.getItem(CFG)) || {}; } catch (e) { /* */ }
['owner', 'repo', 'branch', 'token'].forEach(k => { if (cfg[k]) $('#' + k).value = cfg[k]; });

const api = async (path, opts = {}) => {
  const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}${path}`, {
    ...opts, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) }
  });
  if (!r.ok) { const t = await r.text(); throw new Error(`${r.status}: ${t.slice(0, 160)}`); }
  return r.status === 204 ? null : r.json();
};
const b64FromBytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const b64FromText = t => b64FromBytes(new TextEncoder().encode(t));
const textFromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, '')), c => c.charCodeAt(0)));
async function getJson(path) { const f = await api(`/contents/${path}?ref=${encodeURIComponent(cfg.branch)}`); return { sha: f.sha, data: JSON.parse(textFromB64(f.content)) }; }
async function putFile(path, b64, message, sha) { return api(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content: b64, branch: cfg.branch, ...(sha ? { sha } : {}) }) }); }
const putJson = (path, data, message, sha) => putFile(path, b64FromText(JSON.stringify(data, null, 1) + '\n'), message, sha);
const slug = s => s.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'fil';
const status = (id, msg, cls = '') => { const el = $('#' + id); el.className = 'status ' + cls; el.textContent = msg; };

// Bekræftelse før hver skrivning.
function confirmDo(msg) {
  return new Promise(res => {
    $('#cmsg').textContent = msg; $('#confirm').hidden = false; $('#confirm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#cyes').onclick = () => { $('#confirm').hidden = true; res(true); };
    $('#cno').onclick = () => { $('#confirm').hidden = true; res(false); };
  });
}

let med = null, crs = null;
async function load() { [med, crs] = await Promise.all([getJson('content/meditations.json'), getJson('content/courses.json')]); renderTracks(); renderLessonForm(); }

$('#connect').onclick = async () => {
  cfg = { owner: $('#owner').value.trim(), repo: $('#repo').value.trim(), branch: $('#branch').value.trim() || 'main', token: $('#token').value.trim() };
  if (!cfg.owner || !cfg.repo || !cfg.token) return status('cstatus', 'Udfyld ejer, repo og nøgle.', 'err');
  status('cstatus', 'Forbinder …');
  try {
    const r = await api('');
    if (!r.permissions?.push) throw new Error('Nøglen har ikke skriveadgang til repoet.');
    localStorage.setItem(CFG, JSON.stringify(cfg));
    await load();
    status('cstatus', `Forbundet til ${r.full_name}.`, 'ok'); $('#work').hidden = false;
  } catch (e) { status('cstatus', 'Kunne ikke forbinde: ' + e.message, 'err'); }
};
$('#forget').onclick = () => { localStorage.removeItem(CFG); $('#token').value = ''; cfg.token = ''; $('#work').hidden = true; toast('Nøglen er fjernet fra denne browser'); };
$$('.tabs2 button').forEach(b => b.onclick = () => { $$('.tabs2 button').forEach(x => x.setAttribute('aria-selected', x === b)); ['up', 'tracks', 'lesson'].forEach(p => $('#p-' + p).hidden = p !== b.dataset.p); });

/* ---------- upload ---------- */
$('#ufile').addEventListener('change', e => { const f = e.target.files[0]; if (f && !$('#utitle').value) $('#utitle').value = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '); });
$('#ugo').onclick = async () => {
  const f = $('#ufile').files[0], title = $('#utitle').value.trim();
  if (!f || !title) return status('ustatus', 'Vælg en lydfil og skriv en titel.', 'err');
  if (f.size > 95 * 1024 * 1024) return status('ustatus', 'Filen er for stor (maks. ca. 95 MB).', 'err');
  const ext = (f.name.match(/\.[a-z0-9]+$/i)?.[0] || '.mp3').toLowerCase();
  const name = `${slug(title)}-${Date.now().toString(36)}${ext}`;
  if (!await confirmDo(`Uploader "${f.name}" (${(f.size / 1048576).toFixed(1)} MB) som audio/${name} og tilføjer "${title}" til appen for alle brugere.`)) return;
  try {
    status('ustatus', 'Uploader lydfil …');
    await putFile(`audio/${name}`, b64FromBytes(new Uint8Array(await f.arrayBuffer())), `Lydfil: ${title}`);
    status('ustatus', 'Opdaterer oversigten …');
    const cur = await getJson('content/meditations.json');
    const voice = $('#uvoice').value;
    cur.data.tracks.push({ id: `${voice}-${slug(title)}-${Date.now().toString(36)}`, title, speaker: $('#uspeaker').value.trim() || 'Ukendt', voice, session: +$('#usession').value || 0, url: `audio/${name}`, description: $('#udesc').value.trim(), minutes: null, source: '' });
    await putJson('content/meditations.json', cur.data, `Tilføj lydfil: ${title}`, cur.sha);
    await load();
    // Genlæs og tjek, at posten faktisk står der.
    const ok = med.data.tracks.some(t => t.url === `audio/${name}`);
    status('ustatus', ok ? 'Færdig. Lydfilen er i appen om et minut eller to.' : 'Lydfilen er uploadet, men posten kunne ikke genfindes — tjek repoet.', ok ? 'ok' : 'err');
    if (ok) { ['ufile', 'utitle', 'udesc'].forEach(id => $('#' + id).value = ''); }
  } catch (e) { status('ustatus', 'Fejl: ' + e.message + ' — læs oversigten igen, før du prøver igen.', 'err'); }
};

/* ---------- rediger lydfiler ---------- */
function renderTracks() {
  $('#tlist').innerHTML = med.data.tracks.map((t, i) => `<div class="titem" data-i="${i}"><header><b>${esc(t.speaker)} · Session ${t.session || '–'}</b><small>${esc(t.url.split('/').pop())}</small></header>
    <input data-f="title" value="${esc(t.title)}" aria-label="Titel"><textarea data-f="description" placeholder="Beskrivelse" aria-label="Beskrivelse">${esc(t.description || '')}</textarea>
    <label class="row" style="align-items:center"><span>Minutter</span><input data-f="minutes" type="number" min="0" value="${t.minutes ?? ''}" style="max-width:110px"></label>
    <button class="link danger" data-rm="${i}">${t._rm ? 'Fortryd fjern' : 'Fjern fra appen'}</button></div>`).join('');
}
$('#tlist').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; collect(); const t = med.data.tracks[+b.dataset.rm]; t._rm = !t._rm; renderTracks(); });
function collect() { $$('.titem').forEach(el => { const t = med.data.tracks[+el.dataset.i]; $$('[data-f]', el).forEach(inp => { const v = inp.value.trim(); t[inp.dataset.f] = inp.dataset.f === 'minutes' ? (v ? +v : null) : v; }); }); }
$('#tsave').onclick = async () => {
  collect();
  const rm = med.data.tracks.filter(t => t._rm);
  if (!await confirmDo(`Gemmer ændrede titler og beskrivelser${rm.length ? ` og fjerner ${rm.length} lydfil(er) fra appen` : ''}.`)) return;
  try {
    status('tstatus', 'Gemmer …');
    const cur = await getJson('content/meditations.json');
    if (cur.sha !== med.sha) { status('tstatus', 'Nogen har ændret oversigten imens. Den er læst igen — lav dine rettelser igen.', 'err'); await load(); return; }
    const data = { ...med.data, tracks: med.data.tracks.filter(t => !t._rm).map(({ _rm, ...t }) => t) };
    await putJson('content/meditations.json', data, 'Rediger lydfiler', cur.sha);
    await load(); status('tstatus', 'Gemt.', 'ok');
  } catch (e) { status('tstatus', 'Fejl: ' + e.message, 'err'); }
};

/* ---------- lektioner ---------- */
function renderLessonForm() {
  $('#lcourse').innerHTML = crs.data.courses.map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('') + '<option value="__new">+ Nyt forløb</option>';
  $('#laudio').innerHTML = med.data.tracks.map(t => `<label><input type="checkbox" value="${esc(t.id)}">${esc(t.title)} <small class="muted">· ${esc(t.speaker)}</small></label>`).join('');
}
$('#lcourse').addEventListener('change', e => $('#newcourse').hidden = e.target.value !== '__new');
$('#lbody').addEventListener('input', e => $('#lprev').innerHTML = md(e.target.value) || '<p class="muted">Forhåndsvisning vises her.</p>');
$('#lgo').onclick = async () => {
  const title = $('#ltitle').value.trim(), body = $('#lbody').value.trim();
  if (!title || !body) return status('lstatus', 'Skriv mindst en titel og en tekst.', 'err');
  let cid = $('#lcourse').value;
  const isNew = cid === '__new';
  if (isNew && !$('#nctitle').value.trim()) return status('lstatus', 'Giv det nye forløb en titel.', 'err');
  const lesson = { id: slug(title), title, minutes: +$('#lmin').value || 4, audio: $$('#laudio input:checked').map(i => i.value), body, reflection: $('#lrefl').value.trim(), practice: $('#lprac').value.trim() };
  if (!await confirmDo(`Udgiver lektionen "${title}" ${isNew ? 'i et nyt forløb' : 'i ' + crs.data.courses.find(c => c.id === cid).title} for alle brugere.`)) return;
  try {
    status('lstatus', 'Gemmer …');
    const cur = await getJson('content/courses.json');
    if (isNew) { cid = slug($('#nctitle').value); cur.data.courses.push({ id: cid, title: $('#nctitle').value.trim(), subtitle: $('#ncsub').value.trim(), color: ['soothing', 'drive', 'threat'][cur.data.courses.length % 3], lessons: [] }); }
    const c = cur.data.courses.find(x => x.id === cid);
    while (c.lessons.some(l => l.id === lesson.id)) lesson.id += '-2';
    c.lessons.push(lesson);
    await putJson('content/courses.json', cur.data, `Ny lektion: ${title}`, cur.sha);
    await load();
    const ok = crs.data.courses.find(x => x.id === cid)?.lessons.some(l => l.id === lesson.id);
    status('lstatus', ok ? 'Udgivet. Lektionen er i appen om et minut eller to.' : 'Gemt, men lektionen kunne ikke genfindes — tjek repoet.', ok ? 'ok' : 'err');
    if (ok) ['ltitle', 'lbody', 'lrefl', 'lprac'].forEach(id => $('#' + id).value = '');
  } catch (e) { status('lstatus', 'Fejl: ' + e.message + ' — læs indholdet igen, før du prøver igen.', 'err'); }
};

if (cfg.token && cfg.owner && cfg.repo) $('#connect').click();
