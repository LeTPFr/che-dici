import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canListen, listen, stopListening, type Say } from '../lib/speech';
import { LARA_OK, roast, type Roast } from '../lib/roast';
import { judge, pick, typo } from '../lib/text';
import type { Ctx } from './App';
import { Face } from './art';

export const Top = ({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) =>
  <header className="top"><button onClick={onBack} aria-label="Retour à l'accueil">Retour</button><strong>{title}</strong>{children}</header>;

export const Patience = ({ n }: { n: number }) =>
  <div className="pat" role="img" aria-label={`Patience de Gino : ${n} sur 5`}>Patience de Gino {[1, 2, 3, 4, 5].map(i => <i key={i} className={i > n ? 'off' : ''} />)}</div>;

export const Bubble = ({ who, line, mood }: { who: 'lara' | 'gino'; line: Roast; mood?: number }) =>
  <div className={`react ${who}`}><Face who={who} mood={mood} /><div className="b"><p lang="it">{line.it}</p><p>{typo(line.fr)}</p></div></div>;

const MIC: Record<string, string> = {
  'not-allowed': "Le micro est bloqué. Autorise-le dans les réglages du site, ou écris ta réponse.",
  'service-not-allowed': "La reconnaissance vocale est désactivée sur cet appareil. Écris ta réponse.",
  'language-not-supported': "Ce navigateur ne comprend pas l'italien parlé. Écris ta réponse.",
  network: 'La reconnaissance vocale a besoin de réseau. Écris ta réponse.',
};
type Target = { it: string; alt?: string[]; fr: string };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
// Micro refusé : on ne le rouvre plus tout seul jusqu'au prochain essai volontaire.
let refused = false;
const micError = (e: unknown) => {
  const code = (e as Error).message;
  if (code !== 'start') refused = true;
  return MIC[code] ?? 'Le micro a eu un raté. Réessaie ou écris ta réponse.';
};

/** Lara dit la phrase, le micro s'ouvre, on répète, elle (ou Gino) réagit. Trois essais, puis on avance. */
export const Repeat = ({ c, item, intro = [], onDone }: { c: Ctx; item: Target; intro?: Say[]; onDone: () => void }) => {
  const [on, setOn] = useState(false), [msg, setMsg] = useState(''), [react, setReact] = useState<{ who: 'lara' | 'gino'; line: Roast } | null>(null);
  const run = useRef(0), tries = useRef(0), ctx = useRef(c), done = useRef(onDone);
  ctx.current = c; done.current = onDone;
  const word = (rate?: number): Say[] & { rate?: number } => Object.assign([{ text: item.it, lang: 'it' as const, who: 'lara' as const }], { rate });

  const hear = async () => {
    const id = ++run.current, alive = () => run.current === id;
    setOn(true); setMsg('');
    try {
      const said = await listen(item);
      if (!alive()) return;
      setOn(false); refused = false;
      if (said === null) return;
      if (!said) return setMsg("Je n'ai rien entendu. Appuie sur Parler et réessaie.");
      if (judge(said, item) !== 'wrong') {
        const line = pick(LARA_OK); setReact({ who: 'lara', line });
        await Promise.all([ctx.current.voice([{ text: line.it, lang: 'it', who: 'lara' }]), wait(1100)]);
        if (alive()) done.current();
        return;
      }
      tries.current++;
      const line = roast(said, item, ctx.current.prefs.troll);
      setReact({ who: 'gino', line }); setMsg(`Entendu : « ${said} »`);
      await ctx.current.voice([{ text: line.it, lang: 'it', who: 'gino' }, { text: line.fr, lang: 'fr', who: 'gino' }]);
      if (!alive()) return;
      if (tries.current >= 3) return setMsg("On la refera plus tard, celle-là. Passe à la suite, ou retente si tu veux.");
      await prompt([], 0.6);
    } catch (e) { if (alive()) { setOn(false); setMsg(micError(e)); } }
  };
  const prompt = async (before: Say[], rate?: number, force = false) => {
    const id = ++run.current; stopListening(); setOn(false);
    const whole = (!before.length || await ctx.current.voice(before)) && run.current === id && await ctx.current.voice(word(), rate, force);
    if (!whole || run.current !== id) return;
    await wait(250);
    if (run.current === id && ctx.current.prefs.hands && !refused) await hear();
  };
  useEffect(() => { void prompt(intro); return () => { run.current++; stopListening(); }; }, []); // une fois par phrase (key)

  return <div className="repeat" aria-live="polite">
    <p className="turn">{on ? 'À toi, répète !' : 'Répète après Lara'}</p>
    <div className="row"><button className={`mic ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { if (on) { run.current++; stopListening(); setOn(false); } else { c.hush(); void hear(); } }}>{on ? "J'écoute…" : 'Parler'}</button>
      <button className="alt" onClick={() => prompt([], undefined, true)}>Écouter</button><button className="alt" onClick={() => prompt([], 0.6, true)}>Lentement</button></div>
    {msg && <p className="sm">{typo(msg)}</p>}
    {react && <Bubble who={react.who} mood={1} line={react.line} />}
  </div>;
};

/** Champ de réponse : micro si le navigateur sait écouter, clavier toujours. */
export const Answer = ({ c, ask, askKey = 0, target, onAnswer, onListening, disabled, placeholder = 'En italien', focus = true }: {
  /** Dit à voix haute à chaque changement de askKey ; le micro s'ouvre ensuite. */
  c: Ctx; ask?: Say[]; askKey?: number; target?: Target; onAnswer: (said: string) => void; onListening?: (on: boolean) => void; disabled?: boolean; placeholder?: string; focus?: boolean;
}) => {
  const [text, setText] = useState(''), [on, setOn] = useState(false), [msg, setMsg] = useState('');
  const live = useRef(true), input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    live.current = true;
    if (focus && !canListen) input.current?.focus();
    return () => { live.current = false; stopListening(); };
  }, [focus]);
  const latest = useRef({ c, ask, disabled, onAnswer }); latest.current = { c, ask, disabled, onAnswer };
  useEffect(() => {
    const { ask: lines } = latest.current;
    if (!lines?.length) return;
    let dead = false;
    void (async () => {
      onListening?.(true); // le chrono attend la fin de la question
      const whole = await latest.current.c.voice(lines);
      if (whole) await wait(250);
      if (dead) return;
      const { c: now, disabled: off } = latest.current;
      if (whole && canListen && now.prefs.hands && !refused && !off && !input.current?.value) await mic();
      else onListening?.(false);
    })();
    return () => { dead = true; stopListening(); };
  }, [askKey]);
  const mic = async () => {
    if (on) return stopListening();
    latest.current.c.hush(); setOn(true); setMsg(''); onListening?.(true);
    try {
      const said = await listen(target);
      if (!live.current || said === null) return;
      refused = false;
      if (said) latest.current.onAnswer(said); else setMsg("Je n'ai rien entendu. Réessaie, plus près du micro.");
    } catch (e) {
      if (live.current) setMsg(micError(e));
    } finally { if (live.current) { setOn(false); onListening?.(false); } }
  };
  return <div className="answer">
    {msg && <p className="sm" role="status">{msg}</p>}
    <form onSubmit={e => { e.preventDefault(); if (!text.trim() || disabled) return; onAnswer(text.trim()); setText(''); }}>
      {canListen && <button type="button" className={`mic ${on ? 'on' : ''}`} onClick={mic} disabled={disabled} aria-pressed={on}>{on ? "J'écoute…" : 'Parler'}</button>}
      <input ref={input} lang="it" value={text} onChange={e => { if (on) stopListening(); setText(e.target.value); }} maxLength={200} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder={placeholder} aria-label="Ta réponse en italien" />
      <button className="go" disabled={disabled || !text.trim()}>Dire</button>
    </form>
  </div>;
};
