// Read the shared catalog as data. No browser or JS canvas is used to render.
const fs = require('node:fs')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')
const [id, out] = process.argv.slice(2)
const files = ['catalog', 'episodes', 'storyboards', 'details', 'lyric-story', 'tori', 'ika', 'rap', 'arcade', 'engagement', 'engagement-languages', 'exam-languages', 'yearbook-talk', 'yearbook-talk-languages']
  .map(name => 'theater/' + name + '.js').filter(
  (file) => fs.existsSync(file),
)
const { films, theaterVoiceCredit } = vm.runInNewContext(files.map((file) => fs.readFileSync(file, 'utf8')).join('\n') + '\n;({ films: theaterFilms, theaterVoiceCredit })')
if (!Object.hasOwn(films, id)) throw new Error('Unknown film ' + id)
const film = films[id].withLanguage?.(process.env.DUB) ?? films[id]
if (process.env.DUB && film.withLanguage && film.language !== process.env.DUB) throw Error('Unknown dub: ' + process.env.DUB)
if (film.credits) {
  // Stage credits use the animated cast, never the picture edition sheets.
  if (process.env.EDITION !== 'art') film.credits.images = []
  film.credits.castLine = film.credits.cast.join('　　')
  film.continueText = film.cues.find(c => c[5] === 'continue')?.[2]
}
if (film.speakers && !film.spokenOnly) {
  film.cues = film.cues.map(([a, b, text, aside, who]) => [a, b, text, aside || film.speakers[who], who])
}
if (process.env.EDITION === 'art') {
  const picture = film.movieArt || film.art
  film.camera = picture.camera
  film.sheets = picture.names
  film.panels = picture.frames
  delete film.details
  film.pictureMovie = true
}
delete film.art
delete film.movieArt
if (film.songCaptions) {
  // Preserve sub-frame timing of fast syllables in milliseconds.
  film.songCaptions = film.songCaptions.map(([a, b, jp, zh, times]) =>
    [a, b, jp, zh, times.map(t => Math.round(t * 1000))])
  film.tint = parseInt(film.accent.slice(1), 16)
}
const pcm = execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-i',
    film.audio || 'theater/' + id + '/sound.m4a',
    '-ac',
    '1',
    '-ar',
    '12000',
    '-f',
    's16le',
    '-',
  ],
  { maxBuffer: 16777216 },
)
const wave = []
for (let start = 0; start < pcm.length; start += 800) {
  let power = 0
  for (let i = start; i < Math.min(pcm.length, start + 800); i += 2) power += (pcm.readInt16LE(i) / 32768) ** 2
  wave.push(Math.sqrt(power / 400))
}
const peak = wave.slice().sort((x, y) => x - y)[Math.floor(wave.length * 0.96)] || 1
film.amplitude = wave.map((x) => Math.min(1, x / peak))
fs.writeFileSync(out, JSON.stringify({ ...film, id, voiceCredit: theaterVoiceCredit(film) }))
console.log(
  [film.title, film.width || 1920, film.fps, film.frameCount ?? Math.ceil(film.seconds * film.fps), film.audio || ''].join('\t'),
)
