// Run from the repository root with node tools/test-episodes.cjs.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const films = vm.runInNewContext(
  ['catalog', 'episodes'].map((name) => fs.readFileSync('theater/' + name + '.js', 'utf8')).join('\n') +
    '\ntheaterFilms',
)
const episodes = Object.entries(films).filter(([, f]) => f.track)
assert.deepEqual(
  episodes.map(([, f]) => f.track),
  [44, 48, 52, 56, 60, 64, 68, 72],
)
const at = (s) => s.split(/[:,]/).reduce((t, n, i) => (i === 3 ? t + Number(n) / 1000 : t * 60 + Number(n)), 0)
for (const [id, film] of episodes) {
  const { title, track, fps, seconds, chapters, cues } = film
  assert(
    fs
      .readFileSync('README.md', 'utf8')
      .includes('[' + title + '](https://neweffects.vercel.app/pv.html?track=' + track + ')'),
  )
  assert(fs.existsSync(film.audio))
  const original = fs
    .readFileSync('subtitles/' + title + '.srt', 'utf8')
    .trim()
    .replaceAll('\r', '')
    .split(/\n\s*\n/)
  assert.equal(original.length, cues.length)
  for (const [i, line] of original.entries()) {
    const [, span, ...text] = line.split('\n')
    const [a, b, word] = cues[i]
    const [start, end] = span.split(' --> ').map(at)
    assert(
      Math.abs(a - start * fps) <= 0.501 && Math.abs(b - end * fps) <= 0.501 && a < b && b <= seconds * fps + 1,
    )
    assert.equal(word, text.join(' '))
    if (i) assert(a >= cues[i - 1][1])
  }
  assert.equal(chapters[0][0], 0)
  assert(chapters.length >= 8)
  for (const [i, [t, label, story, scene, cast, prop, detail]] of chapters.entries()) {
    assert(t < seconds && (!i || t > chapters[i - 1][0]))
    assert(label && story && scene && cast && prop && detail)
    assert(/^[FTBYWZKPSD]{1,4}$/.test(cast))
  }
  if (process.argv.includes('--assets')) {
    for (const sheet of film.sheets) assert(fs.statSync('theater/' + id + '/' + sheet + '.webp').size > 10000, id)
    assert(fs.statSync('theater/metal/' + id + '.webp').size > 10000, id)
  }
  console.log(id, track, title, cues.length, chapters.length)
}
assert.equal(
  episodes.reduce((n, [, f]) => n + f.cues.length, 0),
  380,
)
