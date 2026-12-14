// Programmatic music video stage. All geometry is in 720-unit stage space.
function createMusicScene(canvas, film, cues, art = null) {
  const G = film === 'g',
    P = film === 'p',
    c = canvas.getContext('2d', { alpha: false }),
    W = P ? 960 : 1280,
    H = 720,
    { sin, cos, PI, abs, floor, sqrt, min, max, pow } = Math,
    TAU = 2 * PI,
    ink = '#211b31',
    iv = '#fff7de',
    gold = '#ffc543',
    red = '#ec473a',
    teal = '#227d80',
    skin = '#f6b782',
    dark = '#0d2032'
  const sat = (x) => max(0, min(1, x)),
    smo = (x) => ((x = sat(x)), x * x * (3 - 2 * x)),
    mod = (x, b) => ((x % b) + b) % b,
    rand = (i) => mod(sin(i * 912.1 + 49) * 6587.238, 1),
    mix = (a, b, u) => a + (b - a) * u
  let t = 0,
    beat = 0,
    F = 0,
    active
  const fontFam = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'
  function start(x = 0, y = 0, k = 1, angle = 0) {
    c.save()
    c.translate(x, y)
    if (k !== 1) c.scale(k, k)
    if (angle) c.rotate(angle)
  }
  function end() {
    c.restore()
  }
  function fill(color) {
    c.fillStyle = color
    c.fill()
  }
  function stroke(color, w) {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function box(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function finish(color, s, w = 2) {
    if (color) fill(color)
    if (s) stroke(s, w)
  }
  function ell(x, y, a, b, color, s, w = 2, r = 0) {
    c.beginPath()
    c.ellipse(x, y, abs(a), abs(b), r, 0, TAU)
    finish(color, s, w)
  }
  function dot(x, y, a, col, s, w) {
    ell(x, y, a, a, col, s, w)
  }
  function curve(d, col, s, w = 2) {
    c.beginPath()
    for (let i = 0; i < d.length; i++) {
      let p = d[i]
      if (i === 0) c.moveTo(...p)
      else if (p.length === 2) c.lineTo(...p)
      else if (p.length === 4) c.quadraticCurveTo(...p)
      else c.bezierCurveTo(...p)
    }
    if (col) c.closePath()
    finish(col, s, w)
  }
  function points(p) {
    c.beginPath()
    c.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  }
  function poly(p, col, s, w) {
    points(p)
    c.closePath()
    finish(col, s, w)
  }
  function line(p, s = ink, w = 3) {
    points(p)
    stroke(s, w)
  }
  function rect(x, y, w, h, r, color, s, n = 2) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    finish(color, s, n)
  }
  function grad(x, y, X, Y, ...cs) {
    let g = c.createLinearGradient(x, y, X, Y)
    cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k))
    return g
  }
  function glow(x, y, r, color) {
    let g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    box(x - r, y - r, r * 2, r * 2, g)
  }
  function type(str, x, y, sz, col = iv, align = 'center', weight = 800, maxWidth = 1240, s, w = 3) {
    c.font = weight + ' ' + sz + 'px ' + fontFam
    c.textAlign = align
    c.textBaseline = 'middle'
    if (s) {
      c.lineWidth = w
      c.strokeStyle = s
      c.strokeText(str, x, y, maxWidth)
    }
    c.fillStyle = col
    c.fillText(str, x, y, maxWidth)
  }
  function twinkle(x, y, k, color = iv) {
    start(x, y, k)
    poly([0, -14, 2, -2, 11, 0, 2, 2, 0, 14, -2, 2, -11, 0, -2, -2], color)
    end()
  }
  function flakes(n, mode, seed = 0) {
    const leaf = mode === 1
    for (let i = 0; i < n; i++) {
      let j = seed + i * 7.87,
        z = rand(j) * 0.87 + 0.16,
        s = t * (leaf ? 0.65 : 1),
        y = mod(rand(j + 3) * 850 + (65 + z * 135) * s, 850) - 70,
        x = mod(rand(j + 1) * 1490 + 85 * sin(s * 2.7 + j) + s * z * 80, 1490) - 100
      start(x, y, z, s * (2 + z) + j)
      c.scale(0.25 + abs(sin(j + s * 5)), 1)
      let co = (leaf ? ['#f8a92c', '#fcdc6d', '#e96639'] : ['#eb4a33', '#fff4b0', '#22beca', '#ffb91b'])[
        i % (leaf ? 3 : 4)
      ]
      if (leaf) {
        curve(
          [
            [0, 12],
            [-4, 2, -14, -2, -9, -9],
            [2, -11, 9, -10, 10, -7],
            [8, 0, 2, 6, 0, 12],
          ],
          co,
        )
        line([0, 13, 0, -6], '#ad4a363f', 1)
      } else box(-4, -9, 8, 18, co)
      end()
    }
  }
  const cx = W / 2,
    navy = '#12122a',
    lemon = '#ffdb69',
    wine = '#a52839',
    sea = '#087f83'
  let frame = 0,
    u = 0,
    shot = 0,
    seg = 0,
    age = 0,
    pulse = 0,
    speed = G ? 130 : P ? 140 : 174
  const cuts = G
    ? [
        0, 4.39, 9.75, 12.9, 14.4, 17.14, 18.95, 21.63, 25.13, 28.5, 31.59, 33.08, 37.01, 40.3, 44.2, 48.04, 51.04,
        54.9, 58.6, 61.7, 64.35, 68.03, 72.03, 75.44, 79.08, 82.81, 86.41, 90.36, 94.37, 98.07, 101.69, 105.51,
        110.55, 114.03, 118.15, 121.53, 125.45, 128.84, 132.61, 136.46, 140.22, 143.24, 145.21, 149.514,
      ]
    : P
      ? [
          0, 1.32, 2.16, 4.58, 7.3, 8.9, 10.74, 12.13, 14.06, 15.64, 17.7, 19.43, 21.13, 22.6, 24.6, 26, 28.03,
          29.77, 31.5, 32.7, 34.8, 36.83, 39.19, 41.7, 43.5, 45.17, 46.53, 47.23, 48.2, 50.07, 52.47, 53.7, 57.23,
          58.63, 60.57, 63.07, 65.87, 67.95, 70.7,
        ]
      : [
          0, 3.25, 5.96, 8.73, 11.44, 14.32, 17.12, 19.97, 22.78, 25.58, 28.33, 31.22, 34.94, 38.32, 40.32, 42.91,
          45.63, 51.1, 56.49, 59.66, 62.64, 65.74, 68.4, 71.08, 73.87, 76.67, 79.4, 82.14, 85.06, 88.77, 92.1,
          94.02, 96.78, 99.32, 104.8, 110.56, 113.69, 116.45, 119.22, 122.05, 125.41, 128.87, 132.35, 136.2,
          141.205,
        ]
  const shots = G
    ? [
        32, 33, 34, 35, 35, 0, 1, 2, 3, 7, 0, 4, 5, 6, 7, 8, 5, 9, 3, 0, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 30, 31,
      ]
    : P
      ? [
          0, 1, 2, 3, 1, 4, 5, 6, 7, 8, 9, 10, 1, 11, 11, 12, 13, 13, 14, 15, 16, 17, 18, 19, 20, 21, 21, 22, 23,
          23, 24, 25, 26, 27, 28, 29, 30, 31,
        ]
      : [
          0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 25, 26, 27,
          28, 29, 30, 31, 32, 33, 34, 35, 36, 18, 19, 37, 38, 32, 39,
        ]
  function timing(seconds) {
    t = seconds
    F = floor(t * 30 + 0.0001)
    frame = t * 30
    beat = ((t - (P ? 0.26 : 0.41)) * TAU * speed) / 60
    pulse = pow(0.5 + 0.5 * cos(beat), 4)
    active = cues.find((a) => F >= a[0] && F < a[1])
    seg = max(
      0,
      min(
        shots.length - 1,
        cuts.findLastIndex((x) => x <= t),
      ),
    )
    shot = shots[seg]
    age = t - cuts[seg]
    u = sat(age / (cuts[seg + 1] - cuts[seg]))
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.globalAlpha = 1
  }
  function sparkle(n, seed = 0, snow = false) {
    for (let i = 0; i < n; i++) {
      let p = rand(i + seed),
        z = rand(i + 101),
        x = mod(W * p + 18 * sin(t * 1.2 + i) + t * (snow ? 37 : 9), W),
        y = mod(rand(i + 220) * 800 + t * (snow ? 138 : -39) * (0.3 + z), 800) - 40
      let b = 0.5 + 0.5 * sin(i + t * (2 + 2 * z))
      if (!snow && i % 4 === 0) twinkle(x, y, 0.16 + 0.68 * b * z, '#fff4bfcf')
      else dot(x, y, (snow ? 4 : 2.8) * z + 0.3, snow ? '#ffffffca' : '#ffefadac')
    }
  }
  function coin(x, y, k, r = 0) {
    start(x, y, k, r * 0.11)
    c.scale(0.12 + 0.88 * abs(cos(r)), 1)
    dot(-3, 3, 29, '#934115', ink, 1.8)
    dot(0, 0, 28, grad(-22, -25, 16, 27, '#ffb217', '#fff795', '#f29921'), '#ae521e', 2)
    dot(0, 0, 22, null, '#bf6822', 2)
    twinkle(0, 0, 1.3, '#ce6921')
    twinkle(-1, -2, 1.15, '#fff5b1')
    end()
  }
  function fire(x, y, s, k = 1, col = '#ffdb76') {
    let p = mod(t * 0.51 + s, 1),
      r = (1 - (1 - p) ** 3) * 181 * k
    start(x, y + 95 * p * p)
    c.globalAlpha *= 1 - p * p
    for (let n = 0; n < 34; n++) {
      let a = (n * TAU) / 34,
        q = r * (0.58 + rand(n + s) * 0.5),
        xx = q * cos(a),
        yy = q * sin(a)
      line([xx * 0.85, yy * 0.85, xx, yy], n % 3 === 0 ? iv : col, 2.6 * k)
      dot(xx, yy, 3 * k, '#ffffd0')
    }
    end()
  }
  function letters(str, x, y, sz, col = iv, strokeCol = ink, lw = 5, serif = P) {
    c.font = '900 ' + sz + 'px ' + (serif ? '"Noto Serif TC","Songti SC","STSong","SimSun",serif' : fontFam)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (lw) {
      c.lineWidth = lw
      c.strokeStyle = strokeCol
      c.strokeText(str, x, y)
    }
    c.fillStyle = col
    c.fillText(str, x, y)
  }
  function lyrics() {
    if (!active) return
    const [a, b, txt, mark] = active,
      sz = P ? 57 : txt.length > 17 ? 50 : txt.length > 14 ? 55 : 59,
      lh = sz * 1.064,
      y = P ? 643 : 635,
      widths = Array.from(txt, (k) => (/[ICU0-9]/.test(k) ? 0.67 * lh : lh)),
      off = cx - widths.reduce((a, b) => a + b, 0) / 2
    let hits = mark || Array.from(txt, (_, i) => a + (((b - a) * i) / txt.length) * 0.94)
    box(0, 512, W, 208, grad(0, 512, 0, 720, '#0b091500', '#0907179c', '#090717e6'))
    for (let i = 0; i < txt.length; i++) {
      let x = off + widths.slice(0, i).reduce((a, b) => a + b, 0) + widths[i] / 2,
        d = frame - hits[i],
        v = d < 0 ? 0 : sin(PI * sat(d / 6))
      start(x, y - 5 * v, 1 + 0.085 * v)
      letters(txt[i], 0, 3, sz, '#352126', '#241528', 8)
      letters(txt[i], 0, 0, sz, d < 0 ? '#fffef2' : grad(0, -24, 0, 30, '#fff2a0', '#ffd247', '#ffad33'), ink, 4)
      end()
    }
  }
  function dataBox() {
    const groups = [
      [1044, '一起猜硬幣', '還剩 14 億人'],
      [1124, '連猜中 6 次', '還剩 2187 萬人'],
      [1137, '連猜中 12 次', '還剩 34 萬人'],
      [1149, '連猜中 18 次', '還剩 5341 人'],
      [1162, '連猜中 24 次', '還剩 83 人'],
      [1176, '連猜中 30 次', '還剩 1 個人'],
    ]
    let [at, s1, s2] = groups.findLast((e) => e[0] <= F)
    start(147, 117, 1 + 0.04 * cos((F - at) / 2) * Math.exp(-(F - at) / 5))
    rect(-121, -54, 242, 108, 10, '#111129e0', '#e8bc69', 2)
    letters(s1, 0, -21, 26, iv, ink, 1)
    letters(s2, 0, 18, 30, lemon, ink, 1)
    end()
  }
  function opening() {
    if (t >= 2.16) return
    start(176, 125 - 12 * smo(t / 0.44), 0.98)
    c.globalAlpha = 1 - smo((t - 1.83) / 0.32)
    rect(-147, -49, 294, 98, 12, '#150f26ed', '#f2c775', 2.5)
    rect(-140, -42, 280, 84, 8, null, '#f2c77577', 1.6)
    letters('愛拼不會贏', 0, -2, 47, lemon, ink, 3, true)
    end()
  }
  function sign() {
    rect(W - 199, 22, 177, 48, 8, '#100e24ca', '#f5cf86c0', 1.4)
    twinkle(W - 177, 46, 0.86, lemon)
    type('矽谷老實人', W - 99, 45, 25, '#fff7e3', 'center', 800, 190)
  }
  function credits() {
    start(26, 391 + 30 * (1 - smo((t - 68) / 0.32)))
    c.globalAlpha *= smo((t - 67.96) / 0.25)
    rect(0, 0, 342, 280, 12, '#0c1022eb', '#e6bf82', 2)
    rect(9, 9, 324, 262, 8, null, '#c1956188', 1)
    letters('《愛拼不會贏》', 171, 46, 36, lemon, ink, 2)
    line([30, 81, 312, 81], '#e6bf82', 1.4)
    ;['原作詞　矽谷老實人', '原作曲　Suno 6', '原生圖　GPT-6 Astra', '原剪輯　Claude Opus 5.5'].forEach((a, i) =>
      type(a, 26, 111 + i * 40, 22, iv, 'left', 600, 289),
    )
    end()
  }
  function frametitle() {
    let init = t < 3.25
    start(cx, init ? 535 : 536)
    c.globalAlpha *= init ? 1 - smo((t - 2.79) / 0.41) : smo((t - 136.22) / 0.8)
    box(-cx, -190, W, 401, grad(0, -190, 0, 192, '#12112800', '#0e102abc', '#0b0c20dd'))
    if (init) {
      letters('統一發票頭獎得主鋒兄', 0, -20, 53, iv, navy, 7, false)
      letters('威力彩頭獎得主塗哥', 0, 58, 64, lemon, navy, 7, false)
    } else {
      letters('招財喵布布', 0, 0, 61, lemon, navy, 7, false)
      letters('鋒兄  ×  塗哥', 0, 72, 33, iv, navy, 4, false)
    }
    for (let q of [-1, 1]) {
      twinkle((init ? 345 : 207) * q, init ? 26 : 0, 1.4 + 0.2 * sin(beat), lemon)
    }
    end()
  }
  function layers(cc) {
    if (P) {
      opening()
      if (F >= 1044 && F < 1250) dataBox()
      if (t > 67.95) credits()
      sign()
    } else if (G) billing()
    else if (t < 3.25 || t > 136.2) frametitle()
    if (cc) lyrics()
    let opacity = G ? sat((t - 148.46) / 1.05) : P ? sat((t - 70.25) / 0.45) : sat((t - 140.39) / 0.815)
    if (opacity > 0) {
      start()
      c.globalAlpha = opacity
      box(0, 0, W, H, '#040311')
      end()
    }
  }

  function guitar(electric = false) {
    // Neck, soundboard, strings, bridge, tuners
    curve(
      [
        [-35, -45],
        [-79, -106, -138, -49, -128, 1],
        [-127, 58, -73, 94, -28, 56],
        [12, 17, 33, 72, 75, 31],
        [92, 10, 85, -47, 56, -53],
        [21, -64, 4, -15, -35, -45],
      ],
      grad(
        -70,
        -60,
        0,
        67,
        electric ? '#f37c41' : '#c16d33',
        electric ? '#e34d2c' : '#ffcc73',
        electric ? '#ba3428' : '#914126',
      ),
      ink,
      7,
    )
    curve(
      [
        [-115, 10],
        [-111, 46, -77, 70, -44, 52],
      ],
      null,
      '#ffe5a2',
      3,
    )
    if (!electric) {
      dot(0, 0, 32, '#ffe2a9', ink, 3)
      dot(0, 0, 26, ink)
      dot(1, 1, 21, '#321e29')
    } else {
      rect(-34, -23, 64, 46, 10, cream, ink, 3)
      for (let k = -1; k <= 1; k++) rect(k * 19 - 4, -17, 8, 34, 3, ink)
    }
    rect(-78, -21, 14, 42, 3, ink)
    rect(39, -12, 199, 24, 2, '#724738', ink, 4)
    for (let j = 1; j < 15; j++) box(39 + j * 12, -11, 1.6, 22, '#e9b97f')
    for (let j = 0; j < 3; j++)
      for (let q of [-1, 1]) {
        line([242 + j * 16, 0, 242 + j * 16, q * 20], ink, 3)
        dot(242 + j * 16, q * 20, 4.5, iv, ink, 2)
      }
    poly([229, -12, 272, -17, 287, -9, 287, 10, 269, 16, 229, 12], '#a45b32', ink, 4)
    for (let j = 0; j < 6; j++) line([-72, -10 + j * 4, 272, -7 + j * 2.8], '#fff1b9af', 1)
  }
  function bodyline(p, w, col) {
    line(p, ink, w + 10)
    line(p, col, w)
  }
  const cream = '#fff8e6',
    coal = '#343144',
    silver = '#9ab0c4',
    hair = '#282234',
    orange = '#f19537',
    rose = '#f39480',
    blue = '#2b56bc',
    tan = '#d6aa73',
    denim = '#3d6190',
    ice = '#80d6ed'
  const both = [-1, 1]
  function paw(x, y, k, col = rose) {
    start(x, y, k)
    ell(0, 5, 12, 9, col)
    for (let j = -1; j <= 1; j++) ell(12 * j, -9 + 5 * abs(j), 4.6, 6, col, null, 0, 0.4 * j)
    end()
  }
  function feline(white, eyes, open) {
    for (let d of both) {
      start()
      c.scale(d, 1)
      curve(
        [
          [29, -55],
          [55, -89, 81, -97],
          [88, -67, 77, -25],
          [58, -29],
        ],
        white ? cream : orange,
        ink,
        5,
      )
      curve(
        [
          [44, -55],
          [60, -73, 75, -82],
          [76, -60, 69, -40],
        ],
        '#ed9a91',
        ink,
        2.4,
      )
      end()
    }
    curve(
      [
        [0, -71],
        [-60, -72, -87, -42, -81, 2],
        [-90, 16, -93, 23],
        [-82, 24],
        [-83, 34, -88, 39],
        [-78, 39],
        [-67, 58, -30, 72, 0, 72],
        [41, 72, 70, 52, 78, 37],
        [89, 40],
        [82, 24],
        [93, 25],
        [83, 10],
        [87, -40, 62, -72, 0, -71],
      ],
      cream,
      ink,
      5,
    )
    curve(
      [
        [-77, 6],
        [-83, -31, -54, -67, -9, -68],
        [5, -45, -26, 6, -77, 6],
      ],
      white ? '#706c77' : orange,
    )
    curve(
      [
        [-53, -52],
        [-48, -58, -17, -68, -2, -66],
        [-6, -43, -16, -29, -36, -25],
        [-31, -34, -31, -40],
        [-47, -37, -53, -34],
      ],
      coal,
    )
    if (!white) {
      curve(
        [
          [5, -68],
          [47, -72, 80, -39, 78, -4],
          [44, 3, 16, -18, 5, -68],
        ],
        orange,
      )
      curve(
        [
          [12, -64],
          [35, -68, 55, -46, 65, -32],
          [39, -30, 27, -45, 12, -64],
        ],
        coal,
      )
    }
    for (let d of both) {
      let x = 34 * d
      if (eyes)
        curve(
          [
            [x - 13, 4],
            [x, -12, x + 13, 4],
          ],
          null,
          ink,
          5,
        )
      else {
        ell(x, -1, 16, 17, '#b3cf80', ink, 4)
        ell(x, -1, 8, 15, ink)
        dot(x - 5, -6, 4.7, '#fff')
      }
      ell(x * 1.41, 20, 13, 6, '#ffb3a1')
      for (let j = 0; j < 3; j++) line([49 * d, 18 + j * 7, (89 - j * 2) * d, 11 + j * 14], ink, 2)
    }
    if (open) ell(0, 37, 12, 4 + open * 10, '#ad424d', ink, 2.8)
    curve(
      [
        [-20, 28],
        [-11, 39, 0, 28],
        [11, 39, 20, 28],
      ],
      null,
      ink,
      3.2,
    )
    curve(
      [
        [-9, 20],
        [-12, 13, 11, 13, 9, 20],
        [5, 29, -3, 31, -9, 20],
      ],
      rose,
      ink,
      2,
    )
  }
  function face(id, blink, open) {
    let peng = id === 'p',
      maid = id === 'm',
      girl = peng || maid,
      feng = id === 'f',
      tu = id === 't',
      mum = id === 'mother' || id === 'aunt',
      old = mum || id === 'father' || id === 'uncle',
      glasses = feng || id === 'uncle' || id === 'mother'
    if (id === 'c' || id === 'w') {
      feline(id === 'w', blink, open)
      return
    }
    let color = girl ? '#ffe0c4' : skin,
      hc = old ? (id === 'father' || id === 'mother' ? '#b6a9a2' : '#7a6462') : maid ? '#3c6dca' : hair
    if (girl || mum) {
      rect(-85, -58, 170, 140, 40, hc, ink, 5)
      if (mum) {
        dot(44, -49, 38, hc, ink, 4)
        dot(32, -58, 19, hc)
      }
    }
    if (peng) {
      curve(
        [
          [-83, 20],
          [-106, -58, -63, -111, 0, -111],
          [70, -111, 102, -48, 82, 19],
          [37, -8, -41, -6, -83, 20],
        ],
        grad(0, -110, 0, 7, '#51495b', '#232335'),
        ink,
        5,
      )
      for (let d of both) {
        ell(d * 37, -80, 12, 14, cream, ink, 2)
        ell(d * 36, -79, 7.5, 10, ink)
        dot(36 * d - 2, -83, 2, iv)
      }
    }
    for (let d of both) {
      ell(d * 62, 13, 12, 16, color, ink, 4)
      if (mum) dot(67 * d, 30, 6, lemon, ink, 2)
    }
    curve(
      [
        [-65, -10],
        [-65, -56, -23, -61, 0, -61],
        [46, -61, 65, -47, 65, -7],
        [68, 38, 45, 63, 0, 69],
        [-41, 67, -69, 40, -65, -10],
      ],
      color,
      ink,
      5,
    )
    curve(
      [
        [-60, 10],
        [-49, 54, -18, 59, 21, 62],
        [-16, 78, -59, 46, -60, 10],
      ],
      '#bd5b4d49',
    )
    if (girl) {
      curve(
        [
          [-70, 40],
          [-81, -10, -78, -73, -5, -73],
          [61, -76, 85, -32, 71, 39],
          [55, 31, 53, -6, 50, -17],
          [41, -11, 29, -14],
          [27, -26, 22, -33],
          [22, -14],
          [2, -13],
          [-6, -43],
          [-7, -15],
          [-30, -15],
          [-30, -30],
          [-38, -12],
          [-48, -15],
          [-55, 33, -70, 40],
        ],
        hc,
        ink,
        3,
      )
      if (peng) {
        curve(
          [
            [-26, -69],
            [0, -99, 26, -69],
            [19, -60, 0, -60],
            [-17, -60, -26, -69],
          ],
          gold,
          ink,
          3,
        )
        line([-68, -28, -49, -45], iv, 4)
        line([-67, -47, -51, -28], iv, 4)
      } else {
        for (let j = -4; j <= 4; j++) ell(j * 17, -75 + 2.7 * j * j, 15, 17, cream, '#c9ceec', 2)
        for (let d of both)
          poly([68 * d, -23, 96 * d, -44, 97 * d, -15, 74 * d, -20, 99 * d, 2, 91 * d, 9], ice, ink, 3)
        curve(
          [
            [4, -78],
            [-37, -133, 38, -137, 29, -93],
          ],
          null,
          blue,
          5,
        )
      }
    } else if (tu) {
      curve(
        [
          [-64, 7],
          [-80, -16, -73, -42],
          [-84, -40],
          [-72, -62, -44, -66],
          [-52, -79],
          [-32, -76, -22, -86],
          [0, -92, 28, -73],
          [34, -84],
          [46, -71, 55, -64],
          [84, -54, 72, -8],
          [65, 3],
          [53, -31, 44, -39],
          [36, -21, 27, -17],
          [24, -44],
          [3, -19, -7, -19],
          [-10, -36],
          [-32, -18, -44, -14],
          [-37, -36],
          [-50, -29, -64, 7],
        ],
        hc,
        ink,
        4,
      )
    } else {
      curve(
        [
          [-65, 4],
          [-74, -36, -68, -56, -42, -63],
          [-32, -89, 5, -92, 36, -72],
          [65, -68, 81, -36, 65, 7],
          [53, -37, 24, -46],
          [1, -34, -25, -44],
          [-54, -40, -65, 4],
        ],
        hc,
        ink,
        5,
      )
      curve(
        [
          [-42, -62],
          [-24, -73, 4, -65, 16, -60],
        ],
        null,
        '#fff6df52',
        6,
      )
    }
    for (let d of both) {
      let x = d * 30,
        y = girl ? 7 : 5
      if (!girl)
        curve(
          [
            [x - 12, -14],
            [x, -20, x + 13, -14],
          ],
          null,
          old ? '#6e5957' : ink,
          5,
        )
      if (glasses) {
        rect(x - 25, -8, 50, 33, 8, '#fff2c953', ink, 4.5)
        line([x - 17, 4, x - 12, -2], iv, 2)
        line([-5, 1, 5, 1], ink, 4)
      }
      if (blink)
        curve(
          [
            [x - 11, y + 1],
            [x, y - 12, x + 11, y + 1],
          ],
          null,
          ink,
          4.7,
        )
      else if (girl) {
        ell(x, y, 13, 17, iv, ink, 3.3)
        ell(x, y, 10, 15, maid ? blue : '#554c5d', ink, 2.5)
        ell(x, y - 3, 6, 10, ink)
        dot(x - 4, y - 8, 4.9, '#fff')
        dot(x + 4, y + 7, 2.4, '#fff')
        line([x - 12 * d, -4, x + 14 * d, -7, x + 18 * d, -10], ink, 3.4)
      } else {
        ell(x, y, tu ? 7 : 5, tu ? 10 : 8, ink)
        dot(x - 2, y - 3, 2.4, iv)
      }
      ell(43 * d, 27, 10, 4.8, '#fa8377a6')
      if (old) line([d * 44, 18, d * 51, 21], '#b57056', 2)
    }
    if (!girl) line([-1, 11, -4, 20, 2, 21], '#b76b50', 2.3)
    if (feng) {
      curve(
        [
          [-20, 34],
          [-11, 24, 0, 28],
          [10, 24, 20, 34],
          [4, 32, 0, 33],
          [-7, 31, -20, 34],
        ],
        '#50342a',
      )
      curve(
        [
          [-24, 62],
          [-9, 62, -8, 57, 0, 62],
          [11, 58, 16, 63, 24, 62],
          [0, 82, -24, 62],
        ],
        ink,
      )
    }
    let y = girl ? 35 : feng ? 42 : 37
    if (open > 0.1) {
      curve(
        [
          [-15, y - 3],
          [0, y, 15, y - 3],
          [12, y + 8 + 16 * open, -12, y + 8 + 16 * open, -15, y - 3],
        ],
        '#ab4148',
        ink,
        3,
      )
      if (open > 0.52) ell(0, y + 7, 7, 3, rose)
    } else
      curve(
        [
          [-14, y],
          [0, y + 12, 14, y - 1],
        ],
        null,
        ink,
        3.4,
      )
  }
  function actor(id, x, y, k = 1, pose = 'wave', phase = 0, lean = 0) {
    const pp = id === 'p',
      m = id === 'm',
      cat = id === 'c' || id === 'w',
      w = id === 'w',
      tu = id === 't',
      f = id === 'f',
      play = ['rock', 'bass'].includes(pose),
      dance = ['dance', 'run', 'rock', 'bass', 'drum'].includes(pose),
      b = beat * 0.5 + phase,
      j = sin(b),
      v = cos(b),
      h = sin(t * 2.4 + phase),
      dy = (dance ? 13 : 4.5) * abs(j),
      cloth = pp
        ? '#333141'
        : f
          ? tan
          : tu
            ? '#9996a6'
            : m
              ? '#263c8b'
              : cat
                ? w
                  ? cream
                  : '#34323d'
                : { father: '#38747d', mother: '#cc6055', uncle: '#80586d', aunt: '#e19c51' }[id]
    start(x, y, k, lean)
    ell(0, 357, 111, 13, '#170e3540')
    if (cat || m) {
      let xx = 155 + 15 * j,
        yy = 160 + 23 * v
      if (m)
        curve(
          [
            [37, 188],
            [104, 260, 157, 258, xx, yy],
            [204, yy, 197, yy - 58],
            [165, yy - 41, 147, yy - 22],
            [130, yy - 46, 96, yy - 40],
            [96, yy - 4, 129, yy + 9],
            [125, 230, 69, 213],
          ],
          blue,
          ink,
          4,
        )
      else {
        for (let z = 0; z < 24; z++) {
          let a = z / 23,
            X = 51 + 75 * sin(1.72 * a) + a * 18,
            Y = 192 + 49 * sin(a * 3.6) - 54 * a + v * 23 * a
          dot(X, Y, 21, ink)
        }
        for (let z = 0; z < 24; z++) {
          let a = z / 23
          dot(
            51 + 75 * sin(1.72 * a) + a * 18,
            192 + 49 * sin(a * 3.6) - 54 * a + v * 23 * a,
            16,
            w ? (z > 15 && z < 21 ? coal : cream) : z % 12 < 6 ? orange : coal,
          )
        }
      }
    }
    for (let d of both) {
      let step = dance ? max(0, j * d) : 0,
        xx = d * (46 + 32 * step),
        yy = 336 - 64 * step,
        mid = 38 * d + step * (pose === 'run' ? 51 : 26) * d
      bodyline(
        [32 * d, 196 + dy, mid, 264 - 37 * step, xx, yy],
        pp || m ? 36 : 43,
        cat ? coal : pp || m ? '#ffcca9' : denim,
      )
      if (pp || m) {
        let sy = (264 - 37 * step) * 0.78 + yy * 0.22,
          sx = mid * 0.78 + xx * 0.22
        line([sx, sy, xx, yy], pp ? ink : cream, 37)
        for (let z = 0; z < 2; z++) line([sx - 17, sy + z * 8, sx + 17, sy + z * 8], iv, 3)
      } else line([mid - 4, 268 - 37 * step, xx - 5, yy - 13], '#fff5d427', 5)
      start(xx, yy, 1, step * d * 0.34)
      rect(-28, -15, 56, 32, 9, pp ? ink : iv, ink, 4)
      rect(-29 + d * 6, 0, 63, 21, 9, pp || m ? coal : cream, ink, 4)
      line([-25 + d * 6, 16, 29 + d * 6, 16], pp ? gold : ink, 5)
      line([-9, -4, 10, -4], pp ? iv : ink, 2.7)
      end()
    }
    start(0, 207 + dy, 1, 0.044 * h + (dance ? 0.046 * j : 0))
    c.translate(0, -207)
    if (m)
      for (let d of both) {
        start()
        c.scale(d, 1)
        curve(
          [
            [26, -44],
            [109, -41, 76, 94, 107, 132],
            [119, 151, 133, 142, 126, 116],
            [177, 165, 110, 195, 48, 149],
          ],
          grad(0, 0, 0, 172, blue, ice),
          ink,
          4,
        )
        end()
      }
    if (w) rect(-75, 72, 151, 127, 24, coal, ink, 5)
    rect(-22, 43, 44, 46, 9, skin, ink, 4)
    curve(
      [
        [-65, 203],
        [-66, 163, -76, 95, -54, 76],
        [-25, 62],
        [0, 81, 25, 62],
        [57, 77],
        [72, 91, 65, 159, 65, 203],
        [25, 216, -33, 215, -65, 203],
      ],
      cloth,
      ink,
      6,
    )
    if (pp || cat || f) {
      let col = f ? '#272230' : cream
      curve(
        [
          [-27, 68],
          [-40, 97, -49, 197],
          [-33, 207, 37, 207, 49, 197],
          [40, 105, 26, 68],
          [9, 87, -27, 68],
        ],
        col,
        ink,
        3.5,
      )
      if (f) {
        for (let d of both) {
          poly([d * 31, 64, d * 53, 76, d * 35, 100, d * 46, 119, d * 27, 178, d * 25, 80], tan, ink, 3)
          line([d * 43, 148, d * 61, 138], '#755149', 3)
        }
      } else if (cat) {
        for (let d of both) {
          line([d * 19, 77, d * 29, 119], ink, 2)
          line([d * 29, 113, d * 29, 119], ink, 5)
          if (w) line([d * 57, 82, d * 63, 168], coal, 10)
        }
        paw(0, 136, 0.86, ink)
        line([-28, 163, -37, 182, 36, 182, 28, 163], '#ac8c77', 2)
      } else {
        line([0, 79, 0, 204], silver, 3)
        rect(-42, 145, 84, 36, 8, null, '#ccbdc2', 2)
        rect(7, 66, 11, 27, 4, null, silver, 5)
      }
    } else if (tu) {
      rect(-46, 105, 92, 19, 2, '#fff5dc')
      line([-40, 114, -9, 114], ink, 6)
      line([8, 114, 34, 114], ink, 6)
      line([-49, 187, -17, 191, 8, 189], '#54475d77', 4)
    } else if (m) {
      curve(
        [
          [-49, 72],
          [-59, 115, -43, 139],
          [-100, 200],
          [-9, 240, 94, 201],
          [46, 138],
          [53, 111, 48, 72],
        ],
        cloth,
        ink,
        4,
      )
      for (let j = -4; j <= 4; j++) dot(j * 20, 212 - 0.22 * j * j * 5, 11, iv, ink, 2)
      curve(
        [
          [-32, 70],
          [-28, 132],
          [-66, 187],
          [0, 220, 66, 187],
          [28, 132],
          [33, 69],
        ],
        cream,
        ink,
        3,
      )
      for (let d of both) poly([0, 82, 26 * d, 69, 25 * d, 97, 0, 88], blue, ink, 3)
    } else for (let j = 0; j < 4; j++) dot(0, 94 + j * 29, 4, iv)
    if (play) {
      start(1, 148, 0.79, -0.31 + 0.045 * j)
      guitar(pose === 'rock')
      end()
    }
    const hands = []
    for (let d of both) {
      let X = 95 * d,
        Y = 189 + 6 * h,
        ex = 93 * d,
        ey = 133
      if ((pose === 'wave' && d === 1) || pose === 'dance' || pose === 'cheer' || (pose === 'flip' && d < 0)) {
        X = d * (129 + 21 * j)
        Y = pose === 'flip' ? 55 + 24 * j : 21 + 17 * v
        ex = d * 121
        ey = 90 + 16 * j
      }
      if (pose === 'hold' || pose === 'table') {
        X = (pose === 'hold' ? 39 : 86) * d
        Y = pose === 'hold' ? 133 : 169 + 6 * v
        ex = 100 * d
        ey = 147
      }
      if (pose === 'wish' || pose === 'clap') {
        X = (pose === 'wish' ? 19 : 21 + 29 * abs(j)) * d
        Y = 102 + v * 5
        ex = 85 * d
        ey = 140
      }
      if (pose === 'spread' || pose === 'strings') {
        X = 163 * d
        Y = 72 + 43 * j * d
        ex = 107 * d
        ey = 99 + 15 * j * d
      }
      if (pose === 'run') {
        X = 105 * d
        Y = 104 + 65 * j * d
        ex = 91 * d
        ey = 144 + 27 * j * d
      }
      if (pose === 'write') {
        X = d < 0 ? -19 : 63
        Y = 154 + (d < 0 ? 5 * j : 12)
        ex = 93 * d
        ey = 141
      }
      if (pose === 'drum') {
        X = 98 * d
        Y = 142 + 34 * d * j
        ex = 98 * d
        ey = 138
      }
      if (play) {
        X = d < 0 ? -11 + 7 * j : 113 + 18 * v
        Y = d < 0 ? 149 + 28 * cos(beat) : 116 - 9 * v
        ex = 95 * d
        ey = d < 0 ? 141 : 165
      }
      if (pose === 'strings') {
        for (let [px, py] of [
          [X, Y],
          [ex, ey],
          [d * 55, 85],
        ]) {
          line([px, py, px * 0.77, -770], '#fff4baac', 1.9)
        }
      }
      bodyline([d * 57, 98, ex, ey, X, Y], 35, tu ? skin : cloth)
      if (tu) bodyline([d * 55, 93, d * 55 * 0.3 + ex * 0.7, 96 * 0.3 + ey * 0.7], 40, cloth)
      else if (!w) line([d * 59, 91, ex - 3 * d, ey - 6], '#ffffff31', 5)
      if (pose === 'strings') dot(ex, ey, 8, gold, ink, 2)
      if (pose === 'drum' || (pose === 'write' && d === -1))
        bodyline(
          [X, Y, X + d * (pose === 'write' ? 14 : 67), Y - (pose === 'write' ? 70 : 75 - 60 * j * d)],
          5,
          '#ffc05b',
        )
      hands.push([X, Y])
    }
    if (pose === 'hold') rect(-47, 97, 94, 77, 5, iv, ink, 4)
    for (let [X, Y] of hands) {
      ell(X, Y, 21, 20, cat ? cream : pp || m ? '#ffdcc6' : skin, ink, 4)
      if (cat) paw(X, Y, 0.85)
      else if (['cheer', 'wave', 'spread', 'strings', 'dance'].includes(pose)) {
        let d = Math.sign(X)
        line([X - 12 * d, Y, X - 22 * d, Y - 10], ink, 13)
        line([X - 10 * d, Y, X - 22 * d, Y - 10], pp || m ? '#ffdcc6' : skin, 7)
      }
    }
    let sing = !!active && (!P || pp),
      happy = ['dance', 'cheer', 'wish', 'clap'].includes(pose)
    start(
      3 * h,
      1 + 3 * v,
      pp || m ? 1.14 : cat ? 1.05 : 1,
      0.062 * h + (dance ? 0.069 * j : 0) + (pose === 'write' ? 0.14 : 0),
    )
    face(
      id,
      mod(t + 0.71 * phase + x * 0.001, 3.74) < 0.125 ||
        ((happy || play) && sin(t * 2 + phase) > 0.48) ||
        pose === 'sleep',
      sing ? 0.18 + 0.82 * abs(sin(beat * 1.12 + phase)) : happy ? 0.66 : play ? 0.38 : 0,
    )
    end()
    end()
    end()
  }

  function stars(n = 64) {
    for (let i = 0; i < n; i++) {
      let x = rand(i * 2.15 + 61) * W,
        y = rand(i + 27) * 515,
        k = 0.07 + 0.25 * rand(i + 13)
      if (i % 5 === 0) twinkle(x, y, k * (1.8 + sin(t * 2 + i)), lemon)
      else dot(x, y, k * 5, iv)
    }
  }
  function floorboards(y = 515) {
    box(0, y, W, 720 - y, grad(0, y, 0, 720, '#63333d', '#ae624c', '#4b2536'))
    for (let j = 0; j < 8; j++) line([0, y + j * j * 4, W, y + j * j * 4], '#38163275', 2)
    for (let i = -8; i <= 8; i++) line([cx + 56 * i, y, cx + 153 * i, 720], '#38163280', 1.8)
  }
  function curtain(gap = 0) {
    for (let d of both) {
      start(cx, 0)
      c.scale(d, 1)
      c.translate(-cx, 0)
      let w = 144 + gap
      for (let i = 5; i >= 0; i--) {
        let a = w * (0.2 + i * 0.155),
          b = w * 0.105
        curve(
          [
            [-5, -10],
            [a, -10],
            [a + 15, 155, a * 0.4 + 14 * sin(i + t), 328],
            [a * 0.72, 487, a * 0.69, 576],
            [-5, 604],
          ],
          grad(-10, 0, a, 0, '#3a0a25', '#981134', '#f24541', '#740c2c'),
          ink,
          2,
        )
        curve(
          [
            [a * 0.57, -12],
            [a * 0.55, 173, a * 0.2, 321],
          ],
          null,
          '#ff9d696b',
          4,
        )
      }
      rect(-5, 320, w * 0.47, 25, 10, '#e6a33a', ink, 3)
      line([20, 330, w * 0.48, 378, w * 0.48, 465], gold, 6)
      dot(w * 0.48, 399, 11, lemon)
      for (let j = 0; j < 5; j++) line([w * 0.48, 410, w * 0.48 + j * 4 - 8, 465], gold, 3)
      end()
    }
  }
  function proscenium() {
    box(0, 0, W, 720, grad(0, 0, 0, 650, '#130b2c', '#272450', '#126970'))
    stars()
    dot(649, 139, 62, '#ffefb0')
    dot(627, 120, 56, '#231a44')
    for (let i = 0; i < 3; i++) {
      let y = 353 + 57 * i
      for (let j = 0; j < 7; j++)
        ell(141 * j + 20 * sin(t * 0.55 + i), y + 22 * sin(i + j), 120, 52, ['#574078', '#3b3876', '#2d2e64'][i])
    }
    floorboards()
    for (let d of both) {
      start(cx, 0)
      c.scale(d, 1)
      rect(325, 20, 71, 494, 5, '#10565c', '#051b36', 5)
      for (let i = 0; i < 4; i++) line([332 + 16 * i, 31, 332 + 16 * i, 504], '#1d7874', 5)
      for (let a of [62, 82, 477, 498]) rect(309, a, 104, 17, 4, gold, navy, 3)
      end()
    }
    curve(
      [
        [-30, -40],
        [W + 30, -40],
        [W, 112],
        [675, 91, 480, 47],
        [245, 100, 0, 104],
      ],
      '#7f172e',
      gold,
      6,
    )
    for (let j = 0; j < 32; j++) {
      let a = j / 31
      dot(a * 960, 111 - 51 * (1 - abs(2 * a - 1)), 5.4, iv)
      if (j % 4 === 1) twinkle(a * 960, 111 - 51 * (1 - abs(2 * a - 1)), 0.9, lemon)
    }
    curtain()
    for (let j = 0; j < 2; j++) {
      let x = 212 + 530 * j,
        w = 90 + 36 * sin(beat * 0.25 + j)
      poly(
        [x - 31, -2, x + 29, -2, cx + 1.7 * w, 538, cx - 1.7 * w, 538],
        grad(0, 0, 0, 530, '#fff6ba12', '#fff6bc47'),
      )
    }
    ell(cx, 542, 244, 40, '#ffe78569')
    sparkle(27)
  }
  function lamp(x, y, k = 1) {
    start(x, y, k, 0.054 * sin(t * 2 + x))
    line([0, -305, 0, -55], ink, 3)
    rect(-25, -56, 50, 113, 6, gold, ink, 3)
    ell(0, 0, 59, 50, grad(-40, 0, 50, 0, '#aa162c', '#ff7652', '#c62039'), ink, 4)
    for (let i = 1; i < 4; i++) ell(0, 0, 14 * i, 50, null, '#932432ab', 2.5)
    line([0, 55, 0, 94], gold, 7)
    glow(-11, -7, 87, '#ffcf725b')
    end()
  }
  function timepiece(x, y, k) {
    start(x, y, k)
    dot(0, 0, 113, '#c28b42', ink, 5)
    dot(0, 0, 102, cream, ink, 3)
    for (let e = 0; e < 12; e++) {
      start(0, 0, 1, (e * PI) / 6)
      line([0, -89, 0, -75], ink, 5)
      end()
    }
    for (let e = 0; e < 2; e++) {
      start(0, 0, 1, t * (e ? 1.9 : 0.159) + 3.08)
      line([0, 14, 0, e ? -69 : -49], e ? red : ink, 7)
      end()
    }
    dot(0, 0, 9, gold, ink, 2)
    end()
  }
  function city(night = 0, scroll = 0) {
    let nightcol = night === 2
    box(
      0,
      0,
      W,
      720,
      grad(
        0,
        0,
        0,
        624,
        ...[
          ['#48b9da', '#b4eff0', '#ffe7a2'],
          ['#745998', '#f88674', '#ffcf6f'],
          ['#151038', '#274282', '#ce6e92'],
        ][night],
      ),
    )
    if (nightcol) stars(80)
    dot(974, 153, nightcol ? 45 : 79, nightcol ? iv : '#ffec91')
    glow(974, 153, 196, '#ffdc7484')
    for (let j = 0; j < 7; j++) {
      let X = mod(j * 253 + 24 * t * 0.7 - 120, 1800) - 260,
        Y = 69 + rand(j + 88) * 183
      for (let a = -2; a <= 2; a++)
        ell(X + a * 46, Y + 7 * abs(a), 57, 24 - abs(a) * 6, nightcol ? '#b38acf1d' : '#fff4dcab')
    }
    for (let n = 0; n < 2; n++) {
      let w = n ? 90 : 61
      for (let i = 0; i < (n ? 17 : 25); i++) {
        let x = mod(w * i - scroll * (n ? 1 : 0.5), (n ? 17 : 25) * w) - w,
          y = 242 + 145 * rand(i + 8 * n) + n * 86
        box(x, y, w + 1, 700 - y, nightcol ? (n ? '#151a40' : '#3e4171') : n ? '#3e899b' : '#77afbb')
        box(x, y, w, 9, nightcol ? '#756596' : '#fff1b5')
        for (let b = 0; b < 5; b++)
          for (let a = 1; a < 5; a++)
            if (rand(i * 30 + a * 15 + b) > 0.37)
              box(
                x + (w * a) / 5 - 5,
                y + 24 + b * 27,
                w / 9,
                13,
                nightcol ? (a % 2 ? '#ffb471' : '#ffeeaf') : '#bbf6e9',
              )
      }
    }
    start(1096 - scroll * 0.35, 470, 0.92)
    box(-34, -300, 68, 335, '#167582')
    line([0, -287, 0, -410], ink, 4)
    dot(0, -408, 5, red)
    for (let i = 0; i < 8; i++) {
      let y = -298 + i * 35
      poly([-50, y, 50, y, 37, y + 40, -37, y + 40], '#227e85', navy, 2)
      line([-42, y + 6, 42, y + 6], nightcol ? lemon : '#abdccf', 4)
      line([14, y + 10, 10, y + 33], '#10446b', 16)
    }
    end()
    floorboards(517)
    for (let i = 0; i < 20; i++) box(i * 71, 418, 8, 110, '#392439')
    rect(-5, 412, W + 10, 15, 6, '#914439', ink, 3)
  }
  function festival() {
    for (let s = 0; s < 2; s++) {
      let x = s * 655 - 11
      curve(
        [
          [x, -38],
          [x + 300, 196, x + 644, -40],
        ],
        null,
        ink,
        4,
      )
      for (let j = 0; j < 12; j++) {
        let a = (j + 0.5) / 12,
          xx = x + a * 644,
          yy = -38 + 4 * 115 * a * (1 - a)
        start(xx, yy, 1, (0.5 - a) * 1.32 + 0.06 * sin(t * 4 + j))
        poly([-22, 0, 24, 0, 1, 50], [red, lemon, ice, '#fff4d9'][j % 4], ink, 2)
        end()
      }
    }
  }

  const namesDuet = [
    '思敏',
    '玉如',
    '宛庭',
    '佩琳',
    '佳芬',
    '雅婷',
    '怡君',
    '婉婷',
    '佳穎',
    '雅雯',
    '詩涵',
    '欣怡',
    '佩珊',
    '偉傑',
  ]
  const entrances = [
    94.37, 95.23, 96.16, 96.78, 98.07, 98.88, 99.91, 100.6, 101.69, 102.61, 103.41, 104.2, 105.51, 106.73,
  ]
  function billing() {
    if (t < 14.37) {
      start(
        art && t >= 12.9 ? 1050 : art && shot === 33 ? 1082 : 203,
        art ? 102 : 128 + 12 * (1 - smo(t * 2)),
        art ? 0.82 : 1,
      )
      rect(-160, -74, 320, 148, 18, '#211138ca', '#ffda88', 3)
      rect(-151, -65, 302, 130, 14, null, '#ce957b', 1)
      type('昭 和 歌 謠 秀', 0, -33, 25, '#ffdf86', 'center', 800)
      letters('主持人　塗哥', 0, 21, 39, iv, ink, 3, false)
      end()
    } else if (t < 18.94 || t > 145.24) {
      start(cx, t > 145 ? 75 : t >= 17.14 || art ? 76 : 121, t >= 17.14 || art ? 0.69 : 0.91)
      rect(-269, -95, 538, 170, 38, '#211138c9', '#f4cd78', 3)
      for (let i of both) twinkle(i * 224, -26, 1.4 + 0.16 * pulse, iv)
      letters('請叫我的名字', 0, -33, 61, lemon, ink, 5, true)
      type('鋒 兄　 ×　 芷 萱', 0, 32, 29, iv, 'center', 700)
      end()
    } else if (t >= 94.37 && t < 109.67) {
      let j = entrances.findLastIndex((a) => a <= t)
      start(176, 118, 1 + 0.18 * (1 - smo((t - entrances[j]) / 0.28)), -0.066)
      rect(-109, -55, 218, 110, 26, '#461d50ee', lemon, 3)
      letters(namesDuet[j], 0, -2, 54, iv, ink, 2, false)
      twinkle(94, 43, 1.74, lemon)
      end()
    }
  }
  function petals() {
    for (let i = 0; i < 61; i++) {
      let a = i + t * (1 + rand(i))
      start(
        mod(rand(i + 37) * W + 86 * sin(a * 0.6), W),
        mod(rand(i + 23) * 900 + t * (62 + rand(i) * 120), 900) - 70,
        0.6 + rand(i),
        a,
      )
      ell(0, 0, 9, 1 + 4 * abs(sin(a)), i % 2 ? '#ff96ac' : '#ff5c79')
      end()
    }
  }
  function studio() {
    box(0, 0, W, 720, grad(0, 0, 0, H, '#13113a', '#423683', '#120e38'))
    for (let i = 0; i < 26; i++)
      box(i * 52, 0, 53, 583, grad(i * 52, 0, i * 52 + 52, 0, '#120e4433', '#ae82f53a', '#39247a45', '#18104155'))
    for (let i = 0; i < 5; i++) {
      let y = 379 + 39 * i
      rect(315 - 57 * i, y, 650 + 114 * i, 48, 9, grad(0, y, 0, y + 46, '#281e65', '#7556a3'), navy, 3)
      rect(315 - 57 * i, y, 650 + 114 * i, 7, 3, i % 2 ? '#ff8fc2' : '#f7cadb')
    }
    for (let i of [-1, 0, 1]) {
      let x = cx + i * 490,
        y = 345 + 68 * abs(i)
      for (let j = 0; j < 2; j++) {
        let r = 319 + j * 42
        c.beginPath()
        c.arc(x, y, r, PI, TAU)
        stroke('#572851', 12)
        stroke('#db855d', 3)
        for (let a = 0; a < 27; a++) {
          let p = PI + (a * PI) / 26
          dot(x + r * cos(p), y + r * sin(p), 6, (i + a + floor(t * 5)) % 5 === 0 ? '#ffc363' : '#fff2a7')
        }
      }
    }
    for (let d of both) {
      for (let i = 0; i < 2; i++) {
        let x = cx + d * (236 + i * 310),
          b = 250 * sin(t * 1.4 + d * 3 + i)
        poly(
          [x - 21, -5, x + 20, -5, x + 123 + b, 587, x - 145 + b, 587],
          grad(0, 0, 0, 599, '#ffeab74d', i ? '#9195ff24' : '#ff9bd329'),
        )
        glow(x, 11, 149, i ? '#ffdd9977' : '#e299ff66')
      }
    }
    for (let j = 0; j < 7; j++) {
      let x = 64 + j * 193,
        y = 45 + rand(j + 3) * 111
      line([x, 0, x, y], '#fdd48eaa', 1.5)
      star5(x, y, 18 + 9 * sin(j + t), lemon)
    }
    box(0, 571, W, 160, grad(0, 571, 0, 720, '#774984', '#221746', '#312355'))
    for (let j = 0; j < 15; j++) line([j * 90, 570, (j - 7) * 134 + 640, 720], '#dc91ff52', 2)
    ell(cx, 611, 512, 52, '#dc81c441', '#ffb2ca77', 4)
    sparkle(64)
  }
  function star5(x, y, k, col) {
    let a = []
    for (let j = 0; j < 10; j++)
      a.push(x + sin((j * PI) / 5) * (j % 2 ? 0.43 : 1) * k, y - cos((j * PI) / 5) * (j % 2 ? 0.43 : 1) * k)
    poly(a, col, '#ffcb6e', 1.5)
  }
  function redhead(blink, singing, angry) {
    let hairRed = '#c84540',
      glint = '#fb7758'
    for (let d of both) {
      start()
      c.scale(d, 1)
      curve(
        [
          [35, -53],
          [43, -84, 75, -103],
          [80, -76, 66, -37],
        ],
        hairRed,
        ink,
        4,
      )
      poly([47, -62, 69, -87, 65, -55], '#ffcbac')
      start(68, -44, 1, 0.11 * sin(beat * 0.5 + 0.64 * d))
      curve(
        [
          [0, -4],
          [56, 3, 39, 66, 53, 74],
          [35, 75, 41, 82, 37, 104],
          [23, 91, 20, 73, 20, 55],
          [21, 73, 9, 84, 1, 89],
          [14, 42, -16, 38, 0, -4],
        ],
        grad(3, 0, 52, 53, hairRed, glint, hairRed),
        ink,
        4,
      )
      curve(
        [
          [16, 12],
          [31, 31, 24, 54, 33, 74],
        ],
        null,
        '#942133',
        3,
      )
      end()
      end()
    }
    ell(0, 0, 71, 69, '#ffdbc2', ink, 5)
    curve(
      [
        [-67, 36],
        [-92, -11, -65, -83, -3, -78],
        [55, -84, 94, -36, 65, 39],
        [47, 32, 47, -12, 37, -32],
        [29, -7, 13, -6, 10, 4],
        [-6, -10, -10, -23, -9, -34],
        [-18, -15, -32, -8, -41, -6],
        [-48, 11, -48, 28, -67, 36],
      ],
      grad(0, -76, 0, 17, '#9b292e', '#ee6651', '#b63438'),
      ink,
      3.4,
    )
    for (let d of both) {
      start()
      c.scale(d, 1)
      poly([70, -53, 59, -68, 47, -52, 66, -45, 74, -33, 90, -51, 83, -63], coal, ink, 3)
      dot(69, -51, 6, ink)
      curve(
        [
          [21, -59],
          [39, -55, 48, -39],
        ],
        null,
        '#ffa16b',
        4,
      )
      let x = 31
      if (blink)
        curve(
          [
            [x - 12, 11],
            [x, -2, x + 14, 9],
          ],
          null,
          ink,
          5,
        )
      else {
        ell(x, 9, 14, 16, cream, ink, 3)
        ell(x, 10, 10, 15, '#b95124', ink, 2)
        dot(x, 6, 7, ink)
        dot(x + 4, 2, 4, iv)
        dot(x - 2, 18, 3, lemon)
        line([17, 1, 30, -5, 45, -3, 50, -9], ink, 4)
      }
      line([14, angry ? -5 : -12, 39, angry ? -17 : -11], '#812732', 3)
      ell(41, 28, 10, 4, '#f79887')
      end()
    }
    if (singing) ell(0, 41, 11, 4 + 10 * abs(sin(beat * 1.32)), '#922343', ink, 3)
    else
      curve(
        [
          [-11, 40],
          [0, angry ? 34 : 50, 11, 40],
        ],
        null,
        ink,
        3,
      )
  }
  function singer(id, x, y, k, phase = 0, pose = 0) {
    let z = id === 'z',
      tu = id === 't',
      a = sin(beat * 0.5 + phase),
      q = cos(beat * 0.5 + phase),
      sing = tu || z === [1, 2, 4, 5, 8, 11, 12, 13, 15, 16, 17, 23, 24, 25, 27, 28, 29].includes(shot),
      blink = mod(t + phase, 3.01) < 0.14,
      cloth = z ? '#363041' : tu ? '#9897a1' : tan,
      sign = z ? -1 : 1
    start(x, y, k)
    ell(0, 360, 126, 14, '#130e3977')
    for (let d of both) {
      let j = 36 * d
      bodyline([j, 166, j - 4 * a, 275, j + 6 * d, 341], z ? 32 : 42, z ? '#ffceac' : denim)
      if (z) line([j - 4 * a, 278, j + 6 * d, 341], coal, 34)
      rect(j + 6 * d - 31, 334, 65, 24, 9, z ? '#703c33' : iv, ink, 4)
      line([j + 6 * d - 28, 353, j + 6 * d + 30, 353], ink, 4)
    }
    start(0, 200 + 5 * sin(beat + phase), 1, 0.043 * a + 0.027 * sign)
    c.translate(0, -200)
    rect(-19, 42, 38, 60, 11, skin, ink, 3)
    curve(
      [
        [-64, 200],
        [-65, 108, -86, 86, -36, 72],
        [-18, 65],
        [0, 77, 18, 65],
        [69, 80, 77, 85, 66, 121],
        [63, 202],
        [13, 215, -64, 200],
      ],
      cloth,
      ink,
      5,
    )
    if (z) {
      poly([-41, 73, 0, 102, 43, 73, 0, 64], iv, ink, 2)
      for (let d of both)
        poly([0, 87, d * 29, 79, d * 28, 101, d * 12, 95, d * 23, 113, d * 8, 110], wine, ink, 2.3)
      dot(0, 90, 7, red, ink, 2)
      dot(0, 122, 5, gold)
      dot(0, 139, 5, gold)
      curve(
        [
          [-53, 150],
          [-77, 177, -105, 236],
          [0, 260, 105, 236],
          [62, 160, 53, 150],
        ],
        cloth,
        ink,
        5,
      )
      for (let d = -3; d <= 3; d++) line([d * 13, 164, d * 26, 236], ink, 2.8)
      for (let j = 0; j < 2; j++)
        curve(
          [
            [-94 - 2 * j, 219 + j * 9],
            [0, 241 + j * 9, 94 + 2 * j, 219 + j * 9],
          ],
          null,
          red,
          4,
        )
      rect(-62, 144, 124, 16, 4, ink)
      rect(-11, 142, 22, 19, 1, null, gold, 3)
    } else if (tu) {
      rect(-46, 107, 92, 22, 3, iv)
      line([-40, 118, -9, 118], ink, 7)
      line([6, 118, 39, 118], ink, 7)
    } else {
      poly([-26, 70, 0, 78, 26, 70, 36, 205, -36, 205], ink)
      for (let d of both) {
        poly([d * 26, 67, d * 53, 75, d * 41, 96, d * 27, 85], denim, ink, 3)
        line([d * 41, 166, d * 54, 153], ink, 3)
      }
    }
    let emote = pose === 2 || shot === 11 || shot === 15 || shot === 23 || shot === 29
    start(3 * a, 0, z ? 1.06 : 1, 0.061 * sin(t * 2.1 + phase) + (emote ? 0.12 : 0))
    if (z) redhead(blink || (shot === 13 && a > 0.45), sing && !!active, emote)
    else face(tu ? 't' : 'f', blink, sing && active ? 0.18 + 0.7 * abs(sin(beat * 1.32)) : 0.03)
    end()
    for (let d of both) {
      let mic = d === -sign,
        xx = d * 132,
        yy = 98 + 43 * a,
        ex = 98 * d,
        ey = 139
      if (mic) {
        xx = d * (53 + 5 * q)
        yy = (sing ? 109 : 146) + 4 * a
        ey = 163
        ex = d * 94
      } else if (pose === 1) {
        xx = 142 * d
        yy = 16 + 19 * q
        ey = 98
      } else if (emote) {
        xx = 62 * d
        yy = 172
        ex = 116 * d
      } else if (pose === 3) {
        xx = 149 * d
        yy = 61
        ey = 109
      }
      if (mic) {
        start(xx, yy, 1, -0.31 * d)
        rect(-10, -39, 20, 83, 7, '#56536d', ink, 3)
        rect(-10, -26, 20, 5, 1, lemon)
        dot(0, -48, 20, silver, ink, 4)
        for (let j = -2; j <= 2; j++) line([-13, -47 + j * 5, 13, -47 + j * 5], '#59617a', 1.8)
        end()
      }
      bodyline([d * 59, 97, ex, ey, xx, yy], 30, z || tu ? skin : tan)
      if (tu || z) bodyline([d * 55, 95, d * 55 * 0.34 + ex * 0.66, 95 * 0.34 + ey * 0.66], 43, cloth)
      if (z && d < 0) dot(xx + 6, yy + 5, 16, gold, ink, 2)
      ell(xx, yy, 19, 17, z ? '#ffdabd' : skin, ink, 3.7)
      if (!mic && pose === 3) {
        start(xx, yy, 1, 0.15 * a)
        rect(-50, -37, 100, 67, 6, cream, ink, 4)
        star5(0, -3, 22, red)
        end()
      }
    }
    end()
    end()
  }
  function showtime() {
    studio()
    if (shot === 8 || seg === 16 || shot === 16) {
      sisters()
      return
    }
    if (t < 17.14) {
      if (t >= 12.9) {
        singer('f', 749, 318, 0.76, 2)
        singer('z', 1003, 324, 0.74, 1)
        singer('t', 392, 284, 1.04, 0, 1)
      } else
        singer(
          't',
          cx + 75 + 26 * sin(t),
          shot === 33 ? 242 : 231,
          shot === 33 ? 2.63 : shot === 34 ? 1.82 : 1.32,
          0.6,
          shot === 33 ? 3 : 1,
        )
    } else if (
      shot === 0 ||
      shot === 30 ||
      shot === 31 ||
      shot === 10 ||
      shot === 12 ||
      shot === 15 ||
      shot === 22 ||
      shot === 29
    ) {
      let k = shot === 31 ? 1.06 : shot === 0 ? 1.18 : shot === 30 ? 1.75 : 1.61
      singer('f', cx - 224, shot === 31 ? 239 : shot === 0 ? 249 : 229, k, 0, shot === 10 ? 1 : 0)
      singer('z', cx + 224, shot === 31 ? 239 : shot === 0 ? 249 : 235, k, 1.1, shot === 12 ? 1 : 0)
      if (shot === 31) flakes(88, 0, 3)
    } else if (shot === 28) {
      for (let i = 0; i < 4; i++) {
        let x = 191 + 301 * i
        rect(x - 132, 88, 264, 484, 94, '#7060ae95', lemon, 6)
        singer('z', x, 251, 0.87, i, 2)
      }
    } else if (shot > 17 && shot <= 21) {
      for (let n = 0; n < 14; n++) {
        let x = mod(rand(n) * 1240 + t * 35, 1370) - 45,
          y = mod(713 * rand(n + 501) + 94 * t, 830) - 81
        start(x, y, 0.9, 0.18 * sin(n + t))
        rect(-65, -29, 130, 58, 9, [iv, '#ffc6d8', ice][n % 3], ink, 3)
        type(namesDuet[n], 0, 0, 30, ink)
        end()
      }
      singer('f', cx, 235, 1.68, 0, 3)
    } else if (shot === 2) {
      city(2, 0)
      lamp(246, 121, 0.82)
      lamp(1016, 116, 0.82)
      singer('f', 423, 223, 1.13, 0.51, 1)
      singer('z', 859, 234, 1.09, 1, 2)
    } else {
      let z = [1, 4, 5, 8, 11, 13, 16, 17, 23, 24, 25, 27].includes(shot)
      singer(
        z ? 'z' : 'f',
        cx + 26 * sin(t * 1.3),
        264,
        1.87 + 0.36 * u,
        0.4,
        [4, 6, 9, 13, 17, 26, 27].includes(shot) ? 1 : 0,
      )
      if ([13, 14, 17, 27].includes(shot)) petals()
    }
  }

  // 玉如，淺藍水手領上衣、深棕色長髮與藍眼睛
  function yuru(wave) {
    const sway = sin(t * 3),
      hair = '#392c39',
      blouse = '#c4def7',
      nav = '#293858',
      peach = '#ffdfc7'
    start(0, 0, 1, 0.04 * sway)
    curve(
      [
        [-77, -4],
        [-79, -109, 79, -109, 77, -2],
        [73, 52, 107, 103, 90, 156],
        [72, 194, -73, 195, -94, 156],
        [-110, 108, -73, 52, -77, -4],
      ],
      grad(-97, 0, 102, 0, '#382e3c', '#5d4344', hair),
      ink,
      4,
    )
    for (const i of both) {
      start()
      c.scale(i, 1)
      curve(
        [
          [70, 42],
          [76, 98, 108 + 5 * sway, 143, 78, 168],
        ],
        null,
        '#715359',
        3,
      )
      curve(
        [
          [61, 56],
          [66, 90, 95, 145, 71, 164],
        ],
        null,
        '#2d2230',
        2,
      )
      end()
    }
    rect(-15, 42, 30, 55, 6, peach, ink, 3)
    curve(
      [
        [-57, 185],
        [-52, 132],
        [-85, 127],
        [-78, 81, -66, 81, -18, 72],
        [0, 90, 18, 72],
        [66, 81, 78, 81, 85, 127],
        [52, 132],
        [57, 185],
      ],
      blouse,
      ink,
      4,
    )
    poly([-50, 73, -18, 68, 0, 92, 18, 68, 50, 73, 38, 93, 0, 118, -38, 93], nav, ink, 2.5)
    for (let d of both) {
      line([d * 44, 77, d * 34, 89, 0, 112], '#faf8eb', 2.5)
      curve(
        [
          [0, 114],
          [d * 24, 116, d * 25, 145, d * 28, 164],
          [d * 5, 146, 0, 115],
        ],
        nav,
        ink,
        2,
      )
    }
    rect(-7, 107, 14, 12, 3, '#1b2c4b', ink, 2)
    ell(0, 0, 67, 65, peach, ink, 4)
    curve(
      [
        [-61, 39],
        [-97, -13, -53, -91, 5, -79],
        [78, -82, 91, -5, 63, 39],
        [62, 13, 48, -26, 27, -39],
        [13, -16, -1, -9, -24, -8],
        [-13, -15, -8, -21, -5, -32],
        [-25, -8, -55, -8, -61, 39],
      ],
      grad(0, -82, 0, 21, '#49353d', '#644b4a', '#302733'),
      ink,
      3.6,
    )
    curve(
      [
        [-51, -31],
        [-33, -61, -16, -58],
      ],
      null,
      '#916e66',
      4,
    )
    for (let d of both) {
      start()
      c.scale(d, 1)
      curve(
        [
          [17, -11],
          [30, -18, 42, -12],
        ],
        null,
        '#513a41',
        2.3,
      )
      if (mod(t + 0.7, 2.41) < 0.13)
        curve(
          [
            [17, 12],
            [30, -1, 43, 12],
          ],
          null,
          ink,
          4,
        )
      else {
        ell(29, 10, 14, 17, '#fffaff')
        ell(28, 11, 11, 15, grad(0, 1, 0, 28, '#122748', '#3d7cbd', '#9be5ff'), ink, 2)
        dot(28, 9, 7, '#0a2755')
        dot(28 + 4 * d, 4, 4.6, '#fff')
        dot(26 - d * 2, 19, 2.5, '#c0f5ff')
        curve(
          [
            [14, 6],
            [25, -7, 41, -4, 46, 6],
          ],
          null,
          ink,
          4,
        )
        line([42, 1, 47, -3], ink, 2)
      }
      ell(43, 28, 11, 4, '#ffb498')
      end()
    }
    if (wave)
      curve(
        [
          [-10, 37],
          [0, 40, 10, 37],
          [6, 51, -6, 51, -10, 37],
        ],
        '#d56569',
        ink,
        2,
      )
    else
      curve(
        [
          [-10, 37],
          [0, 45, 10, 37],
        ],
        null,
        ink,
        2.6,
      )
    if (wave) {
      let a = 0.28 * sin(t * 7)
      bodyline([-68, 128, -90, 151, -108 + 16 * a, 87], 22, peach)
      start(-108 + 16 * a, 82, 1, a)
      ell(0, 0, 14, 16, peach, ink, 2.5)
      for (let i = -2; i <= 2; i++) line([i * 5, -6, i * 10, -19 + i * i * 1.9], peach, 6)
      end()
    }
    end()
  }
  function sisters() {
    let portrait = t < 51.04 || (t >= 86.41 && t < 88.82)
    let x = portrait ? 322 : 393,
      sy = sin(beat * 0.5)
    if (portrait) {
      start(x, 300 + sy * 5, 1 - 0.09 * (1 - smo(age * 3)), 0.035 * sy - 0.035)
      rect(
        -196,
        -244,
        392,
        488,
        21,
        grad(-185, -240, 182, 224, '#aa541a', '#ffdf6c', '#f9ad51', '#fff0ad', '#9e541a'),
        ink,
        5,
      )
      rect(-180, -228, 360, 456, 12, null, '#853818', 3)
      rect(-166, -215, 332, 430, 9, grad(0, -216, 0, 211, '#4076b1', '#80ccf2', '#ffecbd'), ink, 4)
      start()
      c.clip()
      start(0, -64, 1.64)
      yuru(false)
      end()
      end()
      for (let d of both) {
        twinkle(d * 183, d * 228, 2.1 + 0.8 * pulse, iv)
        twinkle(d * 182, -d * 226, 1.35, lemon)
      }
      end()
    } else {
      start(x, 261 + sy * 6, 2.05)
      yuru(true)
      end()
    }
    singer('z', 855 + 12 * sy, 248, 1.81, 1, portrait ? 2 : 0)
    sparkle(19, 11)
  }

  const cset = ['財富', '地位', '權力', '家教', '智力', '體魄', '外貌', '福', '禍', '奮鬥']
  function card(x, y, k, label, n, rot = 0, r = 1) {
    start(x, y, k, rot)
    c.scale(max(abs(r), 0.018), 1)
    let clr = [
      '#9d3530',
      '#206d74',
      '#812541',
      '#51528a',
      '#247364',
      '#c16524',
      '#712343',
      '#bb2d31',
      '#395983',
      '#055b5c',
    ][n % 10]
    rect(-55, -75, 110, 150, 7, clr, ink, 4)
    rect(-50, -69, 100, 138, 4, null, lemon, 2)
    for (let i of both) for (let j of both) twinkle(i * 43, j * 60, 0.56, iv)
    if (r > 0) {
      dot(0, -17, 36, cream, lemon, 3)
      if (n == 9) timepiece(0, -17, 0.26)
      else if (n === 5 || n === 0) coin(0, -17, 0.86)
      else if (n === 2) poly([-27, -30, -14, -15, 0, -37, 14, -15, 27, -30, 21, -4, -21, -4], gold, clr, 3)
      else if (n === 4) for (let i = 0; i < 3; i++) ell(0, -17, 28, 10, null, clr, 2, (i * PI) / 3)
      else if (n === 6) {
        ell(-3, -21, 16, 21, ice, clr, 3)
        line([3, -1, 10, 10], clr, 5)
      } else if (n === 3) {
        for (let j of both) poly([0, -27, j * 24, -34, j * 24, -2, 0, 4], gold, clr, 2)
      } else if (n === 7 || n === 8) letters(label, 0, -17, 49, clr, ink, 0)
      else twinkle(0, -17, 2, clr)
      letters(label, 0, 40, 28, iv, ink, 2)
    } else {
      for (let j = 0; j < 5; j++) ell(0, 0, 41, 14, null, lemon, 2, (PI * j) / 5)
      dot(0, 0, 21, clr, iv, 2)
      twinkle(0, 0, 1.3, lemon)
    }
    end()
  }
  function desk() {
    box(0, 425, W, 300, grad(0, 425, 0, 720, '#12685b', '#0f5049', '#092435'))
    box(0, 412, W, 18, '#673037')
    line([0, 412, W, 412], lemon, 4)
    curve(
      [
        [27, 458],
        [480, 552, 936, 458],
      ],
      null,
      '#edc47788',
      3,
    )
    for (let j of both) for (let a = 0; a < 4; a++) ell(cx + j * 363, 491 - a * 10, 35, 11, '#ffc655', '#873825', 3)
  }
  function dealer(from, count) {
    proscenium()
    actor('p', cx, 205, 1.32, 'strings', 0.65)
    desk()
    if (!count) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i <= j; i++) card(cx + (i - j / 2) * 101, 449 + j * 51, 0.65, '', i, 0, -1)
      return
    }
    for (let i = 0; i < count; i++) {
      let a = i - (count - 1) * 0.5,
        p = smo((age - 0.09 * i) * 2.5),
        l = from + i
      card(
        cx + a * min(200, 765 / count),
        505 - 44 * p + 14 * abs(a) + 10 * sin(beat * 0.5 + i),
        1 + 0.34 * p,
        cset[l],
        l,
        0.15 * a,
        -cos(PI * p),
      )
    }
  }
  function gate(icy = false) {
    box(
      0,
      0,
      W,
      720,
      grad(0, 0, 0, H, icy ? '#0d1635' : '#ffc23f', icy ? '#416494' : '#feebe1', icy ? '#b9e4ff' : '#df8550'),
    )
    dot(cx, 247, 143, icy ? '#d7faff' : '#fffce6')
    for (let i = 0; i < 27; i++) {
      let z = mod(i + t * 3, 27),
        d = 46 + z * z * 0.67
      rect(cx - d, 240 + z * z * 0.66, 2 * d, 13 + z * 1.35, 3, icy ? '#6ea9d6' : '#c1402c', icy ? iv : lemon, 3)
    }
    let l = icy ? '#83b8d7' : red,
      accent = icy ? iv : lemon,
      p = icy ? 1 : smo((t - 27.63) / 0.97)
    for (let q of both) {
      start(cx, 0)
      c.scale(q, 1)
      rect(321, 0, 182, 720, 1, icy ? '#31517e' : '#84223a', ink, 3)
      for (let i = 0; i < 4; i++) rect(342 + 42 * i, 47, 26, 622, 6, l, ink, 3)
      start(330, 4)
      c.scale(1 - p * 0.85, 1)
      rect(-333, 0, 331, 661, 4, l, ink, 6)
      rect(-316, 27, 298, 594, 6, null, accent, 9)
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 6; y++) dot(-279 + x * 71, 68 + y * 98, 13, accent, '#a64630', 3)
      dot(-242, 276, 47, accent, ink, 5)
      dot(-242, 313, 37, null, ink, 15)
      dot(-242, 313, 37, null, accent, 9)
      end()
      end()
    }
    rect(0, -18, W, 104, 5, icy ? '#31517e' : '#144d50', accent, 7)
    for (let n = 0; n < 16; n++) twinkle(30 + n * 60, 35, 1.42, accent)
    if (!icy) {
      actor('w', 723, 305, 0.76, 'wave', 0.53)
      actor('p', 273 + 111 * p, 289 - p * 39, 1, p ? 'run' : 'wave', 0)
      if (t > 28.76 && t < 29.92) {
        rect(464, 152, 216, 120, 7, cream, ink, 4)
        letters('苟利國家生死以', 572, 187, 26, wine, ink, 0)
        letters('豈因禍福避趨之', 572, 232, 26, wine, ink, 0)
      }
    } else {
      actor('w', 210, 244, 0.79, 'spread', 2)
      let v = sat((t - 31.5) / 3.3)
      start(433 + 224 * v, 168 + 185 * v, 0.79 + 0.21 * v, -0.12 - v * 0.63)
      rect(-98, 332, 202, 57, 14, ice, iv, 4)
      actor('p', 0, 0, 1, 'spread')
      end()
      sparkle(91, 71, true)
    }
  }
  function theatre() {
    let s = shot
    if (s === 0 || s >= 28) {
      proscenium()
      if (s === 0 || s === 31) {
        let x = cx + 40 * sin(t * 3),
          y = 224 + 14 * sin(beat * 0.5)
        actor('p', x, y, 0.88, 'strings', 0.4)
        start(cx, 65, 1, 0.09 * sin(beat * 0.5))
        rect(-161, -5, 322, 19, 5, gold, ink, 4)
        rect(-18, -93, 36, 175, 6, tan, ink, 4)
        for (let j = -2; j <= 2; j++) ell(j * 19, -19 + 3 * abs(j), 12, 30, skin, ink, 3)
        end()
      } else if (s === 29) actor('p', cx, 241, 1.64, 'wish')
      else if (s === 30) {
        for (let i = 0; i < 4; i++) actor(['m', 'w', 'c', 't'][i], [118, 287, 665, 833][i], 273, 0.81, 'clap', i)
        actor('p', cx, 195, 1.03, 'dance')
      } else {
        actor('p', cx, 218, 1.16, 'dance')
        for (let j = 0; j < 9; j++) {
          let q = j % 2 ? 1 : -1
          card(
            cx + q * (111 + 500 * u + 97 * rand(j)),
            419 - 438 * sin(PI * u) * rand(j) + 233 * u,
            0.87,
            cset[j],
            j,
            q * (1 + j + 5 * u),
          )
        }
      }
      if (s >= 28 && s !== 31) flakes(48, 0, 36)
    } else if (s === 1 || s === 2 || s === 4 || s === 8 || s === 11 || s === 19) {
      if (s === 2) dealer(0, 4)
      else if (s === 4) dealer(4, 3)
      else if (s === 8) {
        proscenium()
        actor('p', cx, 205, 1.28, 'cheer')
        desk()
        for (let i = 0; i < 3; i++)
          card(258 + 221 * i, 465 + 10 * sin(i + beat * 0.5), 1.3, ['健康', '精力', '性格'][i], i, 0.1 * (i - 1))
      } else if (s === 11) dealer(7, 2)
      else if (s === 19) dealer(9, 1)
      else dealer(0, 0)
    } else if (s === 3) {
      box(0, 0, W, H, grad(0, 0, 0, 620, '#783a6d', '#ffbb70', '#f8e8b3'))
      dot(cx, 185, 151, '#ffeab4')
      for (let q of both) {
        rect(cx + q * 366 - 49, 0, 98, 650, 22, iv, tan, 4)
        for (let j = 0; j < 4; j++) box(cx + 366 * q - 42 + 26 * j, 0, 10, 581, '#d9b186')
        rect(cx + q * 366 - 65, 62, 130, 32, 8, lemon, ink, 3)
      }
      floorboards()
      rect(289, 95, 312, 484, 103, wine, gold, 16)
      actor('p', 436, 212, 1.12, 'wave')
      actor('c', 729, 289, 0.77, 'table')
      ell(726, 418, 105, 15, iv, ink, 4)
      for (let j = 0; j < 13; j++)
        dot(
          666 + 32 * (j % 4) + 4 * floor(j / 4),
          399 - 23 * floor(j / 4),
          17,
          j % 4 ? '#633b83' : '#be2d43',
          ink,
          2,
        )
      poly([343, 132, 321, 57, 390, 85, 436, 21, 478, 86, 531, 59, 517, 138], gold, ink, 4)
    } else if (s === 5 || s === 6 || s === 9) {
      box(0, 0, W, H, grad(0, 0, 0, 720, '#102242', '#0d6470'))
      stars()
      rect(44, 70, 873, 500, 22, '#11494f', tan, 13)
      if (s === 9) {
        for (let i = 0; i < 50; i++) {
          let x = i * 14 + 129,
            y = 255 + 113 * sin(i * 0.25 + t * 4)
          line([x, y, x, 510 - y], iv, 2)
          dot(x, y, 8, lemon)
          dot(x, 510 - y, 8, ice)
        }
        actor('p', 305, 351, 1.22, 'flip')
      } else {
        for (let i = 0; i < 5; i++) ell(588, 252, 178, 68, null, '#f5ebc4bb', 3, (i * PI) / 5 + t * 0.4)
        for (let i = 0; i < 4; i++)
          dot(588 + 178 * cos(i * 1.57 + t * 0.4), 252 + 178 * sin(i * 1.57 + t * 0.4), 11, gold)
        type('E = mc²', 242, 147, 46, iv)
        actor('w', 775, 341, 0.83, 'clap')
        actor('p', 289, 290, 1.16, 'wave')
      }
      sparkle(52)
    } else if (s === 7 || s === 10) {
      box(0, 0, W, H, grad(0, 0, 0, 480, '#2298cc', '#ffe7a1'))
      dot(169, 129, 73, cream)
      for (let j = 0; j < 6; j++) ell(300 * j - 150 - mod(t * 62, 300), 141 + sin(j) * 38, 110, 24, cream)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 42; i++)
          dot(i * 25, 315 + 31 * j + sin(i + t * 4) * 5, 15, [wine, sea, iv, tan][(i * 3 + j) % 4])
      box(0, 429, W, 290, '#d66341')
      for (let j = 0; j < 7; j++) line([0, 433 + j * 56, W, 433 + j * 56], iv, 4)
      actor(s === 7 ? 'm' : 't', 204, 293, 0.78, 'wave')
      if (s === 10) {
        rect(745, 34, 47, 159, 4, iv, ink, 3)
        ell(687, 130, 80, 16, null, red, 9)
        for (let i = 0; i <= 6; i++) line([610 + 25 * i, 136, 647 + 14 * i, 208], iv, 3)
        let x = 372 + 304 * u,
          y = 289 - 183 * u
        actor('p', x - 86, y + 66, 0.82, 'cheer', 0.3, -0.14)
        dot(x, 197 - 135 * sin(2.64 * u), 46, orange, ink, 5)
        ell(x, 197 - 135 * sin(2.64 * u), 19, 45, null, ink, 3, t * 4)
      } else actor('p', 327 + 380 * u, 215, 1.01, 'run', 1, 0.1)
    } else if (s < 16) gate(s >= 14)
    else if (s < 19) {
      dealer(0, 0)
      let n = F < 1124 ? 30 : F < 1137 ? 24 : F < 1149 ? 18 : F < 1162 ? 12 : F < 1176 ? 6 : 1
      for (let j = 0; j < n; j++) {
        let a = rand(j * 7 + 51),
          y = 453 - abs(sin(t * 4 + j)) * 151 * rand(j + 12)
        coin(
          n === 1 ? cx + 137 : cx + (a - 0.5) * 779,
          n === 1 ? 361 + 63 * cos(beat * 0.5) : y,
          n === 1 ? 2.1 : 0.7 + 0.38 * rand(j + 6),
          t * 7 + j,
        )
      }
    } else if (s <= 22 || s === 27) {
      box(0, 0, W, H, grad(0, 0, 0, H, '#0c1736', '#1d666b'))
      stars()
      timepiece(488, 129, 0.92)
      for (let i = 0; i < 12; i++) rect(13 + i * 80, 263 - rand(i) * 130, 72, 359, 4, '#17243d', ink, 2)
      actor(s === 22 ? 'm' : s === 27 ? 'w' : 't', 696, 258, 1, s === 22 || s === 27 ? 'wave' : 'write', 1)
      actor('p', 339, 224, 1.16, s === 27 ? 'sleep' : 'write', 0.1, s === 27 ? 0.35 : 0)
      box(0, 430, W, 310, '#743e3c')
      box(0, 428, W, 23, tan)
      for (let i = 0; i < 5; i++)
        rect(71 + (i % 2) * 14, 454 - 27 * i, 133, 24, 5, [wine, lemon, teal][i % 3], ink, 3)
      poly([215, 457, 452, 457, 497, 550, 204, 550], cream, ink, 4)
      for (let i = 0; i < 4; i++)
        line([251, 470 + 16 * i, 301 + 99 * abs(sin(beat * 0.25 + i)), 470 + 16 * i], navy, 3)
      if (s === 27)
        for (let i = 0; i < 3; i++) type('Z', 406 + i * 44, 192 - i * 41 + 10 * jitter(i), 36 + i * 8, ice)
    } else {
      proscenium()
      actor('p', cx, 297, 0.82, s === 26 ? 'cheer' : 'strings')
      if (s === 23 || s === 24) {
        for (let j = 0; j < 9; j++) {
          let a = (j - 4) * 0.34 + 0.064 * cos(beat * 0.25),
            x = cx + 385 * sin(a),
            y = 104 + 306 * (1 - cos(a))
          line([x, y, x + 32 * sin(t), -42], lemon, 1.2)
          card(x, y, 0.83, cset[j], j, a * 0.57)
        }
      } else {
        let x = s === 26 ? cx : 281
        card(x, s === 26 ? 479 : 336 + 32 * jitter(0), 1.51, cset[9], 9, -0.08)
        if (s === 26) flakes(86, 0, 19)
        else
          for (let j = 0; j < 9; j++)
            twinkle(261 + 134 * sin(t + (TAU * j) / 9), 331 + 178 * cos(t + (TAU * j) / 9), 1.14, lemon)
      }
    }
  }
  function jitter(i) {
    return sin(t * 3 + i)
  }

  function cake(x, y, k = 1, lit = true) {
    start(x, y, k)
    ell(0, 0, 138, 27, iv, ink, 5)
    rect(-109, -94, 218, 94, 9, '#ff9685', ink, 5)
    box(-108, -50, 216, 15, cream)
    for (let i = 0; i < 9; i++) rect(-109 + 24 * i, -101, 26, 38 + 11 * sin(i * 5), 13, iv)
    ell(0, -97, 109, 23, iv, ink, 4)
    for (let i of [-86, -68, 72, 88]) {
      ell(i, -108, 12, 15, red, ink, 3)
      line([i - 7, -124, i, -120, i + 6, -124], teal, 4)
    }
    if (lit) {
      letters('37', 0, -135, 66, '#ffcf5c', wine, 6, false)
      for (let d of both) {
        let xx = d * 24
        line([xx, -159, xx, -174], ink, 3)
        glow(xx, -179, 55, '#ffce6377')
        ell(xx, -177, 7, 13 + sin(t * 7) * 4, lemon, red, 2, 0.18 * sin(t * 8))
      }
    }
    end()
  }
  function gift(x, y, k = 1) {
    start(x, y, k, 0.08 * sin(beat * 0.5))
    rect(-79, -51, 158, 113, 7, '#dc3443', ink, 5)
    rect(-86, -74, 172, 37, 6, '#ff6556', ink, 4)
    rect(-14, -75, 28, 135, 1, gold, ink, 3)
    for (let d of both) ell(27 * d, -88, 32, 14, null, lemon, 10, -d * 0.44)
    dot(0, -80, 12, lemon, ink, 3)
    end()
  }
  function ticket(x, y, k, label, amt) {
    start(x, y, k, -0.064 + 0.042 * sin(beat * 0.5))
    rect(-162, -86, 324, 172, 11, iv, ink, 6)
    rect(-150, -74, 300, 148, 7, null, wine, 2)
    type(label, 0, -41, 31, wine, 'center', 900)
    type(amt, 0, 11, 49, ink, 'center', 900, 273)
    for (let j = 0; j < 39; j++) box(-107 + j * 5.6, 46, rand(j) * 4 + 0.7, 17, ink)
    for (let d of both) twinkle(d * 125, -40, 0.97, wine)
    end()
  }
  function table() {
    ell(cx, 617, 741, 201, wine, ink, 6)
    ell(cx, 570, 703, 156, '#d4794d', lemon, 6)
    for (let j = 0; j < 6; j++) {
      let a = (j * PI) / 3 + 0.023 * t,
        x = cx + 491 * cos(a),
        y = 551 + 82 * sin(a)
      ell(x, y, 100, 27, cream, ink, 4)
      for (let i = 0; i < 6; i++)
        ell(x - 55 + i * 21, y - 11 + 9 * sin(i), 17, 14, [red, lemon, '#7fba51', iv][(j + i) % 4], ink, 2)
      let X = x - (x > cx ? 112 : -112)
      rect(X - 16, y - 21, 32, 32, 6, iv, ink, 3)
      ell(X, y - 21, 17, 6, tan, ink, 3)
    }
  }
  function family(night, applause = false) {
    city(night)
    festival()
    let kinds = ['uncle', 'aunt', 'f', 't', 'mother', 'father']
    for (let i = 0; i < 6; i++) {
      let x = 110 + 211 * i,
        y = 221 + 17 * abs(i - 2.5)
      actor(kinds[i], x, y, 0.91, applause ? 'cheer' : 'clap', i * 1.7)
    }
    table()
    actor('c', cx, 406, 0.71, 'wave', 1)
    cake(cx, 606, 0.62, false)
  }
  function balls() {
    for (let i = 0; i < 21; i++) {
      let s = (i % 5) * 0.175 + 0.64,
        x = cx + cos(t * 1.28 + i * 2.5) * (296 + rand(i * 3 + 5) * 322),
        y = 300 + sin(t * 1.61 + i * 3.1) * (173 + rand(i + 7) * 186)
      if (abs(x - cx) < 195 && y < 389) continue
      start(x, y, s, t * 1.1 + i)
      dot(0, 0, 43, [red, blue, teal, gold, '#b44997'][i % 5], ink, 4)
      dot(0, 0, 31, iv)
      type(String(((i * 13 + 20) % 38) + 1).padStart(2, '0'), 0, 0, 29, ink, 'center', 900)
      ell(-17, -27, 10, 4, '#fff9', null, 0, -0.5)
      end()
    }
  }
  function kit(x, y, k) {
    start(x, y, k)
    for (let d of both) {
      let dx = 126 * d
      line([dx, 82, dx, -58], ink, 7)
      ell(dx, -64, 62, 10, lemon, ink, 3, d * 0.11 + sin(beat) * 0.045)
      rect(66 * d - 48, -8, 96, 65, 6, red, ink, 5)
      ell(66 * d, -11, 49, 11, cream, ink, 4)
    }
    dot(0, 93, 83, red, ink, 5)
    dot(0, 93, 72, cream, ink, 4)
    paw(0, 89, 2, ink)
    end()
  }
  function concert() {
    city(2)
    festival()
    fire(187, 168, 0.2, 0.85)
    fire(1067, 194, 0.62, 1, '#f783b0')
    for (let i = 0; i < 5; i++) {
      let x = i * 254 + 116,
        w = 177 * sin(t * 2 + i)
      poly(
        [x - 14, 0, x + 14, 0, x + w + 154, 599, x + w - 147, 599],
        ['#ffef8b3e', '#e953a247', '#7dfbf933'][i % 3],
      )
      glow(x, 17, 132, iv + '8c')
    }
    let other = shot === 19
    if (shot === 35) {
      actor('t', cx, 226, 1.5, 'drum')
      kit(cx, 487, 1.52)
    } else if (shot === 20 || shot === 36) actor('c', cx - 60, 209, 1.37, 'rock')
    else {
      actor(other ? 'w' : 't', 977, 265, 0.97, 'drum', 0.3)
      kit(977, 421, 1)
      actor(other ? 'm' : 'f', 235, 240, 1, 'bass', 2.12)
      actor(other ? 'p' : 'c', 566, 218, 1.22, shot === 34 ? 'dance' : 'rock')
    }
    for (let m = 0; m < 26; m++) {
      let x = 56 * m,
        y = 716 + 14 * sin(m + beat * 0.5)
      line([x - 17, y + 36, x - 38, y - 57 + 8 * sin(m + beat)], navy, 25)
      dot(x, y, 33, navy)
    }
    flakes(49, 0, 32)
  }
  function party() {
    let n = shot
    if (n === 0) {
      city(0, 51 * u)
      actor('c', cx, 279, 0.78, 'wave')
      sparkle(40)
    } else if (n === 1 || n === 2 || n === 3) {
      city(0, n === 1 ? 335 * u : 51 * u)
      festival()
      if (n === 1) {
        let x = 357 + 428 * u
        for (let d of both) {
          let xx = x + 147 * d
          dot(xx, 527, 90, null, ink, 11)
          for (let j = 0; j < 9; j++) {
            let a = (TAU * j) / 9 + t * 5
            line([xx, 527, xx + 89 * cos(a), 527 + 89 * sin(a)], ink, 2)
          }
          dot(xx, 527, 7, red)
        }
        line([x - 147, 527, x - 49, 423, x + 102, 423, x + 147, 527, x, 527, x - 147, 527], teal, 16)
        line([x + 147, 527, x + 117, 355, x + 58, 355], ink, 7)
        actor('c', x - 51, 221, 0.75, 'run')
        gift(x + 163, 337, 0.61)
      } else if (n === 2) {
        actor('f', cx, 199, 1.43, 'table')
        cake(cx, 499, 0.88, false)
      } else {
        actor('t', cx, 211, 1.46, 'wave')
        lamp(328, 156)
        lamp(959, 156)
      }
    } else if (n < 8) {
      city(0)
      festival()
      actor(n === 4 ? 'f' : 't', 244, 297, 0.98, 'clap', 1.6)
      actor(n === 4 ? 't' : 'c', 1035, 294, 1, 'wave', 2)
      actor(n === 4 ? 'c' : 'f', cx, 213, 1.32, n === 5 ? 'wish' : n === 7 ? 'cheer' : 'table')
      table()
      if (n === 4) gift(cx, 441, 1.26)
      if (n === 5) cake(cx, 531, 1.14)
      if (n >= 6) ticket(cx, 459, 1.21, '統一發票頭獎', '200,000 元')
      if (n === 7 || n === 4) flakes(69, 0, 111)
    } else if ([8, 9, 25].includes(n)) {
      city(n === 25 ? 2 : 1)
      sparkle(65)
      actor('t', cx, 221, 1.29, 'wish')
      if (n === 8) cake(cx, 536, 0.88, false)
      else {
        actor('c', 309, 306, 0.84, 'wave')
        let x = 142 + 985 * u,
          y = 242 - sin(PI * u) * 153
        if (n === 25) lamp(889, 456 - u * 366, 0.91)
        line([x - 173, y + 44, x, y], lemon, 5)
        star5(x, y, 23, iv)
        glow(x, y, 86, '#ffb94388')
      }
    } else if ([10, 11, 26, 27].includes(n)) {
      box(0, 0, W, H, grad(0, 0, 0, H, '#14204d', '#934986'))
      stars(89)
      for (let i = 0; i < 3; i++) ell(cx, 329, 410 + 19 * i, 202 + i * 18, null, '#ffce655a', 4, t * 0.32 + i)
      actor('t', cx, 251, 1.16, n === 11 || n === 27 ? 'cheer' : 'spread')
      balls()
      if (n === 11 || n === 27) {
        ticket(cx, 461, 1.1, '威力彩', '頭獎')
        flakes(77)
      }
      sparkle(60)
    } else if ([12, 16, 21, 22, 24, 28, 32].includes(n)) {
      family(n === 12 || n === 16 ? 1 : 2, n === 24 || n === 28 || n === 32)
      if (n === 22) {
        rect(566, 414, 148, 89, 14, coal, ink, 5)
        dot(cx, 457, 39, ice, ink, 4)
        dot(cx, 457, 22, ink)
        if (u > 0.56 && u < 0.68) box(0, 0, W, 720, '#ffffff9f')
      }
      if (n === 24 || n === 32) {
        flakes(39)
        sparkle(42)
      }
    } else if ([13, 14, 15, 29, 30, 31].includes(n)) {
      city(n < 20 ? 1 : 2)
      lamp(159, 116, 0.91)
      lamp(1095, 116, 0.91)
      festival()
      let a = n === 13 || n === 29,
        b = n === 14 || n === 30
      actor(a ? 'f' : 't', 539, 226, 1.39, b ? 'write' : a ? 'table' : 'cheer')
      actor('c', 912, 301, 0.85, 'wave', 1)
      table()
      if (a) ticket(531, 451, 1.08, '六人份', '4,800 元')
      else if (b) {
        start(511, 465, 1.13, -0.09)
        rect(-187, -89, 374, 181, 5, cream, ink, 5)
        for (let i = 0; i < 35; i++) {
          let x = (i % 7) * 49 - 147,
            y = floor(i / 7) * 32 - 63
          dot(x, y, 14, i % 6 === 1 && i / 38 < u ? red : null, wine, 1.8)
          type(String(i + 1), x, y, 17, ink)
        }
        let j = min(31, 1 + 6 * floor(u * 6))
        bodyline([(j % 7) * 49 - 147, floor(j / 7) * 32 - 63, (j % 7) * 49 - 61, floor(j / 7) * 32 - 173], 12, gold)
        end()
      } else {
        ticket(cx, 473, 1.22, '頭獎分紅', '2,025 萬元')
        flakes(99, 0, 11)
      }
    } else if ([17, 23, 33, 37].includes(n)) {
      city(2)
      fire(265, 150, 0.1)
      fire(1000, 177, 0.62, 0.97, '#fc86d7')
      if (n === 23 || n === 37) {
        paw(cx, 156, 5.5, lemon)
        glow(cx, 172, 185, '#ffb84e55')
        actor('f', 361, 348, 0.82, 'wave')
        actor('t', 900, 341, 0.84, 'cheer')
      }
      actor('c', cx, 283 + 35 * cos(beat * 0.5), n === 23 || n === 37 ? 0.84 : 1.34, 'dance')
      if (n !== 23) flakes(89, 1, 51)
      sparkle(59)
    } else if (n === 38 || n === 39) {
      city(2)
      festival()
      if (n === 39) {
        start(cx, 294, 0.94, -0.082)
        rect(-441, -227, 882, 501, 6, iv, ink, 6)
        rect(-417, -207, 834, 402, 2, '#ba5474')
        c.clip()
        c.translate(-cx, -271)
      }
      actor('f', cx - 227, 242, 1.26, 'wave')
      actor('t', cx + 227, 247, 1.28, 'wave', 1.4)
      actor('c', cx, 324, 1.29, 'cheer', 0.4)
      if (n === 39) end()
      sparkle(38)
    } else concert()
  }

  function render(seconds, cc = true) {
    timing(seconds)
    start(cx, 350, 1.018 + 0.012 * sin(t * 1.33) + 0.002 * pulse)
    c.translate(-cx, -350)
    if (G) showtime()
    else if (P) theatre()
    else party()
    end()
    if (age < 0.1 && seg > 0 && shots[seg - 1] !== shot) {
      start()
      c.globalAlpha = 0.12 * (1 - age / 0.1)
      box(0, 0, W, H, '#fff5e0')
      end()
    }
    layers(cc)
  }

  // Film camera and animated foreground for the 2 x 2 painted production sheets
  function lens(i, v) {
    let id = shots[i]
    if (G) {
      if (i === 15) id = 36
      if (i === 16) id = 37
      if (i === 26) id = v < 0.611 ? 38 : 39
    }
    let im = art[floor(id / 4)],
      w = im.width / 2,
      h = im.height / 2,
      l = (id % 2) * w,
      r = floor((id % 4) / 2) * h,
      seed = id * 4.81 + i
    let d = i % 2 ? 1 : -1,
      a = 0.6 * v + 0.4 * smo(v),
      q = d === 1 ? 1 - a : a
    let z = 1.014 + 0.112 * q,
      dx = rand(seed) * 1.7 - 0.85,
      dy = -0.5
    if (!P && !G && [9, 16, 24, 32, 37].includes(id)) {
      z = 1.138
      dx = 1.76 * a - 0.88
    }
    if (P && id === 12) {
      z = 1 + 0.38 * a
      dy = 0.33
    }
    if (P && id === 11) {
      z = i === 13 ? 1.28 - 0.25 * a : 1.06 + 0.2 * a
      dx = i === 13 ? -0.44 : 0.48
    }
    if (P && id === 1 && i > 1) z = 1.19 + 0.13 * (1 - q)
    if (P && id === 13) {
      z = i === 16 ? 1.19 - 0.18 * a : 1 + 0.13 * a
      dy = i === 16 ? 0.45 : -0.51
    }
    if (!P && id === 25) {
      z = i === 25 ? 1.36 - 0.24 * a : 1.06 - 0.05 * a
      dx = i === 25 ? -0.35 : 0.48
    }
    if (P && id === 23) {
      z = i === 28 ? 1.42 - 0.31 * a : 1.08 - 0.07 * a
    }
    if (P && id === 21) {
      z = i === 25 ? 1 + 0.14 * a : 1.25 + 0.07 * a
    }
    if (!P && i === 38) {
      z = 1.24 - 0.11 * a
      dx = -0.55
    }
    if (!P && i === 39) {
      z = 1.14 + 0.08 * a
      dx = 0.54
    }
    if (!P && i === 42) {
      z = 1.14 - 0.12 * a
    }
    if (P && id === 31) {
      z = 1.32 - 0.31 * a
      dx = -0.1
    }
    if (!P && id === 39) {
      z = 1.03 + 0.1 * a
      dy = 0
    }
    if (G && id === 35) {
      z = 1.01 + 0.055 * sat((t - 12.9) / 4.24)
      dy = -1
      dx = 0.26
    }
    if (G && id === 33) {
      z = 1.01 + 0.044 * v
      dy = -0.7
      dx = -0.6
    }
    if (G && id >= 36) {
      z = 1.006 + 0.066 * (id === 38 ? v : id === 39 ? 1 - v : q)
      dy = -0.72
      dx = id === 38 ? -0.91 : 0
    }
    z += 0.0025 * pulse
    let border = 6,
      sw = w - 2 * border,
      sh = h - 2 * border,
      ww = sw / z,
      hh = sh / z
    c.drawImage(
      im,
      l + border + (sw - ww) * (0.5 + 0.5 * dx),
      r + border + (sh - hh) * (0.5 + 0.5 * dy),
      ww,
      hh,
      0,
      0,
      W,
      H,
    )
  }
  function notes() {
    for (let j = 0; j < 7; j++) {
      let a = j * 0.88 + t * 1.5,
        xx = (j % 2 ? W - 120 : 120) + sin(a) * 52,
        yy = 655 - mod(t * 109 + 167 * j, 647)
      start(xx, yy, 0.56 + 0.38 * Math.sin(a) ** 2, 0.31 * Math.sin(a))
      c.globalAlpha *= min(sat(yy / 100), sat((650 - yy) / 99)) * 0.85
      let co = j % 3 ? lemon : '#80fff9'
      ell(0, 0, 12, 7, co, null, 0, -0.4)
      line([10, -3, 10, -40, 36, -47, 36, -9], co, 5)
      ell(26, -6, 12, 7, co, null, 0, -0.4)
      end()
    }
  }
  function drawIllustration(seconds, cc = true) {
    timing(seconds)

    let transition = seg === 0 || (G && seg === 4) ? 1 : smo(age / (P ? 0.155 : 0.255))
    if (transition < 1) {
      lens(seg - 1, 1)
      start()
      c.globalAlpha = transition
      lens(seg, u)
      end()
    } else lens(seg, u)
    if (G) {
      sparkle(38)
      if ([13, 17, 31].includes(shot)) flakes(43, 0, 72)
      if (shot === 14) petals()
      layers(cc)
      return
    }
    let ice = P && (shot === 14 || shot === 15)
    sparkle(ice ? 95 : 43, 60, ice)
    if ((!P && [4, 7, 11, 15, 17, 26, 31, 33].includes(shot)) || (P && [26, 28, 30].includes(shot)))
      flakes(43, 0, 6)
    if ((P && shot === 17) || (!P && [7, 15, 31].includes(shot))) {
      for (let i = 0; i < 19; i++) {
        let z = 0.4 + 0.7 * rand(i + 6),
          x = mod(rand(i + 75) * W + t * 89, W),
          y = mod(rand(i) * 900 + t * z * 414, 900) - 96
        if (abs(x - cx) > 0.27 * W || y > 438) coin(x, y, z, i + 5 * t)
      }
    }
    if (!P && [18, 19, 20, 34, 35, 36].includes(shot)) {
      notes()
      glow(102 + 100 * sin(t * 3), 14, 373 + pulse * 98, '#faffa162')
      glow(W - 130, 680, 311 + pulse * 132, '#36dfff49')
    }
    if (!P && [23, 37, 33].includes(shot)) {
      fire(W * 0.19, 151, 0, 0.78)
      fire(W * 0.81, 199, 0.6, 0.61, '#ff9988')
    }
    if (!P && [6, 9, 22, 25, 27].includes(shot))
      glow(W * (0.42 + 0.18 * u), 340, 126 + 59 * sin(t * 4), '#ffc25a41')
    if ((P && [3, 13, 14, 20, 26, 29].includes(shot)) || (!P && [4, 11, 15, 22, 31, 36, 38].includes(shot))) {
      if (age < 0.28) {
        start()
        c.globalAlpha = (1 - age / 0.28) ** 2 * 0.55
        box(0, 0, W, H, '#fff2bc')
        end()
      }
    }
    let vign = c.createRadialGradient(cx, 334, 244, cx, 334, P ? 610 : 769)
    vign.addColorStop(0, '#00001600')
    vign.addColorStop(1, '#06011d55')
    box(0, 0, W, H, vign)
    layers(cc)
  }

  return art ? drawIllustration : render
}
