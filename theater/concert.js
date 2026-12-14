// All time values use the source recording. 1280 x 720 logical stage, 30 fps.
function createConcertScene(canvas, data, paintings = null) {
  const c = canvas.getContext('2d', { alpha: false }),
    { cos, sin, PI, abs, min, max, floor, sqrt, pow } = Math,
    T = PI * 2
  const black = '#191434',
    white = '#fff9ed',
    aqua = '#62f9eb',
    pink = '#ff537a',
    sun = '#ffdc5e',
    violet = '#7860eb',
    deep = '#252052',
    steel = '#4c4c85'
  const sat = (x) => min(1, max(0, x)),
    soft = (x) => ((x = sat(x)), x * x * (3 - 2 * x)),
    mod = (a, b) => ((a % b) + b) % b,
    rnd = (n) => mod(4823.95 * sin(n * 13.331 + 7.8), 1)
  let t, f, s, k, v, age, beat, bump, pulse, sing, row
  const sides = [-1, 1]
  function push(x = 0, y = 0, z = 1, r = 0) {
    c.save()
    c.translate(x, y)
    if (r) c.rotate(r)
    if (z !== 1) c.scale(z, z)
  }
  function pop() {
    c.restore()
  }
  function paint(fill, edge, w) {
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = w
      c.stroke()
    }
  }
  function panel(x, y, w, h, r, fill, edge, b = 3) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    paint(fill, edge, b)
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function oval(x, y, a, b, co, edge, w = 3, r = 0) {
    c.beginPath()
    c.ellipse(x, y, abs(a), abs(b), r, 0, T)
    paint(co, edge, w)
  }
  function dot(x, y, a, col, st, b = 3) {
    oval(x, y, a, a, col, st, b)
  }
  function path(a, co, edge, w = 3) {
    c.beginPath()
    c.moveTo(a[0], a[1])
    for (let j = 2; j < a.length; j++) {
      let b = a[j]
      if (Array.isArray(b)) {
        if (b.length === 4) c.quadraticCurveTo(...b)
        else c.bezierCurveTo(...b)
      } else c.lineTo(b, a[++j])
    }
    if (co) c.closePath()
    paint(co, edge, w)
  }
  function line(a, col, w = 3) {
    path(a, null, col, w)
  }
  function grad(a, b, d, e, ...colors) {
    let g = c.createLinearGradient(a, b, d, e)
    colors.forEach((x, i) => g.addColorStop(i / (colors.length - 1), x))
    return g
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    rect(x - r, y - r, r * 2, r * 2, g)
  }
  function star(x, y, z, col, rot = 0, n = 4, ratio = 0.33, edge = null, w = 2) {
    let pts = []
    for (let i = 0; i < n * 2; i++) {
      let a = rot + (i * PI) / n,
        r = z * (i % 2 ? ratio : 1)
      pts.push(x + sin(a) * r, y - cos(a) * r)
    }
    path(pts, col, edge, w)
  }
  function label(
    text,
    x,
    y,
    sz,
    color = white,
    border = null,
    lw = 5,
    limit = 1250,
    weight = 900,
    align = 'center',
  ) {
    c.font = weight + ' ' + sz + 'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    if (border) {
      c.strokeStyle = border
      c.lineWidth = lw
      c.strokeText(text, x, y + 1, limit)
    }
    c.fillStyle = color
    c.fillText(text, x, y, limit)
  }
  function bow(x, y, z, col, rot = 0) {
    push(x, y, z, rot)
    for (let d of sides) {
      push()
      c.scale(d, 1)
      path([0, 0, 23, -14, [31, 0, 24, 13], 0, 3], col, black, 2.5)
      line([6, 0, 17, 2], black, 1.6)
      pop()
    }
    panel(-6, -6, 12, 13, 4, col, black, 2)
    pop()
  }
  function flower(x, y, z) {
    push(x, y, z, beat * 0.035)
    for (let i = 0; i < 12; i++) {
      push(0, 0, 1, (i * T) / 12)
      oval(0, -12, 4.3, 9, i % 2 ? '#ec6824' : '#ffb424', '#932b22', 1.5)
      pop()
    }
    dot(0, 0, 8, sun, '#87371b', 2)
    dot(-2, -3, 3, white)
    pop()
  }

  // Shot times are in seconds and cue times are in frames. The last shot marks
  // the end of the video, just before the recording's AAC padding.
  const drawScene = data.scene === 'third-year' ? thirdYear() : gemini()
  const end = data.panels ? data.seconds : data.shots.at(-1)[0]
  return function draw(seconds, cc = true) {
    t = min(end - 0.001, max(0, seconds))
    f = floor(t * data.fps + 0.0001)
    if (!data.panels) {
      s = max(0, data.shots.findLastIndex((q) => q[0] <= t))
      const shot = data.shots[s]
      k = shot[1]
      age = t - shot[0]
      v = sat(age / (data.shots[s + 1][0] - shot[0]))
      pulse = (data.envelope[floor(t * 25)] || 0) / 99
    }
    row = data.cues.find(([a, b]) => a <= f && f < b)
    c.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.globalAlpha = 1
    drawScene(cc)
  }
  function thirdYear() {
    const ink = '#20122d',
      gold = '#ffcf72',
      cream = '#fff4dc',
      skin = '#ffe2cb',
      midnight = '#131229'
    const maleIDs = [4, 6, 14, 20, 22],
      femaleIDs = [7, 8, 9, 10, 11, 13, 23, 24, 25, 27, 29]
    let chorus
    function marquee() {
      const h = (t > 91 && t < 111) || t >= 199,
        base = h ? '#403886' : chorus ? '#482581' : '#1b2e78'
      rect(0, 0, 1280, 720, grad(0, 0, 0, 720, '#100b2e', base, '#784a9c'))
      for (let i = -1; i <= 20; i++) {
        let x = i * 66 + sin(i * 5) * 9
        rect(x, 0, 68, 595, grad(x, 0, x + 68, 0, '#080926bb', '#110d4600', '#bb8eff36', '#17103077', '#09062dbb'))
      }
      for (let d of sides) {
        let x = 640 + 406 * d,
          r = 550 * d + 640,
          q = 640 + 210 * d + sin(t * 1.3 + d) * 200
        path([r - 34, 0, r + 34, 0, q + 198, 607, q - 198, 607], grad(r, 0, r, 590, '#ffe7bd52', '#edd2ff08'))
        glow(x, 304, 420, d === 1 ? '#ff507422' : '#439aff28')
      }
      for (let i = 0; i < 72; i++) {
        let x = 50 + 1180 * rnd(i + 3),
          y = 40 + 510 * rnd(i + 99)
        let size = 1 + pow(0.5 + 0.5 * sin(i + 3 * t), 4) * 4
        star(x, y, size, '#ffe1a98c', 0, 4, 0.18)
      }
      rect(0, 583, 1280, 140, grad(0, 583, 0, 720, '#21183a', '#735498', '#151433'))
      for (let i = -12; i <= 12; i++) line([640 + 60 * i, 583, 640 + i * 165, 720], '#ffb5ea2c', 1)
      for (let i = 0; i < 4; i++) line([0, 585 + i * i * 12, 1280, 585 + i * i * 12], '#f7c1ff49', 1)
      for (let [w, col] of [
        [36, '#170d24'],
        [32, '#fdbd67'],
        [29, '#64343e'],
        [20, '#411c29'],
      ]) {
        line([122, 587, 122, 362, [122, -86, 1158, -86, 1158, 362], 1158, 587], col, w)
      }
      function lamp(x, y, i, r) {
        const light = 0.65 + 0.28 * sin(beat * 0.5 - i * 0.4) + 0.12 * bump
        push(x, y)
        c.globalAlpha *= min(1, 0.54 + light * 0.54)
        dot(0, 0, r * 1.45, '#ff95296e')
        dot(0, 0, r, '#ffe8a3')
        dot(0, -0.5, r * 0.69, '#fffdf1')
        if (light > 0.75) {
          glow(0, 0, 36, '#ffae3377')
          star(0, 0, r * 2.2, '#fff8deaa', 0, 4, 0.085)
        }
        pop()
      }
      for (let i = 0; i <= 38; i++) {
        let n = i / 38
        lamp(122 + 1036 * n * n * (3 - 2 * n), 362 - 1344 * n * (1 - n), i, 9)
      }
      for (let d of sides) for (let i = 1; i <= 5; i++) lamp(640 + 518 * d, 362 + i * 42, 6 - i, 9)
      for (let i = 0; i < 32; i++) {
        const x = i * 42 - 8
        lamp(x, 581, i, 5.6)
        oval(x, 612, 4 + sin(i), 21 + 12 * sin(t + i), '#ffc07147')
      }
      for (let d of sides) {
        push(640 + 640 * d, 0)
        c.scale(-d, 1)
        for (let i = 0; i < 4; i++) {
          const x = 98 - 19 * i + 5 * sin(2 * t + i)
          path(
            [0, 0, x, 0, [x + 5, 185, 26, 226, 34, 351], [82, 458, 95, 591, 83, 658], 0, 671],
            grad(0, 0, x, 0, '#1c0927', h ? '#913156' : '#503272', '#1d0c30'),
            i ? '#16092755' : '#d58662',
            2,
          )
        }
        line([0, 343, 35, 350], gold, 11)
        line([33, 350, [28, 377, 44, 408]], gold, 3)
        oval(44, 417, 7, 15, gold)
        pop()
      }
    }
    function spotlight(x, d) {
      oval(x, 614, 178, 28, d ? '#ffe3b255' : '#cbd8ff33')
      oval(x, 616, 125, 18, '#12081b88')
      if (d)
        path([x - 212, 0, x - 134, 0, x + 175, 615, x - 175, 615], grad(x, 0, x, 620, '#ffeccf08', '#ffe7db2a'))
    }
    // Cast in audience coordinates: Feng stands left, Zhixuan stands right.
    const hairInk = '#651c2b',
      faceEdge = '#854535'
    function zhixuanHair(turn, bowDown) {
      const red = grad(-14, -58, 8, 52, '#fc7859', '#d84637', '#952436')
      oval(0, -1, 59, 65, red, hairInk, 2.8)
      for (const d of sides) {
        push()
        c.scale(d, 1)
        // The pigtails trail the head, with a second, lighter curl at the tip.
        const flick = 7 * sin(beat * 0.5 - 0.78 + d * 0.4) + 4 * sin(beat - 1) + bowDown * 9
        push(55, -34, 1, 0.06 * sin(beat * 0.5 + d) - 0.08 * turn * d)
        path(
          [
            -7,
            2,
            [31, -21, 35, 22, 40, 45],
            [52, 80, 30 + flick, 83, 28 + flick, 104],
            [26 + flick, 94, 19 + flick, 89, 24, 73],
            [17, 79, 5 + flick, 90, 12 + flick, 99],
            [-6 + flick, 89, 18, 53, 7, 34],
            [-4, 14, -5, 7, -7, 2],
          ],
          red,
          hairInk,
          2.1,
        )
        line([9, 1, [28, 13, 43, 55, 30 + flick, 72]], '#ff8b68', 2)
        line([15, 31, [30, 55, 14 + flick, 67, 14 + flick, 81]], '#8e2232', 1.6)
        path([22, 14, [54, 41, 36, 75, 48 + flick, 81], [33 + flick, 78, 49, 58, 19, 12]], '#f36749', hairInk, 1)
        pop()
        push(40, -45, 1, 0.045 * sin(beat + d) + 0.08 * bowDown)
        path([-21, -4, [-11, -20, 7, -29, 19, -38], [28, -24, 23, -4, 16, 13]], red, hairInk, 2.6)
        path([-10, -6, [3, -23, 8, -23, 15, -28], 17, -8, 13, -5, 15, 0, 9, -1, 6, 5], '#ffb599', hairInk, 1.2)
        path([-5, -8, 3, -16, 2, -12, 14, -20, 12, -11, 16, -12, 11, 0, -1, 1], cream)
        line([19, -34, 21, -18], '#ffae6c', 2)
        pop()
        pop()
      }
    }
    function zhixuanFringe() {
      const red = grad(-18, -60, 22, 12, '#fb8763', '#e94f3c', '#b72631')
      path(
        [
          -54,
          15,
          [-67, -35, -41, -63, -8, -64],
          [34, -72, 64, -40, 54, 15],
          [43, 0, 29, -14, 27, -35],
          [24, -20, 32, -11, 27, -6],
          [10, -17, 6, -25, 2, -40],
          [-2, -22, 10, -8, 4, 3],
          [-15, -9, -21, -22, -19, -38],
          [-25, -18, -40, -4, -45, 1],
          -48,
          16,
        ],
        red,
        hairInk,
        1.9,
      )
      for (let d of sides) {
        push()
        c.scale(d, 1)
        path([44, -26, [39, 9, 53, 21, 36, 51], [56, 44, 61, 16, 56, -10]], red, hairInk, 1.7)
        line([50, -4, [48, 13, 56, 18, 43, 42]], '#fb7552', 2)
        line([1, -60, [17, -64, 38, -54, 49, -28]], '#ffab74', 2)
        path([13, -42, 21, -45, 22, -40, 30, -44, 36, -34, 24, -36, 20, -32], '#ffac81a8')
        push(55, -32, 0.64, d * 0.04 - 0.34)
        path([-6, 5, -18, 32, -6, 25, 2, 31, 6, 7, 22, 21, 21, 12, 29, 13, 9, -1], midnight, ink, 2)
        bow(0, 0, 1, '#312535', 0)
        line([-21, -9, -8, -4], '#77707d', 2)
        pop()
        pop()
      }
      line([-9, -55, [-15, -32, -8, -15, -2, -10]], '#ff9772', 1.7)
    }
    function fengHair() {
      const locks = grad(-11, -72, 4, 8, '#4c3b40', '#24212a', '#171425')
      path(
        [
          -48,
          18,
          -56,
          -4,
          -59,
          -22,
          -66,
          -17,
          [-65, -37, -54, -51, -42, -52],
          [-50, -54, -55, -51, -59, -46],
          [-52, -62, -33, -64, -26, -61],
          [-18, -82, 11, -78, 31, -65],
          [49, -56, 57, -40, 58, -25],
          64,
          -30,
          53,
          14,
          47,
          19,
          43,
          -12,
          [38, -28, 24, -41, 8, -44],
          [-9, -49, -22, -40, -34, -25],
          [-27, -39, -9, -46, 8, -43],
          [-14, -34, -27, -30, -34, -13],
          -39,
          -21,
          [-48, -17, -43, 9, -48, 18],
        ],
        locks,
        ink,
        2.3,
      )
      path(
        [
          -47,
          -28,
          [-35, -49, -7, -59, 18, -53],
          [36, -49, 49, -36, 50, -22],
          [28, -45, 3, -46, -7, -43],
          [-23, -40, -35, -32, -39, -18],
          -40,
          -26,
        ],
        locks,
      )
      line([-27, -54, [-13, -72, 21, -72, 44, -46]], '#7d64624f', 4.8)
      line([-6, -57, [14, -64, 33, -52, 45, -36]], '#8f73736e', 2)
      line([-51, -38, [-47, -52, -32, -55, -28, -53]], '#78605e', 2)
      line([-24, -56, [-17, -80, 7, -76, 24, -69]], '#ffc281aa', 2)
      line([-42, -12, [-36, -37, -14, -40, 7, -41]], ink, 1.7)
    }
    function vocalistHead(g, talk, turn, lean, bowDown) {
      const rx = turn * (g ? -1 : 1)
      push(rx * 7, 0, 1, lean)
      if (g) zhixuanHair(turn, bowDown)
      else oval(0, -7, 57, 60, '#201d29', ink, 3)
      const edge = g ? hairInk : faceEdge
      for (let d of sides) {
        oval(51 * d, 9, 9, 14, g ? '#ffc5af' : '#da916d', edge, 1.9)
        line([55 * d, 5, [50 * d, 2, 51 * d, 14]], '#bc6b55', 1.9)
      }
      const chin = rx * 7
      const face = grad(
        0,
        -36,
        0,
        58,
        ...(g ? ['#f6a68c', '#ffe3cc', '#fff0df'] : ['#d77b56', '#f5bb8d', '#ffd2a6']),
      )
      path(
        [
          -51,
          -19,
          [-51, 21, -46, 43, chin - 8, 54],
          [chin, 58, chin + 7, 55, chin + 12, 52],
          [43, 38, 52, 23, 51, -23],
          [37, -69, -44, -67, -51, -19],
        ],
        face,
        edge,
        2.5,
      )
      push(rx * 8, 1 + bowDown * 9)
      const stern = g && [7, 8, 10, 13, 23, 25, 26, 29].includes(k)
      const blink =
        sin(2.33 * t + (g ? 0.8 : 3.3)) > 0.986 || bowDown > 0.64 || (g && (k === 11 || k === 27) && v > 0.22)
      for (let d of sides) {
        push(22 * d, g ? 9 : 5)
        c.scale(d, 1)
        oval(5, g ? 17 : 15, 11, 3.8, g ? '#ff736259' : '#d5695021')
        if (blink) line([-11, -1, [1, 9, 13, -2]], g ? '#641d20' : ink, 2.8)
        else {
          let eh = g ? 11 : 7
          oval(0, 0, 13.4, eh, white)
          push((rx * 2.6 + 0.58 * sin(t * 2)) * d, 0)
          oval(
            0,
            0,
            g ? 8.4 : 6.4,
            eh,
            grad(0, -eh, 0, eh, ...(g ? ['#61212b', '#ce501f', '#ffcb42'] : ['#1e1821', '#59372c', '#9d683a'])),
            g ? '#702128' : '#301d20',
            1.2,
          )
          oval(0, -1, g ? 4 : 3.6, eh * 0.61, '#321420')
          dot(2.8 * d, -eh * 0.45, g ? 3.25 : 2.1, white)
          dot(-3 * d, eh * 0.48, 1.45, g ? '#fff1b9' : '#ffdebb')
          pop()
          if (g) path([-13, -1, [0, -18, 13, -9], 20, -12, 15, -6, 18, -6, 13, 1, [5, -13, -13, -1]], '#491b21')
          else line([-12, -0.5, [-2, -10, 12, -2]], '#411f23', 2.6)
        }
        let worry = !g && [6, 20, 21, 22, 28].includes(k)
        line(
          [-11, stern ? -14 : worry ? -22 : -17, [0, -21, 11, stern ? -22 : -17]],
          g ? '#8a2726' : '#34222a',
          g ? 2.4 : 3.6,
        )
        if (!g) {
          panel(-17, -10, 35, 23, 6, '#b0eeff13', '#211d2b', 3)
          line([-18, -9, 19, -9, 29, -6], '#211d2b', 2.6)
          line([-12, -5, -6, -5], '#ffffffae', 1.7)
          dot(14, -6, 1.1, '#f8d69d')
        }
        pop()
      }
      if (g) line([-1, 22, 1, 23], '#d57d62', 1.7)
      else {
        line([-5, 3, [0, 0, 5, 3]], '#211d2b', 2.7)
        line([rx * 2, 10, rx * 4 - 2, 19, rx * 4 + 2, 20], '#b56b4a', 1.5)
        path(
          [
            -14,
            30,
            [-9, 24, -5, 24, 0, 26],
            [5, 24, 10, 24, 14, 30],
            [6, 28, 3, 28, 0, 29],
            [-2, 27, -8, 28, -14, 30],
          ],
          '#433033',
        )
        path(
          [-11, 47, [-8, 49, -7, 50, -5, 48], -4, 50, 0, 48, 4, 50, 8, 48, 12, 46, [9, 55, -8, 57, -11, 47]],
          '#4c3432',
        )
      }
      const my = g ? 35 : 36
      if (talk > 0.07) {
        let h = 1 + talk * sing * (g ? 7 : 6)
        oval(0, my, 6.5 + sing * 2, h, '#732531', '#903429', 1.3)
        if (h > 3.2) {
          oval(0, my + h * 0.52, 4.6, h * 0.34, '#fc907e')
          oval(0, my - h * 0.6, 4, h * 0.18, white)
        }
      } else line([-7, my, [0, stern ? my - 4 : my + 6, 7, my - 0.5]], '#963c35', 1.9)
      pop()
      if (g) zhixuanFringe()
      else fengHair()
      pop()
    }

    function clothes(g, step, swish) {
      if (g) {
        for (const d of sides) {
          push(d * 30, 208)
          c.scale(d, 1)
          const swing = d * step * 0.57
          path(
            [
              -19,
              -9,
              21,
              -9,
              [18, 63, swing + 15, 91, swing + 13, 122],
              swing - 14,
              122,
              [swing - 13, 69, -19, 53, -19, -9],
            ],
            skin,
            faceEdge,
            2.3,
          )
          push(swing, 0)
          path(
            [-14, 110, [0, 116, 14, 110], [18, 152, 10, 167, 9, 197], -10, 198, [-12, 173, -20, 133, -14, 110]],
            grad(-15, 0, 16, 0, '#241d2a', '#413044', '#191828'),
            ink,
            2,
          )
          path(
            [
              -12,
              190,
              [3, 186, 13, 191],
              17,
              202,
              [28, 205, 29, 215, 26, 223],
              -16,
              223,
              [-19, 206, -15, 198, -12, 190],
            ],
            grad(0, 190, 0, 222, '#32202a', '#764439', '#321c20'),
            ink,
            2.2,
          )
          line([-11, 202, [0, 198, 17, 202]], ink, 5)
          line([-4, 211, [5, 208, 17, 211]], '#dfa689', 1.7)
          line([-15, 222, 24, 222], '#22182a', 4)
          pop()
          pop()
        }
        push(swish * 0.8, 0, 1, -0.0045 * step)
        const blackDress = grad(-90, 165, 92, 178, '#191725', '#3d2d38', '#221f2a', '#41313d', '#1b1925')
        path(
          [-45, 151, [-59, 179, -74, 200, -101, 236], [-62, 256, 56, 257, 101, 236], [85, 211, 61, 171, 45, 151]],
          blackDress,
          ink,
          2.8,
        )
        for (let n = -3; n <= 3; n++) {
          const h = n * 11.8
          path([h, 159, h * 2 - 6, 248 - n * n * 0.86, h * 2 + 6, 248 - n * n * 0.86], '#100d1c77')
          line([h, 163, h * 2, 246 - n * n * 0.86], '#150c1d', 1.25)
        }
        line([-93, 227, [-53, 245, 54, 245, 93, 227]], '#fa4240', 3.5)
        line([-95, 233, [-58, 250, 59, 250, 95, 233]], '#cb2730', 2.4)
        pop()
        path(
          [-19, 36, -20, 61, -58, 69, -45, 117, -44, 159, 44, 159, 45, 117, 58, 69, 20, 61, 19, 36],
          skin,
          faceEdge,
          2,
        )
        path([-25, 59, -64, 71, -50, 115, -44, 154, 44, 154, 50, 115, 64, 71, 25, 59, 0, 80], blackDress, ink, 2.8)
        path([-23, 57, -30, 68, 0, 115, 30, 68, 23, 57, 0, 70], white, '#614442', 1.5)
        for (let i = 0; i < 2; i++) dot(0, 119 + i * 16, 3.9, gold, ink, 1.3)
        for (let d of sides) {
          push()
          c.scale(d, 1)
          line([28, 85, [43, 102, 22, 130, 25, 145]], '#1d1320', 1.5)
          path([2, 76, 18, 104, 25, 98, 13, 75], '#dc2136', '#791926', 1.7)
          pop()
        }
        bow(0, 77, 0.96, '#e02c38', 0.035 * sin(beat))
        panel(-47, 146, 94, 14, 3, '#160f1a', '#100e18', 1.4)
        panel(-11, 144, 22, 18, 2, '#34222a', '#f6b54f', 3.2)
        line([0, 153, 10, 153], gold, 1.7)
      } else {
        for (const d of sides) {
          push()
          c.scale(d, 1)
          const z = d * step
          path(
            [0, 172, 58, 178, 55 + z * 0.52, 300, 63 + z, 407, 17 + z, 409, 12 + 0.45 * z, 307, 0, 219],
            grad(1, 183, 63, 194, '#263657', '#5278a1', '#6083a6', '#324d73'),
            ink,
            2.7,
          )
          line([48, 208, 47 + z * 0.5, 292, 53 + z, 399], '#bbccd787', 1.5)
          line([51 + z * 0.5, 299, 29 + z * 0.5, 307, 43 + z * 0.5, 314], '#30486b', 2.7)
          line([17 + z, 396, 54 + z, 391], '#354d6e', 3)
          path(
            [18 + z, 406, 56 + z, 404, 61 + z, 413, [81 + z, 416, 87 + z, 426, 80 + z, 434], 14 + z, 434],
            grad(0, 405, 0, 434, '#e4d5d6', '#fffefd', '#b3a5b3'),
            ink,
            2.7,
          )
          line([17 + z, 427, 82 + z, 427], '#fffff8', 4)
          for (let i = 0; i < 3; i++)
            line([43 + z + i * 5, 410 + i * 2, 51 + z + i * 5, 410 + i * 2], '#9a8b90', 1.6)
          pop()
        }
        path(
          [-21, 39, -24, 64, -66, 79, -54, 190, 54, 190, 66, 79, 24, 64, 21, 39],
          grad(0, 36, 0, 74, '#b76545', '#efb487'),
          faceEdge,
          2,
        )
        path(
          [-29, 61, [-12, 82, 12, 82, 29, 61], 60, 79, 51, 193, [-5, 198, -6, 198, -51, 193], -60, 79],
          grad(0, 77, 0, 193, '#34313d', '#12141e'),
          ink,
          2.4,
        )
        line([-23, 72, [0, 89, 23, 72]], '#51424b', 2.2)
        for (const d of sides) {
          push()
          c.scale(d, 1)
          path(
            [28, 56, 75, 71, [82, 93, 65, 122, 66, 149], 72, 190, 55, 199, 31, 197, 24, 118],
            grad(23, 63, 78, 78, '#d0a070', '#ffe0b8', '#c59267'),
            ink,
            2.4,
          )
          path([21, 54, 37, 52, 57, 76, 51, 89, 35, 80, 25, 86], '#202b49', ink, 2)
          path([21, 54, 37, 51, 55, 71, 34, 64, 25, 74], '#616c82', ink, 1.6)
          dot(45, 78, 2.5, gold, '#5b3824', 1.4)
          line([26, 85, 35, 195], '#855c43', 1.6)
          line([34, 183, 67, 180], '#ad8052', 2.4)
          line([58, 142, 45, 164], '#bc875a', 3.2)
          pop()
        }
        path([36, 106, 61, 103, 60, 129, 47, 134, 37, 130], null, '#ad7d52', 1.5)
        line([36, 110, 61, 107], '#ba8b65', 1.3)
      }
    }
    function finger(x, y, dir, g, point) {
      const shade = g ? '#ae6755' : faceEdge,
        fill = g ? skin : '#f6bd8e'
      push(x, y, 1, dir)
      for (let i = 0; i < 4; i++) {
        let length = point ? (i === 0 ? 28 : 10) : [21, 25, 21, 16][i]
        push(4, -8 + 5 * i, 1, (i - 1.2) * 0.12)
        panel(0, -3.1, length, 6.3, 3, fill, shade, 0.95)
        pop()
      }
      oval(0, 0, 12, 11, fill)
      line([-8, 8, [4, 16, 12, 8]], shade, 1.1)
      oval(-1, -10, 10, 3.8, fill, shade, 1.1, -0.93)
      pop()
    }
    function arm(g, hold, motion, lift, side, bowing) {
      const hand = g ? skin : '#f6bd8e',
        sleeve = g ? skin : '#bd8b63',
        shadow = g ? '#a3644c' : '#62402e'
      let sx = g ? 55 : 66,
        sy = 85,
        ex = g ? 83 : 101,
        ey = 152
      let hx, hy, angle
      const point = g && [9, 12, 13, 25, 26, 29].includes(k)
      if (hold) {
        hx = (g ? 47 : 53) - lift * 8 + motion * 4
        hy = 159 - 74 * lift + 5 * motion + 6 * bowing
        angle = -0.2 + 0.61 * lift
      } else {
        const open = (row ? lift : 0.6) * (0.68 + 0.27 * motion)
        hx = 77 + 100 * open
        hy = 206 - 130 * open
        ex = 82 + 50 * open
        ey = 150 - 10 * open
        angle = 1.57 - 2.09 * open
        if (point) {
          ex = 107
          ey = 132
          hx = 154 + motion * 7
          hy = 72 + motion * 14
          angle = k === 29 ? -1.43 : -0.34
        } else if ((g && k === 24) || (!g && (k === 22 || k === 30))) {
          ex = 119
          ey = 93
          hx = 70
          hy = 22 + motion * 8
          angle = -1.78
        } else if (k === 6 || k === 11 || k === 23) {
          ex = 93
          ey = 151
          hx = 21 + motion * 4
          hy = 106
          angle = -2.77
        } else if (g && (k === 7 || k === 21)) {
          ex = 89
          ey = 135
          hx = 39
          hy = 144
          angle = 2.97
        } else if (k === 19 || k === 17 || k === 15) {
          ex = 115
          ey = 91
          hx = 172
          hy = 69 + motion * 15
          angle = -0.43
        }
        if (bowing > 0.5) {
          hx = 47
          hy = 188
          angle = 2.12
        }
      }
      push()
      c.scale(side, 1)
      const w = g ? 20 : 34
      for (const [x1, y1, x2, y2] of [
        [sx, sy, ex, ey],
        [ex, ey, hx, hy],
      ]) {
        line([x1, y1, x2, y2], shadow, w + 3)
        line([x1, y1, x2, y2], sleeve, w)
        line([x1 + 4, y1, x2 + 4, y2], g ? '#ffeddb' : '#d9af85', g ? 4 : 10)
      }
      if (g) {
        push(sx, sy, 1, -Math.atan2(ex - sx, ey - sy))
        path(
          [-13, -15, [-1, -25, 15, -21, 19, -10], [26, 3, 18, 12, 14, 21], -14, 21, [-18, 11, -23, -6, -13, -15]],
          grad(-16, -8, 15, 18, '#473544', '#17141f'),
          ink,
          1.8,
        )
        panel(-15, 17, 30, 8, 2, '#231b28', ink, 1.5)
        pop()
      }
      const a = Math.atan2(hy - ey, hx - ex)
      push(hx, hy, 1, a)
      if (g) {
        if (!hold) for (let j = -11; j <= 11; j += 5.5) dot(-10, j, 3.1, '#ef9e39', '#94431b', 1)
      } else {
        panel(-22, -18, 16, 36, 3, '#d2a882', '#714830', 1.4)
        if (hold) {
          panel(-13, -16, 10, 32, 3, '#28202a', ink, 1)
          panel(-17, -8, 15, 16, 4, '#364158', ink, 2)
          line([-13, -5, -7, -5], '#8597ad', 2)
        }
      }
      pop()
      if (hold) {
        push(hx, hy, 1, -angle)
        line([0, 40, [1, 115, -65, 232, 20, 435]], '#140d21', 2.6)
        panel(-7, -26, 14, 67, 5, grad(-6, 1, 7, 1, '#38304c', '#ccc5cb', '#463958'), ink, 2)
        panel(-15, -46, 30, 35, 14, grad(-13, -40, 16, -20, '#392a48', '#d6d5dc', '#78627e', '#261d39'), ink, 2)
        for (let j = 0; j < 4; j++) line([-12, -38 + 6 * j, 12, -38 + 6 * j], ink, 2)
        line([-12, -26, 12, -26], white, 2)
        panel(-12, -10, 29, 26, 10, hand, g ? '#a36956' : '#ac5841', 1.6)
        for (let i = -4; i <= 10; i += 6) line([-9, i, 5, i], '#bc836a', 1.1)
        pop()
      } else finger(hx, hy, angle, g, point && k !== 29)
      pop()
    }

    function actor(g, x, scale) {
      let dir = g ? -1 : 1,
        wave = sin(beat * 0.5 + 0.8 * g),
        breath = cos(beat * 0.25 + g)
      const now = row && row[4] === (g ? 'F' : 'M'),
        coming = data.cues.find(
          (a) => a[4] === (g ? 'F' : 'M') && a[1] > f - 0.35 * data.fps && a[0] < f + 0.4 * data.fps,
        )
      let lift = coming
        ? soft((t - coming[0] / data.fps + 0.4) / 0.4) * soft((coming[1] / data.fps - t + 0.35) / 0.35)
        : 0
      const bowDown = k === 31 ? soft(v * 4) * soft((1 - v) * 6) : k === 28 && !g ? soft(v * 5) : 0
      const sway = (g ? -1 : 1) * (wave * 5 + breath * 5),
        step = chorus || !row ? 10 * wave : 3 * wave
      const turn = k === 15 || (k === 21 && g) ? -0.95 : k === 31 ? 0 : sin(beat * 0.125) * 0.28 + 0.6
      push(x, 615, scale)
      push(sway, -435 + 3 * wave + 2 * bump + bowDown * 24, 1, 0.023 * wave + dir * turn * 0.025)
      clothes(g, step, wave * 4)
      const micSide = g && [9, 12, 13, 25, 26, 29].includes(k) ? 1 : dir
      arm(g, false, wave, lift, -micSide, bowDown)
      push(bowDown * dir * 19, 46 * bowDown + 2 * breath)
      vocalistHead(g, now ? lift : 0, turn, 0.066 * wave + dir * 0.085 * turn + dir * bowDown * 0.22, bowDown)
      pop()
      arm(g, true, wave, lift, micSide, bowDown)
      if (k === 22 && !g) {
        for (let i = 0; i < 3; i++) star(86 + i * 12, -17 - i * 14 + wave * 4, 5 + i, '#a5f1ff')
      }
      pop()
      pop()
    }
    function program() {
      let mono = maleIDs.includes(k) ? -1 : femaleIDs.includes(k) ? 1 : 0
      const wide = [0, 3, 15, 16, 17, 18, 19, 31].includes(k)
      const distance = mono ? 485 : k === 15 ? 137 : wide ? 184 : 171
      const left = 640 - distance,
        right = 640 + distance
      let zoom = mono
        ? [8, 10, 22, 23, 24, 29].includes(k)
          ? 2.84
          : 2.14
        : wide
          ? k === 0 || k === 31
            ? 0.935
            : 1.05
          : 1.61
      let target = mono ? 640 + distance * mono : 640
      let y = wide ? 360 : mono ? (mono < 0 ? 96 : 109) + 278 / zoom : 255
      let aside = mono ? mono * 152 : 0
      if (k === 16) {
        zoom = 2.13
        y = 533
      }
      if (k === 1) {
        zoom = 2.02
        y = 314
      }
      if (k === 18) {
        zoom = 1.24
        y = 337
      }
      zoom *= 1 + 0.05 * (s % 2 ? v : 1 - v)
      marquee()
      push(640 + aside + sin(t * 0.82) * 14, 360, zoom)
      c.translate(-target, -y)
      // The auditorium remains wide during solo shots.

      spotlight(left, row && row[4] === 'M')
      spotlight(right, row && row[4] === 'F')
      if (mono !== 1) actor(false, left, 1.04)
      if (mono !== -1) actor(true, right, 0.987)
      pop()
      if (k === 18 || k === 17 || k === 19) {
        for (let i = 0; i < 21; i++) {
          let x = 66 * i - 11,
            y = 694 - 16 * cos(i + beat * 0.5)
          oval(x, y + 32, 56, 42, '#090623')
          dot(x, y - 4, 25 + rnd(i) * 14, '#0e0a25')
          push(x + 29, y, 1, 0.32 * cos(i + beat * 0.5) + 0.25)
          panel(-4, -76, 8, 51, 4, i % 2 ? gold : '#eb918d')
          glow(0, -50, 28, '#fff8af6f')
          pop()
        }
      }
    }

    function illustrated() {
      const im = paintings[floor(k / 4)],
        wid = im.width * 0.5,
        ht = im.height * 0.5
      const z = 1.028 + (s % 2 ? soft(v) : 1 - soft(v)) * ([10, 20, 25, 27, 29, 31].includes(k) ? 0.044 : 0.084)
      const x = wid * (k % 2),
        y = ht * (floor(k / 2) % 2),
        w = wid / z,
        h = ht / z
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'high'
      c.drawImage(
        im,
        x + 6 + (wid - w - 12) * (0.5 + 0.37 * sin(2 * v + s * 2)),
        y + 5 + (ht - h - 10) * (0.33 + 0.19 * cos(s + 1.6 * v)),
        w,
        h,
        0,
        0,
        1280,
        720,
      )
    }
    function atmospheric() {
      push()
      c.globalCompositeOperation = 'screen'
      glow(1280 * (0.5 + 0.44 * sin(0.95 * t)), 18, 394, chorus ? '#ffbe6c38' : '#6658ff33')
      for (let i = 0; i < 44; i++) {
        let x = mod(rnd(i + 44) * 1400 + sin(i + t * 0.6) * 35, 1380) - 50,
          y = mod(rnd(i) * 911 - t * (11 + 17 * rnd(i + 9)), 825) - 50
        if (y > 100 && x > 244 && x < 1030 && y < 457) continue
        const q = pow(0.5 + 0.5 * cos(t * 3.25 + i * 141), 6)
        if (i % 3) dot(x, y, 1.7 + q * 3.5, '#ffe5b686')
        else {
          star(x, y, 1.5 + q * 13, '#ffefbfde', 0, 4, 0.15)
          if (q > 0.6) glow(x, y, 26, '#ffd57688')
        }
      }
      if (t > 198 || k === 17 || k === 19) {
        for (let i = 0; i < 47; i++) {
          let x = rnd(i) * 1360 - 40 + 50 * sin(1.46 * t + i),
            y = mod(rnd(i + 100) * 850 + t * (55 + rnd(i + 11) * 69), 840) - 60
          oval(x, y, 7 + 3 * sin(i), 3 * sin(t * 3 + i), '#ffce72cd', null, 0, i + t * 2)
        }
      }
      pop()
      if (age < 0.16 && s > 0) {
        push()
        c.globalAlpha = 0.13 * (1 - age / 0.16)
        rect(0, 0, 1280, 720, '#ffdfb8')
        pop()
      }
      if (t < 1.2 || t > 213.09) {
        push()
        c.globalAlpha = 1 - soft(t / 1.2) * soft((215.85 - t) / 2.76)
        rect(0, 0, 1280, 720, '#0c081d')
        pop()
      }
    }
    function titleCard(end) {
      let appear = end
        ? soft((t - 208.8) / 0.7) * soft((214.6 - t) / 1.1)
        : soft((t - 1.2) / 0.92) * soft((10.97 - t) / 1.17)
      if (!appear) return
      push(0, 14 * (1 - appear))
      c.globalAlpha *= appear
      rect(0, 353, 1280, 376, grad(0, 353, 0, 718, '#14092200', '#1c0c34cc', '#130727eb'))
      let txt = end ? 'かなえ先生  ×  犬山たまき' : '３年目の浮気'
      for (let d of sides) {
        line([640 + d * 285, 527, 640 + d * 440, 527], gold, 1.4)
        star(640 + d * 450, 527, 8, gold)
      }
      label(data.title, 640, 535, 71, '#2c1024', '#2c1024', 6)
      label(data.title, 640, 531, 71, grad(0, 484, 0, 566, '#fff8de', '#ffefb2', '#efa355'), '#5a251e', 2.2)
      c.font = '700 ' + (end ? 34 : 39) + 'px "Hiragino Sans","Noto Sans CJK JP",sans-serif'
      c.lineWidth = 4
      c.strokeStyle = ink
      c.fillStyle = cream
      c.strokeText(txt, 640, 623)
      c.fillText(txt, 640, 623)
      pop()
    }
    function captions() {
      if (!row) return
      const [a, b, ja, zh, who] = row,
        shade = who === 'F' ? '#8aefff' : '#ffce70'
      rect(0, 435, 1280, 286, grad(0, 435, 0, 720, '#0b061a00', '#0b071caa', '#0a061deb'))
      c.font = '900 49px "Hiragino Sans","PingFang TC","Noto Sans CJK JP",sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      let width = min(1140, c.measureText(ja).width)
      c.strokeStyle = '#10081e'
      c.lineWidth = 8
      c.strokeText(ja, 640, 578, 1140)
      c.fillStyle = '#fffaf1'
      c.fillText(ja, 640, 576, 1140)
      push()
      c.beginPath()
      c.rect(640 - width / 2 - 4, 520, (width + 9) * sat(0.046 + (0.985 * (t * data.fps - a)) / (b - a)), 104)
      c.clip()
      c.fillStyle = shade
      c.fillText(ja, 640, 576, 1140)
      pop()
      star(640 - width / 2 - 30, 574, 10 + 3 * bump, shade)
      star(640 + width / 2 + 30, 574, 10 + 3 * bump, shade)
      label(zh, 640, 651, 41, '#fff3df', '#170d1d', 6, 1150, 700)
    }

    return function drawDuet(cc) {
      beat = ((t - 23.04) * T * 101) / 60
      bump = pow(0.5 + 0.5 * cos(beat), 4)
      sing = sat(0.4 + 0.25 * sin(31 * t) + 0.18 * sin(17 * t) + 0.37 * pulse)
      chorus = (t > 72.9 && t < 92) || (t >= 161.1 && t < 199.2)
      if (paintings) illustrated()
      else program()
      atmospheric()
      titleCard(t > 106)
      if (cc) captions()
    }
  }
  function gemini() {
    function mic(x, y, r = 0, z = 1) {
      push(x, y, z, r)
      panel(-5, -5, 10, 48, 5, steel, black, 3)
      panel(-12, -25, 24, 31, 11, sun, black, 3)
      for (let i = -18; i < 0; i += 6) line([-9, i, 9, i], black, 2)
      line([-5, 11, 5, 11], pink, 5)
      pop()
    }
    // 0 penguin, 1 jacket, 2 whale, 3 sailor, 4 orange, 5 white cat,
    // 6 dragon, 7 red fox, 8 calico, 9 gray tee. All paths are drawn from scratch.
    const hair = [
      '#302632',
      '#201f2a',
      '#3954be',
      '#463243',
      '#de5221',
      '#fff9ef',
      '#c8b8f6',
      '#b43235',
      '#fff3df',
      '#252027',
    ]
    const sheen = [
      '#655462',
      '#57516a',
      '#7dc5ff',
      '#846069',
      '#ffb842',
      '#ffffff',
      '#ffffff',
      '#ff8052',
      '#ffa94a',
      '#4b4c64',
    ]
    const shirt = [
      '#323141',
      '#d8aa7d',
      '#203874',
      '#bad9fc',
      '#292033',
      '#f8eee3',
      '#f8eafa',
      '#30242f',
      '#292738',
      '#958e98',
    ]
    const eye = [
      '#49354b',
      '#684531',
      '#2883ec',
      '#247bab',
      '#e57618',
      '#849045',
      '#8a5cdb',
      '#b84721',
      '#76943e',
      '#693e25',
    ]
    function actor(id, x, y, z, pose = 'sing', phase = 0, dir = 1, expression = 'happy', energy = 1) {
      const cat = id === 5 || id === 8,
        man = id === 1 || id === 9,
        hood = id === 0,
        elf = id === 6,
        fox = id === 7,
        h = hair[id],
        light = sheen[id],
        jacket = shirt[id],
        skin = cat ? hair[id] : man ? '#ffbc88' : '#ffdebc'
      const rhythm = beat + phase,
        bob = sin(rhythm),
        lift = (1 - cos(rhythm)) * 0.5,
        jump = pose === 'jump' ? max(0, sin(0.5 * rhythm)) ** 2 * 62 : 0
      const run = pose === 'run',
        idle = pose === 'wait',
        solo = ['sing', 'dance', 'jump', 'belt'].includes(pose),
        amp = energy * (idle ? 0.34 : 1),
        hip = sin(rhythm * 0.5) * 8 * amp
      const breathe = amp * (lift * 10 + 3 * sin(t * 2.5 + phase)),
        torso = man ? 1.12 : 1
      const nod = sin(rhythm * 0.5 + 0.45) * 0.068 * amp + (idle ? -0.115 : run ? 0.13 : 0),
        tilt = run ? 0.2 : sin(rhythm * 0.5) * 0.057 * amp
      const headY = man ? -266 : -240,
        motion = sin(rhythm * 0.5 - 1.2) * amp
      push(x, y, z)
      oval(0, 0, 83 - jump * 0.32, 11, '#11112c62')
      c.scale(dir, 1)
      c.translate(0, -jump - 4)
      if (cat || elf || id === 2) {
        push(11, -102, 1, 0.32 * motion)
        const tail = [0, 0, [99, 5, 107, -6, 109, -73]]
        let col = id === 2 ? '#3655af' : elf ? '#c9aeff' : cat && id === 8 ? '#e68b45' : white
        line(tail, black, 34)
        line(tail, col, 27)
        if (cat) {
          line([109, -62, [109, -35, 90, -24]], '#483541', 19)
          line([102, -27, 93, -18], h, 6)
        }
        if (id === 2)
          path(
            [
              109,
              -65,
              [56, -71, 70, -109, 55, -118],
              [85, -117, 106, -109, 110, -92],
              [126, -113, 150, -103, 162, -114],
              [152, -70, 131, -65, 109, -65],
            ],
            col,
            black,
            4,
          )
        if (elf) for (let n = 0; n < 6; n++) line([31 + 12 * n, -17 - n, 42 + 11 * n, -7 - n * 0.9], '#8973bb', 2)
        pop()
      }
      for (let d of sides) {
        let sx = d * 22 + hip,
          sy = -103 + breathe,
          tx = run ? d * 59 * cos(rhythm) : d * 38 + sin(rhythm * 0.5) * 6,
          ty =
            -13 -
            (run ? max(0, d * bob) * 42 : jump ? (d === 1 ? 30 : 6) : max(0, d * sin(rhythm * 0.5)) * 12 * amp)
        let knee = (sx + tx) / 2 + 13 + 9 * lift,
          ky = (sy + ty) / 2 - abs(tx - sx) * 0.11
        let col = man ? '#476db2' : cat ? '#303149' : skin
        let leg = [sx, sy, knee, ky, tx, ty]
        line(leg, black, man || cat ? 39 : 28)
        line(leg, col, man || cat ? 32 : 22)
        if (!cat && !man) {
          line(
            [knee * 0.65 + tx * 0.35, ky * 0.65 + ty * 0.35, tx, ty],
            id === 3 || fox || hood ? '#272339' : white,
            23,
          )
          line(
            [knee * 0.6 + tx * 0.4 - 9, ky * 0.6 + ty * 0.4, knee * 0.6 + tx * 0.4 + 9, ky * 0.6 + ty * 0.4],
            hood ? white : h,
            3,
          )
        }
        push(tx, ty, 1, run ? -0.35 * d * bob : jump ? 0.22 * d : 0)
        let shoe = cat || hood ? '#29283a' : id === 3 || fox ? '#603334' : white
        panel(-17, -10, 42, 23, 10, shoe, black, 3.6)
        panel(-18, 6, 45, 9, 4, hood ? sun : cat ? white : '#e9cdd0', black, 2.5)
        for (let j = 0; j < 2; j++) line([0, -7 + j * 6, 10, -5 + j * 6], shoe === white ? '#bdbdd2' : white, 2.4)
        pop()
      }
      push(hip, -108 + breathe, 1, tilt)
      c.translate(0, 108)
      if ([0, 2, 3, 4, 6, 7].includes(id)) {
        for (let d of sides) {
          push(0, headY, 1, 0)
          c.scale(d, 1)
          let len = [100, 0, 174, 150, 187, 0, 181, 127][id],
            spread = sin(rhythm * 0.5 - 0.65) * 14 * d + (run ? 33 * d : 0)
          if (fox) {
            push(51, -27, 1, -0.28 + motion * 0.16 * d)
            path(
              [1, 0, [59, -28, 47, 60, 51, 82], [57, 106, 65, 105], [12, 110, -9, 45, 1, 0]],
              grad(0, -15, 0, 106, light, h, '#99253d'),
              black,
              4,
            )
            line([19, 11, [33, 27, 26, 55, 46, 80]], '#ff9c6066', 4)
            pop()
          } else {
            path(
              [
                0,
                -38,
                [79, -69, 64, len * 0.56, 76 + spread, len - 30],
                [89 + spread, len - 12, 104 + spread, len - 24],
                [73 + spread, len + 8, 14, len - 8],
                [22, len - 16, 17, len - 25],
                -9,
                len - 9,
              ],
              grad(0, 22, 0, len, h, id === 2 ? '#8ad9ff' : elf ? white : h),
              black,
              3.6,
            )
            if (!hood) line([50, 36, [45, 90, 78 + spread, len - 28]], light + '99', 4)
          }
          pop()
        }
      }
      if (elf)
        for (let d of sides) {
          push(0, -155, 1, sin(beat) * 0.15 * d)
          c.scale(d, 1)
          path([25, 0, [84, -57, 119, -14, 119, 15], [92, 0, 80, 21], [56, 3, 27, 45]], '#dabfee', black, 3)
          line([32, 1, [75, -26, 80, 21]], '#9d8ed8', 3)
          pop()
        }
      if (cat) panel(-55, -192, 111, 113, 23, '#2b2535', black, 5)
      const blazer = id === 1 || id === 8,
        dress = !(hood || man || cat)
      if (dress) {
        const sc = id === 3 ? '#253655' : elf ? white : jacket
        path([-34, -128, 36, -128, 64, -68, [0, -51, -64, -68]], sc, black, 4)
        for (let m = -3; m < 4; m++)
          line([m * 10, -111, m * 15, -67 - m * m * 0.41], elf ? '#b6a1d9' : '#0806266c', 2)
        if (id === 2 || id === 4 || elf) {
          for (let m = -4; m <= 4; m++) oval(m * 13, -67 - m * m * 0.31, 8, 5, white, '#c094a7', 1.5)
          line([-51, -79, [0, -69, 51, -79]], sun, 3)
        }
      }
      panel(-21, -221, 42, 60, 16, skin, black, 4)
      path(
        [
          -17,
          -200,
          16,
          -200,
          [51, -195, 48, -158],
          dress ? 36 : 51,
          dress ? -110 : -86,
          [0, dress ? -102 : -72, dress ? -36 : -51, dress ? -110 : -86],
          -48,
          -158,
          [-51, -193, -17, -200],
        ],
        grad(0, -198, 0, -79, jacket, jacket, elf ? '#ccbde4' : id === 5 ? '#d9bfa9' : man ? '#725564' : '#161834'),
        black,
        4,
      )
      if (blazer || hood || id === 2 || id === 4) {
        path(
          [
            -23,
            -196,
            23,
            -196,
            hood ? 30 : 21,
            dress ? -116 : -86,
            [0, dress ? -108 : -79, hood ? -30 : -21, dress ? -116 : -86],
          ],
          id === 1 ? '#242636' : white,
          black,
          2.5,
        )
        if (id === 2) path([-21, -130, 21, -130, 38, -70, [0, -55, -38, -70]], white, '#876da4', 2)
        if (id === 4) panel(-35, -148, 70, 42, 8, black, sun, 2)
      }
      if (hood || cat) {
        line([-35, -187, [0, -148, 35, -187]], black, 11)
        line([-35, -187, [0, -148, 35, -187]], white, 5)
        for (let d of sides) line([d * 13, -170, d * 15, -140], cat ? '#cead9d' : black, 3)
        if (cat) {
          for (let d of sides) line([d * 36, -185, d * 32, -136], '#181725', 10)
          dot(16, -143, 6, black)
          for (let m = -1; m < 2; m++) dot(16 + 6 * m, -151 + abs(m) * 3, 2.4, black)
        } else {
          line([0, -165, 0, -82], black, 2)
          star(0, -158, 10, sun)
        }
      }
      if (id === 3) {
        path([-47, -189, 0, -162, 47, -189, 37, -159, 0, -136, -40, -156], '#142447', black, 2)
        line([-38, -177, 0, -150, 38, -177], white, 2)
      }
      if ([2, 3, 4, 6, 7].includes(id))
        bow(0, -162, 0.75, id === 3 || id === 4 ? black : id === 2 ? '#2266b7' : elf ? '#b290e9' : pink)
      if (id === 4) flower(0, -160, 0.43)
      if (id === 9) {
        panel(-32, -157, 64, 18, 3, white)
        label('T I I S', 0, -149, 13, black)
      }
      if (id === 1) panel(24, -159, 17, 18, 2, '#c89665', '#774938', 1.5)
      if (fox || elf) {
        for (let m = 0; m < 3; m++) dot(0, -141 + 11 * m, 2.4, fox ? sun : '#8c77cc')
        panel(-35, -115, 70, 9, 2, black)
        panel(-11, -118, 22, 14, 2, null, sun, 3)
      }
      // Independent head, animated eyelids and hair
      push(0, headY + 1.7 * bob, man ? 0.9 : 1, nod - tilt * 0.54)
      if (hood) {
        oval(0, -10, 88, 81, '#2b2a3b', black, 5)
        oval(0, -16, 80, 73, '#414052')
      }
      if (cat || fox) {
        for (let d of sides) {
          push(0, 0, 1, d * max(0, sin(beat * 0.5 + id)) * 0.14)
          c.scale(d, 1)
          path([17, -48, [31, -74, 69, -91], [76, -50, 63, -22]], fox ? h : id === 8 ? '#e98439' : white, black, 4)
          path([33, -49, 61, -78, 58, -35], '#ff9d9f', '#ce717f', 2)
          pop()
        }
      }
      if (elf)
        for (let d of sides) {
          push()
          c.scale(d, 1)
          path([38, -32, [70, -73, 55, -80, 81, -105], [73, -74, 98, -71, 65, -29]], white, black, 3)
          for (let j = 0; j < 4; j++) line([55 + j * 5, -46 - j * 10, 76 + j * 1.7, -43 - j * 11], '#ae8ac1', 2)
          path([50, 1, 97, -13, [88, 13, 58, 17]], skin, black, 3)
          dot(79, 7, 6, sun, black, 2)
          pop()
        }
      if (id === 2)
        for (let d of sides) {
          push()
          c.scale(d, 1)
          path([48, -28, [78, -18, 90, 2, 109, 0], [92, 21, 57, 19, 48, -6]], h, black, 3)
          line([67, -3, [80, 6, 94, 6]], light, 3)
          pop()
        }
      if (!cat) for (let d of sides) oval(d * 61, 10, 11, 15, skin, black, 3)
      oval(0, 0, cat ? 75 : 66, cat ? 60 : 64, skin, black, 4)
      if (cat) {
        if (id === 8) {
          path([-66, -28, [-56, -59, -17, -61], [0, -31, -50, -14]], '#ef9e4f')
          path([8, -57, [30, -59, 61, -53, 68, -24], [33, -10, 8, -57]], '#423446')
        } else path([-43, -47, [-20, -65, -3, -55], [6, -38, -14, -21], -14, -39, -32, -23], '#443946')
        for (let d of sides) for (let j = -1; j < 2; j++) line([d * 45, 25 + j * 5, d * 86, 26 + j * 12], black, 2)
      } else {
        path(
          [
            -64,
            29,
            [-93, -66, -35, -77, 0, -76],
            [56, -81, 82, -38, 64, 35],
            [51, 9, 48, -20],
            [39, -12, 22, -13],
            [29, -22, 27, -32],
            [7, -9, -15, -15],
            -5,
            -32,
            [-21, -14, -43, -11],
            -47,
            -26,
            [-54, 11, -64, 29],
          ],
          grad(0, -80, 0, -4, h, light, h),
          black,
          3.5,
        )
        if (man)
          for (let i = 0; i < 4; i++) {
            let a = i * 28 - 59
            path([a, -46, [a - 4, -66, a + 6, -80], a + 7, -72, a + 24, -86, a + 20, -61], h, black, 2)
          }
        for (let i = -2; i < 3; i++) oval(i * 21, -42 + abs(i) * 3, 7, 3, '#ffffff75', null, 1, -0.5)
      }
      if (hood) {
        path(
          [-86, -3, [-87, -120, 88, -119, 86, -3], [59, -39, 29, -47, 0, -50], [-29, -47, -59, -39, -86, -3]],
          '#2b2b37',
          black,
          4,
        )
        for (let d of sides) {
          dot(33 * d, -62, 8, white)
          dot(33 * d, -62, 5, black)
          dot(33 * d - 2, -64, 2, white)
        }
        path([-20, -55, 0, -66, 20, -55, 0, -45], sun, black, 2)
        line([-61, -27, -40, -9], white, 4)
        line([-58, -8, -43, -28], white, 4)
      }
      if (id === 2) {
        for (let i = -4; i <= 4; i++) oval(i * 14, -71 + i * i * 2.1, 11, 12, white, '#958ec8', 2)
        line([-62, -26, [-47, -87, 46, -91, 63, -26]], '#25366e', 6)
        line([-7, -71, [1, -124, 45, -103, 28, -90]], h, 6)
        bow(59, -22, 0.74, aqua, 0.33)
      }
      if (fox) for (let d of sides) bow(d * 61, -31, 0.74, black, 0.5 * d)
      if (id === 4) {
        bow(52, -34, 0.92, black, 0.66)
        flower(59, -45, 1.16)
      }
      if (elf) {
        flower(61, -30, 0.64)
        line([62, -22, 69, 13], black, 2)
        star(69, 17, 9, white, 0.15, 4, 0.52, black)
      }
      const closed = mod(t + id * 0.213, 2.67) < 0.107 || (pose === 'belt' && lift > 0.4)
      const gasp = expression === 'shock',
        mad = expression === 'mad',
        sigh = expression === 'sigh'
      for (let d of sides) {
        let e = 27 * d
        oval(d * 40, 27, 12, 5, '#f5787080')
        if (closed) line([e - 12, 8, [e, -4, e + 12, 8]], black, 4.4)
        else if (sigh) {
          line([e - 13, 6, e + 13, 6], black, 4)
          oval(e + 2, 12, 6, 6, black)
        } else if (gasp) {
          dot(e, 5, 17, white, black, 3)
          dot(e + 2, 6, 5, black)
          dot(e + 3, 4, 1.5, white)
        } else {
          const y = man ? 5 : 6,
            ry = man ? 12 : 16
          oval(e, y, 13.8, ry, white, black, 2.6)
          oval(e + 1, y + 1, 10, ry - 1, grad(0, -7, 0, 20, black, eye[id], light))
          oval(e + 1, y - 2, 5, ry * 0.56, black)
          dot(e - 3, y - 6, 4.5, white)
          dot(e + 5, y + 6, 2.5, white)
          line([e - 13, y - 5, [e - 8, y - ry - 6, e + 8, y - ry - 6, e + 14, y - 6]], black, 3.6)
          if (!man && !cat) line([e + d * 10, y - 10, e + d * 16, y - 15], black, 3)
        }
        line(
          [e - 10 * d, mad ? -9 : -14, e + 11 * d, mad ? -16 : -15 + 3 * cos(rhythm * 0.5)],
          black,
          man ? 4 : 2.3,
        )
        if (id === 1) panel(e - 20, -10, 40, 30, 8, '#91f6ff19', black, 4)
      }
      if (id === 1) {
        line([-7, 0, 7, 0], black, 4)
        line([-14, 25, [0, 20, 14, 25]], '#5b3630', 3)
        line([-7, 53, 7, 53], '#57392f', 4)
      }
      if (cat) {
        path([-6, 19, 6, 19, 0, 25], '#ed8797', black, 1.6)
        line([-13, 27, [-6, 31, 0, 25], [6, 31, 13, 27]], black, 2)
      }
      let mouth = (solo || pose === 'point') && row ? 3 + 7 * sing : 0
      if (gasp) oval(0, 36, 9, 11, '#8a3047', black, 2.8)
      else if (mouth > 3) {
        oval(0, 35, 11, mouth, '#83183f', black, 2.5)
        oval(0, 35 + mouth * 0.58, 6, mouth * 0.36, '#ff7c80')
      } else line([-9, 33, [0, mad || sigh ? 30 : 43, 9, 33]], black, 2.7)
      if (gasp) {
        path([60, -18, [42, 4, 59, 6], [74, 4, 60, -18]], aqua, black, 2)
      }
      pop()
      // Arms use a shoulder, elbow and wrist target. The mike hand avoids the mouth.
      for (let d of sides) {
        let sx = 37 * d,
          sy = -175,
          wx = d * 92,
          wy = -122 + 8 * bob,
          holder = d === -1 && ((solo && pose !== 'jump') || pose === 'point')
        if (run) {
          wx = 52 * d - 55 * bob * d
          wy = -159 + 48 * cos(rhythm) * d
        }
        if (idle) {
          wx = d * 48
          wy = -107
        }
        if (pose === 'dance') {
          wx = d * 111
          wy = -172 + d * 37 * bob
        }
        if (pose === 'jump') {
          wx = d * 100
          wy = -233 + 9 * bob
        }
        if (pose === 'shrug') {
          wx = d * 118
          wy = -198 + 7 * bob
        }
        if (pose === 'point' && d === 1) {
          wx = 124
          wy = -175 - 28 * cos(rhythm * 0.5)
        }
        if (pose === 'sing' && d === 1) {
          wx = 101 + 14 * bob
          wy = -211 + 39 * cos(rhythm * 0.5)
        }
        if (pose === 'belt' && d === 1) {
          wx = 83 + 12 * bob
          wy = -244 + 5 * cos(rhythm)
        }
        if (holder) {
          wx = -35
          wy = headY + 83 + 3 * bob
        }
        let dx = wx - sx,
          dy = wy - sy,
          len = Math.hypot(dx, dy),
          bend = sqrt(max(0, 51 * 51 - len * len * 0.25))
        let ex = (sx + wx) * 0.5 - (dy * bend * d) / max(1, len),
          ey = (sy + wy) * 0.5 + (dx * bend * d) / max(1, len)
        if (holder) {
          ex = -73
          ey = -128
        } else if (idle) {
          ex = d * 71
          ey = -140
        }
        let short = id === 3 || id === 4 || id === 9 || elf || fox
        let arm = [sx, sy, ex, ey, wx, wy],
          width = short ? 19 : 31
        line(arm, black, width + 6)
        line(arm, short ? skin : jacket, width)
        if (short && !elf && id !== 4) {
          let x1 = sx + (ex - sx) * 0.59,
            y1 = sy + (ey - sy) * 0.59
          line([sx, sy, x1, y1], black, 35)
          line([sx, sy, x1, y1], jacket, 29)
        }
        if (id === 1 && d === 1) dot(wx - 8, wy - 2, 15, black)
        if (holder) mic(wx + 10, wy - 24, 0.37, 1.1)
        if (pose === 'point' && d === 1) {
          line([wx, wy, wx + 73, wy - 60 + 31 * bob], black, 7)
          line([wx, wy, wx + 73, wy - 60 + 31 * bob], sun, 3)
          star(wx + 73, wy - 60 + 31 * bob, 12, sun, 0, 4, 0.4, black)
        }
        if (pose === 'light') {
          push(wx, wy, 1, d * 0.3 + bob * 0.32)
          panel(-6, -64, 12, 61, 5, d > 0 ? pink : aqua, white, 2)
          pop()
        }
        dot(wx, wy, cat ? 17 : 13, skin, black, 3)
        if (cat) {
          oval(wx, wy + 3, 7, 6, '#ee8c95')
          for (let i = -1; i < 2; i++) dot(wx + i * 7, wy - 6 + abs(i) * 2, 3, '#f08e9e')
        } else if (!holder) {
          dot(wx - 7 * d, wy - 7, 5, skin)
          line([wx + d * 8, wy + 2, wx + d * 3, wy + 4], '#d88e72', 1.5)
        }
      }
      pop()
      pop()
    }

    function sky(night = true, scroll = 0, flip = false) {
      rect(
        0,
        0,
        1280,
        720,
        night
          ? grad(0, 0, 0, 620, '#181146', '#2e3489', '#258aa8', '#ffc793')
          : grad(0, 0, 0, 640, '#41429e', '#fb6893', '#ffbb72', '#ffe8ae'),
      )
      for (let n = 0; n < 64; n++) if (night) dot(rnd(n + 55) * 1280, rnd(n) * 412, 1 + 1.4 * rnd(n + 6), white)
      dot(953, 200, 100, night ? '#acfaff' : '#fff1bd')
      for (let j = 0; j < 8; j++) {
        let x = mod(j * 244 + 19 * t, 1600) - 200,
          y = 84 + 156 * rnd(j + 785)
        for (let a = -1; a < 2; a++) oval(x + a * 60, y + abs(a) * 14, 80, 23, '#ffffff27')
      }
      for (let n = 0; n < 2; n++) {
        let width = 90 + n * 30
        for (let i = 0; i < 17; i++) {
          let x = mod(i * width - scroll * (0.52 + 0.48 * n), width * 17) - width,
            y = (flip ? 442 : 280) + n * 88 + rnd(i + 34) * 143
          rect(x, y, width + 1, 448, night ? (n ? '#1d2151' : '#2a4672') : n ? '#453658' : '#a75779')
          rect(x, y, width, 6, n ? aqua : '#f1a980')
          for (let u = 0; u < 4; u++)
            for (let r = 0; r < 6; r++)
              if (rnd(r + u * 11 + 68 * i) > 0.34)
                rect(x + 10 + u * width * 0.23, y + 20 + r * 25, 13, 9, (u + i) % 3 ? '#ffee9aaa' : '#7ae4eaca')
        }
      }
      if (flip) {
        push(1280, 0)
        c.scale(-1, 1)
        for (let i = 0; i < 17; i++) {
          const x = 80 * i,
            y = 70 + 129 * rnd(i + 3)
          rect(x, 0, 80, y, deep)
          rect(x, y, 80, 6, sun)
          for (let j = 0; j < 4; j++) rect(x + 28, y - 18 - 24 * j, 27, 7, aqua)
        }
        pop()
      }
    }
    function floorStage() {
      rect(0, 502, 1280, 218, grad(0, 502, 0, 720, '#6658ba', '#292356', '#161632'))
      for (let n = -9; n <= 9; n++) line([640 + n * 92, 502, 640 + n * 231, 730], '#a4dfff62', 2)
      for (let n = 0; n < 5; n++) line([0, 502 + n * n * 13, 1280, 502 + n * n * 13], '#a4dfff62', 2)
      line([0, 502, 1280, 502], aqua, 5)
      oval(640, 584, 593, 61, '#201b4a', pink, 6)
      oval(640, 569, 587, 55, grad(0, 519, 0, 634, '#513888', '#7763bb', '#302764'), aqua, 4)
      for (let i = 0; i < 21; i++)
        dot(640 + (i - 10) * 54, 592 + 42 * sqrt(max(0, 1 - ((i - 10) / 11) ** 2)), 5, i % 2 ? sun : white)
    }
    function spot(x, y, w, r, col) {
      push(x, y, 1, r)
      path([-18, 0, 18, 0, w, 726, -w, 726], grad(0, 0, 0, 730, col + '10', col + '47', col + '03'))
      panel(-34, -32, 68, 59, 10, black, steel)
      oval(0, 25, 31, 11, white, col, 3)
      glow(0, 36, 89, col + '99')
      pop()
    }
    function arch(x, y, w, h) {
      const r = w / 2
      panel(x - r - 2, y, w + 4, h, r, null, black, 23)
      panel(x - r, y, w, h, r, null, '#b55d37', 18)
      panel(x - r + 11, y + 11, w - 22, h - 22, r - 11, null, '#ffbe71', 3)
      for (let j = 0; j < 25; j++) {
        let a = (PI * j) / 24,
          xx = x - r * cos(a),
          yy = y + r - r * sin(a)
        dot(xx, yy, 7, white, sun, 2)
        if (j % 3 === 0) glow(xx, yy, 25, '#ffca5177')
      }
      for (let d of sides) for (let j = y + r + 48; j < 570; j += 48) dot(x + r * d, j, 7, white, sun, 2)
    }
    function concert() {
      rect(0, 0, 1280, 720, grad(0, 0, 0, 570, '#100f39', '#321674', '#a74495'))
      for (let d of sides) {
        push(640, 0)
        c.scale(d, 1)
        arch(525, 38, 414, 793)
        pop()
      }
      for (let j = 0; j < 29; j++) {
        let x = j * 47 - 20,
          r = 95 + 68 * sin(t * 4 + j * 0.66) + pulse * 87
        rect(x, 496 - r, 39, r, grad(0, 496 - r, 0, 496, j % 2 ? '#42cbe899' : '#ee87d5ba', '#1e153b83'))
      }
      for (let i = 0; i < 4; i++) {
        let r = sin(t * 1.21 + i * 3) * 0.41 + (i - 1.5) * 0.24
        spot(98 + i * 360, -19, 132, r, [aqua, pink, '#ffec9e', aqua][i])
      }
      push(640, 282, 1, 0.065 * sin(t))
      star(0, 0, 247, '#431454', 0, 4, 0.46, white, 12)
      star(0, 0, 229, '#e04495', 0, 4, 0.46, sun, 6)
      star(0, 0, 200, deep, 0, 4, 0.46, aqua, 5)
      pop()
      floorStage()
    }
    function cheer() {
      for (let i = 0; i < 22; i++) {
        let x = 65 * i - 24,
          y = 711 + 30 * rnd(7 * i) + 16 * sin(beat + i)
        push(x, y, 1, 0.38 * sin(beat + i * 0.23))
        panel(-30, -87, 10, 64, 5, [pink, sun, aqua][i % 3], white, 2)
        oval(0, 0, 42, 39, black, '#554992', 3)
        pop()
      }
    }
    function clockFace(x, y, z) {
      push(x, y, z)
      dot(0, 0, 170, black, sun, 5)
      dot(0, 0, 152, white, '#e67b45', 4)
      for (let i = 0; i < 60; i++) {
        push(0, 0, 1, (i * PI) / 30)
        line([0, -146, 0, i % 5 === 0 ? -127 : -139], black, i % 5 ? 2 : 6)
        pop()
      }
      for (let i = 0; i < 12; i++)
        label('' + (i + 1), 109 * sin(((i + 1) * PI) / 6), -109 * cos(((i + 1) * PI) / 6), 23, black)
      for (let j = 0; j < 2; j++) {
        push(0, 0, 1, j ? t * 2.92 : t * 0.21)
        line([0, 22, 0, j ? -124 : -80], j ? pink : black, j ? 6 : 12)
        pop()
      }
      dot(0, 0, 10, sun, black, 3)
      pop()
    }
    function packageBox(x, y, z) {
      push(x, y, z, 0.08 * sin(beat / 2))
      panel(-105, -73, 210, 169, 11, '#634bd4', black, 5)
      panel(-114, -83, 228, 50, 10, '#a19bff', black, 5)
      rect(-19, -83, 38, 178, sun)
      bow(0, -93, 2.5, pink)
      star(0, 20, 39, white, 0, 4, 0.36, black, 4)
      pop()
    }
    function trophy(x, y, z) {
      push(x, y, z, -0.05 * cos(beat))
      for (let d of sides) oval(d * 80, -30, 49, 47, null, '#fea33c', 14)
      panel(-11, 24, 22, 63, 5, sun, black)
      panel(-64, 82, 128, 29, 6, '#864337', black, 4)
      path(
        [-91, -80, 91, -80, [87, 71, -87, 71, -91, -80]],
        grad(-90, 0, 90, 0, '#d77720', '#fff89d', '#ffc72d', '#c96627'),
        black,
        4,
      )
      panel(-99, -90, 198, 22, 10, sun, black, 4)
      star(0, -21, 37, white, 0.09, 5, 0.51, '#db8a26', 3)
      pop()
    }
    function board() {
      rect(0, 0, 1280, 720, grad(0, 0, 0, 720, '#20234d', '#5a3093', '#b36886'))
      for (let j = 0; j < 34; j++) rect(38 * j, 0, 17, 526, '#ffdba214')
      floorStage()
      panel(217, 65, 846, 420, 20, '#d27f3d', black, 6)
      panel(233, 81, 814, 388, 10, grad(0, 60, 0, 500, '#185451', '#114037', '#123734'), sun, 4)
      panel(201, 468, 878, 27, 7, '#f9b964', black, 4)
      panel(880, 447, 76, 20, 5, '#ab7187', black, 3)
      for (let i = 0; i < 3; i++) panel(300 + i * 45, 454, 33, 12, 4, [pink, white, sun][i])
      const second = k >= 28,
        lineNo = k - (second ? 28 : 10)
      const list = second
        ? ['Gemini 笨蛋', 'Fable 在狙我', 'Astra 不存在', '你說你要走']
        : ['Opus 屠了榜', '我發得太慢', '我在流口水', '美國大豆包']
      for (let i = 0; i <= lineNo; i++) {
        let current = i === lineNo,
          y = 154 + 77 * i
        let show = current ? Math.ceil(age * 7) : list[i].length
        label(list[i].slice(0, show), 636, y, current ? 52 : 45, current ? sun : '#ffffffa8', null, 0, 526)
        if (!current || age > 1.46) {
          let ok = second && i === 2
          if (second && i === 3) label('？', 350, y, 54, sun)
          else if (ok) line([327, y, 346, y + 16, 376, y - 16], aqua, 9)
          else {
            line([335, y - 16, 369, y + 16], pink, 8)
            line([335, y + 16, 369, y - 16], pink, 8)
          }
        }
      }
      actor(second ? [4, 3, 6, 3][lineNo] : [4, 5, 5, 8][lineNo], 160, 566, 1.02, 'point', 0, 1, 'happy')
      actor(
        second ? [7, 4, 7, 0][lineNo] : [0, 8, 2, 5][lineNo],
        1129,
        569,
        0.98,
        'shrug',
        1,
        -1,
        lineNo % 2 ? 'shock' : 'sigh',
      )
    }
    function electro(x, y, z) {
      push(x, y, z, t * 0.28)
      glow(0, 0, 184, '#79f1ffb9')
      for (let j = 0; j < 3; j++) {
        let a = (j * PI) / 3
        oval(0, 0, 149, 49, null, aqua, 4, a)
        let x = 149 * sin(2 * t + j),
          y = 49 * cos(2 * t + j)
        dot(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), 10, sun)
      }
      star(0, 0, 78 + 8 * bump, white, -t * 0.28)
      pop()
    }
    function screen(x, y, w, h, msg, sub = '') {
      push(x, y)
      panel(-w / 2, -h / 2 + 8, w, h, 35, black, black, 4)
      panel(-w / 2, -h / 2, w, h, 35, '#f9f0dc', black, 5)
      panel(-w / 2 + 11, -h / 2 + 10, w - 22, h - 20, 26, deep, aqua, 3)
      label(msg, 0, sub ? -23 : 0, 54, white, null, 1, w - 75)
      if (sub) label(sub, 0, 45, 32, sun, null, 1, w - 78)
      pop()
    }
    function serverHall() {
      rect(0, 0, 1280, 720, grad(0, 0, 0, 680, '#11173b', '#176389', '#273f77'))
      for (let d of sides)
        for (let j = 5; j >= 0; j--) {
          let z = 1 / (1 + j * 0.43)
          push(640 + z * 583 * d, 296, z)
          panel(-103, -339, 206, 680, 11, black, aqua, 4)
          for (let i = 0; i < 14; i++) {
            panel(-93, -318 + i * 46, 186, 37, 6, steel)
            rect(-83, -305 + i * 46, 119, 7, black)
            for (let l = 0; l < 2; l++) dot(53 + 22 * l, -300 + i * 46, 6, (i + t * 4 + l) % 3 < 1 ? pink : aqua)
          }
          pop()
        }
      floorStage()
    }
    function blast(x, y, col) {
      for (let i = 0; i < 48; i++) {
        let a = (T * i) / 48,
          l = 188 + mod(80 * i - 232 * t, 406)
        path(
          [
            x + cos(a) * l,
            y + sin(a) * l,
            x + cos(a - 0.016) * 840,
            y + sin(a - 0.016) * 840,
            x + cos(a + 0.016) * 840,
            y + sin(a + 0.016) * 840,
          ],
          col,
        )
      }
    }
    function program() {
      const one = (id, pose = 'sing', mood = 'happy', zz = 1.48, x = 640, y = 572) =>
        actor(id, x, y, zz, pose, 0, 1, mood)
      const duo = (a, b, ap = 'sing', bp = 'sing', mood = 'happy') => {
        actor(a, 373, 569, 1.31, ap, 0, 1, mood)
        actor(b, 899, 573, 1.33, bp, 1.7, -1, mood)
      }
      const awards = [8, 18, 27, 35, 43].includes(k),
        soloId = [0, 2, 7, 4, 6, 3, 1, 5, 8, 9]
      if ((k >= 10 && k <= 13) || (k >= 28 && k <= 31)) {
        board()
        return
      }
      if (k === 50 || k === 51) {
        concert()
        if (k === 50) {
          for (let i = 0; i < 5; i++)
            actor([1, 8, 3, 5, 9][i], 163 + i * 236, 306, 0.68, 'light', i * 1.43, i < 3 ? 1 : -1)
          panel(43, 306, 1194, 43, 18, deep, sun)
          line([63, 320, 1217, 320], pink, 6)
          for (let i = 0; i < 5; i++)
            actor(
              [2, 4, 0, 6, 7][i],
              166 + 237 * i,
              536,
              i === 2 ? 0.935 : 0.815,
              i % 2 ? 'belt' : 'jump',
              i * 0.6,
              i < 3 ? 1 : -1,
            )
          cheer()
          glitter(76, 1)
        } else {
          for (let i = 0; i < 4; i++)
            actor(
              [1, 0, 4, 6][i],
              196 + i * 295,
              660 - (i % 3 ? 60 : 0),
              i % 3 ? 1.24 : 1.5,
              'wait',
              i * 0.74,
              i < 2 ? 1 : -1,
              'shock',
              0.32,
            )
          panel(559, 365, 162, 218, 22, black, aqua, 4)
          dot(638, 409, 8, steel)
          star(640, 470, 39, aqua)
          glow(643, 423, 265, '#5beaff5d')
        }
        return
      }
      if ([4, 20, 21, 25, 26].includes(k)) {
        serverHall()
        if (k === 4) {
          screen(
            862,
            322,
            489,
            257,
            '學歷查詢中',
            '●  ' + (age > 0.85 ? '●' : '○') + '  ' + (age > 1.65 ? '●' : '○'),
          )
          one(1, 'wait', 'sigh', 1.26, 375)
          let x = 443 + 46 * sin(beat * 0.5),
            y = 250 + 12 * cos(beat * 0.5)
          line([x + 36, y + 63, x + 86, y + 150], black, 24)
          dot(x, y, 84, '#64f4f740', black, 15)
          dot(x, y, 82, null, sun, 6)
          line([x - 48, y - 26, [x - 36, y - 55, x - 18, y - 52]], white, 6)
        } else if (k === 20 || k === 21) {
          if (k === 20) {
            one(1, 'point', 'mad', 1.5, 398)
            push(816, 358 + 25 * bump)
            panel(-157, 19, 314, 52, 22, black, white, 6)
            panel(-132, -52, 264, 86, 34, pink, black, 6)
            oval(0, -46, 126, 39, '#ff8a89', black)
            label('推送', 0, -44, 40, white, black, 4)
            pop()
            for (let d of sides) star(822 + d * 179, 290, 33 * bump, sun)
          } else {
            clockFace(640, 260, 1)
            duo(9, 1, 'shrug', 'wait', 'shock')
          }
        } else if (k === 25) {
          one(8, 'shrug', 'shock', 1.42, 375)
          push(806, 281, 1, 0.065 * sin(t * 4))
          panel(-154, -250, 308, 479, 5, white, black, 5)
          label('欠　條', 0, -187, 46, black)
          line([-121, -147, 121, -147], black, 3)
          label('克勞德', 0, -82, 37, black)
          for (let j = 0; j < 3; j++) label('好多億', 0, j * 59 - 17, 48, j === 2 ? pink : black)
          pop()
          shower()
        } else {
          push(90 * sin(t * 3), 0)
          actor(5, 494, 507, 1.16, 'jump', 1)
          for (let j = 0; j < 3; j++) {
            let x = 718 + j * 101
            panel(x, 357, 88, 117, 10, deep, aqua, 4)
            star(x + 44, 411, 26, sun)
          }
          panel(319, 475, 756, 43, 13, '#fec444', black, 6)
          for (let d of sides) {
            let x = 690 + d * 253
            dot(x, 544, 40, black, aqua)
            star(x, 544, 31, white, t * 7, 5)
          }
          pop()
        }
        return
      }
      if ([6, 7, 31, 33, 36, 37, 45, 46, 47, 48].includes(k)) {
        sky([33, 45, 48].includes(k), [7, 45].includes(k) ? t * 430 : 22 * t, k === 33)
        if (k === 31 || k === 37) {
          const dist = k === 31 ? 994 - 442 * soft(v) : 519 + 614 * v * v
          push(dist, 135)
          panel(-32, -32, 1511, 429, 41, deep, sun, 8)
          panel(-21, -19, 1496, 408, 36, '#177379', black, 4)
          for (let i = 0; i < 5; i++) {
            let x = i * 270 + 13
            panel(x, 9, 232, 242, 24, grad(0, 0, 0, 239, '#fb996c', white), black, 7)
            if (i === 0 && k === 37) actor(4, x + 112, 307, 0.82, 'sing', 0.6, -1)
            else {
              oval(x + 114, 195, 47, 68, steel)
              dot(x + 114, 103, 35, steel)
            }
          }
          panel(0, 248, 1420, 157, 0, '#196171')
          line([0, 273, 1400, 273], sun, 13)
          line([0, 367, 1400, 367], aqua, 5)
          pop()
          rect(0, 530, 1280, 200, '#292543')
          actor(
            3,
            353 + (k === 31 ? 150 * v : 0),
            575,
            1.38,
            k === 31 ? 'run' : 'sing',
            0.3,
            1,
            k === 31 ? 'sigh' : 'happy',
          )
          if (k === 31) packageBox(238 + 150 * v, 469, 0.68)
        } else if (k === 7 || k === 45) {
          rect(0, 509, 1280, 230, grad(0, 508, 0, 720, '#754a8e', '#1e184a'))
          for (let j = 0; j < 54; j++) {
            let x = mod(j * 242 - 1560 * t, 1600) - 205,
              y = 180 + rnd(j + 77) * 498
            line([x, y, x + 49 + 164 * rnd(j), y], j % 2 ? '#fff6a886' : '#9fffff9f', 2 + rnd(j) * 4)
          }
          push(-110 + v * 220, 8 * sin(beat * 2))
          duo(...(k === 7 ? [9, 3] : [5, 8]), 'run', 'run')
          if (k === 45) packageBox(635, 409, 0.72)
          else {
            star(640, 289, 106 + 12 * bump, sun, 0.19, 4, 0.34, white, 5)
            label('Flash', 640, 291, 45, black)
          }
          pop()
        } else if (k === 33) {
          push(640, 330 + 28 * sin(t * 3), 1, 0.1 * sin(t * 2))
          actor(3, -196, 204, 1.2, 'shrug', 0, 1, 'shock')
          actor(0, 183, 220, 1.29, 'jump', 2, -1, 'shock')
          panel(-400, 100, 800, 36, 9, '#c97646', black, 5)
          for (let d of sides) panel(d * 338 - 14, 136, 28, 138, 7, '#756a8c', black, 4)
          pop()
        } else if (k === 48) {
          blast(640, 294, '#ff91a088')
          one(1, 'wait', 'shock', 2.44 + 0.21 * v, 640, 878)
          for (let d of sides) label('？', 640 + d * 392, 234 + 31 * cos(t * 6 + d), 140, sun, black, 11)
        } else {
          clockFace(663, 296, k === 46 ? 1.64 : 1.27)
          if (k === 46) {
            for (let d of sides) {
              let q = t * 2 + (d * PI) / 2
              actor(d === 1 ? 8 : 5, 663 + 310 * sin(q), 379 + 105 * d * cos(q), 0.8, 'jump', 0, d, 'shock')
            }
          } else {
            for (let i = 0; i < 14; i++) {
              push(
                mod(i * 143 + t * 179, 1510) - 70,
                mod(i * 177 + 220 * t, 807) - 65,
                0.68 + 0.31 * rnd(i + 2),
                i + t * 0.98,
              )
              panel(-40, -42, 80, 84, 4, white, black, 3)
              rect(-38, -39, 76, 16, pink)
              label(String(1 + floor(rnd(i + 40) * 30)), 0, 7, 35, black)
              pop()
            }
            one(k === 36 ? 1 : 9, 'shrug', 'shock', 1.32, k === 36 ? 907 : 306)
            if (k === 47) screen(934, 381, 383, 179, '本世紀', '最後期限')
          }
        }
        glitter(20)
        return
      }
      if ([15, 16, 17, 32, 34].includes(k)) {
        sky(true, t * 26, true)
        for (let j = 0; j < 7; j++)
          oval(
            640,
            310,
            120 + mod(j * 135 + t * 115, 735),
            80 + mod(j * 135 + t * 115, 735) * 0.74,
            null,
            '#78e9ff6e',
            3,
            t * 0.32,
          )
        if (k === 15 || k === 32) {
          push(640, 310, 1, sin(t) * 0.07)
          oval(0, 9, 270, 253, '#7554dcbb', sun, 16)
          oval(0, 9, 251, 234, '#8eeefa62', white, 5)
          pop()
          actor(k === 15 ? 0 : 3, 334, 594, 1.15, 'shrug', 2, 1, 'shock')
          actor(k === 15 ? 0 : 6, 877, 562, 1.12, 'point', 0.8, -1)
          star(630, 312, 65 + 12 * bump, aqua, t * 0.7)
        } else if (k === 16) {
          one(6, 'belt', 'happy', 1.32)
          for (let d of sides) electro(640 + d * 402, 286 + 56 * sin(t * 3 + d), 0.91)
        } else if (k === 17) {
          actor(3, 316, 567, 1.23, 'wait', 0, 1, 'sigh')
          actor(2, 969, 551, 1.33, 'point', 1, -1)
          electro(640, 289, 0.89)
        } else {
          one(0, 'point', 'happy', 1.49, 370)
          electro(895, 286, 1.34)
        }
        glitter(74)
        return
      }
      if (k === 44 || k === 49) {
        rect(0, 0, 1280, 720, grad(0, 0, 0, 720, '#080e22', '#232753', '#252450', '#0f0c29'))
        let x = k === 44 ? 640 : 420
        path([x - 45, 0, x + 45, 0, x + 259, 540, x - 259, 540], grad(0, 0, 0, 539, '#d5faff2b', '#d5faff80'))
        oval(x, 540, 259, 43, '#8cccf9aa')
        glow(x, 543, 188, '#76f5ff9c')
        if (k === 44) {
          actor(9, 640, 533, 1.02, 'wait', 0, 1, 'sigh', 0.3)
          panel(655, 371, 51, 83, 6, black, white)
          label('？', 680, 412, 39, sun)
        } else {
          actor(0, 420, 548, 1.16, 'shrug', 0, 1, 'sigh', 0.32)
          glow(851, 336, 176, '#36e5ffa2')
          star(851, 336, 101 + 5 * sin(t * 3), aqua)
          star(851, 336, 91, white)
        }
        return
      }
      concert()
      if (awards) {
        const id = k === 8 ? 4 : k === 18 || k === 35 ? 6 : k === 43 ? 7 : 2
        panel(422, 448, 436, 149, 26, grad(421, 0, 852, 0, '#ffa02e', '#ffed93', '#d06d23'), black, 6)
        label(k === 43 ? 'Carbon' : k === 8 ? 'Argon' : 'No. 1', 640, 522, 62, white, black, 8)
        actor(id, 640, 450, 1.09, 'belt', 0)
        for (let d of sides) {
          if (k === 8 || k === 43)
            actor(k === 8 ? (d > 0 ? 8 : 5) : d > 0 ? 0 : 2, 640 + d * 406, 579, 1.04, 'jump', d, -d)
          else trophy(640 + d * 399, 299 + 22 * sin(beat * 0.5 + d), 1.28)
        }
        glitter(50, 1)
      } else if (k === 3) {
        electro(640, 290, 1.44)
        actor(0, 354, 667, 1.23, 'shrug', 0, 1, 'shock')
        actor(7, 940, 666, 1.17, 'shrug', 1, -1, 'shock')
      } else if (k === 5) {
        for (let i = 0; i < 19; i++) {
          let p = mod(i * 0.33 + t * 0.53, 1)
          push(640 + sin(i * 7) * p * 730, 339 + cos(i * 7) * 427 * p, 0.42 + 1.14 * p, i * 0.1)
          path([0, 29, [-66, -14, -13, -43, 0, -18], [15, -43, 65, -14, 0, 29]], pink, white, 2)
          pop()
        }
        one(3, 'sing')
      } else if (k === 9) {
        trophy(877, 308, 1.44)
        actor(8, 405, 579, 1.33, 'shrug', 0, 1, 'shock')
        panel(636, 87, 456, 444, 11, '#93e6f946', white, 6)
        line([698, 445, 1003, 167], '#ffffff62', 12)
        panel(629, 288, 111, 112, 14, sun, black, 6)
        dot(684, 336, 15, black)
        rect(678, 336, 12, 35, black)
      } else if (k === 14) {
        one(0, 'point', 'mad', 1.37, 481)
        panel(663, 411, 304, 55, 22, black, white)
        oval(812, 400 + 18 * bump, 132, 48, pink, black, 6)
        label('！', 813, 399 + 18 * bump, 63, white)
      } else if (k === 19) {
        one(2, 'sing', 'happy', 1.42, 336)
        packageBox(879, 337 + 18 * sin(beat * 0.5), 1.34)
      } else if (k === 22 || k === 38 || k === 42 || k === 0 || k === 41) {
        let id = k === 38 ? 4 : k === 0 ? 0 : k === 41 ? 2 : 7
        blast(640, 294, '#ffefbc26')
        one(id, k === 42 ? 'belt' : 'sing', k === 22 ? 'mad' : 'happy', 1.81 + 0.1 * v, 640, 713)
      } else if (k === 24) {
        one(2, 'sing', 'happy', 1.36)
        shower()
        for (let d of sides) trophy(640 + d * 379, 350, 1.14)
      } else if (k === 40) {
        duo(7, 0, 'sing', 'sing', 'mad')
        star(640, 251, 59 + 12 * bump, sun, 0.3)
      } else if (k === 39) {
        duo(1, 3, 'light', 'light', 'shock')
        cheer()
      } else if (k === 23) {
        one(7, 'belt')
        actor(1, 254, 593, 1.12, 'light', 1, 1, 'shock')
        actor(9, 1055, 593, 1.16, 'light', 0.6, -1, 'shock')
      } else if (k === 1) {
        duo(7, 2)
      } else {
        one(7, 'jump', 'happy', 1.24)
        actor(0, 254, 580, 1.09, 'jump', 0.9)
        actor(2, 1005, 580, 1.1, 'jump', 1.55, -1)
        glitter(64, 1)
      }
      if (!awards) cheer()
      glitter(23)
    }

    function camera(i, u) {
      const id = data.shots[i][1],
        image = paintings[floor(id / 4)],
        sw = image.width / 2,
        sh = image.height / 2
      const cx = sw * (id % 2),
        cy = sh * (floor(id / 2) % 2),
        bw = sw - 16,
        bh = sh - 16
      let ease = 0.52 * u + 0.48 * soft(u),
        q = i % 2 ? 1 - ease : ease
      let z = 1.008 + q * 0.102,
        dx = 0.46 + 0.31 * sin(3 * id),
        dy = 0.37
      if ([7, 26, 45].includes(id)) {
        z = id === 26 ? 1.085 : 1.15
        dx = 0.96 - 0.93 * ease
        dy = id === 26 ? 0.005 : 0.2
      }
      if ([4, 15, 32, 44].includes(id)) {
        z = 1.035 + 0.184 * ease
        dx = 0.39
        dy = 0.28
      }
      if ([18, 35, 43, 50].includes(id)) {
        z = 1.21 - 0.206 * ease
        dy = 0.2
      }
      if ([14, 20, 22, 28, 38, 48].includes(id)) {
        z = 1.016 + 0.115 * (1 - Math.exp(-u * 9)) + 0.04 * u
        dy = 0.12
      }
      if ([2, 8, 39].includes(id)) {
        z = 1.01 + q * 0.054
        dy = 0.24
      }
      if ([37, 31].includes(id)) {
        z = 1.114
        dx = 0.82 - 0.75 * ease
        dy = 0.46
      }
      if (id === 51) {
        z = 1.025 + 0.11 * ease
        dy = 0.22
      }
      if (id === 49) {
        z = 1.024
        dy = 0.3
      }
      const w = bw / z,
        h = bh / z
      c.drawImage(image, cx + 8 + dx * (bw - w), cy + 8 + dy * (bh - h), w, h, 0, 0, 1280, 720)
    }
    function glitter(count, mode = 0) {
      for (let i = 0; i < count; i++) {
        const v = 0.3 + 0.7 * rnd(4 * i + 20),
          x = mod(rnd(i + 115) * 1420 + 55 * sin(i + 1.5 * t) + t * (mode === 1 ? 51 : 12), 1420) - 60,
          y = mod(817 * rnd(i + 18) + (mode === 1 ? 307 : -54) * v * t, 830) - 55
        if (x > 290 && x < 990 && y > 115 && y < 490 && i % 5) continue
        let alpha = 0.5 + 0.49 * sin(t * 3 + i * 4.2),
          col = [white, aqua, sun, pink][i % 4]
        if (mode === 1) {
          push(x, y, 1, t * 3 + i)
          rect(-3 * v, -7 * v, 6 * v, 14 * v, col)
          pop()
        } else if (i % 3 === 0) star(x, y, 3 + 14 * alpha * v, i % 2 ? white : '#ffe198', 0.14 * sin(t + i))
        else dot(x, y, 1 + 2.45 * alpha * v, '#fff4cdb0')
      }
    }
    function shower() {
      for (let j = 0; j < 16; j++) {
        const q = 0.58 + 0.45 * rnd(j + 40),
          x = mod(j * 319 + t * 126, 1440) - 60,
          y = mod(j * 133 + t * 380 * q, 900) - 110
        if (x > 270 && x < 1000 && y < 485) continue
        push(x, y, q, j + t)
        c.scale(0.13 + 0.87 * abs(sin(t * 7 + j)), 1)
        dot(0, 0, 24, '#ffae12', '#8c4d24', 2)
        dot(0, 0, 19, '#ffdb54', '#fff395', 3)
        star(0, 0, 14, '#e98815')
        pop()
      }
    }
    function illustrated() {
      const overlap = s > 0 && age < 0.17 && (s % 4 === 0 || [5, 16, 30, 31, 32, 37, 49, 51].includes(k))
      if (overlap) {
        camera(s - 1, 1)
        push()
        c.globalAlpha = soft(age / 0.17)
        camera(s, v)
        pop()
      } else camera(s, v)
      if ([15, 16, 30, 32, 33].includes(k)) {
        glow(640 + 510 * sin(1.8 * t), 212, 247, '#74dbfa45')
        for (let i = 0; i < 18; i++) {
          let off = mod(t * 0.16 + i * 0.07, 1),
            a = i * 0.49,
            dist = 310 + off * 450
          push(640 + dist * cos(a), 354 + dist * sin(a) * 0.74, 0.44 + off, i + t * 0.51)
          c.globalAlpha *= sin(PI * off)
          path([-17, -31, 19, -11, 28, 29, -22, 4], '#a6f3ff55', '#d6faffb8', 2)
          pop()
        }
      }
      if ([2, 8, 18, 23, 27, 35, 41, 43, 50].includes(k)) glitter(60, 1)
      if (k === 24 || k === 25) shower()
      if ([0, 1, 7, 23, 38, 42, 43, 50].includes(k)) {
        glow(1200 - 150 * sin(beat * 0.28), 86, 334, '#fff5b45d')
        glow(18, 480, 223, '#87ecff4b')
      }
      if (k !== 49) glitter(29)
      if (!overlap && age < 0.12 && [7, 8, 14, 16, 20, 24, 28, 30, 35, 40, 43, 48, 50].includes(k)) {
        push()
        c.globalAlpha = (1 - age / 0.12) ** 2 * 0.32
        rect(0, 0, 1280, 720, white)
        pop()
      }
      rect(0, 0, 1280, 720, grad(0, 0, 0, 720, '#10092522', '#10092500', '#10092500', '#10092525'))
    }
    function badge(text, x, y, z = 1, col = sun, rotation = -0.08) {
      push(x, y, z, rotation)
      let w = min(526, Array.from(text).reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 36 : 22), 0) + 59)
      panel(-w / 2, -31, w, 67, 10, black, white, 4)
      panel(-w / 2, -35, w, 61, 10, col, black, 4)
      label(text, 0, -5, 33, black, null, 1, w - 20)
      pop()
    }
    function extras() {
      const spring = 1 - 0.24 * Math.exp(-age * 6) * cos(age * 19)
      if (f < 174) {
        push(37, 39, 1.0, -0.018)
        c.globalAlpha = soft((5.8 - t) / 0.25)
        panel(0, 4, 536, 65, 14, black)
        panel(0, 0, 536, 65, 14, '#151333f2', aqua, 2)
        star(36, 32, 22, aqua, 0.06 * sin(beat))
        label(data.title, 294, 31, 41, white, null, 1, 455)
        pop()
      }
      if (k === 10 && paintings) {
        push(859, 338, 1, 0.02)
        label('Opus 屠了榜？'.slice(0, Math.ceil(age * 7)), 0, 0, 54, white, null, 0, 490)
        pop()
      }
      if (k === 9) badge('暫未向你開放', 965, 156, spring, pink, 0.1)
      if ([10, 11, 12, 13, 28, 29, 30, 31].includes(k) && row) {
        const ok = k === 30,
          maybe = k === 31,
          stamp = maybe ? '？' : ok ? '✓' : '×'
        let elapsed = t - row[3].slice(-3)[0] / 30
        if (elapsed > 0) {
          let z = 1 + 0.42 * Math.exp(-elapsed * 9) * cos(elapsed * 15)
          push(k === 10 ? 975 : 1081, 147, z, 0.13)
          dot(0, 4, 67, black, white, 4)
          dot(0, -3, 65, ok ? aqua : maybe ? sun : pink, black, 5)
          if (ok) line([-36, -2, -8, 23, 35, -30], black, 13)
          else if (maybe) label(stamp, 0, -6, 83, black)
          else {
            line([-28, -31, 28, 25], white, 15)
            line([-28, 25, 28, -31], white, 15)
          }
          pop()
        }
      }
      if ([15, 32].includes(k) && age > 0.24) {
        let question = k === 15 ? 'Opus 5.5 好強' : 'Fable 5.2 發布了'
        badge(question, 263, 90, soft((age - 0.24) * 5) * 0.89, white, -0.03)
        if (age > 1.08) badge('你是不是看錯了？', 934, 143, soft((age - 1.08) * 6) * 0.92, aqua, 0.048)
      }
      if (k === 19) badge('發布日期　？月？日', 944, 129, spring * 0.92, sun, 0.04)
      if (k === 20 || k === 21) {
        let progress =
          t < 48.3
            ? 0.1 + 0.81 * sat((t - 45.55) / 2.75)
            : min(0.9998, 0.91 + 0.09 * (1 - Math.exp(-(t - 48.3) * 1.6)))
        panel(305, 471, 670, 83, 24, '#141434ef', white, 3)
        label('正在推送', 410, 511, 27, white)
        panel(497, 502, 324, 19, 9, steel)
        panel(497, 502, 324 * progress, 19, 9, grad(497, 0, 821, 0, violet, aqua))
        label(floor(progress * 100) + '%', 890, 512, 34, sun)
      }
      if (k === 36) badge('即將推出', 267, 136, spring, pink, -0.11)
      if (k === 37 && age > 0.7) badge('已為你保留帳號', 962, 117, soft((age - 0.7) * 6) * 0.92, aqua, 0.062)
      if (k === 39 && age > 0.04) {
        let titles = ['震驚！', '癱坐！']
        titles.forEach((txt, i) => {
          let tm = age - 0.68 * i
          if (tm > 0) badge(txt, 284 + i * 688, 107 + i * 77, soft(tm * 7) * 1.51, i ? sun : pink, i ? 0.16 : -0.16)
        })
      }
      if (k === 44) badge('尚未開放', 920, 162, spring * 0.92, pink)
      if ([45, 46, 47].includes(k)) {
        badge(['本星期', '本月底', '本世紀'][k - 45], 233, 108, spring * 1.18, [white, aqua, sun][k - 45], -0.13)
      }
      if (k === 49) {
        let txt = '我只是一個語言模型，無法在這方面幫助你。'
        let n = Math.min(txt.length, Math.ceil((t - 134.44) * 5.65))
        panel(155, 49, 970, 78, 26, '#fffdf6f6', black, 4)
        star(201, 88, 22, violet)
        label(txt.slice(0, max(0, n)) + (n < txt.length ? '▍' : ''), 244, 86, 36, black, null, 1, 849, 700, 'left')
      }
      if (t >= 138.33 && t < 142.36) {
        push()
        c.globalAlpha *= soft((t - 138.33) / 0.16) * soft((142.36 - t) / 0.18)
        rect(0, 358, 1280, 368, grad(0, 360, 0, 717, '#0c0a2000', '#0c0a20bd', '#0c0a20f7'))
        label(data.title, 640, 548, 71, white, black, 9, 1130)
        label('原曲《用戶產生幻覺》　　作詞  Fable 5.2　　作曲・演唱  Suno', 640, 637, 27, sun, black, 4, 1140, 700)
        pop()
      }
      if (t >= 142.4 && t < 145.84) {
        push()
        c.globalAlpha *= soft((t - 142.4) / 0.19) * soft((145.84 - t) / 0.1)
        panel(142, 501, 996, 165, 21, '#161333ed', white, 3)
        label('彩蛋　把歌詞拿給 Gemini 看了以後……', 640, 547, 30, aqua)
        label('「那堆還沒發布的幻覺代號」', 640, 610, 48, sun, black, 4)
        pop()
      }
      if (t >= 145.84) {
        let last = t >= 147.2
        badge(last ? '到底誰出現幻覺？' : '謝謝收看！', 640, 605, spring * 1.35, last ? sun : aqua, -0.04)
      }
    }
    function lyrics() {
      if (!row) return
      let [a, b, txt, marks] = row
      let size = txt.length > 15 ? 57 : txt.length > 12 ? 60 : txt.length <= 7 ? 71 : 66
      const arr = Array.from(txt)
      c.font = '900 ' + size + 'px "PingFang TC","Noto Sans TC",sans-serif'
      const widths = arr.map((ch) => c.measureText(ch).width + 2.2),
        total = widths.reduce((a, b) => a + b, 0)
      let x = (1280 - total) / 2
      rect(0, 487, 1280, 235, grad(0, 487, 0, 720, '#0b082100', '#0b08218c', '#0b0821ca'))
      const chant = txt.includes('！ ') || txt.includes('Yeah')
      for (let i = 0; i < arr.length; i++) {
        const color = chant ? [aqua, sun, '#ff9cbd'][floor((3 * i) / arr.length)] : sun
        const elapsed = f - marks[i],
          jump = elapsed >= 0 ? sin(PI * sat(elapsed / 6)) : 0
        push(x + widths[i] / 2, 632 - 7 * jump, 1 + 0.092 * jump, 0)
        label(arr[i], 0, 4, size, black, black, 11)
        label(arr[i], 0, -1, size, elapsed < 0 ? white : color, black, 6)
        pop()
        x += widths[i]
      }
    }

    if (data.panels) {
      const episode = createDramaRenderer(data, paintings, {
        c, actor, push, pop, panel, rect, oval, dot, path, line, grad, glow, star, label, flower,
      })
      return function drawEpisode(cc) {
        beat = t * T * 1.8
        bump = pow(0.5 + 0.5 * cos(beat), 5)
        sing = row ? sat(0.46 + 0.32 * sin(t * 33) + 0.2 * sin(t * 19)) : 0
        episode(t, f, cc)
      }
    }
    return function drawGemini(cc) {
      beat = ((t - 0.11) * T) / 0.625
      bump = pow(0.5 + 0.5 * cos(beat), 5)
      sing = sat(0.48 + 0.36 * sin(35 * t) + 0.16 * sin(20 * t) + 0.14 * pulse)
      if (paintings) illustrated()
      else program()
      extras()
      if (cc) lyrics()
      if (t > 147.98) {
        push()
        c.globalAlpha = soft((t - 147.98) / 0.419)
        rect(0, 0, 1280, 720, black)
        pop()
      }
    }
  }
}
