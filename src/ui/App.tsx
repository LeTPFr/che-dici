import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SCENES } from '../../supabase/functions/_shared/scenes';
import { UNITS, type Unit } from '../content/units';
import { configured, onSession, signIn, signOut, sync } from '../lib/cloud';
import { LESSONS } from '../lib/lesson';
import { addInsults, addShame, due, earn, fresh, grade, learn, merge, parse, streak, xp, type Progress } from '../lib/progress';
import { nickname, TROLL, type Troll } from '../lib/roast';
import { canListen, hush, say, type Say } from '../lib/speech';
import { typo } from '../lib/text';
import { Duo, Stage, Thumb } from './art';
import { Chat, newGame, stars, type Game } from './Chat';
import { Dice } from './Dice';
import { Lesson } from './Lesson';
import { Bubble, MicTest, Top } from './parts';

type View = { v: 'home' | 'dice' | 'chat' | 'review' | 'book' | 'settings' } | { v: 'lesson'; unit: string; n: number } | { v: 'end'; game: Game };
interface Prefs { troll: Troll; voice: boolean; fr: boolean; hands: boolean }
type Target = { it: string; alt?: string[]; fr: string; why?: string };
export interface Ctx {
  p: Progress; prefs: Prefs; setPrefs: (p: Prefs) => void; ai: boolean; level: 0 | 1 | 2;
  game: Game | null; setGame: (g: Game | null) => void;
  open: (v: View) => void; home: () => void; toast: (s: string) => void; hush: () => void;
  voice: (lines: Say[], rate?: number, force?: boolean) => Promise<boolean>;
  miss: (said: string, target: Target, roast: string, card?: boolean) => void;
  finishLesson: (u: Unit, n: number, stars: number) => void; finishDice: (score: number) => void; finishScene: () => void;
}

const read = <T,>(k: string, or: T, fix: (x: unknown) => T = x => x as T): T => {
  try { const s = localStorage.getItem(`chedici.${k}`); return s ? fix(JSON.parse(s)) : or; } catch { return or; }
};
const write = (k: string, x: unknown) => { try { localStorage.setItem(`chedici.${k}`, JSON.stringify(x)); } catch { /* stockage plein ou interdit */ } };

export const App = () => {
  const [p, setP] = useState<Progress>(() => read('progress', fresh(), parse));
  const [prefs, setPrefs] = useState<Prefs>(() => ({ troll: 1, voice: true, fr: true, hands: true, ...read<Partial<Prefs>>('prefs', {}) }));
  const [game, setGame] = useState<Game | null>(() => read('game', null));
  const [view, setView] = useState<View>({ v: 'home' }), [msg, setMsg] = useState('');
  const [session, setSession] = useState<Session | null>(null), [saved, setSaved] = useState<'' | 'ok' | 'ko'>('');
  const [dirty, setDirty] = useState(0);
  const latest = useRef(p); latest.current = p;

  useEffect(() => write('progress', p), [p]);
  useEffect(() => write('prefs', prefs), [prefs]);
  useEffect(() => write('game', game), [game]);
  useEffect(() => onSession(setSession), []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 5000); return () => clearTimeout(t); }, [msg]);

  // En ligne : fusion à la connexion, puis deux secondes après chaque changement, et au retour du réseau.
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    let dead = false;
    const run = () => sync(uid, latest.current).then(all => { if (!dead) { setP(cur => merge(cur, all)); setSaved('ok'); } }, () => { if (!dead) setSaved('ko'); });
    const t = setTimeout(run, dirty ? 2000 : 0);
    addEventListener('online', run);
    return () => { dead = true; clearTimeout(t); removeEventListener('online', run); };
  }, [uid, dirty]);

  const update = useCallback((fn: (p: Progress) => Progress) => { setP(fn); setDirty(d => d + 1); }, []);
  const open = useCallback((v: View) => { hush(); setView(v); scrollTo(0, 0); }, []);
  const home = useCallback(() => open({ v: 'home' }), [open]);
  const done = Object.keys(p.lessons).length;

  const c: Ctx = useMemo(() => ({
    p, prefs, setPrefs, ai: !!uid, level: done < 9 ? 0 : done < 24 ? 1 : 2, game, setGame, open, home, toast: setMsg, hush,
    voice: (lines, rate, force) => (prefs.voice || force ? say(lines, rate) : Promise.resolve(true)),
    miss: (said, target, roast, card = true) => update(q => addShame(card && target.it ? learn(q, [{ it: target.it, alt: target.alt, fr: target.fr }], true) : q, { said, it: target.it, fr: target.fr, roast })),
    finishLesson: (u, n, st) => update(q => {
      const k = `${u.id}:${n}`, items = n === 0 ? u.words : n === 1 ? u.phrases : [u.retort];
      return { ...learn(earn(q, 10 + st * 5), items), lessons: { ...q.lessons, [k]: Math.max(q.lessons[k] ?? 0, st) }, retorts: n === 2 ? [...new Set([...q.retorts, u.id])] : q.retorts };
    }),
    finishDice: score => update(q => ({ ...earn(q, 2 + score * 2), dice: Math.max(q.dice, score) })),
    finishScene: () => {
      if (!game) return;
      const st = stars(game);
      update(q => ({ ...addInsults(learn(earn(q, game.goals.length * 10 + st * 10), game.errs.slice(-3), true), game.insults), scenes: { ...q.scenes, [game.scene]: Math.max(q.scenes[game.scene] ?? 0, st) } }));
      setGame(null); open({ v: 'end', game });
    },
  }), [p, prefs, uid, done, game, open, home, update]);

  let screen;
  if (view.v === 'lesson') screen = <Lesson key={`${view.unit}${view.n}`} c={c} unit={UNITS.find(u => u.id === view.unit)!} n={view.n} />;
  else if (view.v === 'dice') screen = <Dice c={c} />;
  else if (view.v === 'chat' && game) screen = <Chat c={c} />;
  else if (view.v === 'end') screen = <End c={c} g={view.game} />;
  else if (view.v === 'review') screen = <Review c={c} grade={(it, ok) => update(q => earn(grade(q, it, ok), ok ? 5 : 1))} />;
  else if (view.v === 'book') screen = <Book c={c} />;
  else if (view.v === 'settings') screen = <Settings c={c} session={session} saved={saved} restore={x => update(q => merge(q, x))} />;
  else screen = <Home c={c} />;
  return <>{screen}{msg && <div className="toast" role="status">{msg}</div>}</>;
};

const starsText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

const Home = ({ c }: { c: Ctx }) => {
  const { p } = c, n = due(p).length, days = streak(p), nick = nickname(p.shame), old = p.shame.find(x => x.said);
  const current = UNITS.findIndex(u => [0, 1, 2].some(k => !p.lessons[`${u.id}:${k}`]));
  const [openUnit, setOpenUnit] = useState(current < 0 ? 0 : current);
  const [ask, setAsk] = useState<string | null>(null);
  const play = (id: string) => {
    if (c.game?.scene === id) return c.open({ v: 'chat' });
    if (c.game && c.game.log.some(l => l.who === 'me')) return setAsk(id);
    begin(id);
  };
  const begin = (id: string) => {
    const g = newGame(SCENES.find(s => s.id === id)!); c.setGame(g); c.open({ v: 'chat' });
  };
  return <><div className="hero"><div><h1>Che dici?</h1><p>L'italien pour se débrouiller, avec Lara qui t'aide et Gino qui t'insulte.</p><Duo /></div></div>
    <div className="stats"><div><span><b>{days}</b>jour{days > 1 ? 's' : ''} de suite</span><span><b>{xp(p)}</b>points</span><span><b>{p.insults.length}</b>insulte{p.insults.length > 1 ? 's' : ''} encaissée{p.insults.length > 1 ? 's' : ''}</span></div></div>
    <main className="wrap">
      <Bubble who="gino" mood={2} line={old ? { it: nick ? `Ma guarda, ${nick}!` : 'Ancora tu?!', fr: `« ${old.said} »... J'en ai parlé à mon psy. Tu viens nous en pondre un autre ?` } : { it: 'E questo chi è?', fr: "Encore quelqu'un qui croit qu'il suffit de mettre des o partout. Vas-y, impressionne-moi." }} />
      <div className="row quick"><button className="go" onClick={() => c.open({ v: 'dice' })}>Come si dice?</button>
        <button className="alt" disabled={!n} onClick={() => c.open({ v: 'review' })}>{n ? `Réviser ${n} carte${n > 1 ? 's' : ''}` : 'Rien à réviser'}</button>
        <button className="alt" onClick={() => c.open({ v: 'book' })}>Mur de la honte</button><button className="alt" onClick={() => c.open({ v: 'settings' })}>Réglages</button></div>
      <h2>Le cours</h2><ol className="path">{UNITS.map((u, i) => {
        const got = [0, 1, 2].filter(k => p.lessons[`${u.id}:${k}`]).length;
        return <li key={u.id} className={got === 3 ? 'done' : i === current ? 'now' : ''}><button aria-expanded={openUnit === i} onClick={() => setOpenUnit(openUnit === i ? -1 : i)}><b className="num">{i + 1}</b><span><strong lang="it">{u.title}</strong><small>{u.goal}</small></span><small>{got}/3</small></button>
          {openUnit === i && <div className="lessons">{LESSONS.map((t, k) => <button key={t} className={!p.lessons[`${u.id}:${k}`] && (k === 0 || p.lessons[`${u.id}:${k - 1}`]) ? 'go' : 'alt'} onClick={() => c.open({ v: 'lesson', unit: u.id, n: k })}>{t}<small>{p.lessons[`${u.id}:${k}`] ? starsText(p.lessons[`${u.id}:${k}`]) : 'À faire'}</small></button>)}</div>}</li>;
      })}</ol>
      <h2>Les missions</h2><p className="sm">{c.ai ? 'Conversation libre : Lara et Gino réagissent à tout ce que tu dis.' : 'Mode scénario. Avec un compte, la conversation devient libre.'}</p>
      {ask && <div className="help boxed" role="alertdialog" aria-label="Partie en cours"><p>Une partie est en cours. En commencer une autre l'efface.</p><div className="row"><button className="dark" onClick={() => c.open({ v: 'chat' })}>Reprendre la partie</button><button className="dark" onClick={() => begin(ask)}>Effacer et commencer</button></div></div>}
      <div className="mis">{SCENES.map(s => <button key={s.id} onClick={() => play(s.id)}><Thumb place={s.place} /><span><strong lang="it">{s.title}</strong><small>{s.desc}</small><small className="star">{c.game?.scene === s.id ? 'Reprendre la partie' : p.scenes[s.id] ? starsText(p.scenes[s.id]) : 'À jouer'}</small></span></button>)}</div>
    </main></>;
};

const End = ({ c, g }: { c: Ctx; g: Game }) => {
  const s = SCENES.find(x => x.id === g.scene)!, st = stars(g);
  return <><Top title="Débrief" onBack={c.home} /><main className="wrap"><h2 className="huge">{g.win ? 'Missione compiuta!' : "Gino t'a mis dehors"}</h2>
    <div className="big"><Stage place={s.place} mood={g.pat} /></div><p className="stars">{starsText(st)} <small>{g.goals.length}/{s.goals.length} objectifs</small></p>
    {g.errs.length ? <><h2>À retenir</h2><div className="list">{g.errs.slice(-3).map((e, i) => <div key={i}><s>{e.said}</s><p><b lang="it">{e.it}</b></p><p className="sm">{e.fr}</p></div>)}</div><p className="sm">Ces phrases reviendront en révision dès demain.</p></> : <Bubble who="gino" mood={1} line={{ it: 'Che schifo di giornata.', fr: 'Aucune faute. Même pas le plaisir de gueuler.' }} />}
    <button className="go wide" onClick={c.home}>Accueil</button></main></>;
};

const Review = ({ c, grade: rate }: { c: Ctx; grade: (it: string, ok: boolean) => void }) => {
  const [list] = useState(() => due(c.p).slice(0, 15)), [i, setI] = useState(0), [show, setShow] = useState(false), x = list[i];
  const go = (ok: boolean) => { rate(x.it, ok); setShow(false); setI(i + 1); };
  if (!x) return <><Top title="Révision" onBack={c.home} /><main className="wrap"><h2 className="huge">Finito!</h2><Bubble who="lara" line={{ it: 'Bel lavoro!', fr: 'Les cartes ratées reviennent demain, les autres de plus en plus tard.' }} /><button className="go wide" onClick={c.home}>Accueil</button></main></>;
  return <><Top title={`Révision ${i + 1}/${list.length}`} onBack={c.home} /><main className="wrap"><p>Dis-le en italien, à voix haute :</p>
    <div className="card"><h2>{x.fr}</h2>{show && <><p className="sol" lang="it">{x.it}</p>{x.why && x.why !== x.fr && <p>{x.why}</p>}</>}</div>
    {show ? <div className="row"><button className="alt" onClick={() => c.voice([{ text: x.it, lang: 'it', who: 'lara' }], undefined, true)}>Écouter</button><button className="alt" onClick={() => go(false)}>Raté</button><button className="go" onClick={() => go(true)}>Je savais</button></div>
      : <button className="go wide" onClick={() => setShow(true)}>Voir la réponse</button>}</main></>;
};

const Book = ({ c }: { c: Ctx }) => <><Top title="Mur de la honte" onBack={c.home} /><main className="wrap">
  <h2>Tes chefs-d'œuvre</h2>{c.p.shame.length ? <div className="list">{c.p.shame.map(x => <div key={x.said + x.at}><s>{x.said}</s><p><b lang="it">{x.it}</b> <span className="sm">{x.fr}</span></p>{x.roast && <p>{typo(`Gino : ${x.roast}`)}</p>}</div>)}</div> : <p>Rien pour l'instant. Gino a déjà acheté le cadre.</p>}
  <h2>Tes reparties</h2>{c.p.retorts.length ? <div className="list">{UNITS.filter(u => c.p.retorts.includes(u.id)).map(u => <div key={u.id}><b lang="it">{u.retort.it}</b><p className="sm">{u.retort.fr}</p></div>)}</div> : <p>Termine un « Piège de Gino » pour en gagner une.</p>}
  <h2>Les insultes de Gino</h2>{c.p.insults.length ? <><p className="sm">À comprendre, pas à ressortir au vrai chauffeur de taxi.</p><div className="list">{c.p.insults.map(x => <div key={x.it}><b lang="it">{x.it}</b><p className="sm">{x.fr}</p></div>)}</div></> : <p>Aucune en stock. Joue une mission, ça va venir.</p>}
</main></>;

const Settings = ({ c, session, saved, restore }: { c: Ctx; session: Session | null; saved: string; restore: (p: Progress) => void }) => {
  const [mail, setMail] = useState(''), [state, setState] = useState('');
  const save = () => {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(c.p)], { type: 'application/json' }));
    a.href = u; a.download = 'che-dici.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  return <><Top title="Réglages" onBack={c.home} /><main className="wrap set">
    <h2>Niveau de troll</h2><div className="opts" role="radiogroup" aria-label="Niveau de troll">{TROLL.map((t, i) => <button key={t} role="radio" aria-checked={c.prefs.troll === i} className={c.prefs.troll === i ? 'picked' : ''} onClick={() => c.setPrefs({ ...c.prefs, troll: i as Troll })}>{t}<small>{['Il râle, sans te traiter de tout.', "Le Gino d'origine.", 'Tu l\'auras voulu.'][i]}</small></button>)}</div>
    <h2>Affichage et son</h2><label><input type="checkbox" checked={c.prefs.voice} onChange={e => c.setPrefs({ ...c.prefs, voice: e.target.checked })} /> Lara et Gino parlent à voix haute</label>
    {canListen && <label><input type="checkbox" checked={c.prefs.hands} onChange={e => c.setPrefs({ ...c.prefs, hands: e.target.checked })} /> Le micro s'ouvre tout seul quand c'est à toi</label>}
    {canListen && <MicTest />}
    <label><input type="checkbox" checked={c.prefs.fr} onChange={e => c.setPrefs({ ...c.prefs, fr: e.target.checked })} /> Traduction toujours visible pendant les missions</label>
    <h2>Compte</h2>{!configured ? <p>Cette version n'est pas reliée à un serveur. Ta progression reste sur cet appareil.</p>
      : session ? <><p>Connexion : {session.user.email}. {saved === 'ko' ? 'La progression ne se synchronise pas, on réessaiera.' : saved ? 'Progression synchronisée.' : 'Synchronisation…'}</p><button className="alt" onClick={() => signOut()}>Me déconnecter</button></>
        : <><p>Un lien par e-mail, sans mot de passe. Ta progression te suit d'un appareil à l'autre et les missions passent en conversation libre.</p>
          <form className="login" onSubmit={async e => { e.preventDefault(); setState('Envoi…'); try { await signIn(mail.trim()); setState('Lien envoyé. Ouvre-le sur cet appareil.'); } catch { setState("L'e-mail n'est pas parti. Vérifie l'adresse et réessaie dans quelques minutes."); } }}><input type="email" required value={mail} onChange={e => setMail(e.target.value)} placeholder="ton@email.fr" aria-label="Adresse e-mail" autoComplete="email" /><button className="go">Recevoir le lien</button></form>{state && <p role="status">{state}</p>}</>}
    <h2>Sauvegarde</h2><div className="row"><button className="alt" onClick={save}>Télécharger ma progression</button>
      <label className="file">Restaurer un fichier<input type="file" accept="application/json,.json" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { restore(parse(JSON.parse(await f.text()))); c.toast('Progression ajoutée.'); } catch { c.toast("Ce fichier n'est pas une sauvegarde Che dici?."); } }} /></label></div>
  </main></>;
};
