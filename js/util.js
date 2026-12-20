// Små hjælpefunktioner, som alle moduler bruger.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pad = n => String(n).padStart(2, '0');

// Datoer: altid lokal dato, aldrig UTC.
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => ymd(new Date());
export const shiftDate = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return ymd(d); };
export const longDate = s => parseDate(s).toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDate = s => parseDate(s).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' });
export const dayTitle = s => s === today() ? 'I dag' : s === shiftDate(today(), -1) ? 'I går'
  : parseDate(s).toLocaleDateString('da-DK', { weekday: 'long' }).replace(/^./, c => c.toUpperCase());
export const fmtTime = sec => { sec = Math.max(0, Math.floor(sec || 0)); return `${Math.floor(sec / 60)}:${pad(sec % 60)}`; };
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'God nat' : h < 10 ? 'Godmorgen' : h < 12 ? 'God formiddag' : h < 18 ? 'God eftermiddag' : 'Godaften';
}

// Enkel og sikker markdown: teksten escapes først.
export function md(src) {
  const lines = esc(src).split('\n');
  let html = '', list = null;
  const inline = t => t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^##\s+(.*)/))) { close(); html += `<h3>${inline(m[1])}</h3>`; continue; }
    if ((m = l.match(/^[-•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = l.match(/^\d+\.\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; continue; }
    close(); html += `<p>${inline(l)}</p>`;
  }
  close();
  return html;
}

let toastTimer;
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2800);
}

export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export const vibrate = ms => { try { if (JSON.parse(localStorage.getItem('compassion:v1') || '{}').settings?.haptics === false) return; navigator.vibrate?.(ms); } catch (e) { /* ikke understøttet */ } };
