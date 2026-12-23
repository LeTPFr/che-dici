import { useMemo, useState } from 'react';
import type { Item, Unit } from '../content/units';
import { LESSONS, makeLesson, type Exercise } from '../lib/lesson';
import { GRUDGING, LARA_HELP, LARA_OK, roast, type Roast } from '../lib/roast';
import { canListen, canSpeak } from '../lib/speech';
import { judge, norm, phon, pick, shuffle, type Verdict } from '../lib/text';
import type { Ctx } from './App';
import { Answer, Bubble, Patience, Repeat, Top } from './parts';

interface Result { verdict: Verdict; said: string; answer: string; note: string; gino?: Roast; lara: Roast; target: Item }

const Listen = ({ c, item, slow }: { c: Ctx; item: Item; slow?: boolean }) =>
  canSpeak ? <button className="alt" onClick={() => c.voice([{ text: item.it, lang: 'it', who: 'lara' }], slow ? 0.6 : undefined, true)}>{slow ? 'Lentement' : 'Écouter'}</button> : null;

const Build = ({ tiles, onDone }: { tiles: string[]; onDone: (s: string) => void }) => {
  const [used, setUsed] = useState<number[]>([]);
  return <>
    <div className="built" lang="it" aria-label="Ta phrase">{used.map((t, i) => <button key={t} className="tile" onClick={() => setUsed(used.filter((_, k) => k !== i))}>{tiles[t]}</button>)}</div>
    <div className="tiles" lang="it">{tiles.map((t, i) => <button key={i} className="tile" disabled={used.includes(i)} onClick={() => setUsed([...used, i])}>{t}</button>)}</div>
    <button className="go" disabled={!used.length} onClick={() => onDone(used.map(i => tiles[i]).join(' '))}>Vérifier</button>
  </>;
};

const Match = ({ items, onDone }: { items: Item[]; onDone: (missed: number) => void }) => {
  const right = useMemo(() => shuffle(items), [items]);
  const [sel, setSel] = useState<string | null>(null), [done, setDone] = useState<string[]>([]), [bad, setBad] = useState(''), [missed, setMissed] = useState(0);
  const tap = (it: string) => {
    if (!sel) return;
    if (sel === it) { const d = [...done, it]; setDone(d); setBad(''); if (d.length === items.length) onDone(missed); }
    else { setBad(it); setMissed(missed + 1); }
    setSel(null);
  };
  return <div className="match">
    <div lang="it">{items.map(x => <button key={x.it} aria-pressed={sel === x.it} disabled={done.includes(x.it)} onClick={() => setSel(x.it)}>{x.it}</button>)}</div>
    <div>{right.map(x => <button key={x.it} className={bad === x.it ? 'ko' : ''} disabled={done.includes(x.it)} onClick={() => tap(x.it)}>{x.fr}</button>)}</div>
  </div>;
};

export const Lesson = ({ c, unit, n }: { c: Ctx; unit: Unit; n: number }) => {
  const [queue, setQueue] = useState<Exercise[]>(() => makeLesson(unit, n, { hear: canSpeak, speak: canListen }));
  const [i, setI] = useState(n === 1 ? -1 : 0), [res, setRes] = useState<Result | null>(null);
  const [pat, setPat] = useState(5), [errs, setErrs] = useState(0), [run, setRun] = useState(0), [typed, setTyped] = useState(false);
  const title = `${unit.title} · ${LESSONS[n]}`, ex = queue[i];

  const finish = (verdict: Verdict, said: string, target: { it: string; alt?: string[]; fr: string }, note = '', custom?: Roast) => {
    const good = verdict !== 'wrong', streakNow = good ? run + 1 : 0;
    const gino = good ? (streakNow % 3 === 0 ? pick(GRUDGING) : undefined) : custom ?? roast(said, target, c.prefs.troll);
    const lara = pick(good ? LARA_OK : LARA_HELP);
    setRun(streakNow);
    setRes({ verdict, said, answer: target.it, note, gino: pat > 0 ? gino : undefined, lara, target: { alt: [], ...target } });
    if (good) { if (streakNow % 3 === 0 && pat > 0) setPat(Math.min(5, pat + 1)); }
    else {
      setErrs(errs + 1); setPat(Math.max(0, pat - 1));
      setQueue(q => [...q, 'options' in ex ? { ...ex, options: shuffle(ex.options) } : ex]); // On la refera à la fin.
      // Au mur de la honte : seulement ce qui a vraiment été dit ou écrit.
      if (ex.kind !== 'trap') c.miss(ex.kind === 'type' || ex.kind === 'speak' ? said : '', target, gino?.fr ?? '');
    }
    if (!good && target.it && canListen) return; // Repeat enchaîne la vanne, puis fait répéter.
    if (gino && pat > 0) c.voice([{ text: gino.it, lang: 'it', who: 'gino' }, { text: gino.fr, lang: 'fr', who: 'gino' }]);
    else c.voice([{ text: target.it, lang: 'it', who: 'lara' }]);
  };
  const next = () => {
    c.hush(); setRes(null); setTyped(false);
    if (i + 1 < queue.length) return setI(i + 1);
    const stars = errs <= 1 ? 3 : errs <= 4 ? 2 : 1;
    c.finishLesson(unit, n, stars);
    setI(queue.length);
  };

  if (i === -1) return <><Top title={title} onBack={c.home} /><main className="wrap">
    <div className="card left"><h2>{unit.tip.title}</h2>{unit.tip.body.map(b => <p key={b}>{b}</p>)}</div>
    <Bubble who="lara" line={{ it: 'Tutto chiaro?', fr: "Pas besoin de tout retenir, on va s'en servir tout de suite." }} />
    <button className="go wide" onClick={() => setI(0)}>C'est parti</button></main></>;

  if (!ex) {
    const stars = errs <= 1 ? 3 : errs <= 4 ? 2 : 1;
    return <><Top title={title} onBack={c.home} /><main className="wrap">
      <h2 className="huge">Ce l'hai fatta!</h2><p className="stars" aria-label={`${stars} étoiles sur 3`}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</p>
      <Bubble who="gino" mood={pat} line={errs ? { it: 'Che fatica...', fr: `${errs} faute${errs > 1 ? 's' : ''}. J'ai vieilli de dix ans.` } : { it: 'Impossibile!', fr: "Zéro faute. T'as triché. Vide tes poches." }} />
      <Bubble who="lara" line={n === 2 ? { it: unit.retort.it, fr: `Tu as gagné une repartie ! Ressors-la à Gino pendant une mission : « ${unit.retort.fr} »` } : { it: 'Che orgoglio!', fr: 'Ces mots reviendront demain en révision, juste avant que tu les oublies.' }} />
      <div className="row">{n < 2 && <button className="go" onClick={() => c.open({ v: 'lesson', unit: unit.id, n: n + 1 })}>Leçon suivante</button>}<button className="alt" onClick={c.home}>Accueil</button></div>
    </main></>;
  }

  const reveal = !!res;
  let body;
  switch (ex.kind) {
    case 'meet':
      body = <><div className="card"><h2 lang="it">{ex.item.it}</h2><p>{ex.item.fr}</p><p>Ça se dit à peu près « {phon(ex.item.it)} »</p></div>
        {canListen ? <><Repeat key={i} c={c} item={ex.item} onDone={next} /><button className="quiet" onClick={next}>Suivant</button></>
          : <><p className="sm">Répète à voix haute avant de continuer.</p><div className="row"><Listen c={c} item={ex.item} /><Listen c={c} item={ex.item} slow /><button className="go" onClick={next}>Suivant</button></div></>}</>;
      break;
    case 'choose': {
      const right = ex.item[ex.dir];
      body = <>{ex.audio ? <><p>Que dit Lara ?</p><div className="row"><Listen c={c} item={ex.item} /><Listen c={c} item={ex.item} slow /></div></> : <h2 className="ask" lang={ex.dir === 'fr' ? 'it' : 'fr'}>{ex.dir === 'fr' ? ex.item.it : ex.item.fr}</h2>}
        <div className="opts" lang={ex.dir}>{ex.options.map(o => <button key={o} disabled={reveal} className={reveal ? (o === right ? 'ok' : o === res.said ? 'ko' : '') : ''}
          onClick={() => {
            if (o === right) return finish('ok', o, ex.item);
            // « wrong » en français : la vanne porte sur la confusion de sens.
            finish('wrong', o, ex.item, '', ex.dir === 'fr' ? { it: 'Ma ci senti?!', fr: `« ${ex.item.it} », ça veut dire « ${ex.item.fr} ». Pas « ${o} ». T'as eu ton diplôme dans un œuf en chocolat ?` } : undefined);
          }}>{o}</button>)}</div></>;
      break;
    }
    case 'build':
      body = <><p>Remets la phrase d'aplomb :</p><h2 className="ask">{ex.item.fr}</h2>{!reveal && <Build key={i} tiles={ex.tiles} onDone={s => finish(norm(s) === norm(ex.item.it) ? 'ok' : 'wrong', s, ex.item)} />}</>;
      break;
    case 'type': case 'speak':
      body = <><p>{ex.kind === 'speak' && !typed ? 'Dis-le en italien, à voix haute :' : 'En italien, ça donne quoi ?'}</p><h2 className="ask">{ex.item.fr}</h2>
        {!reveal && <><Answer key={i} c={c} target={ex.item} ask={ex.kind === 'speak' ? [{ text: `Comment on dit : ${ex.item.fr}`, lang: 'fr', who: 'lara' }] : undefined} onAnswer={s => finish(judge(s, ex.item), s, ex.item, judge(s, ex.item) === 'close' ? 'Compris, mais la version exacte est ci-dessous.' : '')} />
          <button className="quiet" onClick={() => finish('wrong', '', ex.item)}>Je ne sais pas</button></>}</>;
      break;
    case 'fill': {
      const full = ex.fill.text.replace('___', ex.fill.answer);
      body = <><p>{ex.fill.fr}</p><h2 className="ask" lang="it">{reveal ? full : ex.fill.text}</h2>
        <div className="opts" lang="it">{ex.options.map(o => <button key={o} disabled={reveal} className={reveal ? (o === ex.fill.answer ? 'ok' : o === res.said ? 'ko' : '') : ''}
          onClick={() => finish(o === ex.fill.answer ? 'ok' : 'wrong', o, { it: full, fr: ex.fill.fr }, '', o === ex.fill.answer ? undefined : { it: 'La grammatica, questa sconosciuta!', fr: `« ${ex.fill.text.replace('___', o)} » ? Mon perroquet conjugue mieux, et il est mort. C'est « ${ex.fill.answer} » !` })}>{o}</button>)}</div></>;
      break;
    }
    case 'match':
      body = <><p>Touche un mot italien, puis sa traduction.</p><Match key={i} items={ex.items} onDone={m => finish('ok', '', { it: ex.items.at(-1)!.it, fr: '' }, m ? `${m} essai${m > 1 ? 's' : ''} raté${m > 1 ? 's' : ''}, Gino a tout vu.` : '')} /></>;
      break;
    case 'trap':
      body = <><p>Gino a sa petite théorie. Vérité ou piège ?</p><Bubble who="gino" mood={4} line={{ it: 'Ascoltami bene.', fr: ex.trap.claim }} />
        {!reveal && <div className="row">{[true, false].map(t => <button key={String(t)} className={t ? 'alt' : 'go'} onClick={() => {
          const good = t === ex.trap.truth;
          finish(good ? 'ok' : 'wrong', '', { it: '', fr: '' }, ex.trap.why, good ? undefined : ex.trap.truth ? { it: 'Per una volta che dico la verità!', fr: "Pour une fois que je dis vrai, tu me crois pas ?" } : { it: 'Ci sei cascato in pieno!', fr: "Tu gobes tout ! J'ai aussi un Colisée à vendre, si ça t'intéresse." });
        }}>{t ? "C'est vrai" : "C'est un piège"}</button>)}</div>}</>;
  }
  return <><Top title={title} onBack={c.home} /><div className="bar" role="progressbar" aria-valuenow={i} aria-valuemax={queue.length} aria-label="Avancement"><i style={{ width: `${(i / queue.length) * 100}%` }} /></div>
    {pat > 0 ? <Patience n={pat} /> : <div className="pat">Gino a claqué la porte. Lara termine avec toi.</div>}
    <main className="wrap ex">{body}
      {res && <section className={`result ${res.verdict}`} aria-live="polite">
        {res.note && <p>{res.note}</p>}
        {res.verdict !== 'ok' && res.answer && <p className="fix"><b lang="it">{res.answer}</b></p>}
        {res.verdict === 'wrong' && res.said && ex.kind !== 'choose' && ex.kind !== 'fill' && <p className="sm">Compris : « {res.said} »</p>}
        {res.gino && <Bubble who="gino" mood={res.verdict === 'wrong' ? Math.min(pat, 3) : 5} line={res.gino} />}
        {(!res.gino || res.verdict === 'wrong') && <Bubble who="lara" line={res.lara} />}
        {res.verdict === 'wrong' && res.answer && canListen && <Repeat key={i} c={c} item={res.target} onDone={next}
          intro={res.gino ? [{ text: res.gino.it, lang: 'it', who: 'gino' }, { text: res.gino.fr, lang: 'fr', who: 'gino' }] : []} />}
        <button className="go wide" autoFocus onClick={next}>Continuer</button></section>}
    </main></>;
};
