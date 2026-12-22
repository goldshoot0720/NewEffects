// Run from the repo root with feng-engagement-dialogue.m4a from the illustrated release.
// Use the dialogue-only track so music stays independently switchable in the game.
const { readFileSync, mkdirSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const source = process.argv[2]
assert(source, 'Pass the Mandarin dialogue-only M4A as the first argument')
const film = runInNewContext(readFileSync('theater/engagement.js', 'utf8') + '\ntheaterFilms.engagement', { theaterFilms: {} })
const sampleRate = 24000
const track = execFileSync('ffmpeg', ['-v','error','-i',source,'-ar',String(sampleRate),'-ac','1','-f','s16le','-'],
  {maxBuffer: 64 * 1024 * 1024})
const offset = frame => Math.round(sampleRate * frame / film.fps) * 2
assert(Math.abs(track.length - offset(film.seconds * film.fps)) < offset(2))
mkdirSync('galgame/voice', {recursive:true})
const cues = film.cues.filter(c => !c[5])
cues.forEach(([start, end, text], i) => {
  // Keep a short handle in the silence, never taking a sample from a neighbouring line.
  const from = Math.max(start - 2, (start + (cues[i - 1]?.[1] ?? start)) / 2)
  const to = Math.min(end + 2, (end + (cues[i + 1]?.[0] ?? end + 4)) / 2)
  const input = track.subarray(offset(from), offset(to))
  assert(input.some((v, j) => j % 2 && v > 3 && v < 252), 'Silent line ' + text)
  execFileSync('ffmpeg', ['-v','error','-y','-f','s16le','-ar',String(sampleRate),'-ac','1','-i','-',
    '-af','afade=t=in:d=0.005,areverse,afade=t=in:d=0.005,areverse','-b:a','80k','-map_metadata','-1',
    '-id3v2_version','0','galgame/voice/film-' + i + '.mp3'], {input})
})
console.log('Extracted', cues.length, 'original game lines')
