import { judge } from './text';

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
export const say = (lines: Say[], rate = 0.92) => {
  if (!synth) return;
  synth.cancel();
  for (const l of lines) {
    if (!l.text) continue;
    const u = new SpeechSynthesisUtterance(l.text.replace(/[«»]/g, ''));
    u.lang = l.lang === 'it' ? 'it-IT' : 'fr-FR';
    u.voice = voiceFor(l.lang, l.who);
    u.pitch = l.who === 'gino' ? 0.6 : 1.15;
    u.rate = l.who === 'gino' ? rate * 1.12 : rate;
    synth.speak(u);
  }
};
export const hush = () => synth?.cancel();
synth?.getVoices(); // Chrome charge la liste des voix à la première demande.

let current: Rec | null = null;
export const stopListening = () => { current?.abort(); current = null; };
/** Écoute une phrase en italien. Si une cible est donnée, garde la meilleure des hypothèses du moteur. */
export const listen = (target?: { it: string; alt?: string[]; fr: string }): Promise<string> => new Promise((ok, ko) => {
  if (!Ctor) return ko(new Error('unsupported'));
  hush(); stopListening();
  const r = new Ctor(); current = r;
  let said = '';
  r.lang = 'it-IT'; r.interimResults = false; r.maxAlternatives = 5;
  r.onresult = e => {
    const alts = Array.from(e.results[0] ?? [], a => a.transcript.trim());
    said = (target && (alts.find(a => judge(a, target) === 'ok') ?? alts.find(a => judge(a, target) === 'close'))) || alts[0] || '';
  };
  r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') ko(new Error(e.error)); };
  r.onend = () => { if (current === r) current = null; ok(said); };
  r.start();
});
