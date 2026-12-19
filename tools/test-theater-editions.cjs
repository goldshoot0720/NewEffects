// Run from the repository root with Node and ffprobe.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')

const html = fs.readFileSync('theater.html', 'utf8')
const src = [...html.matchAll(/src="(theater\/[\w-]+\.js)"/g)].map(m => m[1])
const program = src.slice(0, src.indexOf('theater/player.js')).map(f => fs.readFileSync(f, 'utf8')).join('\n')
const { films, books } = vm.runInNewContext(program + '\n;({films:theaterFilms, books:theaterBooks})')
const soundtracks = new Set()
for (const [id, pages, lines] of [['exam', 16, 25], ['engagement', 14, 111]]) {
  const original = films[id]
  assert.equal(original.withLanguage('zh-TW'), original)
  assert.equal(original.withLanguage('unknown'), original)
  assert.equal(books[id].length, pages)
  assert.equal(original.art.frames.length, pages * 4)
  assert.equal(books[id].flatMap(chapter => chapter.panels).length, original.art.frames.length)
  for (const chapter of books[id]) {
    assert.ok(chapter.title && chapter.prose && chapter.panels.every(x => x.trim().length))
    assert.ok(chapter.panels.length >= 2)
  }
  for (const lang of ['en', 'ja', 'yue']) {
    const film = original.withLanguage(lang)
    assert.equal(film.language, lang)
    assert.equal(film.cues.length, lines)
    assert.equal(film.chapters.length, original.chapters.length)
    assert.equal(film.audio, 'theater/' + id + '/sound-' + lang + '.m4a')
    assert.ok(film.release && film.title && film.subtitle)
    film.cues.forEach(([a, b, text, , who], i) => {
      assert.ok(text.trim())
      assert.equal(a, original.cues[i][0])
      assert.equal(b, original.cues[i][1])
      if (who) assert.ok(film.speakers[who])
    })
    film.chapters.forEach(([time, chapter], i) => {
      assert.equal(time, original.chapters[i][0])
      assert.ok(chapter.trim())
    })
    if (id === 'engagement') {
      const words = film.cues.map(c => c[2])
      assert.deepEqual(words.slice(67, 89), words.slice(0, 22))
      assert.equal(film.cards[0][3], film.cards[2][3])
      assert.match(film.cards[1][3], /2027/)
      assert.match(film.cards[3][3], /2007/)
    }
    const seconds = Number(execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film.audio,
    ]))
    assert.ok(Math.abs(seconds - film.seconds) < 1 / film.fps, film.audio + ' duration ' + seconds)
    soundtracks.add(createHash('sha256').update(fs.readFileSync(film.audio)).digest('hex'))
  }
  console.log(id, pages, 'chapters,', pages * 4, 'panels,', lines, 'cues per voice track')
}
assert.equal(soundtracks.size, 6)
assert.deepEqual(Array.from(books.engagement, p => p.ending).filter(Boolean), ['完結？！', '完結？！', '完！！！'])
