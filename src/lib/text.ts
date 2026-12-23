export const strip = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const norm = (s: string) =>
  strip(s.toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();

export const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
};

const ARTICLES = /^(il|lo|la|i|gli|le|l|un|uno|una)\s+/;
const FR_ARTICLES = /^(le|la|les|l|un|une|du|des|je|tu|il|elle)\s+/;
export const bare = (s: string) => norm(s).replace(ARTICLES, '');
export const bareFr = (s: string) => norm(s.replace(/\(.*?\)/g, '')).replace(FR_ARTICLES, '');
const stem = (w: string) => w.replace(/[aeiou]+$/, '');

/** « beurro » pour burro : un mot français avec une voyelle italienne collée au bout. */
export const isFrenchism = (said: string, it: string, fr: string) => {
  const s = bare(said), f = bareFr(fr), i = bare(it);
  if (!s || s === i || s.includes(' ') || f.includes(' ')) return false;
  return s === f || (stem(s).length > 2 && stem(s) === stem(f) && stem(s) !== stem(i));
};

export type Verdict = 'ok' | 'close' | 'wrong';
export const judge = (said: string, target: { it: string; alt?: string[]; fr: string }): Verdict => {
  const s = norm(said);
  if (!s) return 'wrong';
  const all = [target.it, ...(target.alt ?? [])];
  if (all.some(t => norm(t) === s || norm(t).replace(/ /g, '') === s.replace(/ /g, ''))) return 'ok';
  if (isFrenchism(said, target.it, target.fr)) return 'wrong';
  // Article oublié ou faux : compris, mais à corriger.
  if (all.some(t => bare(t) === bare(said))) return 'close';
  const near = Math.min(...all.map(t => distance(norm(t), s)));
  const len = norm(target.it).length;
  return near <= (len < 5 ? 0 : len < 12 ? 1 : Math.floor(len * 0.15)) ? 'close' : 'wrong';
};

/** Prononciation à la française, règles régulières de l'italien. */
export const phon = (it: string) => it.toLowerCase().split(/\s+/).map(w => strip(w)
  .replace(/[^a-z']/g, '')
  .replace(/gli(?=[aeou])/g, 'Y').replace(/gli/g, 'Yi').replace(/gn/g, 'GN')
  .replace(/sci(?=[aou])/g, 'CH').replace(/sc(?=[ei])/g, 'CH').replace(/sch/g, 'sK')
  .replace(/cc?h/g, 'K').replace(/ggh?(?=h)/g, 'G').replace(/gh/g, 'G')
  .replace(/c?ci(?=[aou])/g, 'TCH').replace(/c?c(?=[ei])/g, 'TCH')
  .replace(/g?gi(?=[aou])/g, 'DJ').replace(/g?g(?=[ei])/g, 'DJ')
  .replace(/qu/g, 'KOU').replace(/([aeiou])s(?=[aeiou])/g, '$1Z')
  .replace(/zz?/g, 'TS').replace(/u/g, 'OU').replace(/e/g, 'É').replace(/h/g, '')
  .replace(/c/g, 'K').replace(/G(?=[Éi])/g, 'GU').replace(/n(?![aeiouOÉNYG]|$)/g, 'nn').replace(/n$/, 'nn')
  .toLowerCase()).join(' ');

export const shuffle = <T,>(xs: T[], rnd: () => number = Math.random): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = <T,>(xs: T[], rnd: () => number = Math.random): T => xs[Math.floor(rnd() * xs.length)];

/** Espaces insécables dans les guillemets et devant la ponctuation double. */
export const typo = (s: string) => s.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1');

const NUM = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove', 'venti'];
const TENS: Record<string, string> = { 30: 'trenta', 40: 'quaranta', 50: 'cinquanta', 60: 'sessanta', 70: 'settanta', 80: 'ottanta', 90: 'novanta', 100: 'cento' };
/** Le micro écrit « le 8:00 » ou « 10 € » : on remet les nombres en lettres. */
export const spell = (s: string) => s.replace(/:00\b/g, '').replace(/€/g, ' euro ')
  .replace(/\d+/g, d => NUM[+d] ?? TENS[d] ?? d).replace(/\s+/g, ' ').trim();
