// Les vannes de Gino, sans réseau. Elles partent toujours de la faute réelle.
import type { Say } from './speech';
import { bare, bareFr, isFrenchism, norm, pick, strip } from './text';

export type Troll = 0 | 1 | 2;
export const TROLL = ['Grognon', 'Connard', 'Napoli sous la pluie'] as const;
/** say : la vanne à dire, quand elle diffère du texte affiché. */
export interface Roast { it: string; fr: string; say?: string }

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
const lure = (n: string, good: string): [string, string] | undefined => {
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

// [cri en italien, vanne affichée, vanne dite]. La version dite n'a pas de partie variable : elle est enregistrée.
type Joke = [it: string, fr: string, say?: string];
const JOKES = {
  silence: [
    ['Ma sei morto?', 'Rien ? Même le GPS cause mieux que toi.'],
    ['Il gatto ti ha mangiato la lingua?', "Allô ? J'ai des clients qui dorment et qui parlent plus que ça."],
    ['Svegliati!', "Prends ton temps, hein. L'Empire romain est tombé plus vite."]],
  french: [
    ['Ma questo è francese!', "« {said} » ? Ça, c'est du français. T'as traversé les Alpes pour rien.", "Ça, c'est du français. T'as traversé les Alpes pour rien."],
    ['Italiano, per la miseria!', "« {said} » ? Je t'ai demandé de l'italien, pas la météo de Limoges.", "Je t'ai demandé de l'italien, pas la météo de Limoges."]],
  vowel: [
    ['Ma che cazzo dici?!', "« {said} » ?! T'as pris « {fr} » et t'as collé une voyelle au bout ? Et après, quoi : « {a} » ? « {b} » ?", "T'as pris un mot français et t'as collé une voyelle au bout ? Et après, quoi ?"],
    ['Che parola è?!', "« {said} » ?! Ça existe dans quel pays, ça ? Au pays du « {a} » ?", 'Ça existe dans quel pays, ça ?'],
    ['Madonna, che disastro!', "« {said} »... Dante se retourne dans sa tombe. Tu parles italien comme ma « {a} ».", 'Dante se retourne dans sa tombe.']],
  spanish: [
    ['Questo è spagnolo!', "« {said} » ? Félicitations, t'es en Espagne. Deux mille bornes à côté.", "Félicitations, t'es en Espagne. Deux mille bornes à côté."],
    ['Olé, idiota!', '« {said} » ? Et tu veux des castagnettes avec ?', 'Et tu veux des castagnettes avec ?']],
  short: [
    ['Tutto qui?', "« {said} » et c'est tout ? Tu paies les mots au kilo ?", "Et c'est tout ? Tu paies les mots au kilo ?"],
    ['Tarzan!', '« {said} ». Bravo Tarzan. Et la phrase entière, elle arrive par le train de demain ?', 'Bravo Tarzan. Et la phrase entière, elle arrive par le train de demain ?']],
  half: [
    ['Quasi. Cioè, no.', "« {said} » ? T'as eu la moitié. Comme mon ex-femme : la mauvaise.", "T'as eu la moitié. Comme mon ex-femme : la mauvaise."],
    ['Che insalata!', '« {said} » ? Les mots sont dans le désordre, comme mon coffre.', 'Les mots sont dans le désordre, comme mon coffre.']],
  other: [
    ['Ma che cazzo dici?!', "« {said} » ? J'ai transporté des chèvres qui articulaient mieux.", "J'ai transporté des chèvres qui articulaient mieux."],
    ['Mamma mia!', '« {said} » ? Même le klaxon a plus de vocabulaire que toi.', 'Même le klaxon a plus de vocabulaire que toi.'],
    ['Vergogna!', "« {said} » ? Dis ça à ma grand-mère, elle te renie. Et tu n'es même pas de la famille.", "Dis ça à ma grand-mère, elle te renie. Et tu n'es même pas de la famille."],
    ['Che tragedia!', "« {said} » ? Ton italien, c'est un accident sur le périph : tout le monde ralentit pour regarder.", "Ton italien, c'est un accident sur le périph. Tout le monde ralentit pour regarder."]],
} satisfies Record<string, Joke[]>;

export const roast = (said: string, target: { it: string; fr: string }, troll: Troll, rnd: () => number = Math.random): Roast => {
  const n = norm(said), ins = pick(INSULT[troll], rnd), good = target.it, g = norm(good), words = n.split(' ');
  const line = (kind: keyof typeof JOKES, word = said.trim(), fr = ''): Roast => {
    const [it, text, say] = pick<Joke>(JOKES[kind], rnd), others = FR_WORDS.filter(w => w !== fr);
    const a = pick(others, rnd), b = pick(others.filter(w => w !== a), rnd);
    const vars: Record<string, string> = { said: word, fr, a: italianize(a), b: italianize(b) };
    return { it, fr: `${text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k])} C'est « ${good} », ${ins} !`, say: say ?? text };
  };
  if (!n) return line('silence');
  if (isFrenchism(said, target.it, target.fr)) {
    const fr = bareFr(target.fr);
    return bare(said) === fr ? line('french') : line('vowel', undefined, fr);
  }
  const trapped = lure(n, good);
  if (trapped) return line('vowel', ...trapped);
  if (FRENCH.test(n) && !FRENCH.test(g)) return line('french');
  if (words.some(w => SPANISH[w])) return line('spanish');
  if (g.split(' ').length > 2 && words.length <= g.split(' ').length / 2) return line('short');
  if (words.some(w => w.length > 3 && g.includes(w))) return line('half');
  return line('other');
};

export const WRONG_MEANING = { it: 'Ma ci senti?!', say: "T'as eu ton diplôme dans un œuf en chocolat ?" };
export const WRONG_FORM = { it: 'La grammatica, questa sconosciuta!', say: 'Mon perroquet conjugue mieux, et il est mort.' };
export const TRAP_ASK = 'Ascoltami bene.';
export const TRAPPED: Roast = { it: 'Ci sei cascato in pieno!', fr: "Tu gobes tout ! J'ai aussi un Colisée à vendre, si ça t'intéresse." };
export const NOT_TRAPPED: Roast = { it: 'Per una volta che dico la verità!', fr: 'Pour une fois que je dis vrai, tu me crois pas ?' };
export const allJokes = () => Object.values(JOKES).flat() as Joke[];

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

export const ginoSays = (r: Roast): Say[] => [{ text: r.it, lang: 'it', who: 'gino' }, { text: r.say ?? r.fr, lang: 'fr', who: 'gino' }];
export const askLara = (fr: string): Say => ({ text: `Comment on dit : ${plain(fr)} ?`, lang: 'fr', who: 'lara' });
export const askGinoWord = (fr: string): Say => ({ text: `${plain(fr)}, en italien ?`, lang: 'fr', who: 'gino' });
const plain = (fr: string) => fr.replace(/\s*\(.*?\)/g, '').replace(/\s*[.?!]$/, '');
