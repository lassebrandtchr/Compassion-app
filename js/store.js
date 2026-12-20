// Datalaget. Lige nu gemmes alt lokalt i browseren (localStorage + IndexedDB til egne lydfiler).
// Senere kan funktionerne her skiftes ud med Supabase uden at resten af appen ændres:
// se docs/ROADMAP.md og supabase/schema.sql.
import { today, shiftDate, uid } from './util.js';

const KEY = 'compassion:v1';
const empty = () => ({ version: 1, days: {}, journal: [], listens: {}, progress: {}, favs: [], lessons: {}, cards: [], wb: { page: 0, max: 0, answers: {} }, onb: { step: 0, max: 0, answers: {}, done: false, skipped: false }, settings: { name: '', theme: 'auto', voice: 'alle' } });

let data = empty();
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && typeof s === 'object') data = { ...empty(), ...s, wb: { ...empty().wb, ...(s.wb || {}) }, onb: { ...empty().onb, ...(s.onb || {}) }, settings: { ...empty().settings, ...(s.settings || {}) } };
} catch (e) { /* tom start */ }

let saveTimer;
const listeners = new Set();
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* fuld eller blokeret */ } }, 120);
  listeners.forEach(f => f());
}
export const onChange = f => listeners.add(f);
export const flush = () => { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* */ } };
addEventListener('pagehide', flush);

/* ---------- check-ins (tre cirkler) ---------- */
export const getDay = d => data.days[d] || null;
export const allDays = () => Object.values(data.days).sort((a, b) => (a.date < b.date ? 1 : -1));
export function saveDay(entry) { data.days[entry.date] = { ...entry, t: Date.now() }; persist(); return data.days[entry.date]; }
export const prevDay = d => { const k = Object.keys(data.days).filter(x => x < d).sort().pop(); return k ? data.days[k] : null; };
export function checkinStreak() {
  let d = today(), n = 0;
  if (!data.days[d]) d = shiftDate(d, -1);
  while (data.days[d]) { n++; d = shiftDate(d, -1); }
  return n;
}

/* ---------- aktivitet (dage med check-in, lytning eller dagbog) ---------- */
export function activeDates() {
  const s = new Set(Object.keys(data.days));
  Object.entries(data.listens).forEach(([d, sec]) => sec >= 30 && s.add(d));
  data.journal.forEach(j => s.add(j.date));
  return s;
}
export function practiceStreak() {
  const s = activeDates(); let d = today(), n = 0;
  if (!s.has(d)) d = shiftDate(d, -1);
  while (s.has(d)) { n++; d = shiftDate(d, -1); }
  return n;
}

/* ---------- lytning ---------- */
export function addListen(sec) { const d = today(); data.listens[d] = (data.listens[d] || 0) + sec; persist(); }
export const totalListenMin = () => Math.round(Object.values(data.listens).reduce((a, b) => a + b, 0) / 60);
export const getProgress = id => data.progress[id] || null;
export function setProgress(id, p) { data.progress[id] = { ...(data.progress[id] || {}), ...p, t: Date.now() }; persist(); }
export const isFav = id => data.favs.includes(id);
export function toggleFav(id) { data.favs = isFav(id) ? data.favs.filter(x => x !== id) : [...data.favs, id]; persist(); return isFav(id); }
export function recentTracks(n = 3) {
  return Object.entries(data.progress).sort((a, b) => b[1].t - a[1].t).slice(0, n).map(([id, p]) => ({ id, ...p }));
}

/* ---------- forløb ---------- */
export const lessonState = (c, l) => data.lessons[`${c}/${l}`] || null;
export function setLesson(c, l, patch) { const k = `${c}/${l}`; data.lessons[k] = { ...(data.lessons[k] || {}), ...patch, t: Date.now() }; persist(); }
export const lessonsDone = () => Object.values(data.lessons).filter(x => x.done).length;

/* ---------- dagbog ---------- */
export const journal = () => [...data.journal].sort((a, b) => b.t - a.t);
export function addJournal(entry) { const e = { id: uid(), date: today(), t: Date.now(), ...entry }; data.journal.push(e); persist(); return e; }
export function deleteJournal(id) { data.journal = data.journal.filter(j => j.id !== id); persist(); }

/* ---------- egne action cards ---------- */
export const myCards = () => [...(data.cards || [])];
export function addCard(c) { const e = { id: 'mit-' + uid(), t: Date.now(), ...c }; data.cards = [...(data.cards || []), e]; persist(); return e; }
export function deleteCard(id) { data.cards = (data.cards || []).filter(c => c.id !== id); persist(); }

/* ---------- arbejdsbogen ---------- */
export const wb = () => data.wb;
export function setWbPage(i) { data.wb.page = i; data.wb.max = Math.max(data.wb.max || 0, i); data.wb.t = Date.now(); persist(); }
export const wbAnswer = id => data.wb.answers[id] || '';
export function setWbAnswer(id, v) { if (v) data.wb.answers[id] = v; else delete data.wb.answers[id]; data.wb.t = Date.now(); persist(); }

/* ---------- onboarding ---------- */
export const onb = () => data.onb;
export function setOnb(patch) { Object.assign(data.onb, patch, { t: Date.now() }); if (patch.step != null) data.onb.max = Math.max(data.onb.max || 0, patch.step); persist(); }
export function setOnbAnswer(k, v) { data.onb.answers = { ...data.onb.answers, [k]: v }; data.onb.t = Date.now(); persist(); }
export const isNew = () => !Object.keys(data.days).length && !data.journal.length && !Object.keys(data.listens).length && !Object.keys(data.lessons).length;

/* ---------- indstillinger ---------- */
export const settings = () => data.settings;
export function setSetting(k, v) { data.settings[k] = v; persist(); }

/* ---------- backup ---------- */
export const exportAll = () => JSON.stringify({ ...data, exported: new Date().toISOString() }, null, 1);
export function importAll(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || typeof s.days !== 'object') throw new Error('ugyldig');
  let n = 0;
  for (const [k, v] of Object.entries(s.days || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && ['threat', 'drive', 'soothing'].every(x => Number.isFinite(+v[x]))
      && (!data.days[k] || (data.days[k].t || 0) < (v.t || 0))) { data.days[k] = { ...v, date: k }; n++; }
  }
  const have = new Set(data.journal.map(j => j.id));
  (s.journal || []).forEach(j => { if (j && j.id && !have.has(j.id)) { data.journal.push(j); n++; } });
  for (const [d, sec] of Object.entries(s.listens || {})) data.listens[d] = Math.max(data.listens[d] || 0, +sec || 0);
  Object.assign(data.lessons, s.lessons || {});
  data.favs = [...new Set([...data.favs, ...(s.favs || [])])];
  const haveC = new Set((data.cards || []).map(c => c.id));
  (s.cards || []).forEach(c => { if (c && c.id && !haveC.has(c.id)) { data.cards = [...(data.cards || []), c]; n++; } });
  // arbejdsbog og onboarding: svar flettes, de lokale vinder ved konflikt
  if (s.wb && typeof s.wb === 'object') {
    for (const [k, v] of Object.entries(s.wb.answers || {})) if (typeof v === 'string' && v && !data.wb.answers[k]) { data.wb.answers[k] = v; n++; }
    data.wb.max = Math.max(data.wb.max || 0, +s.wb.max || 0);
  }
  if (s.onb && typeof s.onb === 'object') {
    for (const [k, v] of Object.entries(s.onb.answers || {})) if (!(k in data.onb.answers)) { data.onb.answers[k] = v; n++; }
    if (s.onb.done) data.onb.done = true;
    data.onb.max = Math.max(data.onb.max || 0, +s.onb.max || 0);
  }
  persist(); return n;
}
export function wipe() { data = empty(); persist(); }

/* ---------- egne lydfiler (IndexedDB, kun på denne enhed) ---------- */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('compassion-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', mode), st = t.objectStore('files');
    const out = fn(st);
    t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error);
  });
}
export async function listLocalAudio() {
  try {
    const rows = await tx('readonly', st => st.getAll());
    return (rows || []).map(r => ({ id: r.id, title: r.title, speaker: 'Mine lydfiler', voice: 'mine', session: 0, local: true, size: r.blob.size, t: r.t }))
      .sort((a, b) => b.t - a.t);
  } catch (e) { return []; }
}
export async function addLocalAudio(file, title) {
  const id = 'mine-' + uid();
  await tx('readwrite', st => st.put({ id, title: title || file.name.replace(/\.[^.]+$/, ''), blob: file, t: Date.now() }));
  return id;
}
export async function localAudioUrl(id) {
  const r = await tx('readonly', st => st.get(id));
  return r ? URL.createObjectURL(r.blob) : null;
}
export async function deleteLocalAudio(id) { await tx('readwrite', st => st.delete(id)); }
