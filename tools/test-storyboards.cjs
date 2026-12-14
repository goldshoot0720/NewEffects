// Verify the same edit used in the browser and the offline renderer.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const films = vm.runInNewContext(
  ['catalog', 'episodes', 'storyboards']
    .map((name) => fs.readFileSync('theater/' + name + '.js', 'utf8'))
    .join('\n') + '\ntheaterFilms',
)
const seen = new Set()
assert.equal(Object.keys(films).length, 15)
for (const [id, film] of Object.entries(films)) {
  const { frames, camera, names } = film.art
  assert.equal(frames[0], 0)
  assert.equal(frames.length, camera.length)
  assert.ok(frames.length > (film.track ? film.sheets.length : film.sheets.length * 4), id)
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
    const key = [hashes[index], Math.floor(left * 2), Math.floor(top * 2)].join('/')
    assert(!seen.has(key), id + ' repeats ' + names[index] + ' at cut ' + i)
    seen.add(key)
    for (const v of [x, y, from, to, left, top, left + w, top + h]) assert(v >= 0 && v <= 1, id)
    assert(from > 0 && to > 0 && w > 0 && h > 0)
  }
  for (const [start, chapter] of film.chapters) {
    assert(frames.includes(Math.round(start * film.fps)), id + ' missing ' + chapter)
  }
  console.log(id, frames.length, 'shots', names.length - film.sheets.length, 'new')
}
console.log(seen.size, 'distinct pictures')
