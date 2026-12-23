// Toutes les répliques fixes à enregistrer. Le test vérifie que chacune a son fichier.
import { SCENES } from '../../supabase/functions/_shared/scenes';
import { UNITS } from '../content/units';
import { allJokes, askGinoWord, askLara, ginoSays, GRUDGING, LARA_OK, NOT_TRAPPED, TRAP_ASK, TRAPPED, WRONG_FORM, WRONG_MEANING } from './roast';
import type { Say } from './speech';
import { voiceId } from './voiceId';

export const SCENE_LINES = {
  shocked: { who: 'gino', text: 'Ma... come ti permetti?!', lang: 'it', fr: 'Mais... comment oses-tu ?!' },
  point: { who: 'lara', text: 'Ahahah! Uno a zero!', lang: 'it' },
  retry: { who: 'lara', text: 'Riproviamo!', lang: 'it' },
  out: { who: 'gino', text: 'Basta! Fuori dai coglioni!', lang: 'it', fr: 'Ça suffit ! Casse-toi, tu me gonfles !' },
} as const;

export const allLines = (): Say[] => {
  const lara = (text: string): Say => ({ who: 'lara', lang: 'it', text });
  const out: Say[] = [
    ...UNITS.flatMap(u => [
      ...[...u.words, ...u.phrases, u.retort].flatMap(x => [lara(x.it), askLara(x.fr)]),
      ...u.words.map(x => askGinoWord(x.fr)),
      ...u.fills.map(f => lara(f.text.replace('___', f.answer))),
      ...u.traps.map((t): Say => ({ who: 'gino', lang: 'fr', text: t.claim })),
    ]),
    ...SCENES.flatMap(s => [...s.open, ...s.goals.map(g => g.next)]), ...SCENES.flatMap(s => s.goals.map(g => lara(g.it))),
    ...Object.values(SCENE_LINES),
    ...LARA_OK.map(x => lara(x.it)), { who: 'gino', lang: 'it', text: TRAP_ASK },
    ...[...GRUDGING, TRAPPED, NOT_TRAPPED, { ...WRONG_MEANING, fr: '' }, { ...WRONG_FORM, fr: '' }, ...allJokes().map(([it, fr, say]) => ({ it, fr, say }))].flatMap(ginoSays),
  ];
  return [...new Map(out.map(l => [voiceId(l), { who: l.who, lang: l.lang, text: l.text }])).values()];
};
