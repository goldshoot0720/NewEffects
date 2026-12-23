// Run from the repository root with Node and ffprobe.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')

const html = fs.readFileSync('theater.html', 'utf8')
const src = [...html.matchAll(/src="(theater\/[\w-]+\.js)(?:\?[^"]*)?"/g)].map(m => m[1])
const program = src.slice(0, src.indexOf('theater/player.js')).map(f => fs.readFileSync(f, 'utf8')).join('\n')
const { films, books, bookPages } = vm.runInNewContext(program +
  '\n;({films:theaterFilms, books:theaterBooks, bookPages:theaterBookPages})')
const soundtracks = new Set()
{
  const id = 'yearbook-talk'
  const film = films[id]
  const { art, cues, chapters, credits, fps, seconds } = film
  const book = bookPages(id, film)
  assert.equal(book.length, 10)
  assert.equal(chapters.length, book.length + 1)
  let cut = 0
  for (const [i, page] of book.entries()) {
    assert.equal(page.title, chapters[i][1])
    assert.equal(art.frames[cut] / fps, chapters[i][0])
    assert.ok(page.prose && page.panels.every(line => line.trim()))
    cut += page.panels.length
  }
  assert.equal(cut, 45)
  assert.equal(art.frames.length, cut)
  assert.equal(art.camera.length, cut)
  for (const [sheet] of [...art.camera, ...credits.images]) {
    const path = 'theater/' + id + '/' + art.names[sheet] + '.webp'
    assert.ok(fs.existsSync(path), path)
  }
  const [opening, birthday] = cues
  assert.equal(opening[2], '歡迎收看鋒兄劇場。' + film.title + '。')
  assert.match(book[0].panels[0], /^歡迎收看鋒兄劇場/)
  assert.match(book[0].prose, /書架最下層.*彎下腰/)
  assert.match(chapters[0][2], /書架最下層/)
  assert.ok(cues.some(row => row[4] === 'B' && row[2].includes('書架底層') && book[1].prose.includes(row[2])))
  assert.equal(opening[4], 'N')
  assert.equal(film.titleEnd, birthday[0])
  assert.doesNotMatch([film.subtitle, film.welcomeTitle, ...chapters[0].slice(1, 3)].join(''), /2021|33 歲/)
  assert.equal(art.frames[1], birthday[0])
  assert.match(birthday[2], /2021 年.*33 歲/)
  const lines = cues.filter(row => !row[5]).map(row => row[2])
  assert.ok(lines.includes('12 班，小毛的班，剛好 33 位學生！'))
  assert.ok(lines.includes('5 班配 12 班，和 12 班配 5 班，是同一組。'))
  assert.ok(lines.includes('小毛老師。'))
  assert.equal(lines[55], '可以，你想要多少都可以。上千萬、上億都可以。')
  assert.match(lines.at(-3), /2027 年，我就 39 歲了/)
  assert.equal(lines.at(-1), '12 班，小毛的班。')
  for (const [i, [a, b, text, , speaker]] of cues.entries()) {
    assert.ok(a < b && b <= (cues[i + 1]?.[0] ?? film.frameCount), text)
    assert.ok(text && film.speakers[speaker])
  }
  assert.equal(credits.start / fps, chapters.at(-1)[0])
  assert.deepEqual([...credits.cast], ['鋒兄', '國中畢業紀念冊', '旁白'])
  assert.equal(credits.subtitle.length, 0)
  assert.equal(credits.production, '使用 GPT-6.3 Astra 製作影片')
  assert.equal(film.props[2], 'lowerShelf')
  assert.equal(film.props[25], 'rainPortrait')
  assert.equal(film.curtainProp, 'book')
  assert.equal(credits.images.length % 4, 0)
  const end = credits.start + credits.step * credits.images.length / 2
  assert.equal(credits.castEnd, (credits.start + end) / 2)
  assert.equal(end, Math.round(seconds * fps))
  const actual = Number(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'theater/' + id + '/sound.m4a',
  ]))
  assert.ok(Math.abs(actual - seconds) < 1 / fps)
  const umbrellas = { 'zh-TW': '粉紅色的雨傘', en: 'pink umbrella', ja: 'ピンクの傘',
    yue: '粉紅色遮', nan: '粉紅色的雨傘', hak: '粉紅色个遮仔' }
  assert.deepEqual([...film.languages], Object.keys(umbrellas))
  for (const [lang, umbrella] of Object.entries(umbrellas)) {
    const dub = film.withLanguage(lang)
    assert.equal(dub.language, lang)
    assert.equal(dub.cues.length, 74)
    assert.equal(dub.cues[42][0], dub.art.frames[25])
    assert.ok(dub.cues[42][2].includes(umbrella), lang)
    assert.equal(dub.titleEnd, dub.cues[1][0])
    assert.equal(dub.credits.cast.length, 3)
    assert.deepEqual(Array.from(dub.cues.slice(-4), c => c[5]),
      ['creditTitle', 'creditCast', 'creditWriter', 'creditProduction'])
    assert.match(dub.credits.production, /GPT-6\.3 Astra/)
    assert.equal(dub.art.frames.length, 45)
    assert.equal(dub.chapters.length, 11)
    dub.cues.forEach(([a, b, text, , who], i) => {
      assert.equal(who, cues[i][4])
      assert.ok(text.trim() && a < b && b <= (dub.cues[i + 1]?.[0] ?? dub.frameCount), lang + ' ' + i)
      const mid = (cues[i][0] + cues[i][1]) / (2 * fps)
      const translated = dub.translateTime(film, mid)
      if (i < lines.length) assert.ok(Math.abs(translated * fps - (a + b) / 2) < .001)
      assert.ok(Math.abs(film.translateTime(dub, translated) - mid) < .001)
    })
    if (lang === 'nan' || lang === 'hak') {
      assert.match(dub.voiceCredit, /優聲學/)
      assert.ok(dub.cues.at(-1)[2].includes(dub.voiceCredit))
    } else {
      const pages = bookPages(id, dub)
      assert.equal(pages.length, 10)
      assert.equal(pages.flatMap(p => p.panels).length, 45)
      assert.ok(pages[6].panels.at(-1).includes(umbrella))
      for (const index of [6, 8]) assert.ok(pages[index].prose.includes(umbrella), lang + ' ' + index)
    }
    if (lang === 'zh-TW') continue
    const duration = Number(execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dub.audio,
    ]))
    assert.ok(Math.abs(duration - dub.seconds) < 1 / fps)
  }
  console.log(id, book.length, 'chapters,', cut, 'panels,', cues.length, 'cues,', credits.images.length / 2, 'credit pairs')
}
for (const [id, pages, lines] of [['exam', 16, 25], ['engagement', 18, 148]]) {
  const original = films[id]
  assert.deepEqual(bookPages(id, original), books[id])
  assert.equal(original.withLanguage('zh-TW'), original)
  assert.equal(original.withLanguage('unknown'), original)
  assert.equal(books[id].length, pages)
  assert.equal(original.art.frames.length, id === 'exam' ? 64 : 91)
  assert.equal(books[id].flatMap(chapter => chapter.panels).length, original.art.frames.length)
  for (const chapter of books[id]) {
    assert.ok(chapter.title && chapter.prose && chapter.panels.every(x => x.trim().length))
    assert.ok(chapter.panels.length >= 2)
  }
  const languages = ['en', 'ja', 'yue', 'nan', 'hak']
  for (const lang of languages) {
    const film = original.withLanguage(lang)
    const translated = bookPages(id, film)
    assert.equal(translated.length, pages)
    translated.forEach(({ title, prose, panels, ending }, i) => {
      const context = id + ' ' + lang + ' page ' + (i + 1)
      assert.equal(panels.length, books[id][i].panels.length, context + ' storyboard alignment')
      assert.equal(Boolean(ending), Boolean(books[id][i].ending), context + ' ending')
      for (const text of [title, prose, ...panels]) {
        assert.ok(text?.trim(), context + ' missing text')
        assert.doesNotMatch(text, /undefined|\||^›|›$/, context)
      }
    })
    assert.equal(film.language, lang)
    assert.equal(film.cues.length, lines)
    assert.equal(film.chapters.length, original.chapters.length)
    assert.equal(film.audio, 'theater/' + id + '/sound-' + lang + '.m4a')
    assert.ok(film.release && film.title && film.subtitle)
    const aten = lang === 'nan' || lang === 'hak'
    film.cues.forEach(([a, b, text, , who], i) => {
      assert.ok(text.trim())
      if (aten && film.cues[i][5] === 'creditProduction') {
        assert.equal(a, original.cues[i][0])
        assert.ok(b > original.cues[i][1] && b <= film.seconds * film.fps)
        assert.ok(text.includes((lang === 'nan' ? '台語' : '客語') + '配音由宏正自動科技優聲學提供'))
      } else assert.deepEqual([a, b], Array.from(original.cues[i].slice(0, 2)))
      if (who) assert.ok(film.speakers[who])
    })
    film.chapters.forEach(([time, chapter], i) => {
      assert.equal(time, original.chapters[i][0])
      assert.ok(chapter.trim())
    })
    if (id === 'engagement') {
      const { credits } = film
      const spokenCredit = key => film.cues.findLast(c => c[5] === key)[2]
      assert.equal(credits.title, spokenCredit('creditTitle'))
      assert.equal(credits.castHeading, { en: 'Cast', ja: 'キャスト', yue: '演員表', nan: '演員表', hak: '演員表' }[lang])
      assert.equal(credits.cast.length, 6)
      for (const role of credits.cast) assert.ok(spokenCredit('creditCast').toLowerCase().includes(role.toLowerCase()))
      assert.equal(credits.writer, spokenCredit('creditWriter'))
      assert.equal(credits.production, spokenCredit('creditProduction'))
      assert.equal(credits.subtitle.join('').replaceAll(' ', ''),
        ['premise', 'stepmom', 'twist'].map(spokenCredit).join('').replaceAll(' ', ''))
      assert.ok(film.chapters.at(-1)[2].includes(credits.writer))
      assert.equal(credits.castEnd, original.credits.castEnd)
      assert.equal(credits.images, original.credits.images)
      // Exercise the actual drawing function to catch references to the original language.
      const drawn = []
      const context = new Proxy({
        fillText: text => drawn.push(text),
        createLinearGradient: () => ({ addColorStop() {} }),
      }, { get: (target, key) => target[key] ?? (() => {}) })
      const canvas = { width: 1280, height: 720, getContext: () => context }
      film.drawCredits(canvas, credits.castEnd - 1, () => null)
      assert.deepEqual(drawn.splice(0), [film.title, ...credits.subtitle, credits.castHeading, credits.cast.join('　　')])
      film.drawCredits(canvas, credits.castEnd, () => null)
      assert.deepEqual(drawn, [film.title, credits.writer, credits.production,
        ...(aten ? ['語音使用　優聲學　銀質會員'] : [])])
      const cues = film.cues.filter(cue => !cue[5])
      const blessing = { en: 'Wishing you both happiness.', ja: 'お二人とも、お幸せに。', yue: '祝兩位幸福。', nan: '祝兩位幸福。', hak: '祝兩位幸福。' }
      assert.equal(new Set(film.cues.map(c => c[4])).size, 6)
      assert.equal(film.speakers.W, credits.cast[3])
      assert.deepEqual(Array.from(cues.filter(c => c[4] === 'W'), c => c[2]), [blessing[lang]])
      assert.equal(cues[98][4], 'W')
      assert.equal(cues[116][4], 'J')
      assert.match(cues[117][2], /芷萱|Zhixuan/)
      assert.match(cues[118][2], /fiancée|婚約者|未婚妻/)
      assert.match(cues[119][2], /first love|初恋|初戀/)
      const lastQuestion = {
        en: 'Do I have to wait until 2027 to be his fiancée?',
        ja: '2027年まで待たないと、彼の婚約者になれないの……？',
        yue: '唔通要等到2027年，我先可以做佢嘅未婚妻……？',
        nan: '敢講愛到 2027 年，我才會當做伊的未婚妻……？',
        hak: '敢講愛到 2027 年，厓正做得做佢个未婚妻……？',
      }
      assert.equal(cues.at(-1)[4], 'Z')
      assert.equal(cues.at(-1)[2].replace('\n', lang === 'en' ? ' ' : ''), lastQuestion[lang])
      const words = cues.map(c => c[2])
      assert.match(words[8], /lottery luck|くじ運|偏財運/)
      assert.match(words[7], /lottery luck|くじ運|偏財運/)
      assert.equal(words.filter(word => word === words[7]).length, 2)
      const spoken = cues.slice(0, 24).filter(cue => !cue[3])
      assert.deepEqual(Array.from(words.slice(69, 90)), Array.from(spoken, cue => cue[2]))
      assert.equal(cues.filter(cue => cue[3]).length, 3)
      for (const i of [6, 13, 16]) {
        assert.ok(cues[i][3] && cues[i][4] === 'F')
        assert.equal(words.filter(word => word === words[i]).length, 1)
      }
      assert.equal(film.cards[0][3], film.cards[2][3])
      assert.match(film.cards[1][3], /2027/)
      assert.match(film.cards[3][3], /2007/)
      const years = film.cues.filter(c => c[5]?.startsWith('year'))
      assert.equal(years[1][2], years[0][2].replace('2027', '2007'))
    }
    const seconds = Number(execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', film.audio,
    ]))
    assert.ok(Math.abs(seconds - film.seconds) < 1 / film.fps, film.audio + ' duration ' + seconds)
    soundtracks.add(createHash('sha256').update(fs.readFileSync(film.audio)).digest('hex'))
  }
  console.log(id, pages, 'chapters,', original.art.frames.length, 'panels,', lines, 'cues per voice track')
}
assert.equal(soundtracks.size, 10)
const duet = films.duet
assert.equal(duet.withLanguage('unknown'), duet)
for (const code of ['zh-TW', 'nan', 'hak', 'en', 'ja', 'yue']) {
  const track = duet.withLanguage(code)
  assert.equal(track.language, code)
  assert.equal(track.cues, duet.cues)
  assert.equal(track.audio, 'theater/duet/sound-' + code + '.m4a')
  const seconds = Number(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', track.audio,
  ]))
  assert.ok(Math.abs(seconds - duet.seconds) < 1 / duet.fps)
  soundtracks.add(createHash('sha256').update(fs.readFileSync(track.audio)).digest('hex'))
}
assert.equal(soundtracks.size, 16)
assert.deepEqual(Array.from(books.engagement, p => p.ending).filter(Boolean), ['完結？！', '完結？！', '完！！！'])
const dialogue = films.engagement.cues.filter(cue => !cue[5])
const classroom = books.engagement.at(-1)
for (const [, , line] of dialogue.slice(-3)) {
  const text = line.replace('\n', '')
  assert(classroom.prose.includes(text))
  assert(classroom.panels.some(panel => panel.endsWith(text)))
}
const father = books.engagement[4]
for (const text of [father.prose, father.panels.join('')]) {
  assert.match(text, /印尼籍.*還沒滿周歲/s)
  assert.match(text, /獨自回到了印尼/)
}
for (const lang of ['en', 'ja', 'yue', 'nan', 'hak']) {
  const film = films.engagement.withLanguage(lang)
  const chapter = bookPages('engagement', film)[4]
  const indonesia = /印尼|Indonesi|インドネシア/
  for (const i of [38, 40]) {
    assert.match(film.cues[i][2], indonesia)
  }
  for (const panel of chapter.panels.slice(0, 2)) assert.match(panel, indonesia)
  assert.match(chapter.prose, indonesia)
}
const ending = books.engagement[14]
for (const text of [ending.prose, ending.panels.join('')]) {
  assert.match(text, /我可是鋒兄的高一同班同學芷萱，/)
}
const panels = books.engagement.flatMap(chapter => chapter.panels)
assert.equal(panels.filter(text => text === '另一個女人›祝兩位幸福。').length, 1)
assert(books.engagement.some(chapter => chapter.prose.includes('「祝兩位幸福。」')))
assert.equal(panels.filter(line => line === '鋒兄›我看還是交由偏財運來決定吧。').length, 2)
assert.equal(panels.filter(line => line === '芷萱›比起偏財運，那你幹嘛把兩張桌子併在一起？').length, 2)
assert.deepEqual(Array.from(panels.filter(text => text.startsWith('鋒兄（心裡話）›'))),
  [6, 13, 16].map(i => '鋒兄（心裡話）›' + dialogue[i][2]))
