"""Make the tiny Signal grain bank. Usage: python prepare-samples.py <Floral-folder>.

Requires numpy for offline conversion only; the website has no Python dependency.
The source folder was supplied by Himu as royalty-free Floral material mixed
with his own sounds. Do not infer authorship from a filename.
"""
import argparse
import json
import struct
import wave
from pathlib import Path
import numpy as np


def read_wav(path):
    raw = path.read_bytes()
    if raw[:4] != b'RIFF' or raw[8:12] != b'WAVE':
        raise ValueError(f'Not a RIFF WAV: {path.name}')
    pos, fmt, audio = 12, None, None
    while pos + 8 <= len(raw):
        name, size = struct.unpack_from('<4sI', raw, pos)
        chunk = raw[pos + 8:pos + 8 + size]
        if name == b'fmt ': fmt = chunk
        if name == b'data': audio = chunk
        pos += 8 + size + size % 2
    if fmt is None or audio is None: raise ValueError('Missing WAV chunks')
    codec, channels, rate, _, _, bits = struct.unpack_from('<HHIIHH', fmt)
    if codec == 65534: codec = struct.unpack_from('<H', fmt, 24)[0]
    if codec == 3 and bits == 32:
        data = np.frombuffer(audio, dtype='<f4').astype(np.float64)
    elif codec == 1 and bits in (16, 32):
        data = np.frombuffer(audio, dtype=f'<i{bits // 8}').astype(np.float64) / 2 ** (bits - 1)
    elif codec == 1 and bits == 24:
        packed = np.frombuffer(audio, dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        data = packed[:, 0] | packed[:, 1] << 8 | packed[:, 2] << 16
        data = ((data ^ 0x800000) - 0x800000) / 8388608
    else: raise ValueError(f'Unsupported WAV format {codec}/{bits}')
    return np.nan_to_num(data.reshape(-1, channels).mean(axis=1)), rate


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    target = Path(__file__).resolve().parents[1] / 'public' / 'audio'
    target.mkdir(parents=True, exist_ok=True)
    selections = [('fibre', 'fx/foley5.wav', .6), ('wood', 'percussion oneshots/percussion 1.wav', .5),
                  ('drop', 'fx/plop.wav', .35), ('seed', 'percussion oneshots/percussion 12.wav', .35)]
    manifest = []
    for name, source, duration in selections:
        data, rate = read_wav(args.source / source)
        active = np.flatnonzero(np.abs(data) > max(.001, np.max(np.abs(data)) * .015))
        start = max(0, int(active[0]) - int(rate * .004)) if active.size else 0
        data = data[start:start + int(rate * duration)]
        data -= np.mean(data)
        out_rate = 32000
        # Smooth before decimation; these are short, deliberately softened grains.
        if rate > out_rate: data = np.convolve(data, np.ones(3) / 3, mode='same')
        data = np.interp(np.arange(int(len(data) * out_rate / rate)) * rate / out_rate, np.arange(len(data)), data)
        fade = min(int(out_rate * .008), len(data) // 2)
        data[:fade] *= np.linspace(0, 1, fade); data[-fade:] *= np.linspace(1, 0, fade)
        data *= .5 / max(.001, np.max(np.abs(data)))
        destination = target / f'{name}.wav'
        with wave.open(str(destination), 'wb') as output:
            output.setparams((1, 2, out_rate, len(data), 'NONE', 'not compressed'))
            output.writeframes((data * 32767).astype('<i2').tobytes())
        manifest.append({'file': destination.name, 'source': source, 'seconds': round(len(data) / out_rate, 3)})
    (target / 'sources.json').write_text(json.dumps({'credit': 'Floral v.1 / bespoke; source folder supplied by Himu as royalty-free material, including his own sounds.', 'processing': 'Mono, short excerpts, softened, normalized, 32 kHz PCM16.', 'samples': manifest}, indent=2) + '\n', encoding='utf-8')
    print(f'Prepared {len(manifest)} grains: {sum(p.stat().st_size for p in target.glob("*.wav")):,} bytes')


if __name__ == '__main__': main()
