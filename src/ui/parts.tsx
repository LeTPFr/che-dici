import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canListen, doneTalking, listen, measureMic, stopListening, type Say } from '../lib/speech';
import { ginoSays, LARA_OK, roast, type Roast } from '../lib/roast';
import { judge, pick, typo } from '../lib/text';
import type { Ctx } from './App';
import { Face } from './art';

export const Top = ({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) =>
  <header className="top"><button onClick={onBack} aria-label="Retour à l'accueil">Retour</button><strong>{title}</strong>{children}</header>;

export const Patience = ({ n }: { n: number }) =>
  <div className="pat" role="img" aria-label={`Patience de Gino : ${n} sur 5`}>Patience de Gino {[1, 2, 3, 4, 5].map(i => <i key={i} className={i > n ? 'off' : ''} />)}</div>;

export const Bubble = ({ who, line, mood }: { who: 'lara' | 'gino'; line: Roast; mood?: number }) =>
  <div className={`react ${who}`}><Face who={who} mood={mood} /><div className="b"><p lang="it">{line.it}</p><p>{typo(line.fr)}</p></div></div>;

const TEST = ' Fais le test du micro dans Réglages si ça continue.';
const MIC: Record<string, string> = {
  silence: `Aucun son ne m'arrive : le navigateur écoute peut-être un autre micro.${TEST}`,
  unclear: `J'ai entendu du son, mais aucun mot. Parle un peu plus fort, dès que « J'écoute… » s'affiche.${TEST}`,
  'audio-capture': 'Aucun micro trouvé. Branche-en un ou écris ta réponse.',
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
  if (/not-allowed|language|audio-capture|network/.test(code)) refused = true;
  return MIC[code] ?? 'Le micro a eu un raté. Réessaie ou écris ta réponse.';
};

/** Lara dit la phrase, le micro s'ouvre, on répète, elle (ou Gino) réagit. Trois essais, puis on avance. */
export const Repeat = ({ c, item, intro = [], onDone }: { c: Ctx; item: Target; intro?: Say[]; onDone: () => void }) => {
  const [on, setOn] = useState(false), [msg, setMsg] = useState(''), [live, setLive] = useState(''), [react, setReact] = useState<{ who: 'lara' | 'gino'; line: Roast } | null>(null);
  const run = useRef(0), tries = useRef(0), ctx = useRef(c), done = useRef(onDone);
  ctx.current = c; done.current = onDone;
  const word = (rate?: number): Say[] & { rate?: number } => Object.assign([{ text: item.it, lang: 'it' as const, who: 'lara' as const }], { rate });

  const hear = async () => {
    const id = ++run.current, alive = () => run.current === id;
    setOn(true); setMsg(''); setLive('');
    try {
      const said = await listen(item, setLive);
      if (!alive()) return;
      setOn(false); refused = false;
      if (said === null) return;
      if (judge(said, item) !== 'wrong') {
        const line = pick(LARA_OK); setReact({ who: 'lara', line });
        await Promise.all([ctx.current.voice([{ text: line.it, lang: 'it', who: 'lara' }]), wait(1100)]);
        if (alive()) done.current();
        return;
      }
      tries.current++;
      const line = roast(said, item, ctx.current.prefs.troll);
      setReact({ who: 'gino', line }); setMsg(`Entendu : « ${said} »`);
      await ctx.current.voice(ginoSays(line));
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
    <p className="turn">{on ? live ? typo(`« ${live} »`) : 'À toi, répète !' : 'Répète après Lara'}</p>
    <div className="row"><button className={`mic ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { if (on) doneTalking(); else { c.hush(); void hear(); } }}>{on ? "J'écoute…" : 'Parler'}</button>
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
  const [text, setText] = useState(''), [on, setOn] = useState(false), [msg, setMsg] = useState(''), [heard, setHeard] = useState('');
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
    if (on) return doneTalking();
    latest.current.c.hush(); setOn(true); setMsg(''); setHeard(''); onListening?.(true);
    try {
      const said = await listen(target, setHeard);
      if (!live.current || said === null) return;
      refused = false;
      latest.current.onAnswer(said);
    } catch (e) {
      if (live.current) setMsg(micError(e));
    } finally { if (live.current) { setOn(false); onListening?.(false); } }
  };
  return <div className="answer">
    {(msg || (on && heard)) && <p className="sm" role="status">{typo(on && heard ? `« ${heard} »` : msg)}</p>}
    <form onSubmit={e => { e.preventDefault(); if (!text.trim() || disabled) return; onAnswer(text.trim()); setText(''); }}>
      {canListen && <button type="button" className={`mic ${on ? 'on' : ''}`} onClick={mic} disabled={disabled} aria-pressed={on}>{on ? "J'écoute…" : 'Parler'}</button>}
      <input ref={input} lang="it" value={text} onChange={e => { if (on) stopListening(); setText(e.target.value); }} maxLength={200} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder={placeholder} aria-label="Ta réponse en italien" />
      <button className="go" disabled={disabled || !text.trim()}>Dire</button>
    </form>
  </div>;
};

/** Diagnostic en deux temps : le son arrive-t-il, puis le navigateur transcrit-il l'italien ? */
export const MicTest = () => {
  const [step, setStep] = useState<'' | 'level' | 'words'>(''), [level, setLevel] = useState(0), [out, setOut] = useState<string[]>([]);
  useEffect(() => stopListening, []);
  const test = async () => {
    const lines: string[] = [], add = (s: string) => { lines.push(s); setOut([...lines]); };
    setOut([]); setStep('level');
    try {
      const { name, peak } = await measureMic(setLevel);
      if (peak < 0.03) { add(`Micro utilisé : ${name}. Il ne capte aucun son.`); add("Choisis un autre micro : icône à gauche de l'adresse du site, ou réglages Son de l'ordinateur. Vérifie aussi qu'il n'est pas coupé."); return; }
      add(`Micro utilisé : ${name}. Le son arrive${peak < 0.12 ? ', mais très faible : rapproche-toi ou monte son volume' : ' bien'}.`);
    } catch (e) {
      add((e as Error).name === 'NotAllowedError' ? "L'accès au micro est refusé. Autorise-le pour ce site, et pour ton navigateur dans les réglages de confidentialité de l'ordinateur." : 'Impossible d\'ouvrir le micro. Une autre application l\'utilise peut-être.');
      return;
    } finally { setStep(''); }
    setStep('words');
    try {
      const said = await listen();
      if (said) { refused = false; add(`Le navigateur a compris : « ${said} ». Tout marche.`); }
    } catch (e) {
      const code = (e as Error).message;
      add(/silence|unclear|network|service/.test(code) ? `Le micro marche, mais la reconnaissance vocale de ce navigateur ne rend rien (${code}). Essaie dans Google Chrome.` : micError(e));
    } finally { setStep(''); }
  };
  return <div className="mictest"><button className="mic" onClick={test} disabled={!!step}>{step === 'level' ? 'Parle, je mesure…' : step === 'words' ? 'Dis « buonasera »…' : 'Tester le micro'}</button>
    {step === 'level' && <div className="bar"><i style={{ width: `${level * 100}%`, transition: 'none' }} /></div>}
    <div aria-live="polite">{out.map(x => <p key={x}>{typo(x)}</p>)}</div></div>;
};

/** Dit une réplique une fois, à l'affichage. */
export const Speak = ({ c, lines }: { c: Ctx; lines: Say[] }) => { useEffect(() => { void c.voice(lines); }, []); return null; };
