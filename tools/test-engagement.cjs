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
assert.equal(art.camera.length, panels.length)
assert.equal(cues.length, 114)
assert.equal(chapters.length, 30)
assert.equal(panels[0], 0)
assert.deepEqual(panels, art.frames)
for (const name of art.names) assert(fs.statSync('theater/engagement/' + name + '.webp').size > 0)
assert(fs.existsSync('theater/metal/engagement.webp'))
assert(art.names.includes(film.poster[0]))
panels.forEach((cut, i) => {
  const next = panels[i + 1] ?? frames
  assert(cut < next && cues.some(([a, b]) => a >= cut && b <= next))
  const [sheet, x, y, from, to, left, top, w, h] = art.camera[i]
  assert(art.names[sheet] && w > 0 && h > 0 && from > 0 && to > 0)
  assert([x, y, from, to, left, top, left + w, top + h].every(n => n >= 0 && n <= 1))
  if (i % 2 === 0) assert.equal(chapters[i / 2][0], cut / fps)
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
// Feng's three thoughts belong exclusively to the original timeline.
assert.deepEqual(Array.from(cues.keys()).filter(i => cues[i][3]), [6, 12, 15])
for (const i of [6, 12, 15]) assert.equal(cues[i][3], '鋒兄（心裡話）')
assert.match(text(0, panels[6]), /多少？真是太神奇了！莫非芷萱對我帶財？我連續中了三次，每次十五萬！/)
assert.match(firstTimeline, /多少？我連續中了三次，每次十五萬！/)
assert.doesNotMatch(firstTimeline, /帶財|女人瘋了吧|是真愛/)
const pause = panels[6] - (panels[40] - panels[34])
for (let i = 0; i < 10; i++) {
  assert.equal(panels[34 + i] - panels[34], panels[i] - (i >= 6 ? pause : 0))
  assert.deepEqual(art.camera[34 + i], art.camera[i])
}
const spoken = cues.slice(0, 23).filter(cue => !cue[3])
assert.equal(spoken.length, 20)
for (let i = 0; i < spoken.length; i++) {
  const [a, b, ...line] = cues[68 + i]
  const delta = spoken[i][0] > cues[12][0] ? pause : 0
  assert.deepEqual([a - panels[34] + delta, b - panels[34] + delta, ...line], Array.from(spoken[i]))
}
const reprise = text(panels[48], panels[52])
assert.match(reprise, /女兒小企鵝.*媽媽，第一排.*媽媽，明天的便當.*坐我們中間/)
assert.doesNotMatch(reprise, /阿姨|繼母/)
for (const [i, source] of [20, 21, 24, 31].entries()) {
  assert.deepEqual(art.camera[i + 48], art.camera[source])
}
assert(chapters.every(([start, , , , cast]) => !cast.includes('P') ||
  (start >= panels[16] / fps && start < panels[32] / fps) ||
  (start >= panels[48] / fps && start < panels[52] / fps)))
console.log('退婚流', frames, 'frames,', panels.length, 'shots,', cues.length, 'lines')
