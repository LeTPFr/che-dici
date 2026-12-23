import { useEffect, useRef, useState, type ReactNode } from 'react';
import { canListen, listen, stopListening } from '../lib/speech';
import type { Roast } from '../lib/roast';
import { typo } from '../lib/text';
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

/** Champ de réponse : micro si le navigateur sait écouter, clavier toujours. */
export const Answer = ({ target, onAnswer, onListening, disabled, placeholder = 'En italien', focus = true }: {
  target?: Target; onAnswer: (said: string) => void; onListening?: (on: boolean) => void; disabled?: boolean; placeholder?: string; focus?: boolean;
}) => {
  const [text, setText] = useState(''), [on, setOn] = useState(false), [msg, setMsg] = useState('');
  const live = useRef(true), input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    live.current = true;
    if (focus && !canListen) input.current?.focus();
    return () => { live.current = false; stopListening(); };
  }, [focus]);
  const mic = async () => {
    if (on) return stopListening();
    setOn(true); setMsg(''); onListening?.(true);
    try {
      const said = await listen(target);
      if (!live.current) return;
      if (said) onAnswer(said); else setMsg("Je n'ai rien entendu. Réessaie, plus près du micro.");
    } catch (e) {
      if (live.current) setMsg(MIC[(e as Error).message] ?? 'Le micro a eu un raté. Réessaie ou écris ta réponse.');
    } finally { if (live.current) { setOn(false); onListening?.(false); } }
  };
  return <div className="answer">
    {msg && <p className="sm" role="status">{msg}</p>}
    <form onSubmit={e => { e.preventDefault(); if (!text.trim() || disabled) return; onAnswer(text.trim()); setText(''); }}>
      {canListen && <button type="button" className={`mic ${on ? 'on' : ''}`} onClick={mic} disabled={disabled} aria-pressed={on}>{on ? "J'écoute…" : 'Parler'}</button>}
      <input ref={input} lang="it" value={text} onChange={e => setText(e.target.value)} maxLength={200} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder={placeholder} aria-label="Ta réponse en italien" />
      <button className="go" disabled={disabled || !text.trim()}>Dire</button>
    </form>
  </div>;
};
