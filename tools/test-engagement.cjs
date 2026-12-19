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
assert.equal(panels.length, 44)
assert.equal(art.camera.length, panels.length)
assert.equal(cues.length, 85)
assert.equal(chapters.length, 22)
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
assert.equal(cards[2][1], panels[40])
assert.equal(cards[3][0], panels[40])
assert.equal(cards[4][1], frames)

const text = (from, to) => cues.filter(([a]) => a >= from && a < to).map(cue => cue[2]).join('')
assert.match(text(0, panels[32]), /訂婚第七年.*退婚吧.*另一個女人.*女兒.*她媽媽就走了.*我願意當她的繼母.*我答應妳/)
assert.match(text(panels[32], panels[40]), /2027 年.*做人成功.*我們結婚.*親媽/)
assert.match(text(panels[40], frames), /2007 年.*畢業前夕.*九班一號，江同學！當初要是如果沒有你，老娘就不需要等到 2027 年！/)
assert(chapters.at(-1)[4].includes('J'))
assert(chapters.every(([start, , , , cast]) => !cast.includes('P') || (start >= panels[16] / fps && start < panels[32] / fps)))
console.log('退婚流', frames, 'frames,', panels.length, 'shots,', cues.length, 'lines')
