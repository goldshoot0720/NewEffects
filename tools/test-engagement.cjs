// Run from the repository root with Node and ffprobe.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')

const html = fs.readFileSync('theater.html', 'utf8')
const files = [...html.matchAll(/src="(theater\/[\w-]+\.js)"/g)].map(m => m[1])
assert(files.indexOf('theater/engagement.js') < files.indexOf('theater/player.js'))
const program = files.slice(0, files.indexOf('theater/player.js')).map(file => fs.readFileSync(file, 'utf8')).join('\n')
const film = vm.runInNewContext(program + '\ntheaterFilms.engagement')
assert(film.story && film.title === '退婚流')
const { panels, chapters, cues, art, fps } = film
const frames = Math.ceil(film.seconds * fps)
const duration = Number(execFileSync('ffprobe', [
  '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'theater/engagement/sound.m4a',
]))
assert(Math.abs(duration * fps - frames) < 1, 'soundtrack and pictures must end together')
assert.equal(panels.length, 60)
assert.equal(art.frames.length, 73)
assert.equal(art.camera.length, art.frames.length)
assert.equal(cues.length, 116)
assert.equal(chapters.length, 30)
assert.equal(panels[0], 0)
assert(panels.every(frame => art.frames.includes(frame)))
const pictureAt = frame => art.camera[art.frames.findLastIndex(start => start <= frame)]
assert.deepEqual(pictureAt(cues[90][0]), pictureAt(2325))
assert.deepEqual(pictureAt(cues[91][0] - 1), pictureAt(2325))
assert.equal(art.names[pictureAt(cues[91][0])[0]], 'together')
assert.equal(art.names[pictureAt(701)[0]], 'desks')
assert.equal(art.names[pictureAt(1165)[0]], 'windfall')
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
  assert(scene[4].includes(who), scene[1] + ' / ' + words)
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
assert.equal(cards[4][1], frames)

const text = (from, to) => cues.filter(([a]) => a >= from && a < to).map(cue => cue[2]).join('')
assert.match(text(0, panels[32]), /我連續中了三次，每次十五萬！.*訂婚第七年.*退婚吧.*另一個女人.*女兒.*她媽媽就走了.*我願意當她的繼母.*我答應妳/)
const firstTimeline = text(panels[32], panels[52])
assert.match(firstTimeline, /2027 年.*高中畢業二十年.*我連續中了三次，每次十五萬！.*訂婚.*做人成功.*我們結婚.*生下了小企鵝.*親媽/)
assert.doesNotMatch(firstTimeline, /2007 年|畢業前夕|江同學/)
assert.match(text(panels[52], frames), /2007 年.*畢業前夕.*九班一號，江同學！當初要是如果沒有你，老娘就不需要等到 2027 年！/)
assert(chapters.at(-1)[4].includes('J'))
assert.equal(film.speakers.J, '江同學')
assert.equal(Array.from(cues.slice(-4), cue => cue[4]).join(''), 'JZZZ')
assert.equal(text(panels[56], cards.at(-1)[0]),
  '你到底是誰？我可是鋒兄的高一同班同學芷萱，同時也是鋒兄未來的未婚妻。而你只不過是鋒兄的初戀而已。')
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
console.log('退婚流', frames, 'frames,', art.frames.length, 'shots,', cues.length, 'lines')
