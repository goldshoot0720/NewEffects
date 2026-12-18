const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = name => fs.readFileSync(name, 'utf8')
const page = read('theater.html')
const films = vm.runInNewContext(['catalog', 'lyric-story', 'ika', 'rap', 'arcade']
  .filter(key => page.includes('theater/' + key + '.js'))
  .map(key => read('theater/' + key + '.js')).join('\n') + '\ntheaterFilms')
assert.ok(films.exam && films.ika && films.rap && films.arcade)
for (const [id, film] of Object.entries(films).filter(([, f]) => f.illustratedOnly)) {
  const { fps, seconds, art, chapters } = film
  const audio = film.music || film.audio
  const cues = film.lyrics || film.cues
  if (film.lyrics) {
    assert.ok(!film.audio && !film.bilingual && film.cues.length)
    assert.ok(fs.statSync('theater/' + id + '/sound.m4a').size > 0)
    for (const [i, [a, b, text]] of film.cues.entries()) {
      assert.ok(a >= (film.cues[i - 1]?.[1] || 0) && a < b && b <= fps * seconds && text)
    }
  }
  const slug = audio.slice(6, -4)
  assert.ok(film.story && (film.lyrics || film.bilingual) && fs.existsSync(audio))
  for (const list of ['pv.js', 'v2.html']) assert.ok(!read(list).includes(slug))
  const source = JSON.parse(read('assets/ref/zls/' + slug + '.json')).lines
  assert.equal(source.length, cues.length)
  assert.equal(art.frames.length, art.camera.length)
  for (const [i, start] of art.frames.entries()) {
    assert.ok(i ? start > art.frames[i-1] : start === 0)
    const [sheet, , , , , x, y, w, h] = art.camera[i]
    assert.ok(start < fps * seconds && x + w <= 1 && y + h <= 1)
    assert.ok(fs.statSync('theater/' + id + '/' + art.names[sheet] + '.webp').size > 0)
  }
  for (const [t] of chapters) assert.ok(art.frames.includes(Math.round(t * fps)))
  for (const [i, [a, b, ja, zh, times]] of cues.entries()) {
    assert.ok(a >= (cues[i - 1]?.[1] || 0) && a < b && b <= seconds * fps && zh)
    assert.equal(ja, source[i].jp)
    assert.equal(times.length, Array.from(ja.replace(/[\s\p{P}]/gu, '')).length)
    assert.ok(times.every((t, j) => t >= a / fps && t < b / fps && (!j || t > times[j - 1])))
  }
  console.log(id, art.frames.length, 'shots,', cues.length, 'bilingual lyrics')
}
