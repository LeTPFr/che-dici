// Les vannes de Gino, sans réseau. Elles partent toujours de la faute réelle.
import { bare, bareFr, isFrenchism, norm, pick, strip } from './text';

export type Troll = 0 | 1 | 2;
export const TROLL = ['Grognon', 'Connard', 'Napoli sous la pluie'] as const;
export interface Roast { it: string; fr: string }

const INSULT = [
  ['testone', 'zuccone', 'pasticcione'],
  ['coglione', 'stronzo', 'testa di cazzo'],
  ['coglione di livello olimpico', 'stronzo da esportazione', 'testa di cazzo certificata'],
];
const FR_WORDS = ['fromage', 'baguette', 'chaussette', 'poubelle', 'parapluie', 'saucisse', 'voiture', 'trottinette', 'casserole', 'brouette'];
export const italianize = (fr: string) => strip(fr.toLowerCase()).replace(/[aeiou]+$/, '') + 'o';

// Mots français que l'on italianise d'instinct, et ceux qui trahissent une phrase en français.
const LURES = [...FR_WORDS, 'croissant', 'beurre', 'cafe', 'sucre', 'verre', 'addition', 'gare', 'chambre', 'douche', 'serviette', 'poisson', 'viande', 'bouteille', 'fourchette', 'glace', 'poulet', 'legume', 'pain', 'billet', 'quai', 'valise', 'rue', 'droite', 'gauche', 'malade', 'ordonnance'];
const FRENCH = /\b(je|veux|voudrais|bonjour|bonsoir|merci|vous|avec|pour|plait|est|suis|une|combien|ou est)\b/;
const lure = (n: string, good: string) => {
  for (const w of n.split(' ')) {
    if (w.length < 5 || !/[oai]$/.test(w) || norm(good).includes(w)) continue;
    const fr = LURES.find(f => f !== w && w.replace(/[aeiou]+$/, '') === f.replace(/[aeiou]+$/, ''));
    if (fr) return [w, fr];
  }
};

const SPANISH: Record<string, string> = {
  mantequilla: 'burro', gracias: 'grazie', hola: 'ciao', cerveza: 'birra', queso: 'formaggio', leche: 'latte', agua: 'acqua',
  cuenta: 'conto', calle: 'strada', izquierda: 'sinistra', derecha: 'destra', cama: 'letto', ventana: 'finestra', manana: 'domani', hoy: 'oggi', adios: 'arrivederci', carne: '', pescado: 'pesce', habitacion: 'camera',
};

export const roast = (said: string, target: { it: string; fr: string }, troll: Troll, rnd: () => number = Math.random): Roast => {
  const s = said.trim(), n = norm(said), ins = pick(INSULT[troll], rnd), good = target.it;
  const line = (options: [string, string][]): Roast => { const [it, fr] = pick(options, rnd); return { it, fr: `${fr} C'est « ${good} », ${ins} !` }; };
  if (!n) return line([
    ['Ma sei morto?', "Rien ? Même le GPS cause mieux que toi."],
    ['Il gatto ti ha mangiato la lingua?', "Allô ? J'ai des clients qui dorment et qui parlent plus que ça."],
    ['Svegliati!', "Prends ton temps, hein. L'Empire romain est tombé plus vite."]]);
  if (isFrenchism(s, target.it, target.fr)) {
    const f = bareFr(target.fr), others = FR_WORDS.filter(w => w !== f);
    const a = pick(others, rnd), b = pick(others.filter(w => w !== a), rnd);
    if (bare(s) === f) return line([
      ['Ma questo è francese!', `« ${s} » ? Ça, c'est du français. T'as traversé les Alpes pour rien.`],
      ['Sei a Napoli, non a Limoges!', `« ${s} » ?! Tu crois qu'en le disant plus fort ça devient de l'italien ?`]]);
    return line([
      ['Ma che cazzo dici?!', `« ${s} » ?! T'as pris « ${f} » et t'as collé une voyelle au bout ? Et après, quoi : « ${italianize(a)} » ? « ${italianize(b)} » ?`],
      ['Madonna, che disastro!', `« ${s} »... Dante se retourne dans sa tombe. Tu parles italien comme ma « ${italianize(a)} ».`]]);
  }
  const trapped = lure(n, good);
  if (trapped) {
    const [w, fr] = trapped, a = pick(FR_WORDS.filter(x => x !== fr), rnd);
    return line([
      ['Ma che cazzo dici?!', `« ${w} » ?! T'as pris « ${fr} » et t'as collé une voyelle au bout ? Et après, quoi : « ${italianize(a)} » ?`],
      ['Che parola è?!', `« ${w} » ?! Ça existe dans quel pays, ça ? Au pays du « ${italianize(a)} » ?`]]);
  }
  const words = n.split(' ');
  if (FRENCH.test(n) && !FRENCH.test(norm(good))) return line([
    ['Ma questo è francese!', `« ${s} » ? Ça, c'est du français. T'as traversé les Alpes pour rien.`],
    ['Italiano, per la miseria!', `« ${s} » ? Je t'ai demandé de l'italien, pas la météo de Limoges.`]]);
  if (words.some(w => SPANISH[w])) return line([
    ['Questo è spagnolo!', `« ${s} » ? Félicitations, t'es en Espagne. Deux mille bornes à côté.`],
    ['Olé, idiota!', `« ${s} » ? Et tu veux des castagnettes avec ?`]]);
  const g = norm(good);
  if (g.split(' ').length > 2 && words.length <= g.split(' ').length / 2) return line([
    ['Tutto qui?', `« ${s} » et c'est tout ? Tu paies les mots au kilo ?`],
    ['Tarzan!', `« ${s} ». Bravo Tarzan. Et la phrase entière, elle arrive par le train de demain ?`]]);
  if (words.some(w => w.length > 3 && g.includes(w))) return line([
    ['Quasi. Cioè, no.', `« ${s} » ? T'as eu la moitié. Comme mon ex-femme : la mauvaise.`],
    ['Che insalata!', `« ${s} » ? Les mots sont dans le désordre, comme mon coffre.`]]);
  return line([
    ['Ma che cazzo dici?!', `« ${s} » ? J'ai transporté des chèvres qui articulaient mieux.`],
    ['Mamma mia!', `« ${s} » ? Même le klaxon a plus de vocabulaire que toi.`],
    ['Vergogna!', `« ${s} » ? Dis ça à ma grand-mère, elle te renie. Et tu n'es même pas de la famille.`],
    ['Che tragedia!', `« ${s} » ? Ton italien, c'est un accident sur le périph : tout le monde ralentit pour regarder.`]]);
};

export const GRUDGING: Roast[] = [
  { it: 'Hai avuto culo.', fr: "T'as eu du bol." },
  { it: 'Mah. Anche un orologio rotto...', fr: "Mouais. Même une montre cassée donne l'heure juste deux fois par jour." },
  { it: 'Non ti montare la testa.', fr: 'Prends pas la grosse tête.' },
  { it: 'Va bene, va bene. Che palle.', fr: "Ça va, ça va. C'est chiant quand tu réussis." },
  { it: 'Chi te l\'ha detto? Lara?', fr: "Qui te l'a soufflé ? Lara ?" },
];
export const LARA_OK: Roast[] = [
  { it: 'Perfetto!', fr: 'Parfait !' }, { it: 'Ben detto!', fr: 'Bien dit !' },
  { it: 'Esatto!', fr: 'Exactement !' }, { it: 'Che bella pronuncia!', fr: 'Quel bel accent !' },
  { it: 'Vai così!', fr: 'Continue comme ça !' },
];
export const LARA_HELP: Roast[] = [
  { it: 'Lascialo stare!', fr: 'Laisse-le parler. On la refera, celle-là.' },
  { it: 'Tranquilli tutti!', fr: "C'est normal de se tromper, c'est comme ça que ça rentre." },
  { it: 'Gino, smettila!', fr: "Gino, arrête ! Il s'est perdu trois fois ce matin, il peut parler." },
  { it: 'Ci siamo quasi!', fr: 'On y est presque. Répète après moi, doucement.' },
];

/** Le surnom vient de la pire casserole récente. */
export const nickname = (shame: { said: string; it: string; fr: string }[]) => {
  const best = shame.find(x => isFrenchism(x.said, x.it, x.fr)) ?? shame.find(x => norm(x.said) && !x.said.trim().includes(' '));
  if (!best) return '';
  const w = best.said.trim().replace(/[.!?]+$/, '').split(/\s+/).at(-1)!;
  return `Capitan ${w[0].toUpperCase()}${w.slice(1)}`;
};
