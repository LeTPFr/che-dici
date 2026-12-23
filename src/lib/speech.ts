import voices from '../content/voices.json';
import { judge, spell } from './text';
import { voiceId } from './voiceId';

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
// Répliques enregistrées (tools/voix.py). La voix du navigateur ne sert qu'à ce que Claude improvise.
// À augmenter après un réenregistrement sous les mêmes noms, sinon les navigateurs gardent l'ancienne prise.
const TAKE = 1;
const recorded = new Set<string>(voices);
const player = typeof Audio === 'undefined' ? null : new Audio();
const play = (l: Say, rate: number) => new Promise<void>(done => {
  const url = `${import.meta.env.BASE_URL}voix/${voiceId(l)}.mp3?${TAKE}`;
  fetch(url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then(b => {
    if (!player) return done();
    const src = URL.createObjectURL(b), end = () => { URL.revokeObjectURL(src); done(); };
    player.onended = player.onerror = player.onpause = end;
    player.src = src; player.playbackRate = rate;
    return player.play().catch(end);
  }).catch(() => synthesize(l, rate).then(done));
});
const synthesize = (l: Say, rate: number) => new Promise<void>(done => {
  if (!synth) return done();
  const u = new SpeechSynthesisUtterance(l.text.replace(/[«»]/g, ''));
  u.lang = l.lang === 'it' ? 'it-IT' : 'fr-FR';
  u.voice = voiceFor(l.lang, l.who);
  u.pitch = l.who === 'gino' ? 0.8 : 1.05;
  u.rate = rate * 0.95;
  u.onend = u.onerror = () => done();
  // Chrome oublie parfois de signaler la fin : on n'attend pas indéfiniment.
  setTimeout(done, 2500 + (l.text.length * 110) / rate);
  synth.speak(u);
});

let turn = 0;
export const hush = () => { turn++; synth?.cancel(); player?.pause(); };
/** Rend true quand tout a été dit, false si on a été coupé. */
export const say = async (lines: Say[], rate = 1): Promise<boolean> => {
  hush();
  const id = turn;
  for (const l of lines) {
    if (!l.text) continue;
    await (recorded.has(voiceId(l)) ? play(l, rate) : synthesize(l, rate));
    if (id !== turn) return false;
  }
  return true;
};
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
