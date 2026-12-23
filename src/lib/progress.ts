export interface Card { it: string; alt?: string[]; fr: string; why?: string; box: number; due: string; at: number }
export interface Shame { said: string; it: string; fr: string; roast: string; at: number }
export interface Insult { it: string; fr: string }
export interface Progress {
  v: 1;
  days: Record<string, number>;                     // points par jour : donne le total et la série
  lessons: Record<string, number>;                  // "unité:leçon" -> étoiles
  scenes: Record<string, number>;
  dice: number;                                     // record à « Come si dice? »
  cards: Record<string, Card>;
  shame: Shame[]; insults: Insult[]; retorts: string[];
}
export const DAYS_TO_NEXT = [1, 2, 4, 8, 16, 35];
export const fresh = (): Progress => ({ v: 1, days: {}, lessons: {}, scenes: {}, dice: 0, cards: {}, shame: [], insults: [], retorts: [] });

export const day = (n = 0, from = new Date()) => {
  const d = new Date(from); d.setDate(d.getDate() + n);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
};
export const xp = (p: Progress) => Object.values(p.days).reduce((a, b) => a + b, 0);
/** Zéro dès qu'un jour entier a été sauté ; hier compte encore. */
export const streak = (p: Progress, now = new Date()) => {
  let n = 0, i = p.days[day(0, now)] ? 0 : -1;
  while (p.days[day(i - n, now)]) n++;
  return n;
};
export const due = (p: Progress, now = new Date()) =>
  Object.values(p.cards).filter(c => c.due <= day(0, now)).sort((a, b) => a.box - b.box || (a.due < b.due ? -1 : 1));

export const earn = (p: Progress, n: number): Progress => ({ ...p, days: { ...p.days, [day()]: (p.days[day()] ?? 0) + n } });
export const learn = (p: Progress, items: { it: string; alt?: string[]; fr: string; why?: string }[], missed = false): Progress => {
  const cards = { ...p.cards };
  for (const x of items) {
    const old = cards[x.it];
    if (old && !missed) continue;
    cards[x.it] = { ...x, box: 0, due: day(1), at: Date.now() };
  }
  return { ...p, cards };
};
export const grade = (p: Progress, it: string, ok: boolean): Progress => {
  const c = p.cards[it];
  if (!c) return p;
  const box = ok ? Math.min(c.box + 1, DAYS_TO_NEXT.length - 1) : 0;
  return { ...p, cards: { ...p.cards, [it]: { ...c, box, due: day(DAYS_TO_NEXT[box]), at: Date.now() } } };
};
export const addShame = (p: Progress, s: Omit<Shame, 'at'>): Progress =>
  s.said.trim() ? { ...p, shame: [{ ...s, at: Date.now() }, ...p.shame.filter(x => x.said !== s.said)].slice(0, 60) } : p;
export const addInsults = (p: Progress, xs: Insult[]): Progress => {
  const seen = new Set(p.insults.map(x => x.it.toLowerCase()));
  const add = xs.filter(x => x.it && !seen.has(x.it.toLowerCase()) && seen.add(x.it.toLowerCase()));
  return { ...p, insults: [...add, ...p.insults].slice(0, 200) };
};

const maxMap = (a: Record<string, number>, b: Record<string, number>) => {
  const o = { ...a };
  for (const k in b) o[k] = Math.max(o[k] ?? 0, b[k]);
  return o;
};
const uniq = <T,>(xs: T[], key: (x: T) => string) => { const s = new Set<string>(); return xs.filter(x => !s.has(key(x)) && s.add(key(x))); };
/** Fusion de deux appareils : rien ne se perd, la carte vue le plus récemment gagne. */
export const merge = (a: Progress, b: Progress): Progress => {
  const cards = { ...a.cards };
  for (const k in b.cards) if (!cards[k] || b.cards[k].at > cards[k].at) cards[k] = b.cards[k];
  return {
    v: 1, days: maxMap(a.days, b.days), lessons: maxMap(a.lessons, b.lessons), scenes: maxMap(a.scenes, b.scenes),
    dice: Math.max(a.dice, b.dice), cards,
    shame: uniq([...a.shame, ...b.shame].sort((x, y) => y.at - x.at), x => x.said).slice(0, 60),
    insults: uniq([...a.insults, ...b.insults], x => x.it.toLowerCase()).slice(0, 200),
    retorts: [...new Set([...a.retorts, ...b.retorts])],
  };
};

const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {});
const arr = (x: unknown) => (Array.isArray(x) ? x : []);
const nums = (x: unknown) => Object.fromEntries(Object.entries(rec(x)).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
/** Lit une sauvegarde, y compris celle de l'ancien artefact (xp / streak / done / cards[] / ins[]). */
export const parse = (raw: unknown): Progress => {
  const r = rec(raw), p = fresh();
  if (r.v === 1) return {
    ...p, days: nums(r.days), lessons: nums(r.lessons), scenes: nums(r.scenes), dice: Number(r.dice) || 0,
    cards: rec(r.cards) as Record<string, Card>, shame: arr(r.shame), insults: arr(r.insults), retorts: arr(r.retorts),
  };
  if (!('xp' in r) && !('ins' in r)) throw new Error('Sauvegarde non reconnue');
  const last = typeof r.last === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.last) ? r.last : day();
  const n = Math.max(1, Math.min(Number(r.streak) || 1, 1000)), total = Number(r.xp) || 0;
  const [y, m, d] = last.split('-').map(Number);
  if (total) for (let i = 0; i < n; i++) p.days[day(-i, new Date(y, m - 1, d))] = i ? 1 : Math.max(1, total - n + 1);
  p.scenes = nums(r.done);
  for (const c of arr(r.cards)) if (c?.it) {
    p.cards[c.it] = { it: c.it, fr: String(c.fr ?? ''), why: c.why, box: Math.min(Number(c.box) || 0, 5), due: String(c.due ?? day()), at: 0 };
    if (c.said) p.shame.push({ said: c.said, it: c.it, fr: String(c.fr ?? ''), roast: '', at: 0 });
  }
  p.insults = arr(r.ins).filter(x => x?.it).map(x => ({ it: String(x.it), fr: String(x.fr ?? '') }));
  return p;
};
