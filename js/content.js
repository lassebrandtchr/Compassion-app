// Indhold (lydfiler og forløb) ligger som JSON i /content, så det kan redigeres uden kode.
// Senere kan det hentes fra Supabase i stedet: kun funktionerne her skal ændres.
import { listLocalAudio } from './store.js';

let cache = null;
export async function loadContent() {
  if (cache) return cache;
  const get = async p => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p); return r.json(); };
  const [med, crs, ac] = await Promise.all([get('content/meditations.json'), get('content/courses.json'), get('content/actioncards.json')]);
  cache = { tracks: (med.tracks || []).filter(t => !t.unavailable), sourcePage: med.sourcePage, courses: crs.courses || [], local: [], cards: ac };
  await refreshLocal();
  return cache;
}
export async function refreshLocal() { if (cache) cache.local = await listLocalAudio(); return cache?.local || []; }
export const allTracks = () => cache ? [...cache.tracks, ...cache.local] : [];
export const trackById = id => allTracks().find(t => t.id === id);
export const courses = () => cache?.courses || [];
export const courseById = id => courses().find(c => c.id === id);
export const VOICES = { inge: 'Inge', lone: 'Lone', mine: 'Mine' };
export const actionCards = () => cache?.cards || { folders: [], cards: [] };
