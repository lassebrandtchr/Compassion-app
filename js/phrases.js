// Venlige sætninger til forsiden. Skifter hver hele time fra kl. 6 til 22.
// Fra kl. 23 til 6 står kl. 22-sætningen fast, så natten er rolig.
// Hver dag får sin egen rækkefølge, så de samme sætninger ikke kommer i samme orden.

export const PHRASES = [
  'Jeg gør det så godt, jeg kan, med det, jeg har.',
  'Må jeg være venlig mod mig selv i dette øjeblik.',
  'Det er svært lige nu, og det er okay at have det sådan.',
  'Alle mennesker har det svært engang imellem. Jeg er ikke alene.',
  'Må jeg give mig selv den omsorg, jeg har brug for.',
  'Må jeg finde lidt ro lige her, hvor jeg er.',
  'Må jeg acceptere det, jeg ikke kan ændre.',
  'Jeg må gerne holde en pause.',
  'Jeg behøver ikke at være perfekt for at være god nok.',
  'Mine følelser er velkomne, også de svære.',
  'Jeg kan tale til mig selv, som jeg ville tale til en god ven.',
  'Et roligt åndedrag ad gangen er nok.',
  'Jeg må gerne være lige så tålmodig med mig selv, som jeg er med andre.',
  'Fejl er en del af at være menneske.',
  'Jeg kan møde mig selv med varme i stedet for kritik.',
  'Det, jeg mærker, giver mening.',
  'Jeg må gerne bede om hjælp.',
  'Små skridt er også skridt.',
  'Jeg er kommet igennem svære dage før.',
  'Må jeg være mild over for mig selv i dag.',
  'Jeg lægger en hånd på hjertet og giver mig selv et øjeblik.',
  'Det er menneskeligt at føle sig utilstrækkelig.',
  'Jeg kan være til stede, også når det er svært.',
  'Hvile er ikke spild af tid.',
  'Jeg må gerne sige nej for at passe på mig selv.',
  'Jeg fortjener den samme venlighed, som jeg giver andre.',
  'Lige nu er det nok at trække vejret.',
  'Følelser kommer og går som bølger.',
  'Jeg kan rumme det svære med varme og tålmodighed.',
  'Jeg er på vej, og det er godt nok.',
  'Andre har det også sådan. Det forbinder os.',
  'Må jeg give slip på det, der ikke er mit at bære.',
  'Jeg kan altid begynde forfra.',
  'Tak, krop, fordi du bærer mig gennem dagen.',
  'Venlighed mod mig selv gør mig stærkere, ikke svagere.',
  'Jeg behøver ikke at løse det hele i dag.',
  'Jeg kan lade tankerne passere uden at følge dem.',
  'Må jeg mærke den ro, der allerede er i mig.',
  'Det er modigt at mærke efter.'
];

const FIRST = 6, LAST = 22; // sidste skift sker kl. 22; kl. 23–6 står den fast

// Hvilken dag og time sætningen hører til (natten tæller med til kl. 22 dagen før).
function slot(now) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let h = now.getHours();
  if (h < FIRST) { d.setDate(d.getDate() - 1); h = LAST; }
  else if (h > LAST) h = LAST;
  return { day: Math.round((d - new Date(2024, 0, 1)) / 864e5), h };
}

// Fast "tilfældig" rækkefølge pr. dag (samme dag giver samme rækkefølge på alle enheder).
function order(day) {
  let a = (day * 2654435761) >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const idx = PHRASES.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

export function phraseAt(now = new Date()) {
  const { day, h } = slot(now);
  return PHRASES[order(day)[h - FIRST]];
}

// Millisekunder til næste skift (næste hele time mellem 6 og 22, ellers kl. 6).
export function msToNextChange(now = new Date()) {
  const n = new Date(now); n.setMinutes(0, 1, 0);
  const h = now.getHours();
  if (h >= FIRST && h < LAST) n.setHours(h + 1);
  else { if (h >= LAST) n.setDate(n.getDate() + 1); n.setHours(FIRST); }
  return Math.max(1000, n - now);
}
