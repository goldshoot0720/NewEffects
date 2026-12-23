// Match the same shots and speaking roles to each recording's own timestamps.
function createYearbookTalk(dub) {
  const fps = 30
  const language = dub?.language ?? 'zh-TW'
  const original = [
    [12, 149, "N", "歡迎收看鋒兄劇場。我與國中畢業紀念冊的對話。", "shot-00"],
    [165, 249, "N", "2021 年，鋒兄過 33 歲生日。", "shot-01"],
    [269, 348, "F", "我的國中畢業紀念冊，原來在這裡！", "shot-02"],
    [356, 459, "F", "先找小毛的班。12 班……找到了！", "shot-03"],
    [479, 556, "F", "三十一、三十二、三十三。", "shot-04"],
    [564, 661, "F", "12 班，小毛的班，剛好 33 位學生！"],
    [669, 720, "F", "跟我今天的歲數一樣耶！"],
    [730, 759, "B", "你看見啦？", "shot-05"],
    [769, 874, "F", "誰在說話？桌子底下也沒人啊。", "shot-06"],
    [884, 1009, "B", "鋒兄，你把手挪開。你壓到我的嘴了。", "shot-07"],
    [1019, 1102, "F", "祢……祢是我的國中畢業紀念冊？", "shot-08"],
    [1112, 1202, "B", "你總算把我從書架底層找出來了。"],
    [1212, 1298, "N", "紅書籤輕輕一滑，替他留住了十二班。"],
    [1318, 1412, "F", "我來看看，還有哪幾班也是 33 個人。", "shot-09"],
    [1420, 1563, "F", "5 班，33 位。18 班，也是 33 位。", "shot-10"],
    [1573, 1672, "B", "還有一班。你剛剛翻過頭了。", "shot-11"],
    [1682, 1794, "F", "啊，23 班！也是 33 位。", "shot-12"],
    [1802, 1899, "F", "5 班、12 班、18 班、23 班。"],
    [1909, 2015, "B", "四個班，每班剛好都有 33 位學生。"],
    [2025, 2123, "N", "鋒兄拿起鉛筆，把四個班號抄在紙條上。"],
    [2143, 2214, "F", "我想起數學老師教的排列組合了。", "shot-13"],
    [2222, 2286, "F", "四個班號，每次挑兩個。"],
    [2296, 2419, "B", "5 班配 12 班，和 12 班配 5 班，是同一組。", "shot-14"],
    [2429, 2505, "F", "對，順序換了，還是那兩個班。"],
    [2515, 2572, "B", "那四個班能配出幾組？"],
    [2582, 2711, "F", "四選二，四乘三，再除以二。六組！", "shot-15"],
    [2719, 2806, "F", "5 和 12、5 和 18、5 和 23。", "shot-16"],
    [2814, 2885, "F", "12 和 18、12 和 23。"],
    [2893, 3013, "F", "最後，18 和 23。剛好六組。"],
    [3033, 3131, "F", "可是，這樣排一排，好像沒什麼意義。", "shot-17"],
    [3141, 3201, "B", "5 和 18，沒有意義。", "shot-18"],
    [3209, 3287, "B", "12 和 23，也沒有意義。"],
    [3297, 3381, "F", "等一下，祢怎麼就把這兩組劃掉了？", "shot-19"],
    [3391, 3519, "B", "我只說這兩組。還有四組，你再看看。"],
    [3539, 3651, "B", "先看 5 和 12。把「班」字遮住呢？", "shot-20"],
    [3661, 3727, "F", "五、十二……祢說的是職等？"],
    [3735, 3833, "F", "5 是委任第五職等，12 是簡任第十二職等！", "shot-21"],
    [3843, 3938, "B", "你剛剛不是說，這些數字沒意義嗎？"],
    [3948, 4039, "F", "那得看我有沒有本事，走完中間這段路啊。", "shot-22"],
    [4059, 4193, "B", "換 5 和 23。這回，把「班」字放回去。", "shot-23"],
    [4203, 4252, "F", "5 班，23 號？"],
    [4260, 4349, "F", "找到了。5 班 23 號！", "shot-24"],
    [4367, 4507, "F", "我記得她。下雨天，她總帶著一把粉紅色的雨傘。", "shot-25"],
    [4517, 4643, "N", "雨聲漸漸遠了。紅書籤碰了碰下一張紙條。"],
    [4663, 4820, "B", "12 和 18 呢？這次，兩個數字後面都加一個「屆」。", "shot-26"],
    [4830, 4925, "F", "第 12 屆台北市長，第 18 屆台北市議會。", "shot-27"],
    [4933, 5096, "F", "等一下，我只是翻本畢業紀念冊。怎麼翻到台北市政府去了？", "shot-28"],
    [5106, 5209, "B", "你自己說的。我可沒叫你去選！"],
    [5217, 5381, "B", "還剩 18 和 23。這回，一個用「屆」，一個用「任」。", "shot-29"],
    [5391, 5492, "F", "第 18 屆立法院，第 23 任總統副總統。", "shot-30"],
    [5512, 5603, "F", "我又不是台大的，我覺得這跟我沒什麼關係。", "shot-31"],
    [5611, 5781, "F", "5 班 23 號也不是台大的。我想，這事跟她也沒什麼關係。", "shot-32"],
    [5791, 5833, "B", "那你的下一代呢？", "shot-33"],
    [5843, 5951, "F", "至於我的下一代是不是台大的，那還是個未知數。", "shot-34"],
    [5959, 6015, "F", "祢可以給我錢栽培下一代嗎？", "shot-35"],
    [6025, 6183, "B", "可以，你想要多少都可以。上千萬、上億都可以。", "shot-36"],
    [6202, 6275, "N", "祂答得這麼快，鋒兄反倒愣住了。"],
    [6295, 6375, "B", "那你跟台大，到底有什麼關係？", "shot-37"],
    [6385, 6426, "F", "我只做到一件事。", "shot-38"],
    [6452, 6506, "F", "我在台大附近買了房子。"],
    [6526, 6613, "B", "鋒兄，12 班是哪位老師帶的？", "shot-39"],
    [6623, 6653, "F", "小毛老師。", "shot-40"],
    [6661, 6759, "F", "那我就把小毛老師的名字，寫在 12 班旁邊。", "shot-41"],
    [6767, 6848, "F", "我畫顆星星，下次一翻就找得到。", "shot-42"],
    [6858, 6878, "B", "鋒兄。", "shot-43"],
    [6888, 6905, "F", "嗯？"],
    [6923, 6956, "B", "生日快樂。"],
    [6966, 7086, "F", "謝啦。2027 年，我就 39 歲了。"],
    [7105, 7183, "B", "那時候，你還會先找哪一班？", "shot-44"],
    [7193, 7245, "F", "12 班，小毛的班。"],
    [7302, 7360, "N", "我與國中畢業紀念冊的對話。"],
    [7417, 7554, "N", "演員表。鋒兄、國中畢業紀念冊、旁白。"],
    [7662, 7706, "N", "編劇，鋒兄。"],
    [7750, 7853, "N", "使用 GPT-6.3 Astra 製作影片。"],
  ]
  const roles = ['creditTitle', 'creditCast', 'creditWriter', 'creditProduction']
  const rows = original.map(([a, b, role, text, image], i) => {
    const [start, end, line] = dub?.lines[i] ?? [a, b, text]
    return [start, end, role, line, image]
  })
  const dialogueCount = rows.length - roles.length
  const cues = rows.map(([a, b, role, text], i) => {
    const cue = [a, b, text, '', role]
    if (i >= dialogueCount) cue.push(roles[i - dialogueCount])
    return cue
  })
  const cuts = rows.filter(row => row[4])
  const panels = cuts.map(([start], i) => i ? start : 0)
  const names = cuts.map(row => row[4])
  const chapters = [
    [0, '先找小毛的班', '吹熄蠟燭，鋒兄彎下腰，從書架最下層抽出一本綠皮的國中畢業紀念冊。', 'room', 'book', '國中畢業紀念冊'],
    [4, '12 班，小毛的班', '鋒兄沿著照片數到第三十三位學生，掌心底下忽然傳來一個聲音。', 'desk', 'book', '12 班　小毛的班'],
    [9, '翻過頭的那一班', '紅書籤夾住十二班，鋒兄把人數相同的班號寫在四張紙條上。', 'school', 'grid', '每班 33 位學生'],
    [13, '四選二', '紀念冊把五班和十二班的紙條調換位置。兩張紙條換了順序，仍是同一組。', 'school', 'book', '四個班號，兩兩一組'],
    [17, '兩道鉛筆線', '兩組數字想不出意義。鉛筆一劃，紙上還剩四組。', 'desk', 'letter', '兩道鉛筆線'],
    [20, '五到十二有多遠', '紅書籤蓋住「班」字，鋒兄想到兩個職等。', 'desk', 'letter', '5　與　12'],
    [23, '5 班 23 號', '放大鏡下的一張照片，讓鋒兄想起雨天走廊裡的粉紅色雨傘。', 'school', 'portrait23', '5 班　23 號'],
    [26, '從市政府翻到立法院', '紙條上的班號換成了「屆」和「任」，鋒兄越念越覺得不對勁。', 'city', 'ballot', '12　與　18'],
    [31, '口袋裡的答案', '鋒兄開口問起栽培下一代的事，紀念冊答應得比他想的還快。', 'night', 'book', '台大附近'],
    [39, '星星旁的名字', '鋒兄在 12 班旁邊寫下小毛老師的名字，把紙條夾回紅書籤旁。', 'room', 'book', '12 班　小毛老師'],
  ].map(([i, name, summary, place, prop, detail], chapter) => {
    const [heading, description, label] = dub?.chapters[chapter] ?? [name, summary, detail]
    return [panels[i] / fps, heading, description, place, 'F', prop, label]
  })
  const speakers = dub?.speakers ?? { N: '旁白', F: '鋒兄', B: '紀念冊' }
  const title = dub?.title ?? '我與國中畢業紀念冊的對話'
  const welcomeTitle = dub?.welcomeTitle ?? '歡迎收看　鋒兄劇場'
  const credits = {
    title, start: cues[dialogueCount - 1][1] + 42, step: 2 * fps,
    subtitle: [],
    castHeading: '演員表', cast: ['鋒兄', '國中畢業紀念冊', '旁白'],
    writer: '編劇　鋒兄', production: '使用 GPT-6.3 Astra 製作影片',
    ...dub?.credits,
    images: [
      0, 45, 1, 2, 3, 6, 7, 8, 13, 15, 21, 22,
      24, 25, 26, 28, 31, 34, 36, 38, 41, 42, 43, 44,
    ].map(sheet => [sheet, 0, 0, 1, 1]),
  }
  credits.castEnd = credits.start + credits.images.length / 4 * credits.step
  const duration = credits.start + credits.step * credits.images.length / 2
  chapters.push([credits.start / fps, dub?.end ?? '片尾', credits.writer + ' · ' + credits.production, 'room', 'F', 'book', welcomeTitle])
  const pairs = ['5，12', '5，18', '5，23', '12，18', '12，23', '18，23']
  const roleColor = { N: '#ffda94', F: '#a7edff', B: '#ffcfbd' }

  function type(c, text, x, y, size, color, width, serif = false) {
    c.font = '700 ' + size + 'px ' + (serif ? '"Songti TC", "Noto Serif TC", serif' : '"PingFang TC", "Noto Sans TC", sans-serif')
    c.fillStyle = color
    c.fillText(text, x, y, width)
  }

  // The house mark is part of the film, independent of the subtitle switch.
  function theaterLogo(c, intro) {
    c.save()
    c.translate(33, 29)
    if (!intro) c.scale(.78, .78)
    const gold = '#ffdb89'
    c.shadowColor = '#100713'
    c.shadowBlur = 6
    c.fillStyle = '#25101ee6'
    c.strokeStyle = gold
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(0, 0, 64, 60, [28, 28, 5, 5])
    c.fill()
    c.stroke()
    c.shadowBlur = 0
    for (const side of [1, -1]) {
      c.save()
      c.translate(32, 0)
      c.scale(side, 1)
      c.beginPath()
      c.moveTo(1, 4)
      c.quadraticCurveTo(21, 4, 28, 22)
      c.lineTo(28, 56)
      c.lineTo(15, 56)
      c.lineTo(22, 38)
      c.quadraticCurveTo(5, 30, 1, 4)
      c.fillStyle = '#c33849'
      c.fill()
      c.fillStyle = gold
      c.fillRect(19, 37, 10, 3)
      c.restore()
    }
    c.beginPath()
    c.moveTo(32, 18)
    for (const [x, y] of [[35, 30], [45, 33], [35, 36], [32, 48], [29, 36], [19, 33], [29, 30]]) c.lineTo(x, y)
    c.fillStyle = gold
    c.fill()
    c.shadowColor = '#150718'
    c.shadowBlur = 8
    c.shadowOffsetY = 2
    type(c, '鋒兄劇場', 162, 27, 40, '#fff5da', 164, true)
    c.fillStyle = gold
    c.fillRect(81, 52, 162, 2)
    c.restore()
  }

  const pairCues = cues.filter(([start]) => start >= panels[14] && start < panels[20])
  function combinations(c, frame) {
    // Count from the first example so edits to the opening cannot move the labels.
    const line = pairCues.findLastIndex(([start]) => start <= frame)
    if (line < 0) return
    c.save()
    c.translate(640, 55)
    c.fillStyle = '#241a2bef'
    c.beginPath()
    const half = line < 3 ? 268 : 167
    c.roundRect(-half, -31, 2 * half, 62, 9)
    c.fill()
    type(c, line < 3 ? '{5, 12} = {12, 5}' : 'C(4, 2) = 6', 0, 1, 37, '#ffe3a0', 2 * half - 36, true)
    const count = line <= 3 ? 0 : line === 4 ? 3 : line === 5 ? 5 : 6
    for (let i = 0; i < count; i++) {
      const x = (i - 2.5) * 170
      const crossed = (i === 1 && line >= 8) || (i === 4 && line >= 9)
      c.fillStyle = crossed ? '#d3c2b7' : '#fff2ce'
      c.beginPath()
      c.roundRect(x - 79, 47, 158, 60, 6)
      c.fill()
      type(c, pairs[i], x, 77, 32, '#2a182b', 138)
      if (crossed) {
        c.strokeStyle = '#b33439'
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(x - 62, 92)
        c.lineTo(x + 62, 62)
        c.stroke()
      }
    }
    c.restore()
  }

  function opening(c) {
    const shade = c.createLinearGradient(0, 145, 0, 720)
    shade.addColorStop(0, '#120d2000')
    shade.addColorStop(.48, '#180e238a')
    shade.addColorStop(1, '#110b1af5')
    c.fillStyle = shade
    c.fillRect(0, 145, 1280, 575)
    c.shadowBlur = 7
    c.shadowColor = '#180a17'
    c.shadowOffsetY = 3
    type(c, welcomeTitle, 640, 383, 26, '#ffdfa3', 600)
    type(c, title, 640, 478, 83, '#fff7e6', 1110, true)
    c.shadowColor = 'transparent'
    c.lineWidth = 3
    c.lineJoin = 'round'
    for (const side of [-1, 1]) {
      c.save()
      c.translate(640, 569)
      c.scale(side, 1)
      c.beginPath()
      c.moveTo(26, 0)
      c.bezierCurveTo(146, 37, 238, -31, 326, 10)
      c.strokeStyle = '#ff796b'
      c.stroke()
      c.beginPath()
      c.moveTo(0, 16)
      c.quadraticCurveTo(11, 8, 26, 12)
      c.lineTo(26, -15)
      c.quadraticCurveTo(11, -19, 0, -11)
      c.closePath()
      c.strokeStyle = '#ffe0a5'
      c.stroke()
      c.restore()
    }
    c.fillStyle = '#ff796b'
    c.fillRect(651, 553, 5, 18)
  }

  function drawDialogue(c, t, frame, shot, cc) {
    const intro = frame < cues[1][0]
    c.save()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    theaterLogo(c, intro)
    if (shot >= 14 && shot <= 19) combinations(c, frame)
    const cue = cc && cues.find(([a, b]) => a <= frame && frame < b)
    if (intro) opening(c)
    else if (cue) {
      const shade = c.createLinearGradient(0, 405, 0, 720)
      shade.addColorStop(0, '#160e2200')
      shade.addColorStop(.62, '#160e22c9')
      shade.addColorStop(1, '#100a20f0')
      c.fillStyle = shade
      c.fillRect(0, 405, 1280, 315)
      c.shadowBlur = 5
      c.shadowColor = '#100713'
      const [, , line, , role] = cue
      const lines = line.split('\n')
      const two = lines.length > 1
      type(c, speakers[role], 640, two ? 537 : 564, 31, roleColor[role], 260)
      lines.forEach((part, i) => type(c, part, 640, two ? 594 + i * 55 : 632, two ? 43 : 46, '#fffdf6', 1160))
    }
    c.restore()
  }

  // Narration, pauses, and the credit cards have different lengths in each dub.
  function translateTime(from, seconds) {
    const frame = seconds * fps
    if (frame >= from.credits.start) return (frame - from.credits.start + credits.start) / fps
    const i = from.cues.findLastIndex(([start]) => start <= frame)
    if (i < 0) return seconds
    const offset = frame < from.cues[i][1] ? 0 : 1
    const end = (filmCues, start) => offset === 0 ? filmCues[i][1] : i === dialogueCount - 1 ? start : filmCues[i + 1][0]
    const fraction = (frame - from.cues[i][offset]) / (end(from.cues, from.credits.start) - from.cues[i][offset])
    return (cues[i][offset] + fraction * (end(cues, credits.start) - cues[i][offset])) / fps
  }

  return {
    title, story: true, language, welcomeTitle, titleEnd: cues[1][0],
    credits, translateTime, drawCredits: theaterFilms.engagement.drawCredits,
    bookColor: '#19665b', curtainProp: 'book',
    subtitle: dub?.subtitle ?? '國語配音',
    audio: dub && 'theater/yearbook-talk/sound-' + language + '.m4a',
    description: dub?.description ?? '鋒兄在生日這天翻開國中畢業紀念冊，循著四個班號和會說話的紀念冊一起解謎。',
    voiceCredit: dub?.voiceCredit,
    fps, frameCount: duration, seconds: duration / fps, audioRevision: 'yearbook-dub-16-' + duration, bpm: 78, speakers, cues, chapters, panels, drawDialogue,
    source: 'theater.html?list=episodes#yearbook', movieDirectory: 'pv/yearbook-talk/',
    pages: [[0, 2, 0, 0, 0], [panels[10], 7, 0, 0, 0], [panels[12], 15, 0, 0, 0]],
    props: { 2: 'lowerShelf', 25: 'rainPortrait', 32: 'portrait23', 38: 'house' },
    poster: [names[0], 0], fullPoster: true, artRevision: 'pink-umbrella',
    art: {
      names: [...names, 'curtain-call'], frames: panels,
      camera: names.map((_, i) => [i, .5, .44, i % 2 ? .95 : 1, i % 2 ? 1 : .95, 0, 0, 1, 1]),
    },
  }
}

theaterFilms['yearbook-talk'] = createYearbookTalk()
