const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = name => fs.readFileSync(name, 'utf8')
const page = read('theater.html')
const stories = ['tori', 'ika', 'rap', 'arcade']
const films = vm.runInNewContext(['catalog', 'lyric-story', ...stories]
  .filter(key => page.includes('theater/' + key + '.js'))
  .map(key => read('theater/' + key + '.js')).join('\n') + '\ntheaterFilms')
assert.deepEqual(Object.keys(films).filter(id => films[id].story), ['exam', ...stories])
for (const id of stories) {
  const film = films[id]
  const { fps, seconds, art, chapters, music, lyrics, songCaptions, cues } = film
  assert.ok(!film.audio && !film.bilingual && cues.length && lyrics.length, id)
  assert.ok(fs.statSync('theater/' + id + '/sound.m4a').size > 0)
  assert.ok(fs.statSync('theater/metal/' + id + '.webp').size > 0)
  for (const [i, [a, b, text]] of cues.entries()) {
    assert.ok(a >= (cues[i - 1]?.[1] || 0) && a < b && b <= fps * seconds && text, id)
  }
  assert.ok(fs.existsSync(music))
  const slug = music.slice(6, -4)
  assert.equal(film.release, 'pv-' + slug + '-story-zh')
  for (const list of ['pv.js', 'v2.html']) assert.ok(!read(list).includes(slug))
  // Split captions must retain every character mark from the original recording.
  assert.deepEqual(songCaptions.flatMap(row => row[4]), lyrics.flatMap(row => row[4]), id)
  for (const [i, [a, b, ja, zh, times]] of songCaptions.entries()) {
    assert.ok(a >= (songCaptions[i - 1]?.[1] || 0) && a < b && b <= seconds * fps && ja && zh, id)
    assert.equal(times.length, Array.from(ja.replace(/[\s\p{P}]/gu, '')).length, ja)
  }
  // The diner splits the original lines into shorter calls. test-tori.cjs checks those cuts.
  if (id === 'tori') continue
  const source = JSON.parse(read('assets/ref/zls/' + slug + '.json')).lines
  assert.equal(source.length, lyrics.length)
  assert.equal(art.frames.length, art.camera.length)
  for (const [i, start] of art.frames.entries()) {
    assert.ok(i ? start > art.frames[i-1] : start === 0)
    const [sheet, , , , , x, y, w, h] = art.camera[i]
    assert.ok(start < fps * seconds && x + w <= 1 && y + h <= 1)
    assert.ok(fs.statSync('theater/' + id + '/' + art.names[sheet] + '.webp').size > 0)
  }
  for (const [t] of chapters) assert.ok(art.frames.includes(Math.round(t * fps)))
  for (const [i, [a, b, ja, zh, times]] of lyrics.entries()) {
    assert.ok(a >= (lyrics[i - 1]?.[1] || 0) && a < b && b <= seconds * fps && zh)
    assert.equal(ja, source[i].jp)
    assert.equal(times.length, Array.from(ja.replace(/[\s\p{P}]/gu, '')).length)
    assert.ok(times.every((t, j) => t >= a / fps && t < b / fps && (!j || t > times[j - 1])))
  }
  console.log(id, art.frames.length, 'shots,', lyrics.length, 'bilingual lyrics')
}
