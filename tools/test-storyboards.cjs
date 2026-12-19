// Verify the same edit used in the browser and the offline renderer.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const films = vm.runInNewContext(
  ['catalog', 'episodes', 'storyboards', 'details']
    .map((name) => fs.readFileSync('theater/' + name + '.js', 'utf8'))
    .join('\n') + '\ntheaterFilms',
)
const seen = new Set()
assert.equal(Object.keys(films).length, 17)
for (const [id, film] of Object.entries(films)) {
  const { frames, camera, names } = film.art
  assert.equal(frames[0], 0)
  assert.equal(frames.length, camera.length)
  if (film.grid) {
    assert.equal(frames.length, names.length * film.grid ** 2)
    assert.deepEqual(frames, film.panels)
    const cast = new Set(film.chapters.map((chapter) => chapter[4]).join(''))
    assert.equal([...cast].sort().join(''), 'BDFHKPSTWY')
    assert.ok(fs.statSync('theater/' + id + '/sound.m4a').size > 0)
    assert.ok(fs.statSync('theater/metal/' + id + '.webp').size > 0)
    let previous = 0
    for (const [start, end, text] of film.cues) {
      assert(start >= previous && start < end && end <= film.seconds * film.fps && text, id + ' lyric ' + start)
      previous = end
    }
  } else assert.ok(frames.length > (film.track ? film.sheets.length : film.sheets.length * 4), id)
  const hashes = names.map((name) =>
    createHash('sha256')
      .update(fs.readFileSync('theater/' + id + '/' + name + '.webp'))
      .digest('hex'),
  )
  for (const [i, [index, x, y, from, to, left, top, w, h]] of camera.entries()) {
    assert(
      hashes[index] && frames[i] < film.seconds * film.fps && (!i || frames[i] > frames[i - 1]),
      id + ' cut ' + i,
    )
    const key = [hashes[index], Math.floor(left * (film.grid || 2)), Math.floor(top * (film.grid || 2))].join('/')
    assert(!seen.has(key), id + ' repeats ' + names[index] + ' at cut ' + i)
    seen.add(key)
    for (const v of [x, y, from, to, left, top, left + w, top + h]) assert(v >= 0 && v <= 1, id)
    assert(from > 0 && to > 0 && w > 0 && h > 0)
  }
  for (const [start, chapter] of film.chapters) {
    assert(frames.includes(Math.round(start * film.fps)), id + ' missing ' + chapter)
  }
  console.log(id, frames.length, 'shots', film.grid ? frames.length : names.length - film.sheets.length, 'new')
}
console.log(seen.size, 'distinct pictures')
const { pages, cues } = films.yearbook
const pageAt = (line) => pages.findLast((p) => p[0] <= cues[line - 1][0])
assert.deepEqual(
  [14, 15, 16, 17, 18, 19].map((line) => pageAt(line)[1]),
  [3, 5, 9, 6, 10, 12],
)
assert.deepEqual(Array.from(pageAt(73).slice(2)), [12, 18, 4])
assert.deepEqual(Array.from(pageAt(89).slice(2)), [23, 18, 7])
for (const [id, film] of Object.entries(films)) {
  if (id === 'exam' || id === 'yearbook') continue
  assert(film.details?.length, id)
  for (const [start, end, direction, parts] of film.details) {
    assert(start >= 0 && start < end && end <= film.seconds && Math.abs(direction) === 1 && parts.length)
    for (const part of parts)
      assert(part.length === 6 && part.every(Number.isFinite) && part[2] > 0 && part[3] > 0)
  }
}
