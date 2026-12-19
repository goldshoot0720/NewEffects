// The diner film is a story, with its own soundtrack and independent of PV numbering.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = name => fs.readFileSync(name, 'utf8')
for (const page of ['pv.js', 'v2.html']) assert.doesNotMatch(read(page), /drive-in-tori/)
const films = vm.runInNewContext(['catalog', 'lyric-story', 'tori'].map(name => read('theater/' + name + '.js')).join('\n') + '\ntheaterFilms')
assert.ok(films.exam)
const film = films.tori
assert.ok(film.story && fs.existsSync(film.music))
assert.equal(film.music, 'audio/drive-in-tori.mp3')
assert.equal(film.lyrics.length, 10)
assert.equal(film.cues.length, 7)
assert.equal(film.art.frames.length, 8)
assert.equal(film.art.camera.length, film.art.frames.length)
for (const [i, f] of film.art.frames.entries()) {
  assert.ok((i ? f > film.art.frames[i - 1] : f === 0) && f < film.seconds * film.fps)
  assert.ok(fs.existsSync('theater/tori/' + film.art.names[film.art.camera[i][0]] + '.webp'))
}
for (const [at, name, text] of film.chapters) {
  assert.ok(film.art.frames.includes(Math.round(at * film.fps)) && name && text)
}
let previous = 0
for (const [start, end, ja, zh, times] of film.lyrics) {
  assert.ok(start >= previous && start < end && end <= film.seconds * film.fps && ja && zh)
  assert.equal(times.length, Array.from(ja.replace(/[\s\p{P}]/gu, '')).length, ja)
  assert.ok(times.every((t, i) => t >= start / film.fps && t < end / film.fps && (!i || t > times[i-1])))
  previous = end
}
console.log('Diner story:', film.lyrics.length, 'bilingual cues,', film.art.frames.length, 'shots')
