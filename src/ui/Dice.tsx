import { useCallback, useEffect, useRef, useState } from 'react';
import { UNITS, type Item } from '../content/units';
import { askGino, type RoastReply } from '../lib/cloud';
import { GRUDGING, LARA_HELP, roast, type Roast } from '../lib/roast';
import { canListen } from '../lib/speech';
import { judge, pick, shuffle } from '../lib/text';
import type { Ctx } from './App';
import { Answer, Bubble, Top } from './parts';

const ROUNDS = 8, SECONDS = canListen ? 10 : 14;

const draw = (c: Ctx): Item[] => {
  // Les unités entamées, plus la suivante ; tes erreurs d'abord.
  const known = UNITS.filter(u => [0, 1, 2].some(n => c.p.lessons[`${u.id}:${n}`]));
  const next = UNITS.find(u => !known.includes(u));
  const pool = [...known, ...(next ? [next] : [])].flatMap(u => u.words);
  const weak = shuffle(pool.filter(w => c.p.cards[w.it]?.box === 0)).slice(0, 3);
  return shuffle([...weak, ...shuffle(pool.filter(w => !weak.includes(w))).slice(0, ROUNDS - weak.length)]);
};

export const Dice = ({ c }: { c: Ctx }) => {
  const [words, setWords] = useState<Item[] | null>(null), [i, setI] = useState(0), [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECONDS), [hold, setHold] = useState(false), [res, setRes] = useState<{ ok: boolean; said: string; gino?: Roast } | null>(null);
  const word = words?.[i], turn = useRef(0);

  const answer = useCallback(async (said: string) => {
    if (!word) return;
    const id = ++turn.current, v = judge(said, word), ok = v !== 'wrong';
    if (ok) {
      const g = pick(GRUDGING); setScore(s => s + 1); setRes({ ok, said, gino: g });
      return c.voice([{ text: g.it, lang: 'it', who: 'gino' }]);
    }
    setRes({ ok, said });
    let g = roast(said, word, c.prefs.troll);
    // Claude invente une vanne sur mesure ; s'il traîne, Gino pioche dans son stock.
    if (said.trim() && c.ai) g = await askGino<RoastReply>({ kind: 'roast', said: said.slice(0, 200), it: word.it, fr: word.fr, troll: c.prefs.troll }, 6000).catch(() => g);
    c.miss(said, word, g.fr);
    if (turn.current !== id) return;
    setRes({ ok, said, gino: g });
    c.voice([{ text: g.it, lang: 'it', who: 'gino' }, { text: g.fr, lang: 'fr', who: 'gino' }]);
  }, [word, c]);

  useEffect(() => {
    if (!word || res || hold) return;
    if (left <= 0) { void answer(''); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [word, res, hold, left, answer]);

  const start = () => { setWords(draw(c)); setI(0); setScore(0); setLeft(SECONDS); setRes(null); };
  const next = () => {
    turn.current++; c.hush(); setRes(null); setLeft(SECONDS);
    if (words && i + 1 >= words.length) c.finishDice(score);
    setI(i + 1);
  };

  if (!words) return <><Top title="Come si dice?" onBack={c.home} /><main className="wrap">
    <h2 className="huge">Come si dice?</h2>
    <Bubble who="gino" mood={2} line={{ it: 'Svegliati!', fr: `Je te donne un mot, tu me le dis en italien. ${SECONDS} secondes. Et si tu dis de la merde, tout le bar va l'entendre.` }} />
    <Bubble who="lara" line={{ it: 'Io sono qui.', fr: 'Ne rien savoir, ça compte aussi : je te donne la réponse à chaque fois.' }} />
    <button className="go wide" onClick={start}>Vas-y, envoie</button>{c.p.dice > 0 && <p className="sm">Ton record : {c.p.dice}/{ROUNDS}</p>}</main></>;
  if (!word) return <><Top title="Come si dice?" onBack={c.home} /><main className="wrap">
    <h2 className="huge">{score}/{words.length}</h2>
    <Bubble who="gino" mood={score > 5 ? 5 : 1} line={score === words.length ? { it: 'Vaffanculo.', fr: "Tout juste. Je te déteste." } : score > 4 ? { it: 'Si può guardare.', fr: 'Regardable. De loin. Avec un œil fermé.' } : { it: 'Una strage!', fr: `${words.length - score} mots massacrés. La police va vouloir te parler.` }} />
    <div className="row"><button className="go" onClick={start}>On remet ça</button><button className="alt" onClick={c.home}>Accueil</button></div></main></>;

  return <><Top title={`Come si dice? ${i + 1}/${words.length}`} onBack={c.home}><span>{score} pt{score > 1 ? 's' : ''}</span></Top>
    <div className="bar timer"><i style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
    <main className="wrap ex"><div className="card"><p>Comment on dit</p><h2>{word.fr}</h2><p>en italien ?</p></div>
      {!res ? <Answer key={i} c={c} ask={[{ text: `${word.fr.replace(/\(.*?\)/g, '')}, en italien ?`, lang: 'fr', who: 'gino' }]} target={word} onAnswer={answer} onListening={setHold} />
        : <section className="result" aria-live="polite">
          {res.said && <p className="sm">{res.ok ? 'Bien reçu' : 'Gino a entendu'} : « {res.said} »</p>}
          {!res.ok && <p className="fix"><b lang="it">{word.it}</b></p>}
          {res.gino ? <Bubble who="gino" mood={res.ok ? 5 : 0} line={res.gino} /> : <p className="sm">Gino prend son inspiration…</p>}
          {!res.ok && res.gino && <Bubble who="lara" line={LARA_HELP[i % LARA_HELP.length]} />}
          <button className="go wide" autoFocus onClick={next}>Suivant</button></section>}
    </main></>;
};
