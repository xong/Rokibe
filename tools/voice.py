"""Vertont alle Sätze aus src/voice/lines.ts mit Supertonic 3 und prüft jede Aufnahme per Spracherkennung.

Aufruf:  node tools/voice-lines.mjs zeilen.json
         python3 tools/voice.py zeilen.json MODELLORDNER ERKENNERORDNER ZWISCHENSPEICHER
Benötigt sherpa-onnx, numpy, soundfile und ffmpeg. Beide Modelle liegen bei den Releases von k2-fsa/sherpa-onnx:
  tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11, asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8
Schon vertonte Sätze liegen im Zwischenspeicher und werden nicht neu erzeugt.
"""
import difflib, hashlib, json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
import sherpa_onnx as so

lines_file, tts_dir, asr_dir, cache = sys.argv[1:5]
VOICE = 1            # helle, junge Stimme
RATE = 24000
GOOD = 0.9           # ab dieser Übereinstimmung gilt ein Satz als verstanden
TRIES = [(0.78, 10), (0.75, 14), (0.82, 12), (0.72, 16), (0.86, 20)]  # Tempo (1 = Erwachsene) und Rechenschritte
NUMBERS = {'null': '0', 'eins': '1', 'zwei': '2', 'drei': '3', 'vier': '4', 'fünf': '5', 'sechs': '6', 'sieben': '7', 'acht': '8', 'neun': '9', 'zehn': '10'}


def start():
    global tts, asr
    d = lambda n: os.path.join(tts_dir, n)
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=d('duration_predictor.int8.onnx'), text_encoder=d('text_encoder.int8.onnx'), vector_estimator=d('vector_estimator.int8.onnx'),
        vocoder=d('vocoder.int8.onnx'), tts_json=d('tts.json'), unicode_indexer=d('unicode_indexer.bin'), voice_style=d('voice.bin')))))
    a = lambda n: os.path.join(asr_dir, n)
    asr = so.OfflineRecognizer.from_transducer(encoder=a('encoder.int8.onnx'), decoder=a('decoder.int8.onnx'), joiner=a('joiner.int8.onnx'), tokens=a('tokens.txt'), model_type='nemo_transducer', num_threads=1)


def plain(s):
    words = re.findall(r'\w+', s.lower())
    return ''.join(NUMBERS.get(w, w) for w in words).replace('ß', 'ss')


def speak(text, lang, speed, steps):
    g = so.GenerationConfig()
    g.sid, g.speed, g.num_steps, g.extra = VOICE, speed, steps, {'lang': lang}
    out = tts.generate(text, g)
    return np.array(out.samples, dtype=np.float32), out.sample_rate


def intro(cached=[]):
    if not cached:
        cached.append(speak('Und auf Deutsch sage ich jetzt:', 'de', 0.85, 12)[0])
    return cached[0]


def hear(x, rate):
    s = asr.create_stream()
    s.accept_waveform(rate, np.concatenate([np.zeros(rate // 4, np.float32), x, np.zeros(rate // 4, np.float32)]))
    asr.decode_stream(s)
    return s.result.text


def polish(x, rate):
    """Stille abschneiden, Lautstärke angleichen, Ränder weich ausblenden."""
    n = rate // 100
    level = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same'))
    loud = np.flatnonzero(level > max(0.006, level.max() * 0.02))
    x = x[max(0, loud[0] - rate // 25): loud[-1] + rate // 8].copy()
    voiced = level[level > level.max() * 0.1]
    x *= 0.13 / np.sqrt((voiced ** 2).mean())
    x = np.tanh(x * 1.1) / 1.1 if np.abs(x).max() > 0.9 else x
    f = rate // 100
    x[:f] *= np.linspace(0, 1, f)
    x[-f * 3:] *= np.linspace(1, 0, f * 3)
    return x


def make(line):
    text, lang, calm = line['text'], line['lang'], line.get('calm')
    key = f'{lang}|{text}'
    path = os.path.join(cache, hashlib.sha1(f'{key}|{calm}'.encode()).hexdigest()[:16])
    if os.path.exists(path + '.json'):
        return json.load(open(path + '.json')) | {'file': path + '.mp3'}
    best = None
    for speed, steps in TRIES:
        # Ein abschließender Punkt hält einzelne Wörter ruhig.
        x, rate = speak(text if re.search(r'[.!?]$', text) else text.rstrip(',:') + '.', lang, speed * (0.86 if calm else 1), steps)
        heard = hear(x, rate)
        score = difflib.SequenceMatcher(None, plain(text), plain(heard)).ratio()
        if score < GOOD and lang == 'de':
            # Einzelne Wörter hält die Erkennung gern für Englisch. Mit deutschem Vorsatz prüft sie fairer.
            again = hear(np.concatenate([intro(), x]), rate)
            again = re.sub(r'^.*?jetzt\W*', '', again, flags=re.I | re.S)
            second = difflib.SequenceMatcher(None, plain(text), plain(again)).ratio()
            if second > score:
                score, heard = second, again
        if best is None or score > best[0]:
            best = (score, x, rate, heard)
        if score >= GOOD:
            break
    score, x, rate, heard = best
    x = polish(x, rate)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-ar', str(RATE), '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', path + '.mp3'], input=x.tobytes(), check=True)
    info = {'key': key, 'ms': round(len(x) / rate * 1000), 'score': round(score, 2), 'heard': heard, 'file': path + '.mp3'}
    json.dump(info, open(path + '.json', 'w'), ensure_ascii=False)
    return info


if __name__ == '__main__':
    os.makedirs(cache, exist_ok=True)
    todo = json.load(open(lines_file))
    with Pool(int(os.environ.get('JOBS', os.cpu_count())), start) as pool:
        clips = []
        for i, c in enumerate(pool.imap(make, todo, chunksize=4)):
            clips.append(c)
            if i % 100 == 0:
                print(i, 'von', len(todo), flush=True)
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    index, at = {}, 0
    os.makedirs(f'{here}/public/voice', exist_ok=True)
    with open(f'{here}/public/voice/kibi.mp3', 'wb') as out:
        for c in clips:
            data = open(c['file'], 'rb').read()
            out.write(data)
            index[c['key']] = [at, len(data), c['ms']]
            at += len(data)
    json.dump(index, open(f'{here}/src/voice/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    weak = sorted((c for c in clips if c['score'] < 0.8), key=lambda c: c['score'])
    print(f"{len(clips)} Sätze, {sum(c['ms'] for c in clips) / 60000:.1f} Minuten, {at / 1e6:.1f} MB, {len(weak)} schlecht verstanden")
    for c in weak:
        print(c['score'], c['key'], '=>', c['heard'])
