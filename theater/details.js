// Small, timed foreground props for the two procedural editions. Dimensions are in
// 720p stage coordinates. The same shapes and entrance times are read by Metal.
;(() => {
  const gold = 0xffcf53,
    light = 0xfffae8,
    aqua = 0x58ecf1,
    rose = 0xf75279,
    ink = 0x241938
  const box = (x, y, w, h, color, r = 0) => [x, y, w, h, color, r]
  const oval = (x, y, w, h, color) => box(x, y, w, h, color, -1)
  const coin = [
    oval(0, 0, 52, 52, ink),
    oval(0, 0, 46, 46, gold),
    oval(0, 0, 37, 37, 0xdd7921),
    oval(0, 0, 30, 30, gold),
  ]
  const paw = [oval(0, 5, 19, 13, ink), ...[-1, 0, 1].map((i) => oval(9 * i, -7 + Math.abs(i) * 3, 6, 8, ink))]
  const note = [box(7, -7, 6, 39, light), box(17, -24, 21, 9, gold, 2), oval(-1, 13, 23, 17, light)]
  const paper = [box(0, 1, 62, 43, ink, 6), box(0, -1, 57, 38, light, 4)]
  const envelope = [...paper, box(0, -5, 57, 28, rose, 4), oval(0, 5, 15, 15, gold), oval(0, 5, 8, 8, 0xc63a40)]
  const print = [
    ...paper,
    oval(-14, -6, 13, 13, aqua),
    box(-14, 6, 19, 9, ink, 4),
    box(10, -5, 21, 4, rose),
    box(8, 4, 17, 3, ink),
  ]
  const ticket = [
    ...paper,
    box(0, -13, 55, 8, rose),
    ...[-1, 0, 1].map((i) => oval(i * 16, 2, 10, 10, ink)),
    box(-5, 12, 38, 3, gold),
  ]
  const leaf = [oval(0, -7, 17, 42, 0xed5734), oval(0, 0, 42, 17, 0xfa923e), box(0, 6, 3, 38, 0x973527, 2)]
  const bubble = [
    oval(0, 0, 43, 43, light),
    oval(0, 0, 39, 39, 0x35b5e4),
    oval(4, 3, 29, 30, aqua),
    oval(-8, -9, 10, 8, light),
  ]
  const ball = [
    oval(0, 0, 46, 46, ink),
    oval(0, 0, 40, 40, rose),
    oval(-7, -8, 15, 10, light),
    box(0, 1, 8, 42, gold, 4),
  ]
  const chip = [
    ...[-1, 1].flatMap((i) =>
      [-1, 0, 1].flatMap((j) => [box(i * 24, j * 12, 11, 5, gold), box(j * 12, i * 24, 5, 11, gold)]),
    ),
    box(0, 0, 44, 44, aqua, 5),
    box(0, 0, 36, 36, ink, 5),
    box(0, 0, 19, 19, 0x4b97d0, 3),
    box(-5, -5, 6, 6, light),
  ]
  const seed = [box(0, 8, 4, 35, gold, 2), oval(-9, -5, 22, 14, 0x5ecd7a), oval(9, -14, 20, 18, 0xc2f079)]
  const reel = [
    oval(0, 0, 62, 62, gold),
    oval(0, 0, 56, 56, ink),
    oval(0, 0, 49, 49, 0xffe196),
    ...Array.from({ length: 5 }, (_, i) =>
      oval(16 * Math.cos(i * Math.PI * 0.4), 16 * Math.sin(i * Math.PI * 0.4), 13, 13, ink),
    ),
    oval(0, 0, 8, 8, rose),
  ]
  // Start, end, direction (1 falls, -1 rises), artwork. Keep the face and subtitle areas clear.
  const events = {
    minimax: [
      [0, 10.5, 1, reel],
      [42.7, 49.6, -1, bubble],
      [63.8, 67.3, -1, note],
      [74.3, 81.4, -1, seed],
      [85.1, 95.4, 1, coin],
      [141.2, 148.2, 1, envelope],
      [158.8, 169.4, -1, chip],
      [197, 204.9, 1, reel],
    ],
    agi: [
      [8.4, 12, 1, paper],
      [23.5, 26.5, -1, note],
      [54, 66.3, 1, envelope],
      [69.4, 75.6, -1, bubble],
      [99.9, 103, 1, coin],
      [103, 115.1, 1, print],
      [139.6, 152, 1, paper],
      [196.3, 206.2, -1, seed],
      [225.4, 231.4, 1, envelope],
    ],
    duet: [
      [94.37, 110.55, 1, print],
      [125.45, 140.22, 1, print],
    ],
    lottery: [
      [12, 22.78, -1, envelope],
      [44, 56, 1, [...coin, ...paw]],
      [90, 107, 1, [...coin, ...paw]],
    ],
    taipei: [
      [28.48, 42.4, 1, leaf],
      [156.38, 169.4, -1, bubble],
    ],
    penguin: [[34.8, 41.7, 1, [...coin, box(0, 0, 5, 21, ink, 2)]]],
    'third-year': [
      [9, 22.94, -1, note],
      [92, 111.15, -1, note],
    ],
    gemini: [
      [11.24, 21.12, -1, chip],
      [61.41, 70.65, -1, chip],
      [115.05, 134.3, -1, chip],
    ],
    wedding: [
      [1, 14, 1, envelope],
      [36.27, 47.86, 1, ticket],
      [98, 114.6, 1, ticket],
      [123.77, 141, 1, envelope],
    ],
    evolution: [
      [21, 29, -1, chip],
      [39, 56, -1, note],
      [64.43, 70.03, -1, chip],
      [88, 99, -1, ball],
    ],
    bubu: [
      [43, 59, 1, [...coin, ...paw]],
      [70, 79, -1, [...coin, ...paw]],
      [138, 156, 1, [...coin, ...paw]],
    ],
    plumbing: [
      [0, 16.73, 1, bubble],
      [17, 31, -1, note],
      [75, 94, -1, bubble],
      [108, 150, -1, note],
    ],
    century: [
      [15.93, 21, -1, chip],
      [27, 37, -1, seed],
      [41, 50, -1, bubble],
      [76, 94, -1, seed],
    ],
    prince: [
      [3, 25, 1, print],
      [44, 55, -1, seed],
      [118, 122, -1, note],
      [153.63, 161.2, -1, reel],
      [175.3, 182, -1, reel],
    ],
    legend: [
      [1, 18, -1, reel],
      [20, 40, 1, ticket],
      [56, 66, -1, chip],
      [112, 139, -1, reel],
    ],
  }
  for (const [id, list] of Object.entries(events)) theaterFilms[id].details = list
})()

// The credit is part of the picture even when the viewer turns captions off.
function theaterVoiceCredit(film) {
  if (film.voiceCredit) return film.voiceCredit
  return film.language === 'nan' || film.language === 'hak' ? '語音使用　優聲學　銀質會員' : ''
}

function drawVoiceCredit(canvas, film, t) {
  const credit = theaterVoiceCredit(film)
  if (!credit || film.credits || t < film.cues.at(-1)[0] / film.fps) return
  const rally = film.scene === theaterFilms.exam.scene
  if (!rally && t < film.cues.at(-1)[1] / film.fps) return
  const c = canvas.getContext('2d')
  c.save()
  const scale = canvas.height / 720
  c.setTransform(scale, 0, 0, scale, rally ? 1000 * scale : canvas.width / 2, (rally ? 46 : 637) * scale)
  c.globalAlpha = Math.max(0, Math.min(1, (film.seconds - t) / 0.45))
  c.fillStyle = '#171125e8'
  c.beginPath()
  c.roundRect(-230, -28, 460, 56, 12)
  c.fill()
  c.fillStyle = '#ffdfaa'
  c.font = '600 29px "PingFang TC", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(credit, 0, 1, 430)
  c.restore()
}

function drawTheaterDetails(canvas, film, t) {
  if (!film.details) return
  const c = canvas.getContext('2d')
  const width = (canvas.width * 720) / canvas.height
  for (const [start, end, direction, shapes] of film.details) {
    if (t < start || t >= end) continue
    for (let i = 0; i < 8; i++) {
      const u = ((t - start) * 0.34 + i * 0.373) % 1
      const side = i % 2 ? -1 : 1
      const x = width / 2 + side * (width / 2 - 84 + 42 * Math.sin(i * 4 + u * 6))
      const y = 310 + direction * (u - 0.5) * 412
      const z = (0.65 + 0.18 * (i % 3)) * Math.sin(Math.PI * u) * Math.min(1, (t - start) * 3, (end - t) * 3)
      c.save()
      c.setTransform(canvas.width / width, 0, 0, canvas.height / 720, 0, 0)
      c.translate(x, y)
      c.rotate(side * (0.57 * Math.sin(i + 6 * u) + 0.14))
      c.scale(z, z)
      for (const [x, y, w, h, color, r] of shapes) {
        c.fillStyle = '#' + color.toString(16).padStart(6, '0')
        c.beginPath()
        if (r < 0) c.ellipse(x, y, w / 2, h / 2, 0, 0, 2 * Math.PI)
        else c.roundRect(x - w / 2, y - h / 2, w, h, r)
        c.fill()
      }
      c.restore()
    }
  }
}

// Derive the open yearbook page from the sung line. Masks follow the printed
// positions 5, 12, 18, 23. The last two pages step through both term counts together.
;(() => {
  const f = theaterFilms.yearbook
  const pages = []
  const mark = (line, mask, top = 0, bottom = 0, step = 0, dt = 0) => {
    pages.push([f.cues[line - 1][0] + dt, mask, top, bottom, step])
  }
  mark(1, 0)
  for (let i = 0; i < 4; i++) mark(7 + i, 1 << i)
  mark(11, 15)
  for (let i = 0; i < 6; i++) {
    const pair = f.cues[13 + i][2].match(/\d+/g).map(Number)
    mark(
      14 + i,
      [5, 12, 18, 23].reduce((mask, n, j) => (pair.includes(n) ? mask | (1 << j) : mask), 0),
    )
  }
  mark(20, 0)
  mark(46, 3)
  mark(68, 6)
  function advance(first, move, a, b, steps) {
    mark(first, 0, a, b)
    const [start, end] = f.cues[move - 1]
    for (let i = 1; i <= steps; i++) mark(move, 0, a + i, b + i, i, Math.round(((i - 1) * (end - start)) / steps))
  }
  advance(71, 72, 8, 14, 4)
  mark(85, 12)
  advance(86, 88, 16, 11, 7)
  f.pages = pages
})()
