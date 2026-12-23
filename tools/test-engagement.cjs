// Run from the repository root with Node, FFmpeg and ffprobe.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')

const html = fs.readFileSync('theater.html', 'utf8')
const files = [...html.matchAll(/src="(theater\/[\w-]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1])
assert(files.indexOf('theater/engagement.js') < files.indexOf('theater/player.js'))
const program = files.slice(0, files.indexOf('theater/player.js')).map(file => fs.readFileSync(file, 'utf8')).join('\n')
const film = vm.runInNewContext(program + '\ntheaterFilms.engagement')
assert(film.story && film.title === '退婚流')
const { panels, chapters, art, fps, credits } = film
const cues = film.cues.filter(cue => !cue[5])
const frames = Math.ceil(film.seconds * fps)
const duration = Number(execFileSync('ffprobe', [
  '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'theater/engagement/sound.m4a',
]))
assert(Math.abs(duration * fps - frames) < 1, 'soundtrack and pictures must end together')
assert.equal(panels.length, 70)
assert.equal(art.frames.length, 91)
assert.equal(art.camera.length, art.frames.length)
// The film can cut to the guests without shifting a single narrated comic panel.
const movie = film.movieArt
assert.equal(movie.frames.length, movie.camera.length)
assert.deepEqual({ ...film.stageCast }, { Z: 4, W: 6, J: 2 })
assert(movie.frames.every((frame, i) => frame > (movie.frames[i - 1] ?? -1)))
art.frames.forEach((frame, i) => assert.deepEqual(movie.camera[movie.frames.indexOf(frame)], art.camera[i]))
const guests = movie.camera.filter(([sheet]) => movie.names[sheet] === 'guests')
assert.deepEqual(Array.from(guests, shot => (shot[5] > .5 ? 1 : 0) + (shot[6] > .5 ? 2 : 0)), [0, 1, 2, 3])
// Verify the actual inputs consumed by the native renderer, including its credits.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'engagement-'))
try {
  const out = path.join(temp, 'episode.json')
  for (const edition of ['metal', 'art']) {
    execFileSync(process.execPath, ['tools/metal-theater/prepare.cjs', 'engagement', out], {
      env: { ...process.env, EDITION: edition, DUB: 'zh-TW' },
    })
    const stage = JSON.parse(fs.readFileSync(out, 'utf8'))
    assert.equal(stage.credits.start, credits.start)
    if (edition === 'metal') {
      assert.equal(stage.sheets, undefined)
      assert.equal(stage.camera, undefined)
      assert.equal(stage.movieArt, undefined)
      assert.equal(stage.credits.images.length, 0)
      assert.deepEqual(stage.panels, Array.from(panels))
    } else {
      assert.deepEqual(stage.sheets, Array.from(movie.names))
      assert.equal(stage.camera.length, movie.frames.length)
      assert.equal(stage.credits.images.length, credits.images.length)
    }
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
for (const lang of ['zh-TW', 'nan', 'hak', 'en', 'ja', 'yue']) {
  const dubbed = film.withLanguage(lang)
  assert.equal(dubbed.illustratedRelease, 'pv-feng-engagement-art-2026-12-24')
  assert.notEqual(dubbed.release, dubbed.illustratedRelease)
  assert.deepEqual(dubbed.stageCast, film.stageCast)
  assert.deepEqual(dubbed.movieArt.frames, movie.frames)
}
assert.equal(cues.length, 132)
assert.equal(chapters.length, 36)
for (const i of [4, 21]) {
  assert.equal(chapters[i][5], 'calendar')
  assert.match(chapters[i][2], /2027 年 13 月 32 日/)
}
assert(cues.some(cue => cue[2] === '你問我，男主角是同一個人嗎？！' && cue[4] === 'Z'))
assert.equal(panels[0], 0)
assert(panels.every(frame => art.frames.includes(frame)))
const pictureAt = frame => art.camera[art.frames.findLastIndex(start => start <= frame)]
assert.deepEqual(pictureAt(cues[90][0]), pictureAt(panels[10]))
assert.deepEqual(pictureAt(cues[91][0] - 1), pictureAt(panels[10]))
assert.equal(art.names[pictureAt(cues[91][0])[0]], 'together')
assert.equal(art.names[pictureAt(cues[7][0])[0]], 'desks')
assert.equal(art.names[pictureAt(cues[13][0])[0]], 'windfall')
for (const name of art.names) assert(fs.statSync('theater/engagement/' + name + '.webp').size > 0)
assert(fs.existsSync('theater/metal/engagement.webp'))
assert(art.names.includes(film.poster[0]))
panels.forEach((cut, i) => {
  const next = panels[i + 1] ?? frames
  assert(cut < next && cues.some(([a, b]) => a >= cut && b <= next))
  if (i % 2 === 0) assert.equal(chapters[i / 2][0], cut / fps)
})
art.frames.forEach((cut, i) => {
  assert(cut < (art.frames[i + 1] ?? frames))
  const [sheet, x, y, from, to, left, top, w, h] = art.camera[i]
  assert(art.names[sheet] && w > 0 && h > 0 && from > 0 && to > 0)
  assert([x, y, from, to, left, top, left + w, top + h].every(n => n >= 0 && n <= 1))
})
cues.forEach(([a, b, words, , who], i) => {
  assert(words && film.speakers[who])
  assert(a >= (cues[i - 1]?.[1] ?? 0) && a < b && b <= frames)
  const scene = chapters.findLast(([start]) => start <= a / fps)
  assert(who === 'N' || scene[4].includes(who), scene[1] + ' / ' + words)
})
// Both false endings and the final card must survive seeking and fit between lines.
const { cards } = film
assert.deepEqual(Array.from(cards, card => card[3]), [
  '完結？！', '回到 2027 年', '完結？！', '回到 2007 年', '完！！！',
])
cards.forEach(([start, end], i) => {
  assert(start >= (cards[i - 1]?.[1] ?? 0) && end - start >= 2 * fps && end <= frames)
  assert(!cues.some(([a, b]) => a < end && b > start))
})
assert.equal(cards[0][1], panels[32])
assert.equal(cards[1][0], panels[32])
assert.equal(cards[2][1], panels[52])
assert.equal(cards[3][0], panels[52])
assert.equal(cards[4][1], credits.start)

const text = (from, to) => cues.filter(([a]) => a >= from && a < to).map(cue => cue[2]).join('')
assert.match(text(0, panels[32]), /我連續中了三次，每次十五萬！.*訂婚第七年.*退婚吧.*印尼籍女子.*女兒.*她媽媽就獨自回到了印尼.*我願意當她的繼母.*我答應妳/)
assert.equal(text(panels[17], panels[18]), '女兒還沒滿周歲，她媽媽就獨自回到了印尼。拉著行李箱，一去就沒回來。')
const firstTimeline = text(panels[32], panels[52])
assert.match(firstTimeline, /2027 年.*高中畢業二十年.*我連續中了三次，每次十五萬！.*訂婚.*做人成功.*我們結婚.*生下了小企鵝.*親媽/)
assert.match(firstTimeline, /她漂亮嗎？沒有妳漂亮。.*成了她的親媽。/)
assert.equal(cues.filter(cue => cue[2] === '快叫他過來，坐我們中間！').length, 2)
assert.doesNotMatch(firstTimeline, /2007 年|畢業前夕|江同學/)
assert.match(text(panels[52], frames), /2007 年.*畢業前夕.*九班一號，江同學！當初要是如果沒有妳，老娘就不需要等到 2027 年！/)
assert(chapters.at(-2)[4].includes('J'))
assert.equal(film.speakers.J, '江同學')
assert.equal(Array.from(cues.slice(116, 120), cue => cue[4]).join(''), 'JZZZ')
assert.equal(text(panels[56], panels[60]),
  '妳到底是誰？我可是鋒兄的高一同班同學芷萱，同時也是鋒兄未來的未婚妻。而妳只不過是鋒兄的初戀而已。')
assert.match(text(0, panels[4]), /你要不要跟我交往？我看這個女人瘋了吧！我看還是交由偏財運來決定吧。比起偏財運，那你幹嘛把兩張桌子併在一起？/)
assert.match(firstTimeline, /你要不要跟我交往？我看還是交由偏財運來決定吧。比起偏財運，那你幹嘛把兩張桌子併在一起？/)
assert.deepEqual(Array.from(cues[7].slice(3)), ['', 'F'])
// Feng's three thoughts belong exclusively to the original timeline.
assert.deepEqual(Array.from(cues.keys()).filter(i => cues[i][3]), [6, 13, 16])
for (const i of [6, 13, 16]) assert.equal(cues[i][3], '鋒兄（心裡話）')
assert.match(text(0, panels[6]), /多少？真是太神奇了！莫非芷萱對我帶財？我連續中了三次，每次十五萬！/)
assert.match(firstTimeline, /多少？我連續中了三次，每次十五萬！/)
assert.doesNotMatch(firstTimeline, /帶財|女人瘋了吧|是真愛/)
// Removing the three asides must also remove the waits before the replies.
for (const i of [75, 81, 83]) {
  const gap = cues[i][0] - cues[i - 1][1]
  assert(gap >= 0 && gap <= fps / 2, 'Unexpected pause before ' + cues[i][2])
}
for (let i = 0; i < 10; i++) {
  if (i !== 3) assert.deepEqual(pictureAt(panels[34 + i]), pictureAt(panels[i]))
}
assert.deepEqual(pictureAt(cues[75][0]), pictureAt(cues[7][0]))
assert.deepEqual(pictureAt(cues[83][0]), pictureAt(cues[17][0]))
const spoken = cues.slice(0, 24).filter(cue => !cue[3])
assert.equal(spoken.length, 21)
spoken.forEach(([a, b, ...line], i) => {
  const [start, end, ...repeated] = cues[69 + i]
  assert.equal(end - start, b - a)
  assert.deepEqual(repeated, line)
})
const reprise = text(panels[48], panels[52])
assert.match(reprise, /女兒小企鵝.*媽媽，第一排.*媽媽，明天的便當.*坐我們中間/)
assert.doesNotMatch(reprise, /阿姨|繼母/)
for (const [i, source] of [20, 21, 24, 31].entries()) {
  assert.deepEqual(pictureAt(panels[i + 48]), pictureAt(panels[source]))
}
assert(chapters.every(([start, , , , cast]) => !cast.includes('P') ||
  (start >= panels[16] / fps && start < panels[32] / fps) ||
  (start >= panels[48] / fps && start < panels[52] / fps)))
assert.equal(cues[97][3], '')
assert.equal(film.speakers.W, '另一個女人')
assert.equal(cues.filter(row => row[4] === 'W').length, 1)
assert.deepEqual(Array.from(cues[98]), [10728, 10773, '祝兩位幸福。', '', 'W'])
assert.match(firstTimeline, /至於另一個女人……祝兩位幸福。她漂亮嗎？/)
assert.equal(art.frames[art.frames.findLastIndex(frame => frame <= cues[98][0])], cues[98][0])
assert.equal(cues[120][4], 'N')
assert.match(cues[120][2], /撞見芷萱/)
assert.deepEqual(cues.slice(123, 129).map(c => c.slice(2)), cues.slice(114, 120).map(c => c.slice(2)))
assert.equal(cues[129][2], '什麼未婚妻、初戀、2027 年？\n妳到底是在自說自話什麼？')
assert.equal(cues[130][2], '反正輪不到妳芷萱插手！')
assert.equal(cues[131][2], '難道要等到 2027 年，我才能當他的未婚妻……？')
const announcements = film.cues.filter(c => c[5])
assert(announcements.every(c => c[4] === 'N'))
assert.deepEqual(Array.from(announcements.filter(c => c[5] === 'continue'), c => c[2]),
  ['還沒有完結，請繼續看下去。', '還沒有完結，請繼續看下去。'])
for (const index of [0, 2]) assert.equal(cards[index][3], '完結？！')
assert.deepEqual(Array.from(announcements.filter(c => c[5].startsWith('year')), c => c[2]),
  ['平行時空，回到 2027 年。', '平行時空，回到 2007 年。'])
for (const [i, kind] of ['continue', 'year2027', 'continue', 'year2007', 'finale'].entries()) {
  const [a, b] = cards[i]
  assert.deepEqual(Array.from(announcements.filter(c => c[0] >= a && c[1] <= b), c => c[5]), [kind])
}
assert.deepEqual(Array.from(credits.cast), ['鋒兄', '芷萱', '小企鵝', '另一個女人', '江同學', '旁白'])
assert.equal(credits.images.length, 65)
assert.equal(credits.step, 1.5 * fps)
assert.equal(frames, credits.start + Math.ceil(credits.images.length / 2) * credits.step)
assert(Math.abs(2 * credits.castEnd - credits.start - frames) <= 1)
const ed = film.cues.filter(c => c[0] >= credits.start)
assert.deepEqual(Array.from(ed, c => c[5]),
  ['creditTitle', 'premise', 'stepmom', 'twist', 'creditCast', 'creditWriter', 'creditProduction'])
assert.equal(ed.slice(1, 4).map(c => c[2]).join(''), credits.subtitle.join(''))
assert.equal(ed[4][2], '演員表：' + credits.cast.join('、') + '。')
assert(ed[4][1] <= credits.castEnd && ed[5][0] >= credits.castEnd && ed[6][1] <= frames)
assert.deepEqual(Array.from(ed.slice(5), c => c[2]), [credits.writer, credits.production])
assert(film.cues.every(([a, b], i) => a < b && (!i || a >= film.cues[i - 1][1])))
// On Android WebView a shadowed stroke can clip the rest of the title frame.
const strokes = []
const titleContext = new Proxy({
  createLinearGradient() { return { addColorStop() {} } },
  stroke() { strokes.push(this.shadowBlur) },
}, { get: (target, key) => target[key] ?? (() => {}) })
film.drawDialogue(titleContext, 2, 2 * fps, 0, false, true)
assert.deepEqual(strokes, [0, 0, 0], 'Keep shadows off the thread and ring outlines')
// The two lines about Indonesia belong to Feng. Do not paint a second location label.
for (const lang of ['zh-TW', 'nan', 'hak', 'en', 'ja', 'yue']) {
  const dub = film.withLanguage(lang)
  for (const index of [38, 40]) {
    const [frame, , line, , role] = dub.cues[index]
    assert.equal(role, 'F')
    for (const cc of [false, true]) {
      const drawn = []
      titleContext.fillText = (text, x, y) => {
        assert.ok(y > 500, lang + ' unexpected upper caption')
        drawn.push(text)
      }
      dub.drawDialogue(titleContext, frame / fps, frame, 17, cc, true)
      assert.deepEqual(drawn, cc ? [dub.speakers.F, ...line.split('\n')] : [])
    }
  }
}
console.log('退婚流', frames, 'frames,', art.frames.length, 'comic panels,', movie.frames.length, 'shots,', cues.length, 'lines')
