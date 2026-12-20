// Opstarten: logoet tegner sig selv, holder et øjeblik, og så åbner appen sig ud af hjertet.
// Første gang i en session får man hele forestillingen; ved genindlæsning går det hurtigt.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic

export async function splash(ready) {
  const el = document.getElementById('splash');
  const root = document.documentElement;
  if (!el) { await ready; return; }
  let seen = false;
  try { seen = sessionStorage.getItem('splash') === '1'; sessionStorage.setItem('splash', '1'); } catch (e) { /* privat tilstand */ }
  const fast = seen || calm.matches;
  el.classList.add(fast ? 'fast' : 'full', 'run');
  root.classList.add('pre-reveal');

  // Logoet er tegnet efter ca. 1,6 s (0,5 s i hurtig udgave); derefter holder vi 1,3 s, som ønsket "efter 1–3 sekunder".
  let skip;
  const skipped = new Promise(r => { skip = r; });
  el.addEventListener('click', () => skip(), { once: true });
  await Promise.all([ready, Promise.race([wait(fast ? 650 : 1650 + 1300), skipped])]);

  if (calm.matches) {
    el.classList.add('fade'); root.classList.remove('pre-reveal');
    await wait(450); return done(el);
  }
  // Åbningen: et hul vokser ud fra hjertets midte, mens appen glider frem bag logoet.
  const heart = el.querySelector('.sp-beat');
  const b = heart.getBoundingClientRect();
  const x = b.left + b.width * .48, y = b.top + b.height * .42;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 80;
  el.classList.add('open'); root.classList.add('revealing'); root.classList.remove('pre-reveal');
  const dur = fast ? 650 : 1050, t0 = performance.now();
  await new Promise(res => {
    const step = now => {
      const t = Math.min(1, (now - t0) / dur), r = ease(t) * far, f = 40 + 60 * t;
      const m = `radial-gradient(circle at ${x}px ${y}px, transparent ${r}px, #000 ${r + f}px)`;
      el.style.webkitMaskImage = m; el.style.maskImage = m;
      if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  done(el);
  setTimeout(() => root.classList.remove('revealing'), 400);
}

function done(el) {
  el.remove();
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
}
