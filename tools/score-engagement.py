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
dialogue = [cue for cue in edit['cues'] if len(cue) == 5]
duration = edit['seconds']
music = np.zeros((round(duration * RATE), 2), dtype=np.float32)
rng = np.random.default_rng(1220)


def cut(n):
    return edit['panels'][n - 1] / edit['fps']


def line(n):
    return dialogue[n - 1][0] / edit['fps']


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


# Let the music lead the cut as Zhixuan finishes her question.
market_start = cut(5) - .9
intro = edit['introFrames'] / edit['fps']
passage(0, intro, 'D G Bm A', 'class', .78)
phrase(.16, .61, instrument='bell')
phrase(4.06, .63, answer)
passage(intro, market_start, 'D G D/F# A D G Bm F#m G D/F# Em A7 G A', 'class', .84)
phrase(intro + .16, .61, instrument='bell')
phrase(intro + 4.06, .63, answer)
phrase(line(3), .59)
phrase(cut(3) + .6, .64, [71, 74, 78, 76, 74, 73], 'bell', .76)
phrase(line(8) - .9, .66, answer, level=.88)

# Night market. Stop before the question, then three ascending chimes for three consecutive wins.
passage(market_start, line(13) - .4, 'D G D A Bm G A', 'market', 1.05)
phrase(market_start, .47, [74, 78, 81, 78, 79, 76], 'pluck', 1.25)
phrase(cut(6) + .11, .27, [71, 74, 78, 83, 86, 90], 'bell', .68)
# A quiet, questioning figure under the thought. Only the win has three chimes.
phrase(line(14) + .19, .5, [66, 69, 71, 73], 'bell', .44)
note(line(15), 'pluck', 50, .092, -.19)
for i, key in enumerate((74, 78, 86)):
    note(line(15) + 1.01 + .68 * i, 'bell', key, .068, -.25 + .25 * i)
passage(cut(7), cut(9), 'G D/F# Em A D G A7', 'class', .9)
phrase(cut(7), .6, [71, 69, 67, 62, 66, 69])
phrase(cut(8), .51, [74, 78, 81, 86, 83, 81], 'bell', .86)

# A ticking calendar, a pair of unworn shoes and the seventh year.
passage(cut(9), cut(11), 'D A Bm F#m G D/F# Em A G A7', 'calendar', .81)
phrase(line(22), .48, [74, 73, 71, 66, 64, 61], 'pluck')
passage(cut(11), cut(13), 'D F#m G Gm', 'rain', .77)
shoes = [78, 76, 74, 73]
phrase(cut(11) + .17, .72, shoes, 'bell', .66)
passage(cut(13), line(30) - .53, 'Bm F#m Gm', 'rain', .73)
phrase(cut(13), .74, [66, 64, 62], level=.62)

# Leave the breakup to the rain. The father's solo is a lower, incomplete theme.
passage(line(32), cut(17), 'Bm F#m G D/F# Em Asus', 'rain', .72)
phrase(line(32), .75, [66, 64, 62, 57, 59, 57], level=.78)
passage(cut(17), cut(18), 'D G A', 'class', .76)
phrase(line(36), .54, [74, 78, 81], 'bell', .79)
passage(cut(18), cut(20), 'F#m Bm Em Gm', 'rain', .65)
phrase(line(38), .91, [66, 64, 62, 57], level=.69)
passage(cut(20), cut(21), 'D G D A', 'market', .79)
phrase(line(41), .42, [74, 78, 81], 'pluck', 1.13)

# The child now plays the answer. Zhixuan's promise resolves the shoes motif.
passage(cut(21), cut(24), 'D G D G Bm F#m G A D G Em A7 D G A', 'return', .83)
phrase(line(44), .59, answer, 'bell', .87)
phrase(line(46), .63, instrument='bell', level=.88)
phrase(line(48), .55, [76, 74, 71, 69, 73, 76], 'pluck')
passage(cut(24), cut(25), 'G Asus A7', 'return', 1)
phrase(line(50), .42, [69, 73, 76, 81], 'bell', .77)
passage(cut(25), cut(26), 'D G D A', 'market', .72)
phrase(line(52), .51, answer, 'pluck')
passage(cut(26), cut(28), 'Bm F#m G Em D/F# G Asus A', 'rain', .74)
phrase(line(56), .73, shoes + [74], 'bell', .73)
passage(cut(28), cut(29), 'G A D', 'return', .92)

# The wedding cadences in D before the ring turns back.
passage(cut(29), cut(31), 'D G Bm F#m G D/F# Em A7', 'wedding', 1.14)
phrase(cut(29), .61, instrument='bell', level=1.08)
phrase(cut(29) + 4.1, .59, answer)
phrase(cut(30), .62, [79, 78, 76, 74, 78, 81], 'bell', .86)
passage(cut(31), cut(32), 'D A G A7', 'market', .84)
phrase(line(63), .43, [74, 78, 81, 86], 'pluck', .98)
passage(cut(32), cut(33), 'G D/F# A7 D', 'return', .85)
phrase(line(65), .77, instrument='bell', level=.92)


def turn_ring(at):
    for i, key in enumerate([86, 81, 78, 74, 69, 66, 62, 57]):
        note(at + i * .126, 'bell', key, .044, .6 - .16 * i)
    for i, key in enumerate(reversed(theme)):
        note(at + 1.1 + i * .155, 'piano', key, .054, -.7 + .24 * i)


# 2027. Reverse the opening, then repeat the school phrase in its original key.
turn_ring(cut(33) - .23)
passage(line(66), cut(35), 'G F#m Em Bm Gm Asus', 'rain', .73)
turn_ring(cut(34) + .45)
# The same school, night market and calendar score plays again up to the new outcome.
start = round(cut(35) * RATE)
length = round(cut(11) * RATE)
# Match each returning line to the shortened edit. Blend the score across
# the three omissions instead of leaving music-only gaps in the dialogue.
reprise = music[round(intro * RATE):length].copy()
fade = RATE // 15
for original, repeated in [(8, 76), (15, 82), (18, 84)]:
    left = round(line(repeated) * RATE) - start
    right = round(line(original) * RATE) - (length - len(reprise))
    ramp = np.linspace(0, 1, fade)[:, None]
    reprise[left - fade:left] *= 1 - ramp
    reprise[left - fade:left] += reprise[right - fade:right] * ramp
    reprise = np.concatenate((reprise[:left], reprise[right:]))
assert len(reprise) == round((cut(45) - cut(35)) * RATE)
length = len(reprise)
reprise[-RATE // 5:] *= np.linspace(1, 0, RATE // 5)[:, None]
music[start:start + length] += reprise
passage(cut(45), cut(47), 'D G Bm A G D/F# Em A G A7 D', 'return', .87)
phrase(line(92), .63, answer, 'bell', .77)
phrase(line(95), .67, shoes + [74], 'bell', .81)
phrase(line(96), .45, [74, 78, 81, 86], level=.93)
passage(cut(47), cut(49), 'D G Bm F#m Em A D G D', 'wedding', .91)
phrase(line(97), .61, instrument='bell')
# A brief glance back, then Feng answers his bride.
phrase(line(98) + .16, .49, [74, 71, 69], 'pluck', .5)
phrase(line(100) + .14, .45, [69, 73, 74], 'bell', .58)
phrase(line(102), .74, answer)

# The same family moments return with the daughter calling Zhixuan Mum.
passage(cut(49), cut(51), 'D G A D G A7', 'class', .82)
phrase(line(104), .60, answer, 'bell', .87)
phrase(line(106), .49, [69, 73, 76, 81], 'bell', .77)
passage(cut(51), cut(52), 'D G D A', 'market', .72)
phrase(line(107), .51, answer, 'pluck')
passage(cut(52), cut(53), 'G D/F# A7 D', 'return', .85)
phrase(line(110), .65, instrument='bell', level=.92)

# 2007. A faster last turn, footsteps down the corridor, then silence for the punchline.
turn_ring(cut(53) - .1)
passage(line(111), cut(54), 'Bm A G A', 'calendar', .76)
passage(cut(54), cut(55), 'D G A7', 'market', 1.08)
phrase(cut(54), .39, [62, 66, 69, 74, 78, 81], 'pluck', 1.23)
note(line(114) + .17, 'pluck', 57, .09, -.28)
note(line(114) + .35, 'pluck', 50, .08, .27)
# Jiang's question rises, then the familiar classroom theme returns with the ring.
phrase(cut(57) + .08, .42, [62, 69, 73], 'pluck', .83)
passage(cut(58), cut(60), 'G D/F# Em A7', 'class', .78)
phrase(line(117), .58, level=.76)
phrase(line(118) + .21, .42, answer, 'bell', .69)
# Feng arrives. The six repeated lines end very differently this time.
passage(cut(61), cut(62), 'Bm G A', 'calendar', .81)
phrase(cut(61), .34, [57, 62, 66, 69, 71, 73], 'pluck', .83)
phrase(line(122), .32, [74, 78, 81], 'bell', .68)
passage(cut(63), cut(65), 'D G A D', 'market', .8)
passage(cut(65), cut(69), 'G D/F# Em A7 Bm F#m', 'class', .76)
phrase(line(125), .48, [62, 69, 73], 'pluck', .69)
phrase(line(127), .48, answer, 'bell', .74)
note(line(129), 'piano', 47, .079, -.16)
note(line(130), 'piano', 42, .087, .16)
passage(cut(70), edit['credits']['start'] / edit['fps'], 'Bm Gm D/F# Asus', 'rain', .84)
phrase(line(131) + .78, .82, [78, 76, 74, 69], level=.83)

# Two pairs of photographs per phrase. Piano and bells trade the theme.
album = edit['credits']['start'] / edit['fps']
spread = edit['credits']['step'] / edit['fps']
for section, (style, chords, lead) in enumerate([
    ('class', 'D A Bm F#m G D/F# Em A7', 'piano'),
    ('market', 'D G F#m Bm Em G Asus A', 'pluck'),
    ('wedding', 'D A Bm F#m G D/F# Em A', 'piano'),
    ('return', 'D G D/F# Bm Em Gm A7 D', 'piano'),
]):
    at = album + section * 8 * spread
    passage(at, at + 8 * spread, chords, style, .96)
    for j, melody in enumerate([theme, [76, 78, 81, 78, 74, 71], shoes + [69, 71], answer]):
        phrase(at + j * 2 * spread, spread / 3, melody, lead, .96)
    if section in (2, 3):
        phrase(at + 4 * spread, spread / 3, [n - 12 for n in answer], 'bow', .4)
for i, pitch in enumerate([38, 50, 57, 62, 66, 69, 74, 78, 81, 86]):
    note(duration - spread + i * .079, 'bell' if i > 6 else 'piano', pitch, .064, (-1) ** i * .32)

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
