import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/content/units';
import { SCENES } from '../supabase/functions/_shared/scenes';
import { LESSONS, makeLesson } from '../src/lib/lesson';
import { addShame, day, due, fresh, grade, learn, merge, parse, streak, xp } from '../src/lib/progress';
import { nickname, roast } from '../src/lib/roast';
import { judge, norm, phon, shuffle, spell } from '../src/lib/text';

import voices from '../src/content/voices.json';
import { allLines } from '../src/lib/lines';
import { voiceId } from '../src/lib/voiceId';
import { ginoSays } from '../src/lib/roast';
import { existsSync } from 'node:fs';

const burro = { it: 'il burro', fr: 'le beurre' };

describe('juger une réponse', () => {
  it('accepte sans accents ni ponctuation', () => {
    expect(judge('quant e', { it: "Quant'è?", fr: '' })).toBe('ok');
    expect(judge('il burro', burro)).toBe('ok');
  });
  it('comprend les nombres écrits en chiffres par le micro', () => {
    expect(judge(spell('sono le 8:00'), { it: 'Sono le otto.', fr: '' })).toBe('ok');
    expect(judge(spell('costa 10 €'), { it: 'Costa dieci euro.', fr: '' })).toBe('ok');
  });
  it('signale un article manquant', () => expect(judge('burro', burro)).toBe('close'));
  it('refuse le français italianisé, même proche', () => {
    expect(judge('beurro', burro)).toBe('wrong');
    expect(judge('', burro)).toBe('wrong');
  });
  it('accepte chaque phrase du cours et ses variantes', () => {
    for (const u of UNITS) for (const x of [...u.words, ...u.phrases, u.retort])
      for (const t of [x.it, ...x.alt]) expect(judge(t, x), t).toBe('ok');
  });
});

describe('Gino', () => {
  it('se moque de la faute exacte et donne la réponse', () => {
    const r = roast('beurro', burro, 1, () => 0);
    expect(r.fr).toContain('beurro'); expect(r.fr).toContain('beurre'); expect(r.fr).toContain('il burro');
    expect(roast('mantequilla', burro, 1, () => 0).it).toContain('spagnolo');
  });
  it('repère le mot inventé au milieu d\'une phrase', () => {
    const cornetto = { it: 'Un cornetto, per favore.', fr: "Un croissant, s'il vous plaît." };
    expect(roast('vorrei un croissanto', cornetto, 1, () => 0).fr).toContain('« croissanto »');
    expect(roast('bonjour je voudrais un café', cornetto, 1, () => 0).it).toContain('francese');
  });
  it('trouve un surnom dans les casseroles', () => {
    expect(nickname([])).toBe('');
    expect(nickname([{ said: 'beurro', ...burro }])).toBe('Capitan Beurro');
  });
});

describe('contenu', () => {
  it('chaque trou est cohérent', () => {
    for (const u of UNITS) for (const f of u.fills) {
      expect(f.text, f.text).toContain('___'); expect(f.wrong).toHaveLength(2); expect(f.wrong).not.toContain(f.answer); expect(f.fr).toBeTruthy();
    }
  });
  it('les traductions sont sans doublon dans une unité', () => {
    for (const u of UNITS) { const all = [...u.words, ...u.phrases].map(x => x.fr); expect(new Set(all).size, u.id).toBe(all.length); }
  });
  it("la phrase d'aide de chaque objectif le valide", () => {
    for (const s of SCENES) for (const g of s.goals) expect(g.key.test(norm(g.it)), `${s.id}/${g.id}`).toBe(true);
  });
  it('les leçons se construisent, avec ou sans micro', () => {
    for (const u of UNITS) for (const n of LESSONS.keys()) for (const can of [{ hear: true, speak: true }, { hear: false, speak: false }]) {
      const ex = makeLesson(u, n, can);
      expect(ex.length).toBeGreaterThan(8);
      for (const e of ex) {
        if (e.kind === 'choose') { expect(new Set(e.options).size).toBe(3); expect(e.options).toContain(e.item[e.dir]); }
        if (e.kind === 'build') for (const w of e.item.it.split(' ')) expect(e.tiles).toContain(w);
        if (!can.speak) expect(e.kind).not.toBe('speak');
      }
    }
  });
  it('la bonne réponse change de place', () => {
    const at = new Set(Array.from({ length: 60 }, () => shuffle(['a', 'b', 'c']).indexOf('a')));
    expect(at.size).toBe(3);
  });
  it('prononciation', () => {
    expect(phon('buongiorno')).toBe('bouonndjorno');
    expect(phon('chiave')).toBe('kiavé'); expect(phon('formaggio')).toBe('formadjo'); expect(phon('ghiaccio')).toBe('guiatcho');
  });
});

describe('progression', () => {
  const now = new Date(2026, 11, 23);
  it('la série retombe à zéro après un jour sauté', () => {
    const p = { ...fresh(), days: { '2026-12-20': 5, '2026-12-21': 5 } };
    expect(streak(p, new Date(2026, 11, 22))).toBe(2);
    expect(streak(p, now)).toBe(0);
  });
  it('espace les révisions', () => {
    let p = learn(fresh(), [burro]);
    expect(due(p)).toHaveLength(0);
    p = grade(p, burro.it, true); expect(p.cards[burro.it].due).toBe(day(2));
    p = grade(p, burro.it, false); expect(p.cards[burro.it].box).toBe(0);
  });
  it('fusionne sans perte et sans effet au second passage', () => {
    const a = addShame({ ...fresh(), days: { x: 3, y: 1 }, dice: 2 }, { said: 'beurro', ...burro, roast: '' });
    const b = learn({ ...fresh(), days: { x: 5 }, dice: 4 }, [burro]);
    const m = merge(a, b);
    expect(m.days).toEqual({ x: 5, y: 1 }); expect(m.dice).toBe(4); expect(m.shame).toHaveLength(1); expect(m.cards[burro.it]).toBeTruthy();
    expect(merge(m, b)).toEqual(m);
  });
  it("reprend une sauvegarde de l'artefact", () => {
    const p = parse({ xp: 120, streak: 3, last: '2026-12-23', done: { bar: 2 }, cards: [{ it: 'Il conto', fr: "L'addition", said: 'la conta', box: 1, due: '2026-12-24' }], ins: [{ it: 'Coglione', fr: 'Couillon' }] });
    expect(xp(p)).toBe(120); expect(streak(p, now)).toBe(3); expect(p.scenes.bar).toBe(2); expect(p.shame[0].said).toBe('la conta'); expect(p.insults).toHaveLength(1);
    expect(parse(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(() => parse({ foo: 1 })).toThrow();
  });
});

describe('voix', () => {
  it('chaque réplique fixe est enregistrée (sinon : tools/voix.py)', () => {
    const missing = allLines().filter(l => !(voices as string[]).includes(voiceId(l)) || !existsSync(`public/voix/${voiceId(l)}.mp3`));
    expect(missing).toEqual([]);
  });
  it('les vannes dites viennent toutes du stock enregistré', () => {
    const known = new Set(allLines().map(voiceId));
    for (const said of ['', 'beurro', 'beurre', 'gracias', 'vorrei un croissanto', 'per', 'xyz'])
      for (let k = 0; k < 12; k++) for (const l of ginoSays(roast(said, burro, 1))) expect(known.has(voiceId(l)), l.text).toBe(true);
  });
});
