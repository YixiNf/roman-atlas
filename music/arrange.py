"""Make the local atlas soundtrack from the two supplied originals.

Run with Python, NumPy and ffmpeg. The first two arguments are the Latin
MP3 and Greek M4A paths, respectively. Source files are read-only.
"""
from pathlib import Path
import subprocess
import sys

import numpy as np

RATE = 44100
HERE = Path(__file__).resolve().parent.parent
# Running times in the atlas. The calendar goes straight from 1 BCE to 1 CE.
PIVOT = 358/54 + 58/21 + 122/9 + 690/10 + (627-476)/14
END = PIVOT + (1190-627)/14 + (1453-1190)/8
BEAT = 0.8


def samples(t):
    return round(RATE * t)


def read(path):
    audio = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', path, '-map', '0:a:0', '-ar', str(RATE),
        '-ac', '2', '-f', 'f32le', '-'
    ])
    return np.frombuffer(audio, dtype='<f4').reshape(-1, 2)


def encode(data, name, title):
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2',
        '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', '-write_xing', '1',
        '-metadata', 'artist=Farya Faraji', '-metadata', 'title=' + title,
        '-metadata', 'album=罗马疆域史 · 原唱剪辑', HERE / name
    ], input=data.astype('<f4', copy=False).tobytes(), check=True)


def arrange(latin, greek):
    track = np.zeros((samples(END), 2), dtype=np.float32)

    def section(src, when, cue, stop, overlap, levels):
        # Keep the new downbeat at 'when'. Blend only the preceding pickup.
        fade = samples(overlap)
        start = samples(when) - fade
        pos = samples(cue) - fade
        dest = track[start:samples(stop)]
        segment = src[pos:pos+len(dest)]
        if pos < 0 or len(segment) != len(dest):
            raise ValueError(f'Audio does not cover the edit at {cue:.3f}s')
        times, gains = zip(*levels)
        db = np.interp(np.arange(len(dest)) / RATE + pos/RATE, times, gains)
        clip = segment * (10 ** (db/20)).astype(np.float32)[:, None]
        if fade:
            angle = np.linspace(0, np.pi/2, fade)[:, None]
            dest[:fade] *= np.cos(angle)
            clip[:fade] *= np.sin(angle)
        dest += clip

    # The opening verses and horns span 96 beats. Rejoin the last 32 beats
    # of the Latin chorus, leaving its last held vowel intact.
    reprise = PIVOT - 32*BEAT
    section(latin, 0, 80.31-reprise, reprise, 0,
            [(3, 6.8), (14, 6.2), (16.3, 2.2), (35, 1.7), (52, 1.2),
             (54.7, -1.9), (80, -2.1)])
    section(latin, reprise, 188.05, PIVOT, .23, [(188, -3.8), (213, -4)])
    # 213.25–213.65 in Latin meets 24.00–24.40 in Greek. Keep the
    # instrumental interlude, then return for the final Greek line and decay.
    strings = PIVOT + 48*BEAT
    finale = PIVOT + 72*BEAT
    section(greek, PIVOT, 24.4, strings, .40, [(24, -6.6), (62.8, -6.8)])
    section(greek, strings, 107.5, finale, .23, [(107, -2.3), (125, -2.3)])
    section(greek, finale, 165.1, END, .20, [(165, -6.7), (178, -6.7)])
    track[:samples(.10)] *= np.linspace(0, 1, samples(.10))[:, None]
    track[-samples(1.8):] *= np.linspace(1, 0, samples(1.8))[:, None]
    if np.max(np.abs(track)) >= 1:
        raise ValueError('Clipping before encoding')
    return track


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit('Usage: python3 arrange.py LATIN.mp3 GREEK.m4a')
    mix = arrange(read(sys.argv[1]), read(sys.argv[2]))
    encode(mix, 'sons-of-mars.mp3', '战神之子 · 拉丁语与希腊语')
    print(f'Vocal entry at {PIVOT:.3f}s, end at {END:.3f}s.')
