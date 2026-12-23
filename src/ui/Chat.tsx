import { useEffect, useRef, useState } from 'react';
import { SCENES, type Goal, type Line, type Scene } from '../../supabase/functions/_shared/scenes';
import { UNITS } from '../content/units';
import { askGino, GinoError, type TurnReply } from '../lib/cloud';
import { roast } from '../lib/roast';
import type { Insult } from '../lib/progress';
import { judge, norm, typo } from '../lib/text';
import type { Ctx } from './App';
import { Stage } from './art';
import { Answer, Patience, Top } from './parts';

export interface Entry { who: 'me' | 'lara' | 'gino'; text: string; lang: 'it' | 'fr'; fr: string; ok?: boolean; fix?: { it: string; why: string }; open?: boolean }
export interface Game {
  scene: string; pat: number; goals: string[]; jokers: number; mute: boolean; log: Entry[]; used: string[];
  errs: { it: string; fr: string; why: string; said: string }[]; insults: Insult[]; end: boolean; win: boolean;
}
export const newGame = (s: Scene): Game => ({ scene: s.id, pat: 5, goals: [], jokers: 3, mute: false, log: s.open.map(l => ({ ...l })), used: [], errs: [], insults: [], end: false, win: false });
export const stars = (g: Game) => (!g.win ? 0 : g.errs.length <= 1 ? 3 : g.errs.length <= 4 ? 2 : 1);

/** Mode scénario : sans Claude, les objectifs se reconnaissent à leurs mots-clés. */
export const scripted = (s: Scene, g: Game, said: string, troll: 0 | 1 | 2): TurnReply => {
  const n = norm(said), left = s.goals.filter(x => !g.goals.includes(x.id));
  const cue = (x: Goal): Line => { const i = s.goals.indexOf(x); return i ? s.goals[i - 1].next : s.open.at(-1)!; };
  const hit: Goal[] = [];
  for (const x of left) { if (x.key.test(n)) hit.push(x); else if (hit.length) break; }
  if (!hit.length) {
    const x = left[0], r = roast(said, x, troll);
    const lines: Line[] = g.mute ? [] : [{ who: 'gino', text: r.fr, lang: 'fr', fr: '' }];
    return { lines: [...lines, { who: 'lara', text: 'Riproviamo!', lang: 'it', fr: `On réessaie ! Objectif : ${x.label.toLowerCase()}.` }], verdict: 'faux', fix: { it: x.it, fr: x.fr, why: x.fr }, goals: [], insult: g.mute ? null : { it: r.it, fr: r.fr } };
  }
  const rest = left.filter(x => !hit.includes(x)), last = hit.at(-1)!;
  return { lines: [rest.length ? cue(rest[0]) : last.next], verdict: 'ok', fix: null, goals: hit.map(x => x.id), insult: null };
};

const WHY: Record<string, string> = {
  not_allowed: "Ton e-mail n'est pas dans la liste autorisée à utiliser Claude : on passe en mode scénario.",
  not_configured: 'La clé Claude manque sur le serveur : on passe en mode scénario.',
  daily_limit: 'Limite du jour atteinte : on continue en mode scénario.',
};

export const Chat = ({ c }: { c: Ctx }) => {
  const g = c.game!, s = SCENES.find(x => x.id === g.scene)!;
  const [busy, setBusy] = useState(false), [panel, setPanel] = useState<'' | 'lara' | 'retort'>(''), [tip, setTip] = useState('');
  const log = useRef<HTMLDivElement>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [g.log.length, busy, tip]);
  const retorts = UNITS.filter(u => c.p.retorts.includes(u.id)).map(u => u.retort);

  // Ce qui vient d'être dit : lu à voix haute, puis le micro s'ouvre.
  const fresh = g.log.slice(g.log.findLastIndex(l => l.who === 'me') + 1);
  const speak = (ls: Line[]) => c.voice(ls.map(l => ({ text: l.text, lang: l.lang, who: l.who })));
  const send = async (said: string) => {
    c.hush(); setPanel(''); setTip('');
    const me: Entry = { who: 'me', text: said, lang: 'it', fr: '' };
    const comeback = retorts.find(r => !g.used.includes(r.it) && judge(said, r) !== 'wrong');
    if (comeback) {
      const ls: Line[] = [{ who: 'gino', text: 'Ma... come ti permetti?!', lang: 'it', fr: 'Mais... comment oses-tu ?!' }, { who: 'lara', text: 'Ahahah! Uno a zero!', lang: 'it', fr: `Un à zéro ! Il boude, profites-en. Où en était-on ? ${s.goals.find(x => !g.goals.includes(x.id))?.label ?? ''}.` }];
      c.setGame({ ...g, used: [...g.used, comeback.it], mute: true, pat: 5, log: [...g.log, { ...me, ok: true }, ...ls] });
      return;
    }
    const asked: Game = { ...g, log: [...g.log, me] };
    c.setGame(asked); setBusy(true);
    let r: TurnReply | null = null;
    if (c.ai) try {
      r = await askGino<TurnReply>({
        kind: 'turn', scene: s.id, troll: c.prefs.troll, level: c.level, goals: g.goals, patience: g.pat, mute: g.mute,
        shame: c.p.shame.slice(0, 5).map(x => x.said.slice(0, 120)), log: asked.log.slice(-16).map(l => ({ who: l.who, text: l.text.slice(0, 400) })),
      }, 35000);
      if (!r?.lines?.length) r = null;
    } catch (e) { c.toast((e instanceof GinoError && WHY[e.code]) || "Claude n'a pas répondu : ce tour se joue en mode scénario."); }
    r ??= scripted(s, g, said, c.prefs.troll);

    let ls = r.lines.slice(0, 3);
    if (g.mute) { const only = ls.filter(l => l.who === 'lara'); if (only.length) ls = only; }
    const wrong = r.verdict === 'faux';
    const goals = wrong ? g.goals : [...new Set([...g.goals, ...r.goals.filter(id => s.goals.some(x => x.id === id))])];
    let pat = wrong ? g.pat - 1 : r.verdict === 'ok' ? Math.min(5, g.pat + 1) : g.pat;
    const win = goals.length === s.goals.length;
    if (pat <= 0 && !win) { pat = 0; ls = [...ls, { who: 'gino', text: 'Basta! Fuori dai coglioni!', lang: 'it', fr: 'Ça suffit ! Casse-toi, tu me gonfles !' }]; }
    const fix = r.fix && r.verdict !== 'ok' ? r.fix : null;
    if (fix) c.miss(said, fix, ls.find(l => l.who === 'gino')?.text ?? '', false);
    c.setGame({
      ...asked, goals, pat, mute: false, win, end: win || pat <= 0,
      errs: fix ? [...g.errs, { ...fix, said }] : g.errs, insults: r.insult ? [...g.insults, r.insult] : g.insults,
      log: [...g.log, { ...me, ok: r.verdict === 'ok', fix: fix ? { it: fix.it, why: fix.why } : undefined }, ...ls],
    });
    if (alive.current) { setBusy(false); if (win || pat <= 0) speak(ls); }
  };
  // Page rechargée pendant une réponse : la dernière réplique est à rejouer.
  const stuck = !busy && !g.end && g.log.at(-1)?.who === 'me';
  const joker = (kind: 'hint' | 'mute') => {
    const x = s.goals.find(y => !g.goals.includes(y.id))!;
    c.setGame({ ...g, jokers: g.jokers - 1, mute: kind === 'mute' || g.mute });
    setPanel('');
    if (kind === 'hint') { setTip(`${x.it} (${x.fr})`); c.voice([{ text: x.it, lang: 'it', who: 'lara' }]); }
    else setTip('Lara fixe Gino. Il se tait au prochain tour.');
  };

  return <div className="chat"><Top title={s.title} onBack={c.home}>
    <button aria-pressed={c.prefs.fr} onClick={() => c.setPrefs({ ...c.prefs, fr: !c.prefs.fr })}>Traduction</button></Top>
    <div className="stage"><Stage place={s.place} mood={g.pat} /></div><Patience n={g.pat} />
    <div className="goals">{s.goals.map(x => <span key={x.id} className={g.goals.includes(x.id) ? 'on' : ''}>{x.label}</span>)}</div>
    <div className="log" ref={log} aria-live="polite">{g.log.map((l, i) => l.who === 'me'
      ? <div key={i} className="me"><div className="b"><p lang="it">{l.text}</p></div>{l.fix ? <p className="fix"><b lang="it">Plutôt : {l.fix.it}</b><br />{l.fix.why}</p> : l.ok ? <p className="fix good"><b>Bien dit</b></p> : null}</div>
      : <div key={i} className={l.who}><p className="who">{l.who === 'lara' ? 'Lara' : 'Gino'}</p><div className="b"><p lang={l.lang}>{l.lang === 'fr' ? typo(l.text) : l.text}</p>{l.fr && (c.prefs.fr || l.open) && <p className="sm">{l.fr}</p>}</div>
        <div><button className="quiet" onClick={() => c.voice([{ text: l.text, lang: l.lang, who: l.who as 'lara' | 'gino' }], undefined, true)}>Écouter</button>
          {l.fr && !c.prefs.fr && !l.open && <button className="quiet" onClick={() => c.setGame({ ...g, log: g.log.map((y, k) => k === i ? { ...y, open: true } : y) })}>Traduire</button>}</div></div>)}
      {busy && <div><p className="sm">Gino cherche une saloperie à dire…</p></div>}
      {stuck && <div><button className="go" onClick={() => c.setGame({ ...g, log: g.log.slice(0, -1) })}>Reprendre ma réplique</button></div>}
      {g.end && <div><button className="go" onClick={c.finishScene}>Voir le débrief</button></div>}</div>
    {tip && <div className="help" role="status"><b>Lara :</b> {tip}</div>}
    {panel === 'lara' && <div className="help"><p><b>{g.jokers} joker{g.jokers > 1 ? 's' : ''} Lara</b></p><div className="row"><button className="dark" disabled={!g.jokers} onClick={() => joker('hint')}>Souffle-moi</button><button className="dark" disabled={!g.jokers || g.mute} onClick={() => joker('mute')}>Fais taire Gino</button></div></div>}
    {panel === 'retort' && <div className="help"><b>Dis en italien :</b>{retorts.length ? <ul>{retorts.filter(r => !g.used.includes(r.it)).map(r => <li key={r.it}>{r.fr}</li>)}</ul> : <p>Tu n'as pas encore de repartie. Termine un « Piège de Gino » pour en gagner une.</p>}</div>}
    {!g.end && <div className="foot"><div className="row"><button className="alt" aria-expanded={panel === 'lara'} onClick={() => setPanel(panel === 'lara' ? '' : 'lara')}>Joker Lara ({g.jokers})</button><button className="alt" aria-expanded={panel === 'retort'} onClick={() => setPanel(panel === 'retort' ? '' : 'retort')}>Répliquer</button></div>
      <Answer c={c} ask={busy ? undefined : fresh.map(l => ({ text: l.text, lang: l.lang, who: l.who as 'lara' | 'gino' }))} askKey={busy ? -1 : g.log.length} onAnswer={send} disabled={busy || stuck} placeholder="Réponds en italien" focus={false} /></div>}
  </div>;
};
