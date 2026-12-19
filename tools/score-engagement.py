"""《幫妳留了位子》 — original instrumental score for 退婚流.

Run with Python + NumPy, Node.js and FFmpeg. Times come from the picture edit.
The output has no dialogue, sidechain attenuation or environmental effects.
"""
from functools import lru_cache
from pathlib import Path
import json
import subprocess
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
edit = json.loads(subprocess.check_output([
    'node', '-e', 'global.theaterFilms={};require("./theater/engagement.js");'
    'console.log(JSON.stringify(theaterFilms.engagement))',
], cwd=ROOT))
duration = edit['seconds']
music = np.zeros((round(duration * RATE), 2), dtype=np.float32)
rng = np.random.default_rng(1220)


def cut(n):
    return edit['panels'][n - 1] / edit['fps']


def line(n):
    return edit['cues'][n - 1][0] / edit['fps']


@lru_cache(maxsize=160)
def sound(kind, key):
    """Each instrument has its own partials, tuning spread and decay."""
    seconds = dict(piano=3.8, bell=3, bass=1.8, pluck=1, bow=4, tick=.16)[kind]
    t = np.arange(round(seconds * RATE)) / RATE
    p = 2 * np.pi * 440 * 2 ** ((key - 69) / 12) * t
    if kind == 'bow':
        vibrato = np.minimum(1, t * 2) * .15 * np.sin(31.1 * t + key)
        wave = np.zeros_like(t)
        for ratio, offset in [(1.0021, .2), (.9972, 1.2), (1.0002, .6)]:
            q = p * ratio + offset + vibrato + .15 * np.sin(t * 12 * ratio + offset)
            for h, a in enumerate([.68, .36, .24, .12, .08, .05], 1):
                wave += a * np.sin(h * q) / 3
        return (wave * (1 - np.exp(-5.3 * t))).astype('f')
    if kind == 'tick':
        wave = np.random.default_rng(key).standard_normal(t.size)
        wave = np.diff(wave, prepend=0) * .26 + .2 * np.sin(p)
        decay = 45
    elif kind == 'piano':
        # A slightly inharmonic pair of strings under each felt hammer.
        wave = np.zeros_like(t)
        for i, strength in enumerate([1, .51, .26, .18, .09, .053, .021, .012], 1):
            q = p * i * (1 + .000064 * i * i)
            wave += strength * (.54 * np.sin(q) + .46 * np.sin(q * 1.00161)) * np.exp(-t * (i - 1) * 1.18)
        decay = 1.19 + .016 * (key - 48)
    elif kind == 'bell':
        wave = np.sin(p) + .23 * np.sin(2.756 * p) * np.exp(-t * 9) + .08 * np.sin(5.41 * p)
        decay = 2.35
    elif kind == 'pluck':
        wave = np.sin(p) + (.51 * np.sin(2 * p) + .31 * np.sin(3 * p)) * np.exp(-12 * t)
        decay = 8.4
    else:
        wave = np.sin(p) + .48 * np.sin(2 * p) + .29 * np.sin(3 * p) * np.exp(-t * 6)
        decay = 2.8
    return (wave * np.minimum(1, t / (.009 if kind == 'piano' else .004)) * np.exp(-t * decay)).astype('f')


def note(at, kind, key, gain, pan=0, length=2.6):
    offset = round(at * RATE)
    sample = sound(kind, key)[:min(round(length * RATE), len(music) - offset)].copy()
    fade = min(len(sample), int(RATE * (.48 if kind == 'bow' else .09)))
    sample[-fade:] *= np.linspace(1, 0, fade)
    sample *= gain * rng.uniform(.94, 1.06)
    music[offset:offset + len(sample), 0] += sample * np.sqrt((1 - pan) / 2)
    music[offset:offset + len(sample), 1] += sample * np.sqrt((1 + pan) / 2)


# Bass and four-note right hand voicings in D major.
voicings = {
    'D': (38, 57, 62, 66, 69), 'A': (45, 57, 61, 64, 69),
    'Bm': (35, 54, 59, 62, 66), 'G': (43, 55, 59, 62, 69),
    'Em': (40, 55, 59, 64, 67), 'F#m': (42, 54, 57, 61, 66),
    'A7': (45, 55, 61, 64, 69), 'D/F#': (42, 57, 62, 66, 69),
    'Gm': (43, 55, 58, 62, 67), 'Asus': (45, 57, 62, 64, 69),
}


def passage(start, end, progression, style, level):
    """Fit whole waltz bars to each dramatic beat, leaving space for the actors."""
    chords = progression.split()
    bar = (end - start) / len(chords)
    lively = style in ('market', 'calendar')
    for m, chord in enumerate(chords):
        root, *notes = voicings[chord]
        pos = start + m * bar
        v = level * (.98 + .09 * np.cos(m * 1.41))
        note(pos, 'bass' if lively else 'piano', root, .064 * v, -.13, .83 * bar)
        if style in ('rain', 'wedding', 'return', 'class'):
            for k, pitch in enumerate(notes[:3]):
                note(pos + .023 * k, 'bow', pitch, (.038 if style == 'wedding' else .026) * v,
                     [-.55, .14, .63][k], bar + .36)
        if lively:
            for b in (1, 2):
                time = pos + b * bar / 3
                for k, pitch in enumerate(notes[1:]):
                    note(time + k * .008, 'pluck', pitch, v * (.03 if b == 1 else .022), -.42 + k * .3)
                note(time + .008, 'tick', 87, .012 * v, .44)
            if style == 'market':
                note(pos + bar * 5 / 6, 'pluck', root + 12, .03 * v, -.42)
            if style == 'calendar':
                note(pos, 'tick', 73 if m % 2 else 80, .027 * v, -.2)
        else:
            pattern = [0, 1, 2, 3, 2, 1] if m % 2 == 0 else [0, 2, 3, 1, 2, 3]
            for j, k in enumerate(pattern):
                if style == 'rain' and j not in (0, 2, 5):
                    continue
                at = pos + j * bar / 6 + rng.uniform(0, .016)
                note(at, 'piano', notes[k], (.036 if j % 2 else .046) * v, -.42 + .16 * k, 1.66)
            if style == 'wedding':
                for b in (1, 2):
                    note(pos + b * bar / 3, 'pluck', notes[1] + 12, .03 * v, .4)


# The six syllables of 幫妳留了位子. The child answers the opening piano on bells.
theme = [78, 76, 74, 69, 71, 73]
answer = [74, 73, 71, 66, 69, 74]


def phrase(at, beat, melody=theme, instrument='piano', level=1):
    for i, key in enumerate(melody):
        t = at + [0, 1, 1.5, 2.5, 3.5, 4.5][i] * beat
        note(t, instrument, key, level * [.066, .044, .058, .052, .045, .044][i], .19)


passage(0, cut(5), 'D G D/F# A D G Bm F#m G D/F# Em A7 G A', 'class', .84)
phrase(.16, .61, instrument='bell')
phrase(4.06, .63, answer)
phrase(line(3), .59)
phrase(cut(3), .64, [71, 74, 78, 76, 74, 73], 'bell', .76)
phrase(cut(4), .66, answer, level=.88)

# Night market. Stop before the question, then two low plucks for the $200 reveal.
passage(cut(5), line(12) - .4, 'D G D A Bm G A', 'market', 1.05)
phrase(cut(5), .47, [74, 78, 81, 78, 79, 76], 'pluck', 1.25)
phrase(cut(6) + .11, .27, [71, 74, 78, 83, 86, 90], 'bell', .68)
note(line(13), 'pluck', 50, .092, -.19)
note(line(13) + .23, 'pluck', 45, .078, .22)
passage(cut(7), cut(9), 'G D/F# Em A D G A7', 'class', .9)
phrase(cut(7), .6, [71, 69, 67, 62, 66, 69])
phrase(cut(8), .51, [74, 78, 81, 86, 83, 81], 'bell', .86)

# The ticking calendar gives way to the daughter's question.
passage(cut(9), cut(11), 'D A Bm F#m G D/F# Em A G A7', 'calendar', .81)
phrase(line(20), .48, [74, 73, 71, 66, 64, 61], 'pluck')
passage(cut(11), cut(13), 'Bm F#m G Gm', 'rain', .77)
phrase(cut(11) + .17, .72, [78, 76, 74, 73], 'bell', .66)
passage(cut(13), line(26) - .63, 'Bm F#m', 'rain', .73)
phrase(cut(13), .74, [66, 64, 62], level=.62)

# Let the rain stand alone over the breakup. The theme returns an octave lower.
passage(line(27), cut(16), 'Bm F#m G D/F# Em', 'rain', .73)
phrase(line(28), .75, [66, 64, 62, 57, 59, 57], level=.78)
passage(cut(16), cut(17), 'G Asus', 'rain', .68)
phrase(cut(16) + .08, .65, [71, 74, 76], 'bell', .7)
passage(cut(17), cut(20), 'D G D G Bm F#m G A D G Em A7', 'return', .84)
phrase(line(33), .62, instrument='bell', level=.89)
phrase(line(35), .56, answer, level=.82)
phrase(line(38), .51, [76, 74, 71, 69, 73, 76], 'pluck')
passage(cut(20), cut(21), 'G Asus A7', 'return', 1)
phrase(line(40), .42, [69, 73, 76, 81], 'bell', .77)

# Registration, wedding, the punchline, then a final rolled D major chord.
passage(cut(21), cut(23), 'D G Bm F#m G D/F# Em A7', 'wedding', 1.14)
phrase(cut(21), .61, instrument='bell', level=1.1)
phrase(cut(21) + 3.82, .6, answer)
phrase(cut(22), .62, [79, 78, 76, 74, 78, 81], 'bell', .86)
phrase(cut(22) + 3.75, .6, [83, 81, 79, 76, 73, 69])
passage(cut(23), line(46), 'D A', 'market', .84)
phrase(line(46) + .49, .42, [74, 78, 81, 86], 'pluck', .98)
passage(cut(24), duration - 2.94, 'G D/F# A7', 'return', .87)
phrase(line(48), .77, instrument='bell', level=.92)
for i, n in enumerate([38, 50, 57, 62, 66, 69, 74, 78, 81, 86]):
    note(duration - 2.94 + i * .065, 'bell' if i > 6 else 'piano', n, .068, (-1) ** i * .32)

# Early reflections plus a short, diffuse stereo tail.
dry = music.copy()
for delay, gain in [(.031, .13), (.049, .12), (.087, .087), (.146, .064), (.237, .047)]:
    lag = round(delay * RATE)
    music[lag:] += dry[:-lag, ::-1] * gain
for side in range(2):
    impulse = rng.normal(0, 1, RATE * 2) * np.exp(-np.arange(RATE * 2) / (RATE * .32))
    impulse[:2400] = 0
    impulse *= .21 / np.linalg.norm(impulse)
    size = 2 ** 19
    response = np.fft.rfft(impulse, n=size)
    for start in range(0, len(dry), size // 2):
        block = dry[start:start + size // 2, side]
        tail = np.fft.irfft(np.fft.rfft(block, n=size) * response)
        music[start:start + size, side] += tail[:len(music) - start]

music[-RATE:] *= np.linspace(1, 0, RATE)[:, None]
music = 1.34 * np.tanh(music * 3.2)
subprocess.run([
    'ffmpeg', '-loglevel', 'error', '-n', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-',
    '-metadata', 'artist=鋒兄劇場', '-metadata', 'title=幫妳留了位子', '-metadata', 'album=退婚流',
    '-c:a', 'flac', '-sample_fmt', 's32', sys.argv[1],
], input=music.astype('<f4').tobytes(), check=True)
