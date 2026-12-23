import type { Fill, Item, Trap, Unit } from '../content/units';
import { norm, pick, shuffle } from './text';

export type Exercise =
  | { kind: 'meet'; item: Item }                               // découverte
  | { kind: 'choose'; item: Item; options: string[]; dir: 'it' | 'fr'; audio?: boolean }
  | { kind: 'build'; item: Item; tiles: string[] }             // remettre les mots dans l'ordre
  | { kind: 'type'; item: Item }
  | { kind: 'speak'; item: Item }
  | { kind: 'fill'; fill: Fill; options: string[] }
  | { kind: 'match'; items: Item[] }
  | { kind: 'trap'; trap: Trap };

export const LESSONS = ['Les mots', 'Les phrases', 'Le piège de Gino'] as const;
type Rnd = () => number;

const choose = (item: Item, pool: Item[], dir: 'it' | 'fr', rnd: Rnd, audio = false): Exercise => {
  const wrong = shuffle(pool.filter(x => x.it !== item.it && x.fr !== item.fr), rnd).slice(0, 2);
  return { kind: 'choose', item, dir, audio, options: shuffle([item, ...wrong].map(x => x[dir]), rnd) };
};
const build = (item: Item, pool: Item[], rnd: Rnd): Exercise => {
  const words = item.it.split(' '), have = new Set(words.map(norm));
  const extra = shuffle([...new Set(pool.flatMap(p => p.it.split(' ')))].filter(w => !have.has(norm(w))), rnd).slice(0, 2);
  return { kind: 'build', item, tiles: shuffle([...words, ...extra], rnd) };
};
const fill = (f: Fill, rnd: Rnd): Exercise => ({ kind: 'fill', fill: f, options: shuffle([f.answer, ...f.wrong], rnd) });

export const makeLesson = (u: Unit, n: number, can: { hear: boolean; speak: boolean }, rnd: Rnd = Math.random): Exercise[] => {
  const say = (item: Item): Exercise => (can.speak ? { kind: 'speak', item } : { kind: 'type', item });
  const out: Exercise[] = [];
  if (n === 0) {
    // Par petits paquets : on découvre, on reconnaît, on produit.
    for (let i = 0; i < u.words.length; i += 5) {
      const pack = u.words.slice(i, i + 5);
      pack.forEach(item => out.push({ kind: 'meet', item }));
      shuffle(pack, rnd).forEach((w, k) => out.push(k % 2 && can.hear ? choose(w, u.words, 'fr', rnd, true) : choose(w, u.words, k % 2 ? 'fr' : 'it', rnd)));
      out.push({ kind: 'match', items: shuffle(pack, rnd).slice(0, 4) });
      shuffle(pack, rnd).slice(0, 2).forEach((w, k) => out.push(k ? say(w) : { kind: 'type', item: w }));
    }
    return out;
  }
  if (n === 1) {
    u.phrases.forEach((p, i) => {
      out.push({ kind: 'meet', item: p });
      out.push(i % 2 ? build(p, u.phrases, rnd) : choose(p, u.phrases, 'it', rnd));
    });
    u.fills.forEach(f => out.push(fill(f, rnd)));
    shuffle(u.phrases, rnd).slice(0, 3).forEach(p => out.push(p.it.includes(' ') ? build(p, u.phrases, rnd) : say(p)));
    return out;
  }
  const mix: Exercise[] = [
    ...u.traps.map((trap): Exercise => ({ kind: 'trap', trap })),
    ...shuffle(u.fills, rnd).slice(0, 2).map(f => fill(f, rnd)),
    ...shuffle(u.words, rnd).slice(0, 3).map((item): Exercise => ({ kind: 'type', item })),
    ...shuffle(u.phrases, rnd).slice(0, 4).map((p, i) => (i % 2 ? build(p, u.phrases, rnd) : say(p))),
  ];
  // La repartie clôt l'unité : on l'apprend, puis on l'envoie à Gino.
  return [...shuffle(mix, rnd), { kind: 'meet', item: u.retort }, build(u.retort, [pick(u.phrases, rnd)], rnd), say(u.retort)];
};
