"""Enregistre les répliques fixes de Lara et Gino avec Kokoro (voix neuronale libre, Apache 2.0).

    pip install kokoro-onnx soundfile        # et ffmpeg
    # kokoro-v1.0.onnx et voices-v1.0.bin : github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
    python tools/voix.py DOSSIER_DU_MODELE

Seules les répliques nouvelles ou modifiées sont générées ; les fichiers devenus inutiles sont supprimés.
"""
import json, re, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/voix'
VOICE = {'lara': ('if_sara', 1.0), 'gino': ('im_nicola', 1.22)}
# Gino : ralenti de 9 %, donc plus grave, après avoir été généré plus vite. Un peu de coffre en plus.
FILTER = {'lara': 'loudnorm=I=-17:TP=-2', 'gino': 'asetrate=24000*0.91,aresample=24000,bass=g=4:f=140,acompressor=threshold=-20dB:ratio=3,loudnorm=I=-16:TP=-2'}
LANG = {'it': 'it', 'fr': 'fr-fr'}


def phonemes(k, line):
    """Dans une réplique française, « … » cite de l'italien : on le prononce à l'italienne."""
    if line['lang'] == 'it':
        return k.tokenizer.phonemize(line['text'], 'it')
    out = []
    for part in re.split(r'(«[^»]*»)', line['text']):
        quote = part.startswith('«')
        text = part.strip('« »') if quote else part
        if re.search(r'\w', text):
            french = not quote or re.search(r"\bj'", text)
            out.append(k.tokenizer.phonemize(text, 'fr-fr' if french else 'it').strip())
        elif text.strip() and out:
            out[-1] += text.strip()
    return ' '.join(out)


def synth(k, line):
    voice, speed = VOICE[line['who']]
    if line['lang'] == 'fr':  # une part de voix française, sinon l'accent rend certaines phrases incompréhensibles
        french, own = k.get_voice_style('ff_siwis'), k.get_voice_style(voice)
        voice = (0.55 * own + 0.45 * french).astype(np.float32)
        if line['who'] == 'gino':  # le timbre seulement (première moitié) : il garde son intonation grave
            half = own.shape[-1] // 2
            voice[..., half:] = own[..., half:]
            speed = 1.1
    elif line['who'] == 'lara' and len(line['text']) <= 10:  # mots courts : plus nets avec un peu d'élan
        line, speed = {**line, 'text': line['text'].rstrip('.!') + ('' if line['text'].endswith('?') else '!')}, 0.92
    y, sr = k.create(phonemes(k, line), voice=voice, speed=speed, is_phonemes=True)
    return np.concatenate([y, np.zeros(int(sr * 0.08), y.dtype)]), sr


def save(line, y, sr):
    wav = OUT / f"{line['id']}.wav"
    sf.write(wav, y, sr)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', FILTER[line['who']], '-ar', '24000', '-ac', '1', '-b:a', '48k', wav.with_suffix('.mp3')], check=True)
    wav.unlink()


def lines():
    return json.loads(subprocess.check_output(['node', '--experimental-strip-types', 'tools/repliques.ts'], cwd=ROOT, stderr=subprocess.DEVNULL))


def manifest(all_lines):
    ids = sorted(l['id'] for l in all_lines)
    for f in OUT.glob('*.mp3'):
        if f.stem not in ids:
            f.unlink()
    (ROOT / 'src/content/voices.json').write_text(json.dumps([i for i in ids if (OUT / f'{i}.mp3').exists()], indent=0) + '\n')


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    every = lines()
    todo = [l for l in every if not (OUT / f"{l['id']}.mp3").exists()]
    k = Kokoro(str(folder / 'kokoro-v1.0.onnx'), str(folder / 'voices-v1.0.bin'))
    for n, line in enumerate(todo, 1):
        save(line, *synth(k, line))
        print(f'{n}/{len(todo)}', line['text'])
    manifest(every)
