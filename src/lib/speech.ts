import { judge, spell } from './text';

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  onsoundstart: (() => void) | null; onspeechstart: (() => void) | null;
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
/** J'ai fini de parler : rend ce qui a été compris, contrairement à stopListening qui jette tout. */
export const doneTalking = () => current?.stop();
/**
 * Écoute une phrase en italien ; null si on a coupé le micro. Si une cible est donnée, garde la meilleure des
 * hypothèses du moteur. onLive reçoit la transcription au fil de l'eau.
 * Erreurs : 'silence' (aucun son reçu), 'unclear' (du son, mais pas de mots), ou le code du navigateur.
 */
export const listen = (target?: { it: string; alt?: string[]; fr: string }, onLive?: (s: string) => void): Promise<string | null> => new Promise((ok, ko) => {
  if (!Ctor) return ko(new Error('unsupported'));
  hush(); stopListening();
  const r = new Ctor(); current = r;
  let said = '', sound = false;
  // Résultats provisoires gardés : sur un mot court, le navigateur s'arrête souvent sans résultat final.
  r.lang = 'it-IT'; r.interimResults = true; r.maxAlternatives = 5;
  r.onsoundstart = r.onspeechstart = () => { sound = true; };
  r.onresult = e => {
    const parts = Array.from(e.results);
    const alts = parts.length === 1 ? Array.from(parts[0], a => spell(a.transcript)) : [spell(parts.map(p => p[0]?.transcript ?? '').join(' '))];
    const best = (target && (alts.find(a => judge(a, target) === 'ok') ?? alts.find(a => judge(a, target) === 'close'))) || alts.find(Boolean);
    if (best) { said = best; if (current === r) onLive?.(best); }
  };
  r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') ko(new Error(e.error)); };
  r.onend = () => {
    if (current !== r) return ok(null);
    current = null;
    if (said) ok(said); else ko(new Error(sound ? 'unclear' : 'silence'));
  };
  try { r.start(); } catch { if (current === r) current = null; ko(new Error('start')); }
});

/** Mesure le micro pendant quelques secondes : niveau de 0 à 1 en direct, puis nom du micro et niveau maximal. */
export const measureMic = async (onLevel: (n: number) => void, ms = 4000): Promise<{ name: string; peak: number }> => {
  hush(); stopListening();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const audio = new AudioContext();
  try {
    await audio.resume();
    const meter = audio.createAnalyser(); meter.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(meter);
    const buf = new Float32Array(meter.fftSize), until = performance.now() + ms;
    let peak = 0;
    while (performance.now() < until) {
      await new Promise(r => setTimeout(r, 60));
      meter.getFloatTimeDomainData(buf);
      const n = Math.min(1, Math.sqrt(buf.reduce((a, x) => a + x * x, 0) / buf.length) * 8);
      peak = Math.max(peak, n); onLevel(n);
    }
    return { name: stream.getAudioTracks()[0]?.label || 'micro par défaut', peak };
  } finally { stream.getTracks().forEach(t => t.stop()); void audio.close(); onLevel(0); }
};
