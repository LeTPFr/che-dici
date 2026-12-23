import { judge, spell } from './text';

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};
const w = globalThis as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
const synth = globalThis.speechSynthesis as SpeechSynthesis | undefined;

export const canListen = !!Ctor;
export const canSpeak = !!synth;

export interface Say { text: string; lang: 'it' | 'fr'; who: 'lara' | 'gino' }
const voiceFor = (lang: string, who: Say['who']) => {
  const vs = synth!.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang));
  const named = vs.find(v => (who === 'gino' ? /luca|diego|cosimo|thomas|paul|henri|male\b/i : /alice|elsa|federica|isabella|amelie|audrey|denise|female/i).test(v.name));
  return named ?? (who === 'gino' ? vs.at(-1) : vs[0]) ?? null;
};
let turn = 0;
/** Rend true quand tout a été dit, false si on a été coupé. */
export const say = (lines: Say[], rate = 0.92): Promise<boolean> => new Promise(done => {
  const todo = lines.filter(l => l.text), id = ++turn;
  if (!synth || !todo.length) return done(true);
  synth.cancel();
  const end = () => done(id === turn);
  // Chrome oublie parfois de signaler la fin : on n'attend pas indéfiniment.
  setTimeout(end, 2500 + (todo.reduce((n, l) => n + l.text.length, 0) * 110) / rate);
  todo.forEach((l, i) => {
    const u = new SpeechSynthesisUtterance(l.text.replace(/[«»]/g, ''));
    u.lang = l.lang === 'it' ? 'it-IT' : 'fr-FR';
    u.voice = voiceFor(l.lang, l.who);
    u.pitch = l.who === 'gino' ? 0.6 : 1.15;
    u.rate = l.who === 'gino' ? rate * 1.12 : rate;
    if (i === todo.length - 1) { u.onend = end; u.onerror = end; }
    synth.speak(u);
  });
});
export const hush = () => { turn++; synth?.cancel(); };
synth?.getVoices(); // Chrome charge la liste des voix à la première demande.

let current: Rec | null = null;
export const stopListening = () => { const r = current; current = null; r?.abort(); };
/** Écoute une phrase en italien ; null si on a coupé le micro. Si une cible est donnée, garde la meilleure des hypothèses du moteur. */
export const listen = (target?: { it: string; alt?: string[]; fr: string }): Promise<string | null> => new Promise((ok, ko) => {
  if (!Ctor) return ko(new Error('unsupported'));
  hush(); stopListening();
  const r = new Ctor(); current = r;
  let said = '';
  r.lang = 'it-IT'; r.interimResults = false; r.maxAlternatives = 5;
  r.onresult = e => {
    const alts = Array.from(e.results[0] ?? [], a => spell(a.transcript));
    said = (target && (alts.find(a => judge(a, target) === 'ok') ?? alts.find(a => judge(a, target) === 'close'))) || alts[0] || '';
  };
  r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') ko(new Error(e.error)); };
  r.onend = () => { const mine = current === r; if (mine) current = null; ok(mine || said ? said : null); };
  try { r.start(); } catch { ko(new Error('start')); }
});
