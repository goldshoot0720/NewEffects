// 1280 x 720 virtual stage. Time is always absolute, including after a seek.
function createStoryScene(canvas, film, cues, art = null) {
  const A = film === 'a',
    c = canvas.getContext('2d', { alpha: false }),
    W = 1280,
    H = 720,
    { sin, cos, PI, abs, floor, sqrt, min, max, pow } = Math,
    TAU = 2 * PI,
    ink = '#16283b',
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
  function caption(content, left = false) {
    if (!content) return
    let rows = content.split('|'),
      sz = 34,
      lh = 43,
      h = rows.length * lh + 20
    c.font = '600 ' + sz + 'px ' + fontFam
    const w = max(...rows.map((s) => c.measureText(s).width)) + 44
    let x = left ? 38 : W - w - 38,
      y = H - h - 34
    rect(x, y, w, h, 6, '#081524d9')
    box(left ? x : x + w - 4, y + 6, 4, h - 12, left ? '#ffc544' : A ? '#f69f49' : '#72e4d0')
    rows.forEach((s, i) =>
      type(
        s,
        left ? x + 20 : x + w - 20,
        y + 10 + lh * (i + 0.5),
        sz,
        left && i === 0 ? '#ffcb50' : 'white',
        left ? 'left' : 'right',
        600,
      ),
    )
  }
  function tag(x, y, key, label, accent = gold, k = 1) {
    start(x, y, k)
    c.font = '900 36px ' + fontFam
    let w = c.measureText(label).width + 45
    poly([0, 0, w + 20, 0, w, 58, -18, 58], dark)
    poly([-5, 0, -17, 0, -35, 58, -23, 58], accent)
    type(label, 8, 27, 36, 'white', 'left', 900)
    if (key) {
      c.font = '900 19px ' + fontFam
      let u = c.measureText(key).width + 33
      poly([10, -34, 10 + u, -34, u, 0, 0, 0], accent)
      type(key, 18, -18, 19, ink, 'left', 900)
    }
    end()
  }
  function teamTags() {
    if (t >= 25.12 && t < 45.36) {
      let times = [25.12, 30.48, 35.8, 40.55],
        i = times.filter((s) => t >= s).length - 1
      tag(
        62,
        85,
        ['高考三級', '隊長', '副隊長', '隊員'][i],
        ['資訊處理車隊', '鋒兄', '喵布布', '林三花'][i],
        gold,
        0.7 + 0.3 * smo((t - times[i]) * 5),
      )
    }
    if (t >= 146.36 && t < 161.375) {
      let i = t < 151.31 ? 0 : t < 156.33 ? 1 : 2
      tag(
        60,
        82,
        ['冠軍', '亞軍', '季軍'][i],
        ['資訊處理車隊', '財稅行政車隊', '衛生技術車隊'][i],
        [gold, '#d9ecff', '#fd9861'][i],
        0.87,
      )
    }
  }
  function sequence(list) {
    let i = list.length - 1
    while (i > 0 && t < list[i][0]) i--
    let [s, id] = list[i],
      e = list[i + 1]?.[0] ?? (A ? 166.54 : 174.2)
    return { i, id, s, e, dt: t - s, p: sat((t - s) / (e - s)) }
  }
  function render(sec, cc = true) {
    t = sec
    F = floor(sec * 24 + 0.00001)
    beat = t * TAU * (A ? 1.875 : 1.5)
    active = cues.find((x) => F >= x[0] && F < x[1])
    c.save()
    // The music and story players share a canvas. Start with an absolute scale on every frame.
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    if (art) storyboard()
    else if (A) rally()
    else song()
    if (A) teamTags()
    if (cc && active) {
      caption(active[2])
      caption(active[3], true)
    }
    c.restore()
  }

  // Character puppets. All joints are computed in local coordinates, without raster sprites.
  const cream = '#fff7e7',
    shade = '#d4c5b4',
    coal = '#394253',
    ginger = '#ef943e'
  function maskFace(kind, blink, open) {
    let cat = kind === 1,
      girl = kind === 2,
      hood = kind !== 0
    if (hood) {
      for (let q of [-1, 1]) {
        start()
        c.scale(q, 1)
        curve(
          [
            [32, -70],
            [68, -119, 94, -118],
            [101, -68, 83, -20],
            [53, -28],
          ],
          q === 1 ? ginger : coal,
          ink,
          6,
        )
        poly([49, -66, 86, -104, 81, -48], '#f5a688', ink, 3)
        end()
      }
      curve(
        [
          [-92, 23],
          [-92, -49, -64, -91, 0, -91],
          [64, -91, 92, -48, 92, 23],
          [111, 73, 66, 111, 0, 112],
          [-69, 112, -111, 77, -92, 23],
        ],
        cream,
        ink,
        6,
      )
      curve(
        [
          [-87, -19],
          [-85, -47, -67, -76, -33, -79],
          [-10, -45, -36, -28, -79, 16],
        ],
        ginger,
      )
      curve(
        [
          [28, -85],
          [54, -84, 94, -53, 88, -12],
          [67, -17, 40, -34, 28, -85],
        ],
        coal,
      )
      curve(
        [
          [-94, 38],
          [-39, 97, 49, 90, 95, 22],
          [105, 73, 52, 104, 3, 109],
          [-46, 110, -93, 93, -94, 38],
        ],
        shade,
      )
    }
    if (cat) {
      ell(0, 3, 81, 73, iv, ink, 5)
      curve(
        [
          [-77, 8],
          [-83, -32, -52, -71, -22, -65],
          [1, -17, -55, 19, -77, 8],
        ],
        coal,
      )
      curve(
        [
          [5, -66],
          [44, -76, 79, -42, 78, 3],
          [29, 19, 20, -5, 5, -66],
        ],
        ginger,
      )
      curve(
        [
          [33, -58],
          [52, -47, 62, -41, 71, -22],
          [43, -28, 39, -34, 33, -58],
        ],
        coal,
      )
      for (let q of [-1, 1]) {
        let x = q * 34
        if (blink)
          curve(
            [
              [x - 15, 6],
              [x, -10, x + 15, 6],
            ],
            null,
            ink,
            6,
          )
        else {
          ell(x, 1, 17, 20, '#b6d177', ink, 4)
          ell(x, 0, 9, 17, ink)
          dot(x - 5, -8, 5, 'white')
        }
        for (let j = 0; j < 3; j++) line([q * 50, 26 + j * 7, q * (104 - 4 * j), 17 + j * 16], ink, 2.4)
      }
      if (open > 0.1) ell(0, 41, 13, 6 + open * 10, '#9d3839', ink, 3)
      curve(
        [
          [-9, 23],
          [-2, 18, 9, 23],
          [3, 36, 0, 33],
          [-4, 33, -9, 23],
        ],
        '#ef8c84',
        ink,
        3,
      )
      curve(
        [
          [-20, 34],
          [-11, 45, 0, 33],
          [10, 45, 20, 34],
        ],
        null,
        ink,
        3.5,
      )
      return
    }
    if (girl) rect(-76, -56, 152, 146, 39, '#937e78', ink, 5)
    for (let q of [-1, 1]) ell(q * 67, 12, 13, 18, skin, ink, 4)
    curve(
      [
        [-66, 2],
        [-75, -38, -48, -67, -1, -69],
        [44, -69, 72, -47, 66, 2],
        [66, 48, 40, 75, 0, 79],
        [-41, 74, -66, 48, -66, 2],
      ],
      girl ? '#ffcfac' : skin,
      ink,
      5,
    )
    curve(
      [
        [-56, 15],
        [-53, 43, -31, 72, 3, 74],
        [-29, 77, -65, 46, -63, 14],
      ],
      '#c26d584d',
    )
    if (girl) {
      curve(
        [
          [-69, 44],
          [-81, -27, -68, -73, 0, -75],
          [47, -76, 77, -52, 69, 38],
          [42, 8, 42, -21, 21, -46],
          [24, -17, 14, -4, 7, -5],
          [-13, -26, -22, -35, -23, -54],
          [-25, -24, -54, 0, -69, 44],
        ],
        '#ebe3d6',
        ink,
        4,
      )
      line([-54, -24, -39, -40], 'white', 6)
    } else {
      curve(
        [
          [-64, 5],
          [-77, -52, -66, -84, -32, -79],
          [-16, -99, 58, -85, 67, -49],
          [73, -40, 66, 1],
          [56, -25, 39, -49],
          [28, -56, 9, -51, -4, -61],
          [-24, -47, -26, -54],
          [-51, -50, -60, -27, -64, 5],
        ],
        '#292a35',
        ink,
        5,
      )
      line([-42, -63, -25, -71, -4, -70], '#585261', 5)
    }
    for (let q of [-1, 1]) {
      let x = 32 * q
      if (!girl) {
        line([x - 17, -17, x + 3, -21, x + 15, -19], ink, 6)
        rect(x - 26, -10, 52, 36, 9, '#ffecd05d', ink, 5)
        line([x - 19, 4, x - 11, -4], '#fff7d8', 3)
      }
      if (blink)
        curve(
          [
            [x - 10, 10],
            [x, -1, x + 10, 10],
          ],
          null,
          ink,
          4.5,
        )
      else {
        ell(x, 7, girl ? 12 : 5, girl ? 16 : 8, girl ? '#1d8670' : ink, ink, 3)
        dot(x - 2, 3, girl ? 4 : 2, 'white')
      }
      if (girl) ell(q * 41, 29, 12, 5, '#f9947a')
    }
    if (!girl) {
      line([-6, 1, 0, -1, 6, 1], ink, 4)
      line([-1, 8, -5, 23, 1, 25], '#a15a43', 3)
      curve(
        [
          [-25, 41],
          [-15, 28, 0, 33],
          [14, 29, 25, 41],
          [3, 37, 0, 39],
          [-12, 36, -25, 41],
        ],
        '#503932',
      )
      curve(
        [
          [-32, 65],
          [-15, 67, -11, 62, 0, 67],
          [13, 62, 21, 69, 32, 65],
          [2, 97, -32, 65],
        ],
        ink,
      )
    }
    let y = girl ? 34 : 45
    if (open > 0.1) {
      ell(0, y + 3, 12 + open * 4, 3 + open * 10, '#822e31', ink, 2.8)
      if (open > 0.43) ell(0, y + 6, 8, 3.3, '#ff9780')
    } else
      curve(
        [
          [-14, y],
          [-4, y + 10, 15, y - 1],
        ],
        null,
        ink,
        3.5,
      )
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
  function person(x, y, k, kind, pose = 'wave', offset = 0) {
    let cat = kind === 1,
      play = pose === 'play' || pose === 'rock',
      clock = play ? beat : t * 3.7 + offset,
      bop = sin(clock),
      dir = sin(clock * 0.5),
      blink = mod(t + offset + kind * 0.73, 3.31) < 0.117 || (play && sin(t * 2.3) > 0.86),
      cloth = kind === 0 ? '#d93b37' : cream
    start(x, y, k)
    ell(0, 483, 134, 15, '#19243842')
    for (let q of [-1, 1]) {
      bodyline([q * 39, 275, q * 52, 375 + 2 * q * bop, q * 63, 462], 48, '#39526b')
      line([q * 37, 321, q * 51, 380, q * 61, 439], '#53748d', 7)
      rect(q * 70 - 38, 447, 76, 36, 14, ink, ink, 4)
      line([q * 70 - 33, 477, q * 70 + 33, 477], iv, 6)
      line([q * 66 - 9, 458, q * 66 + 11, 458], iv, 4)
    }
    start(0, 292 + 3 * bop, 1, dir * 0.033)
    let top = kind === 0 ? '#253c59' : cream
    curve(
      [
        [-87, -5],
        [-83, -175, -96, -204, -55, -215],
        [0, -240, 66, -214],
        [93, -204, 84, -144, 87, -5],
        [42, 13, -47, 13, -87, -5],
      ],
      cloth,
      ink,
      6,
    )
    if (kind === 0) {
      poly([-80, -175, -61, -212, 0, -227, 60, -212, 81, -172, 79, -140, 0, -168, -80, -140], top)
      line([0, -189, 0, 4], ink, 4)
    } else {
      curve(
        [
          [-77, -105],
          [-22, -98, -34, -38, -81, -52],
        ],
        ginger,
      )
      curve(
        [
          [81, -93],
          [24, -78, 61, -31, 81, -25],
        ],
        coal,
      )
      line([-37, -80, -54, -34, 52, -34, 40, -81], shade, 4)
    }
    let open = (play && active) || (pose === 'speak' && active) ? abs(sin(18.8 * t) + 0.2 * sin(30 * t)) : 0.05
    start(0, -295 + 5 * bop, 1, 0.07 * dir)
    maskFace(kind, blink, open)
    end()
    if (kind !== 0) {
      for (let q of [-1, 1]) {
        line([q * 12, -180, q * 20, -135 + dir * 5], '#786653', 3)
        dot(q * 20, -134 + dir * 5, 4, ink)
      }
    }
    if (play) {
      line([-59, -187, 52, -32], '#513839', 15)
      line([-59, -187, 52, -32], '#e48b47', 3)
      let a = -0.34 + 0.048 * dir,
        tx = -7,
        ty = -70
      let hx = tx + (153 + 16 * sin(t * 4)) * cos(a),
        hy = ty + (153 + 16 * sin(t * 4)) * sin(a)
      bodyline([74, -157, 103, -71, hx, hy], 38, cloth)
      start(tx, ty, 1, a)
      guitar(pose === 'rock')
      end()
      ell(hx, hy + 9, 19, 17, cat ? cream : skin, ink, 4)
      for (let j = 0; j < 3; j++) rect(hx - 18 + j * 10, hy - 15 - j * 2, 10, 23, 5, cat ? cream : skin, ink, 2)
      if (kind === 3) {
        line([-84, -144, -90, -130], ginger, 41)
        line([89, -124, 94, -103], coal, 35)
      }
      let py = -65 + sin(clock * 2) * 35,
        px = -25 + cos(clock * 2) * 5
      bodyline([-72, -166, -109, -103, px - 12, py], 43, cloth)
      if (kind === 3) line([-84, -143, -92, -130], ginger, 39)
      line([-99, -121, -106, -101], kind ? coal : ink, 36)
      ell(px, py, 22, 17, cat ? cream : skin, ink, 4, 0.36)
      line([px + 3, py - 5, px + 14, py + 2], '#b56a4e', 2)
    } else {
      for (let q of [-1, 1]) {
        let wave = pose === 'wave' && q === -1,
          award = pose === 'award',
          reach = pose === 'paw' && q === 1
        let xx = wave ? q * (145 + 25 * sin(clock * 1.4)) : q * (award ? 121 : reach ? 118 : 101),
          yy = wave ? -270 + 9 * dir : award ? -125 : reach ? -187 - 35 * bop : -12 + 5 * dir
        bodyline([q * 74, -165, q * 121, wave ? -166 : -86, xx, yy], 42, cloth)
        if (award && q === -1) {
          for (let z of [-1, 1]) ell(xx + z * 45, yy - 72, 25, 32, null, '#b67218', 10)
          rect(xx - 10, yy - 56, 20, 79, 7, gold, ink, 4)
          rect(xx - 48, yy + 15, 96, 23, 4, '#7c4121', ink, 4)
          curve(
            [
              [xx - 52, yy - 109],
              [xx - 50, yy + 29, xx + 52, yy - 109],
            ],
            grad(xx - 50, 0, xx + 52, 0, '#ee921f', '#fff49a', '#ffb12b'),
            ink,
            5,
          )
          rect(xx - 55, yy - 114, 110, 11, 4, gold, ink, 3)
          twinkle(xx + 36, yy - 101, 1.7 + sin(t * 8))
        }
        if (award && q === 1) {
          rect(xx - 52, yy - 96, 108, 138, 2, iv, ink, 4)
          rect(xx - 46, yy - 90, 96, 125, 1, null, '#ba6439', 2)
          type('榜首獎狀', xx, yy - 65, 20, ink)
          for (let j = 0; j < 5; j++) box(xx - 32, yy - 40 + 8 * j, 64, 2, '#ad8a66')
          box(xx + 18, yy + 7, 19, 18, red)
        }
        ell(xx, yy, 26, 25, cat ? cream : skin, ink, 4)
        if (cat) {
          dot(xx, yy + 5, 11, '#f2917e')
          for (let r = -1; r <= 1; r++) dot(xx + r * 12, yy - 12 + abs(r) * 4, 5, '#f2917e')
        }
      }
    }
    end()
    end()
  }

  // Sand layers and scenery move in different depth planes. Cars face right.
  const liveries = [
    ['#5aad88', '#236457', '資訊處理'],
    ['#e7bb7f', '#805435', '財稅行政'],
    ['#447bb4', '#243861', '衛生技術'],
    ['#ea513a', '#9c3640', ''],
    ['#ffcb49', '#d36424', ''],
  ]
  function desert(distance = 0, late = false) {
    box(
      0,
      0,
      W,
      H,
      grad(0, 0, 0, 460, ...(late ? ['#654576', '#e87d6a', '#ffd79a'] : ['#1289a5', '#75d1d2', '#ffe9b3'])),
    )
    let sunX = late ? 930 : 1000,
      sunY = late ? 270 : 138
    glow(sunX, sunY, 185, '#fff4aa99')
    dot(sunX, sunY, 79, '#fff5c2')
    for (let j = 0; j < 7; j++) {
      let x = mod(229 * j - distance * 0.024 - t * 8, 1630) - 200,
        y = 75 + rand(j) * 170
      start(x, y, 0.55 + rand(j + 32) * 0.93)
      curve(
        [
          [-100, 7],
          [-78, -4, -46, 0, -35, -8],
          [-27, -36, 1, -46, 29, -18],
          [42, -25, 73, -16, 77, -3],
          [136, -3, 142, 7],
        ],
        '#fffae9b0',
      )
      line([12, 16, 127, 16], '#fff6deaa', 4)
      end()
    }
    for (let j = 0; j < 12; j++) {
      let x = mod(j * 171 - distance * 0.06, 2052) - 300,
        y = 210 + rand(j + 13) * 120
      poly(
        [x - 180, 401, x, y + 67, x + 24, y, x + 112, y - 2, x + 155, y + 83, x + 282, 400],
        late ? '#985464' : '#a57768',
      )
      poly(
        [x - 80, 378, x + 28, y, x + 95, y, x + 66, y + 31, x + 64, y + 81, x + 6, y + 93],
        late ? '#c26556' : '#d78b5b',
      )
      line([x + 20, y + 1, x + 108, y - 1], '#ffc37d', 5)
    }
    for (let j = 0; j < 7; j++) {
      let x = mod(j * 340 - distance * 0.16, 2380) - 480
      curve(
        [
          [x - 160, 415],
          [x + 85, 230 + 70 * rand(j), x + 365, 378],
          [x + 495, 408],
          [x + 495, 485],
          [x - 160, 485],
        ],
        j % 2 ? '#e5a463' : '#f6bd71',
      )
    }
    box(0, 393, W, 327, grad(0, 390, 0, 720, '#ffcf81', '#ee9a51', late ? '#b75946' : '#d17a40'))
    for (let j = 0; j < 117; j++) {
      let a = rand(j + 400),
        y = 398 + 324 * a,
        x = mod(rand(j) * 1650 - distance * (0.38 + a * 0.92), 1650) - 150,
        w = (18 + 105 * rand(j + 17)) * (0.55 + a)
      poly([x, y, x + w, y - 2, x + w * 0.8, y + 1 + 4 * a, x - 26, y + 3], j % 3 ? '#ffc078b0' : '#ab542f61')
    }
    for (let j = 0; j < 6; j++) {
      let x = mod(j * 372 - distance * 0.4, 2232) - 90
      start(x, 404, 0.4 + rand(j) * 0.51)
      line([0, 0, 0, -95], '#4b7358', 14)
      line([-1, -45, -28, -45, -28, -76], '#4b7358', 11)
      line([3, -29, 22, -29, 22, -51], '#4b7358', 9)
      line([-2, -95, -2, -5], '#84a960', 4)
      end()
    }
  }
  function tire(x, y, angle) {
    start(x, y, 1, angle)
    dot(0, 0, 49, '#172334', '#091826', 5)
    for (let j = 0; j < 16; j++) {
      c.rotate(PI / 8)
      rect(-6, -52, 12, 8, 2, '#1e2a39')
    }
    dot(0, 0, 33, '#253447', '#819698', 4)
    dot(0, 0, 27, '#131e2a')
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3)
      poly([-4, -30, 6, -30, 3, -6, -3, -6], '#90a1a2')
    }
    dot(0, 0, 11, '#36434c', iv, 2)
    dot(0, 0, 5, gold)
    end()
  }
  function car(x, y, k, id, ride = true, rise = 0, wings = 0, pitch = 0) {
    let [col, side, name] = liveries[id],
      s = ride ? sin(t * 31 + id * 10) + sin(t * 23 + id) * 1.5 : 0,
      boxy = id === 2
    start(x, y, k)
    ell(0, -2, 212, 14, '#61291b46')
    if (ride && rise < 60) {
      for (let j = 0; j < 28; j++) {
        let age = mod(t * 1.47 + j * 0.373, 1),
          sx = -140 - age * (220 + 210 * rand(j)),
          sy = -10 - age * (20 + 87 * rand(j + 5))
        ell(sx, sy, 13 + age * 81, 13 + age * 46, 'rgba(255,221,157,' + (1 - age) * 0.42 + ')')
      }
      for (let j = 0; j < 32; j++) {
        let u = mod(t * 2.2 + j * 0.23, 1)
        dot(
          -143 - u * 358,
          -55 * sin(PI * u) * (rand(j) * 1.6),
          1 + rand(j + 2) * 3.5,
          j % 3 ? '#ffdd8d' : '#803e27',
        )
      }
    }
    start(0, -rise, 1, pitch)
    start(0, s, 1, s * 0.003)
    if (wings > 0.01) {
      start(0, -90, 1, -0.14)
      c.scale(wings, 1)
      poly([81, -8, -188, -84, -250, -95, -223, -67, -72, -8], iv, ink, 5)
      end()
    }
    let roof = boxy ? -216 : id === 1 ? -178 : -193
    curve(
      [
        [-211, -54],
        [-212, -138],
        [-198, roof + 19],
        [-187, roof, -152, roof],
        [boxy ? 82 : 20, roof],
        [74, roof + 3, 132, -130],
        [199, -117],
        [226, -112, 226, -79],
        [221, -44],
        [189, -38],
        [-180, -38],
      ],
      col,
      ink,
      7,
    )
    poly([-208, -94, 166, -93, 225, -101, 218, -48, -207, -48], side)
    if (id === 1)
      for (let j = 0; j < 5; j++) {
        let m = -200 + j * 83
        poly([m, -107, m + 35, -137, m + 69, -122, m + 78, -89, m + 32, -68], '#95643eaa')
      }
    poly([-186, roof + 26, -152, roof + 11, -60, roof + 11, -60, -137, -188, -137], ink, ink, 4)
    poly([-184, roof + 28, -155, roof + 17, -83, roof + 17, -123, -143, -184, -143], '#568b96')
    poly([-44, roof + 10, boxy ? 76 : 21, roof + 10, 85, roof + 25, 122, -133, -44, -133], ink, ink, 5)
    poly([-37, roof + 14, 17, roof + 14, -4, -138, -37, -138], '#578994')
    poly([57, roof + 17, 86, roof + 32, 110, -138, 76, -138], '#5f949c')
    if (k > 0.55) {
      let hy = (roof - 133) / 2 + 2
      ell(24, hy, 19, 20, id === 0 ? skin : iv, ink, 3)
      curve(
        [
          [5, hy + 1],
          [0, hy - 23, 24, hy - 24],
          [48, hy - 21, 44, hy - 8],
          [28, hy - 11, 5, hy + 1],
        ],
        ink,
      )
      rect(23, hy - 6, 23, 10, 4, ink)
      line([27, hy - 4, 36, hy - 4], '#8ccee0', 2)
    }
    let cover = boxy ? 95 : 60
    rect(-189, roof - 17, 189 + cover, 15, 4, ink)
    rect(-147, roof - 36, 129, 24, 9, '#384450', ink, 4)
    for (let j = 0; j < 9; j++) line([-138 + j * 14, roof - 33, -133 + j * 14, roof - 18], ink, 4)
    rect(1, roof - 29, cover - 2, 17, 3, iv, ink, 4)
    line([-50, -131, 120, -129, 200, -115], iv, 3)
    line([-60, -128, -60, -63, 84, -63, 91, -130], '#111f31ba', 2)
    rect(-44, -122, 21, 5, 2, ink)
    rect(80, -148, 30, 14, 4, side, ink, 3)
    rect(-214, -123, 19, 30, 3, red, ink, 4)
    poly([177, -108, 219, -106, 225, -83, 194, -84], iv, ink, 4)
    rect(182, -62, 55, 24, 6, ink)
    rect(-218, -62, 54, 25, 6, ink)
    rect(-78, -56, 163, 14, 5, ink)
    for (let xx of [-143, 146]) {
      c.beginPath()
      c.arc(xx, -51, 59, PI, TAU)
      fill(ink)
      stroke(ink, 6)
    }
    if (name) type(name, 5, -93, 33, 'white', 'center', 900, 137, ink, 2.4)
    if (ride) glow(217, -95, 42, '#fff8c9ad')
    if (wings > 0) {
      start(0, -58)
      c.scale(wings, 1)
      poly([99, -7, -70, -10, -269, 39, -313, 57, -284, 65, 27, 26], iv, ink, 5)
      poly([80, 2, -90, 16, -280, 56, -240, 59, 17, 27], '#87a7b2')
      poly([-314, 59, -350, 3, -336, -2, -268, 44], red, ink, 4)
      for (let off of [0, 111]) {
        let xx = -199 + off,
          yy = 61 - off * 0.15
        glow(xx - 40, yy, 68, '#6cf5ffac')
        poly([xx - 43, yy - 12, xx - 115 + cos(51 * t) * 16, yy, xx - 43, yy + 11], '#8cf4ff')
        rect(xx - 49, yy - 17, 81, 36, 13, '#d9edef', ink, 4)
        ell(xx + 29, yy, 11, 18, ink, '#9eabb6', 3)
      }
      end()
    }
    end()
    for (let z of [-143, 146]) tire(z, -50, ride ? t * 16 + id : 0)
    end()
    end()
  }
  function arch(x, y, k, title) {
    start(x, y, k)
    for (let q of [-1, 1]) {
      rect(q * 466 - 26, -373, 52, 373, 4, red, ink, 6)
      rect(q * 466 - 48, -26, 96, 32, 6, ink)
    }
    rect(-504, -402, 1008, 115, 9, ink, ink, 4)
    rect(-393, -393, 786, 97, 4, iv)
    for (let z of [-1, 1])
      for (let j = 0; j < 16; j++)
        if (((j % 4) + floor(j / 4)) % 2) box(z * 444 - 46 + 23 * (j % 4), -390 + 23 * floor(j / 4), 23, 23, iv)
    type(title, 0, -348, 61, ink, 'center', 900, 735)
    end()
  }
  function position(n) {
    let x = 65,
      y = 58
    start(x, y)
    poly([-20, -16, 196, -16, 179, 62, -36, 62], ink)
    poly([-15, -9, 54, -9, 38, 55, -29, 55], gold)
    type('P' + n, 13, 21, 32, ink)
    type('資訊處理', 114, 21, 26, iv)
    end()
  }
  function shops(cat) {
    box(0, 0, W, H, grad(0, 0, 0, 650, cat ? '#acd9c8' : '#ffca83', '#ffe9b9'))
    for (let j = 0; j < 19; j++) box(71 * j, 0, 3, H, '#6b3a3230')
    for (let q of [0, 1]) {
      start(33 + q * 837, 25)
      rect(0, 0, 377, 540, 9, '#8c503b', ink, 6)
      rect(20, 20, 337, 500, 3, '#e7a568')
      for (let j = 0; j < 3; j++) {
        box(15, 177 + j * 160, 347, 16, '#804634')
        if (cat) {
          for (let a = 0; a < 4; a++) {
            start(67 + a * 81, 129 + j * 160)
            rect(-31, -40, 62, 86, 7, [teal, red, gold, '#6486a8'][(j + a) % 4], ink, 4)
            ell(0, -39, 31, 6, cream, ink, 3)
            dot(0, 10, 11, iv)
            for (let z = -1; z <= 1; z++) dot(z * 12, -5 + abs(z) * 3, 4, iv)
            end()
          }
        }
      }
      if (!cat) {
        for (let j = 0; j < 3; j++) {
          start(77 + j * 111, 227 + (j % 2) * 86, 0.84, -PI / 2 + 0.08 * sin(t * 2 + j))
          guitar(j % 2)
          end()
        }
      }
      end()
    }
    box(0, 570, W, 150, '#b56b40')
    for (let j = 0; j < 13; j++) line([655 + (j - 6) * 137, 570, 640 + (j - 6) * 231, 720], '#804634', 4)
    let title = cat ? '喵布布貓咪商店' : '林三花吉他教室'
    rect(436, 28, 410, 74, 18, cat ? teal : red, ink, 6)
    type(title, 641, 62, 39, iv)
    if (cat) {
      person(612, 289, 1.36, 1, 'paw')
      let a = 0.45 * sin(t * 3.9)
      start(846, 0, 1, a)
      line([0, 0, 0, 269], ink, 4)
      dot(0, 277, 39, red, ink, 6)
      dot(-12, 261, 8, iv)
      dot(0, 327, 12, gold, ink, 3)
      end()
      box(0, 623, 1280, 120, '#915034')
      rect(-8, 606, 1300, 27, 6, '#edb172', ink, 5)
    } else person(588, 282, 1.29, 2, 'play')
  }
  function shirts() {
    box(0, 0, W, H, grad(0, 0, 900, H, '#ffcf69', '#f79549'))
    for (let j = 0; j < 24; j++) {
      start(640, 330, 1, (j * PI) / 12 + t * 0.04)
      poly([0, 0, 930, -31, 930, 27], '#ffde765a')
      end()
    }
    for (let j = 0; j <= 1; j++) {
      start(348 + 575 * j, 341 + sin(3 * t + j * 2) * 14, 0.95 + 0.035 * sin(t * 2 + j * PI), j ? 0.058 : -0.045)
      poly(
        [
          -173, -221, -65, -256, 62, -256, 169, -221, 272, -99, 180, -31, 151, -81, 160, 245, -160, 245, -150, -81,
          -187, -31, -272, -99,
        ],
        red,
        ink,
        8,
      )
      curve(
        [
          [-64, -254],
          [-12, -154, 64, -254],
        ],
        '#9c2831',
        ink,
        5,
      )
      line([-145, 223, 142, 223], '#ac2830', 4)
      if (!j) {
        car(0, 28, 0.61, 0, false)
        type('資訊處理', 0, 80, 60, iv)
        type('Information Processing', 0, 136, 22, iv)
      } else ['隊長　鋒兄', '副隊長　喵布布', '隊員　林三花'].forEach((s, i) => type(s, 0, -94 + i * 73, 34, ink))
      end()
    }
    tag(75, 68, '資訊處理車隊', '限量潮 T', iv, 0.86)
  }
  function racers(x, y, id) {
    for (let j = 0; j <= id; j++) {
      start(x + 135 * (j - id * 0.5), y + 5 * sin(3 * t + j * 2), 0.77)
      for (let q of [-1, 1]) {
        bodyline([q * 29, 176, q * 38, 283], 36, '#a98c68')
        rect(q * 42 - 29, 274, 58, 29, 9, ink)
        bodyline([q * 55, 85, q * 71, 164], 28, '#d1b17d')
      }
      rect(-62, 63, 124, 136, 26, '#d6b27c', ink, 5)
      rect(-44, 81, 88, 89, 10, '#9a7c55', ink, 4)
      for (let a = 0; a < 3; a++) rect(-42 + a * 29, 119, 25, 40, 4, '#bfa06e', ink, 3)
      rect(-58, -42, 116, 116, 44, id === 1 ? coal : cream, ink, 6)
      rect(-51, -9, 102, 30, 14, ink)
      line([-33, -2, -10, -2], '#97d8ed', 5)
      for (let z = -1; z < 2; z++) line([z * 13, 37, z * 13, 54], ink, 3)
      end()
    }
  }
  function rally() {
    if ((t >= 55.42 && t < 65.52) || (t >= 75.52 && t < 85.6)) {
      shops(t > 70)
      return
    }
    if (t >= 95.8 && t < 104.43) {
      shirts()
      return
    }
    if ((t >= 25.12 && t < 45.36) || t >= 146.36) {
      let awards = t > 140,
        last = t >= 161.375
      desert(10 * t, last)
      if (last) {
        let a = smo((t - 163.23) * 1.45)
        if (t < 164.03) {
          person(475, 219, 1.28, 0, 'rock')
          person(930, 297, 1, 1, 'rock', 1)
        } else {
          person(691, 246, 1.32, 0, 'idle')
          person(911, 277, 1.13, 1, 'idle')
          bodyline([578, 430, 681, 540, 898, 492], 56, red)
          ell(899, 490, 32, 24, skin, ink, 4)
          bodyline([1006, 429, 948, 528, 727, 488], 45, iv)
          dot(730, 485, 25, iv, ink, 4)
          twinkle(1098, 201, 2.3 + 0.4 * sin(7 * t))
          twinkle(1035, 125, 1.6)
        }
        box(0, 0, 535, 720, grad(0, 0, 535, 0, '#4b2344bd', '#4e1b3100'))
        type('高考三級資訊處理', 209, 158, 36, iv, 'center', 900, 360, ink, 7)
        type('榜首', 206, 265, 118, gold, 'center', 900, 385, ink, 10)
        type('金榜題名', 205, 380, 58, iv, 'center', 900, 380, ink, 8)
        type('鋒兄小劇場', 205, 461, 38, iv, 'center', 900, 350, ink, 6)
        if (t > 165) type('完', 206, 556, 55, gold, 'center', 900, 230, ink, 8)
        return
      }
      if (t >= 151.31) {
        let v = t < 156.33 ? 1 : 2
        car(795 + sin(t) * 15, 530, 1.87, v, false)
        racers(428, 359, v)
      } else if (awards || t < 30.48) {
        car(654, 521, 1.62, 0, false)
        person(290, 248, awards ? 0.78 : 0.88, 1, 'wave', 1)
        person(967, 254, 0.85, 2, 'wave', 3)
        person(625, 170, 1.06, 0, awards ? 'award' : 'wave')
      } else {
        let n = t < 35.8 ? 0 : t < 40.55 ? 1 : 2
        car(950, 492, 1.3, 0, false)
        person(505, 268, 1.63 + 0.08 * cos(t), n, 'wave')
        for (let j = 0; j < 4; j++)
          twinkle(854 + sin(j * 18) * 261, 172 + cos(j) * 63, 0.7 + abs(sin(t * 2 + j)) * 1.6)
      }
      if (awards) flakes(70, 0)
      return
    }
    if (t < 10) {
      let go = smo((t - 2.5) / 3.2)
      desert(go * 900 + max(0, t - 5.7) * 590)
      if (t < 6.3) {
        arch(640 - go * 1710, 476, 0.96, '高考三級越野拉力賽')
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 12; i++)
            car(i * 128 - 33 + j * 22 - go * 335, 370 + j * 26, 0.235 + j * 0.024, 3 + ((i + j) % 2), go > 0.06)
      } else {
        for (let j = 0; j < 12; j++) car(140 * j - mod(233 * t, 1500), 448 + 14 * (j % 3), 0.42, 3 + (j % 2))
      }
      car(980 - go * 72 + sin(t) * 44, 476, 0.76, 1, t > 2.5)
      car(322 - go * 162 + sin(t + 2) * 44, 515, 0.89, 2, t > 2.5)
      car(622 + go * 132 + sin(t + 1) * 25, 609, 1.06, 0, t > 2.5)
      return
    }
    if (t < 25.12) {
      let id = t < 15.1 ? 0 : t < 19.94 ? 1 : 2,
        dt = t - [10, 15.1, 19.94][id]
      desert(t * 1120)
      car(568 + sin(dt * 1.25) * 62 + 76 * smo(dt * 1.2), 566, 1.69 + 0.37 * smo(dt / 4.6), id)
      for (let j = 0; j < 9; j++) {
        let x = 1280 - mod(t * 2500 + j * 541, 1530)
        line([x, 631 + j * 11, x + 180, 631 + j * 11], '#ffce77', 5)
      }
      return
    }
    let sprint = t >= 104.43,
      dist = t * (sprint ? 1130 : 730)
    desert(dist, t > 114 && t < 122)
    if (!sprint) {
      let st = t < 55 ? 0 : t < 75 ? 1 : 2,
        dt = t - [45.36, 65.52, 85.6][st],
        a = st === 1 ? 2 : 1
      let zoom = 0.92 + 0.41 * smo((dt - 3) / 4.1)
      start(640 - zoom * (635 - 154 * smo((dt - 3) / 4.1)), 470 - zoom * 470, zoom)
      car(985 + 38 * sin(t), 425, 0.72, a)
      car(688 + 48 * cos(t), 472, 0.78, 3 - a)
      for (let j = 0; j < [4, 2, 0][st]; j++)
        car(185 + j * 159 + cos(t * 1.3 + j) * 44, 413 + 29 * (j % 2), 0.53, 3 + (j % 2))
      car(171 + st * 73 + 177 * smo(dt / 7) + 24 * sin(t * 2), 592, 1.05, 0)
      end()
      position([7, 5, 3][st])
      return
    }
    let pass = smo((t - 106) / 5.6),
      wing = smo((t - 122) / 2.95),
      up = smo((t - 124.44) / 3.67),
      lift = (225 + sin(t * 2.1) * 9) * up * (1 - 0.76 * smo((t - 137.7) / 3.8)),
      lead = smo((t - 133.75) / 5.6),
      coast = smo((t - 140.25) / 4.52)
    let archX = 1464 - (t - 137.9) * 230
    if (t > 136.4 && t < 147) arch(archX, 563, 1.11, '終點　FINISH')
    let angle =
      -0.19 * sin(sat((t - 124) / 4.7) * PI) + up * 0.042 * sin(t * 1.7) + 0.1 * sin(PI * sat((t - 137) / 4.5))
    car(677 - 388 * pass + cos(t * 1.2) * 54 + 100 * coast, 420, 0.74, 2)
    car(1020 - 174 * pass + 35 * cos(t) - 247 * lead + coast * 94, 481, 0.91, 1)
    car(
      245 + pass * 253 + 65 * sin(t * 0.91) + lead * 382 + coast * 55,
      588,
      1.08 + 0.07 * sin(t * 0.88),
      0,
      true,
      lift,
      wing,
      angle,
    )
    if (t >= 141.2) {
      flakes(79, 0)
    } else position(t >= 138 ? 1 : t > 109.5 ? 2 : 3)
  }

  // Taipei concert. Twelve hand-built sets, animated on the same clock as the original soundtrack.
  const tour = [
    [0, '台北 101'],
    [9.95, '臺北市政府'],
    [28.48, '宮城秋色'],
    [42.4, '臺北市立動物園'],
    [62.83, '兒童新樂園'],
    [75.12, '士林夜市'],
    [93.33, '貓空纜車'],
    [106.6, '中正紀念堂'],
    [125.92, '山城夕照'],
    [142.24, '廟埕'],
    [156.38, '北投溫泉'],
    [169.4, '臺北市政府'],
  ]
  const takes = [
    [0, 0],
    [4.02, 1],
    [6.69, 2],
    [9.95, 3],
    [15.2, 4],
    [18.67, 1],
    [21.33, 2],
    [25.84, 0],
    [28.48, 3],
    [32.98, 4],
    [35.52, 1],
    [38.35, 2],
    [42.4, 0],
    [47.92, 3],
    [50.5, 1],
    [53.42, 2],
    [58.4, 4],
    [62.83, 3],
    [66.88, 2],
    [69, 4],
    [71.64, 1],
    [75.12, 0],
    [79.92, 2],
    [83.5, 4],
    [85.46, 3],
    [89.98, 1],
    [93.33, 0],
    [96.2, 4],
    [100.66, 2],
    [103.25, 1],
    [106.6, 3],
    [111.04, 2],
    [114.68, 1],
    [117.25, 4],
    [121.83, 0],
    [125.92, 3],
    [130.68, 1],
    [134.02, 0],
    [138.4, 2],
    [142.24, 3],
    [146.08, 4],
    [149.33, 2],
    [153.8, 0],
    [156.38, 4],
    [159.5, 1],
    [163.44, 0],
    [166.75, 2],
    [169.4, 3],
  ]
  function skyscraper(x, y, k) {
    start(x, y, k)
    rect(-42, -104, 84, 141, 3, '#205670', ink, 3)
    line([0, -480, 0, -373], ink, 6)
    line([0, -469, 0, -418], iv, 2)
    rect(-14, -413, 28, 63, 0, '#1e526c')
    rect(-24, -379, 48, 50, 0, '#387684')
    for (let i = 0; i < 8; i++) {
      let h = -358 + i * 35
      poly([-45, h, 45, h, 35, h + 37, -35, h + 37], '#367384', ink, 3)
      poly([-39, h + 2, -4, h + 2, -4, h + 34, -30, h + 34], '#4da6a5')
      for (let j = 1; j < 5; j++) line([-39 + j, h + j * 7, 39 - j, h + j * 7], '#96d7cf', 1.7)
      for (let j = -2; j <= 2; j++) line([j * 15, h, j * 12, h + 34], '#224958', 1)
    }
    dot(0, -475, 3 + abs(sin(t * 4)) * 2, '#ff5d49')
    end()
  }
  function trees(x, y, k = 1, fall = false) {
    start(x, y, k)
    rect(-10, -124, 20, 140, 2, '#6f4638')
    for (let j = 0; j < 4; j++) {
      let a = sin(j * 9 + t * 0.8)
      ell(
        42 * cos(j * 3.5) + a * 3,
        -84 - 29 * j,
        46 + j * 3,
        65,
        fall ? ['#c75230', '#df802d', '#f3a02d', '#ffcd52'][j] : ['#145354', '#147361', '#339564', '#74b958'][j],
      )
    }
    end()
  }
  function skyline(night, dx) {
    for (let layer = 0; layer < 2; layer++) {
      for (let j = 0; j < 29; j++) {
        let x = mod(j * 64 - dx * (1 + layer), 1856) - 130,
          y = 485 - 155 * rand(j * 3.8 + layer) - layer * 3
        let sw = night ? ['#72537c', '#493d69', '#3a3056', '#1b3353'] : ['#8eb6bb', '#719eae', '#507790', '#346982']
        rect(x, y, 70, 270, 1, sw[layer * 2 + (j % 2)])
        box(x + 51, y, 12, 260, '#16314736')
        box(x + 8, y - 9, 23, 10, sw[layer * 2 + (j % 2)])
        for (let m = 0; m < 4; m++)
          for (let r = 0; r < 9; r++)
            if ((r * 7 + j * m) % 4)
              box(x + 6 + m * 11, y + 11 + r * 17, 6, 8, night ? (r % 3 ? '#ffdf9d' : '#fc9074') : '#b6dbd9')
      }
    }
  }
  function roof(x, y, k, color = '#e57e2a', walls = true) {
    start(x, y, k)
    if (walls) {
      rect(-175, 0, 350, 209, 3, '#9c3028', ink, 4)
      for (let j = -3; j <= 3; j++) {
        rect(-15 + j * 49, 67, 31, 130, 3, '#4e2d31', gold, 3)
        box(-19 + j * 49, 21, 39, 26, '#236567')
      }
    }
    curve(
      [
        [-238, 1],
        [-155, 14, -104, -68, -88, -88],
        [89, -88],
        [155, -4, 240, 1],
        [222, 26, 203, 28],
        [0, 42, -210, 28],
      ],
      color,
      ink,
      5,
    )
    for (let j = -14; j <= 14; j++) {
      curve(
        [
          [j * 6, -82],
          [j * 9, -32, j * 15, 16],
        ],
        null,
        '#59260d5a',
        3,
      )
    }
    curve(
      [
        [-238, 0],
        [-195, 30, 0, 24],
        [182, 30, 238, 1],
      ],
      null,
      '#ffcd53',
      7,
    )
    line([-114, -96, -95, -86, 95, -86, 112, -96], gold, 6)
    box(-191, 35, 382, 16, '#643530')
    end()
  }
  function lamp(x, y, k) {
    start(x, y, k, 0.1 * sin(t * 2.5 + x))
    line([0, -48, 0, 72], '#faba4c', 4)
    glow(0, 0, 100, '#ff873b80')
    rect(-24, -44, 48, 89, 9, '#633126')
    ell(0, 0, 43, 40, '#ea412d', '#672921', 4)
    ell(0, 0, 26, 39, '#ff6d35')
    ell(0, 0, 14, 39, '#ffaf4e')
    line([-31, -24, 31, -24], gold, 3)
    line([-31, 24, 31, 24], gold, 3)
    end()
  }
  function gardenWalk() {
    box(-300, 508, 2000, 250, grad(0, 500, 0, 720, '#f6e5b9', '#cd9c76'))
    for (let i = -9; i <= 9; i++) line([640 + i * 119, 508, 640 + i * 246, 780], '#8457434d', 3)
    for (let j = 1; j < 5; j++) line([-280, 509 + 11 * j * j, 1600, 509 + 11 * j * j], '#84574350', 2)
  }
  function festival(id) {
    if (id === 4) {
      start(380, 268)
      for (let z of [-1, 1]) line([0, 0, z * 112, 292], ink, 16)
      for (let r of [201, 224]) dot(0, 0, r, null, '#2b5d70', 6)
      for (let j = 0; j < 16; j++) {
        let a = (j * TAU) / 16 + t * 0.17,
          x = 214 * cos(a),
          y = 214 * sin(a)
        line([0, 0, x, y], '#2b5d70', 3)
        line([x, y, x - 18, y + 25, x + 18, y + 25, x, y], ink, 3)
        rect(x - 24, y + 17, 48, 41, 11, [red, gold, teal, '#9a608c'][j % 4], ink, 4)
        rect(x - 17, y + 21, 34, 15, 4, iv)
      }
      dot(0, 0, 35, red, ink, 5)
      dot(0, 0, 15, iv)
      end()
      for (let j = 0; j < 3; j++) {
        let x = 756 + j * 204
        box(x - 90, 353, 180, 200, iv)
        poly([x - 112, 358, x, 201, x + 112, 358], j % 2 ? teal : red, ink, 3)
        for (let z = 0; z < 5; z++) box(x - 84 + z * 36, 359, 18, 145, j % 2 ? '#74babc' : '#ff988a')
        line([x, 200, x, 150], ink, 4)
        poly([x, 150, x + 62, 169, x, 187], gold)
      }
      rect(724, 239, 439, 85, 34, '#116174', ink, 6)
      type('兒童新樂園', 943, 277, 51, iv)
    } else {
      box(-120, -40, 1550, 700, '#1b1841')
      skyline(true, 20)
      let signs = ['雞排', '蚵仔煎', '珍奶', '豆花', '臭豆腐', '鹽酥雞']
      for (let j = 0; j < 6; j++) {
        let x = j < 3 ? -5 + j * 160 : 795 + (j - 3) * 172,
          y = 110 + 70 * rand(j)
        box(x, y, 191, 490, ['#362753', '#292647', '#143a4f'][j % 3])
        let col = ['#fd549c', '#37efdb', '#ffbe4a'][j % 3]
        rect(x + 5, y - 25, 85, 215, 5, ink, col, 4)
        signs[j].split('').forEach((a, i) => type(a, x + 48, y + 17 + i * 58, 42, col))
        rect(x - 8, 384, 175, 115, 7, '#f78739', ink, 4)
        box(x - 5, 409, 167, 40, '#ffca68')
        poly([x - 28, 391, x + 4, 315, x + 155, 315, x + 188, 391], col, ink, 5)
        for (let r = 0; r < 4; r++)
          poly([x + 8 + r * 37, 316, x + 23 + r * 37, 316, x + 5 + r * 52, 389, x - 17 + r * 52, 389], iv)
        lamp(x + 101, 274, 0.64)
      }
      glow(644, 130, 340, '#e72fa44a')
      rect(369, 50, 542, 121, 18, '#222248', '#5bf2f6', 6)
      rect(379, 61, 521, 99, 13, null, '#bb337f', 3)
      type('士 林 夜 市', 640, 106, 65, '#fffacb', 'center', 900, 480, '#fb3885', 9)
    }
  }
  function setB(i, p) {
    let night = i === 5 || i === 9,
      evening = i === 8 || i === 2 || i === 9,
      dx = 32 * sin(t * 0.32)
    box(
      0,
      0,
      W,
      H,
      grad(0, 0, 0, 520, ...(evening ? ['#544e94', '#f7866c', '#ffd184'] : ['#228ab9', '#8ddedf', '#fff0c7'])),
    )
    let sx = i % 2 ? 308 : 983
    glow(sx, 142, 188, '#fff0bdc1')
    dot(sx, 142, 74, '#fff4cb')
    for (let j = 0; j < 7; j++) {
      let x = mod(249 * j - 16 * t, 1700) - 180,
        y = 40 + rand(j + 11) * 196
      curve(
        [
          [x - 90, y],
          [x - 65, y - 17, x - 36, y - 9, x - 20, y - 18],
          [x + 6, y - 66, x + 44, y - 34, x + 54, y - 12],
          [x + 114, y - 12, x + 131, y],
        ],
        '#fffce1a6',
      )
    }
    for (let z = 0; z < 3; z++)
      for (let j = 0; j < 7; j++) {
        let x = j * 262 - 170 + z * 59 + dx
        poly(
          [
            x - 260,
            538,
            x - 232,
            396 + z * 23,
            x - 81,
            325 + z * 21,
            x,
            258 + z * 54 + 54 * rand(j),
            x + 259,
            433,
            x + 280,
            540,
          ],
          ['#749cad', '#5b9290', '#427f77'][z],
        )
      }
    gardenWalk()
    start(dx * 0.7, 0)
    if (i === 0 || i === 8) {
      skyline(i === 8, dx)
      skyscraper(949 - dx, 472, 0.92)
      box(-100, 518, 1540, 260, i === 8 ? '#905359' : '#6d899a')
      for (let j = -1; j < 14; j++) line([j * 108, 440, j * 108, 529], ink, 7)
      line([-100, 441, 1520, 441], ink, 10)
      line([-100, 439, 1520, 439], iv, 3)
      if (i === 0) {
        ell(638, 668, 540, 117, null, '#f7ca61', 12)
        line([562, 596, 515, 741], '#ffebaf', 30)
        line([711, 596, 757, 741], '#ffebaf', 30)
        line([551, 661, 728, 661], '#ffebaf', 29)
      } else {
        for (let x of [-63, 5, 62, 1190, 1290]) trees(x, 560, 1.3 + rand(x))
      }
    } else if (i === 1 || i === 11) {
      skyline(false, dx)
      gardenWalk()
      box(-130, 0, 1140, 505, '#e9dfc5')
      for (let j = 0; j < 10; j++) rect(-60 + j * 107, -65, 95, 190, 1, '#4e8e9c', '#284257', 4)
      rect(60, 228, 838, 275, 3, '#263b4b')
      for (let j = 0; j < 13; j++) rect(84 + j * 61, 252, 47, 243, 1, '#49808b')
      for (let j = 0; j < 6; j++) rect(72 + j * 149, 223, 50, 277, 4, '#c9bda4', ink, 2)
      box(3, 118, 972, 114, '#f6efd9')
      box(0, 221, 978, 9, '#998264')
      type('臺 北 市 政 府', 472, 152, 46, '#82542c')
      type('TAIPEI CITY HALL', 472, 200, 21, '#7a5029')
      for (let j = 0; j < 4; j++) trees(986 + j * 104, 507, 0.63 + rand(j) * 0.6)
      for (let j = 0; j < 5; j++) box(-100, 495 + j * 10, 1130, 8, j % 2 ? '#a49882' : '#ebddbd')
    } else if (i === 2 || i === 9) {
      box(-170, 307, 1700, 212, '#ba4234')
      for (let j = -1; j < 2; j++)
        roof(640 + j * 570, 234 + abs(j) * 65, j ? 1.25 : 1.38, i === 2 ? '#eb882c' : '#276366')
      if (i === 9) for (let j = 0; j < 11; j++) lamp(j * 124 + 8, 119 + 39 * sin(j * 0.7), 0.8 + rand(j) * 0.4)
      else for (let x of [-55, 79, 1205, 1327]) trees(x, 499, 2.13, true)
    } else if (i === 3) {
      for (let x = 0; x < 17; x++) trees(-11 + x * 90, 500, 1.4 + rand(x) * 1.1)
      for (let j = 0; j < 3; j++) {
        let x = 642 + (j - 1) * 368
        rect(x - 124, 260, 248, 243, 12, '#503635', ink, 6)
        rect(x - 94, 285, 188, 222, 62, '#215751')
        rect(x - 83, 344, 166, 167, 55, '#72b06a')
      }
      curve(
        [
          [84, 317],
          [132, -14, 1139, -15, 1205, 317],
          [1133, 317],
          [1052, 71, 220, 71, 147, 317],
        ],
        '#904824',
        ink,
        6,
      )
      rect(254, 91, 772, 131, 32, '#4f392b', gold, 6)
      type('臺北市立動物園', 639, 132, 51, iv)
      type('TAIPEI  ZOO', 639, 184, 25, gold)
      for (let x of [164, 1108]) {
        start(x, 344 + 9 * sin(3 * t + x), 0.94)
        dot(-53, -50, 27, ink)
        dot(53, -50, 27, ink)
        ell(0, 0, 76, 62, cream, ink, 4)
        for (let q of [-1, 1]) {
          ell(q * 31, -4, 19, 25, ink, null, 1, q * 0.45)
          dot(q * 29, -6, 5, iv)
        }
        ell(0, 17, 10, 7, ink)
        curve(
          [
            [-16, 27],
            [0, 40, 16, 27],
          ],
          null,
          ink,
          4,
        )
        end()
      }
    } else if (i === 4 || i === 5) festival(i)
    else if (i === 6) {
      skyscraper(975, 356, 0.35)
      for (let j = 0; j < 15; j++)
        curve(
          [
            [-160, 334 + j * 22],
            [231, 153 + j * 19, 510, 523 + j * 21, 851, 355 + j * 17],
            [1230, 216 + j * 26, 1500, 311 + j * 18],
            [1600, 693],
            [-160, 693],
          ],
          j % 2 ? '#337a56' : '#9abc54',
        )
      for (let z = 0; z < 2; z++) {
        line([-190, 9 + z * 69, 1540, 250 + z * 69], ink, 3)
        for (let j = 0; j < 4; j++) {
          let x = mod(450 * j + 49 * t * (z ? 1 : -1) + z * 209, 1800) - 194
          start(x, 36 + x * 0.139 + z * 69, 0.68 + z * 0.24, 0.04 * sin(t * 2 + j))
          line([0, 0, 0, 32], ink, 6)
          rect(-62, 30, 124, 91, 21, red, ink, 6)
          rect(-55, 43, 110, 52, 12, '#28566a', ink, 4)
          line([0, 44, 0, 95], iv)
          line([-39, 54, -19, 54], '#86deed', 6)
          end()
        }
      }
      box(-76, 572, 1500, 168, '#a16643')
      for (let j = -1; j < 14; j++) line([j * 109, 440, j * 109, 577], ink, 6)
      line([-100, 445, 1430, 445], '#663423', 13)
    } else if (i === 7) {
      for (let q of [-1, 1]) {
        roof(632 + q * 523, 296, 1.04)
        for (let j = 0; j < 4; j++) trees(640 + q * (290 + j * 84), 509, 0.66)
      }
      poly([423, 468, 486, 204, 786, 204, 851, 468], iv, '#ae9f84', 5)
      roof(640, 215, 0.97, '#19578b', false)
      roof(640, 132, 0.65, '#144472', false)
      rect(585, 290, 109, 180, 51, '#425771')
      for (let j = 0; j < 12; j++) box(495 - 13 * j, 406 + j * 9, 300 + j * 26, 10, j % 2 ? '#c9bcab' : iv)
    } else {
      for (let j = 0; j < 11; j++) trees(j * 132, 444, 1.21 + rand(j))
      for (let j = 0; j < 4; j++) {
        let x = j < 2 ? j * 280 : 1010 + (j - 2) * 243
        rect(x - 136, 243, 280, 252, 5, j === 2 ? '#b54e39' : '#93593a', ink, 3)
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 3; b++) rect(x - 118 + 50 * a, 253 + b * 79, 34, 57, 1, '#ffe395', ink, 5)
        poly([x - 159, 239, x - 91, 170, x + 94, 170, x + 155, 239], ink)
      }
      curve(
        [
          [389, 446],
          [729, 394, 1004, 442],
          [1467, 740],
          [130, 740],
        ],
        '#4ca9a6',
      )
      for (let j = 0; j < 42; j++) {
        let x = 630 + rand(j) * 630 + sin(t * 3 + j) * 21,
          y = 500 + rand(j * 3) * 205
        line([x, y, x + 57, y], '#fff8d687', 3)
      }
      poly([-80, 498, 580, 498, 814, 720, -80, 720], '#ae724b')
      for (let j = 0; j < 11; j++) line([-80, 505 + 22 * j, 590 + 21 * j, 505 + 22 * j], '#71432a', 4)
    }
    end()
    if (i === 5) box(0, 500, 1280, 240, grad(0, 500, 0, 720, '#262547', '#79345d', '#182645'))
    if (i === 2) flakes(24, 1)
    if (i === 10)
      for (let j = 0; j < 10; j++)
        glow(136 * j + 62 * cos(t + j), 706 - mod(65 * t + j * 117, 373), 190, '#fffff089')
  }
  function song() {
    let { i, p, dt } = sequence(tour),
      shot = sequence(takes),
      typeId = shot.id
    let u = shot.p,
      sg = shot.i % 2 ? 1 : -1
    let x = [440, 460, 467, 620, 780][typeId] + (u - 0.5) * sg * 93
    let k = [1.02, 2.85, 1.75, 0.85, 1.28][typeId] * (1.035 + sg * 0.1 * (u - 0.5))
    let y = [172, -250, 256, 207, 196][typeId]
    if (i === 10 && typeId === 0) x = 366
    if (i === 3 && typeId === 0) {
      y = 304
      k = 0.76
      x = 603
    }
    if (i === 3 && typeId === 3) {
      y = 302
      k = 0.75
    }
    if (i === 7 && typeId === 3) x = 365
    if (i === 1 && typeId === 3) {
      x = 837
      y = 245
    }
    if (i === 11) {
      x = 770
      y = 250
      k = 0.88
    }
    if (i === 9 && typeId === 3) x = 408
    if (i === 5 && typeId === 0) y = 303
    if (i === 8 && typeId === 0) x = 359
    let zoom = 1.015 + 0.064 * (shot.i % 2 === 0 ? u : 1 - u)
    start(640, 360, zoom)
    c.translate(-640, -360)
    setB(i, p)
    end()
    person(x, y, k, 3, 'play')
    if (i === 2 || i === 5 || i === 9 || i === 8) {
      for (let j = 0; j < 32; j++) {
        let n = rand(j + 2.9)
        dot(
          mod(j * 467.1 + sin(t * 0.7 + j) * 54, W),
          mod(756 * rand(j) - t * 31, 761) - 20,
          1.2 + 2.6 * n,
          '#ffe997b5',
        )
      }
    }
    let r = F / 24
    if (active && typeId !== 1)
      for (let j = 0; j < 4; j++) {
        let a = mod(r * 0.75 + j * 0.25, 1)
        start(
          x + 170 * k + 196 * a + 19 * sin(t * 3 + j),
          y + 155 * k - 259 * a,
          0.45 + 0.5 * sin(PI * a),
          0.22 * sin(t * 3 + j),
        )
        c.globalAlpha = sin(PI * a) * 0.93
        let co = [gold, '#77efd3', '#ffd1b3', iv][j]
        line([1, 0, 1, -36, 20, -31], ink, 10)
        line([1, 0, 1, -36, 20, -31], co, 5)
        ell(-8, 2, 12, 9, co, ink, 3, -0.4)
        end()
      }
    if (shot.dt < 0.25 && shot.i > 0) {
      let d = smo(shot.dt * 4)
      start()
      c.globalAlpha = 0.77 * sin(PI * d)
      poly([-355 + d * 1910, 0, -210 + d * 1910, 0, -490 + d * 1910, 720, -730 + d * 1910, 720], iv)
      end()
    }
    if (t > 172.9) box(0, 0, W, H, 'rgba(12,26,39,' + smo((t - 172.9) / 1.24) + ')')
  }

  // Independent shot lists for the two illustrated edits. 24 fps master, edit points in seconds.
  const cutsA = [
    [0, 'start0'],
    [3.28, 'start2'],
    [5.04, 'start1'],
    [6.5, 'start3'],
    [10, 'cars0'],
    [13.1, 'cars3'],
    [15.1, 'cars1'],
    [19.93, 'cars2'],
    [25.12, 'crew0'],
    [30.48, 'crew1'],
    [35.8, 'crew2'],
    [40.55, 'crew3'],
    [45.36, 'race0'],
    [47.3, 'cars1'],
    [49.08, 'race1'],
    [51.2, 'race2'],
    [53.43, 'cars3'],
    [55.42, 'ads1'],
    [58.68, 'ads0'],
    [62.96, 'ads1'],
    [65.52, 'race1'],
    [69.5, 'cars1'],
    [71.42, 'race2'],
    [73.27, 'cars0'],
    [75.52, 'ads2'],
    [80, 'ads3'],
    [83.7, 'ads2'],
    [85.6, 'race0'],
    [87.38, 'cars1'],
    [90.13, 'race2'],
    [92.8, 'cars3'],
    [95.8, 'extra0'],
    [99.18, 'extra1'],
    [102.45, 'extra0'],
    [104.43, 'race2'],
    [107.03, 'cars3'],
    [108.9, 'race3'],
    [112.02, 'cars0'],
    [114.3, 'cars1'],
    [116.68, 'cars3'],
    [119.93, 'extra2'],
    [122.2, 'fly0'],
    [125.2, 'fly1'],
    [128.14, 'fly2'],
    [131.23, 'cars3'],
    [133.42, 'fly1'],
    [135.6, 'fly2'],
    [139.25, 'fly3'],
    [142.73, 'fly3'],
    [146.36, 'win0'],
    [151.31, 'win1'],
    [156.33, 'win2'],
    [161.375, 'win3'],
    [164.04, 'extra3'],
  ]
  const cutsB = [
    [0, 'city0'],
    [3.35, 'spring2'],
    [6.24, 'city1'],
    [9.95, 'city2'],
    [15.2, 'city3'],
    [18.1, 'spring2'],
    [21.32, 'city3'],
    [25.85, 'city2'],
    [28.45, 'garden0'],
    [32.97, 'garden1'],
    [35.55, 'spring2'],
    [38.35, 'garden0'],
    [42.38, 'garden2'],
    [45.05, 'garden3'],
    [47.92, 'garden2'],
    [50.5, 'spring2'],
    [53.46, 'garden3'],
    [58.48, 'garden2'],
    [62.72, 'neon0'],
    [66.87, 'neon1'],
    [70.91, 'neon0'],
    [73, 'neon1'],
    [75, 'neon2'],
    [79.95, 'neon3'],
    [83.11, 'spring2'],
    [85.4, 'neon3'],
    [89.97, 'neon2'],
    [93.35, 'ridge0'],
    [96.94, 'ridge1'],
    [100.66, 'ridge0'],
    [103, 'ridge1'],
    [106.57, 'ridge2'],
    [111.03, 'ridge3'],
    [114.36, 'spring2'],
    [117.27, 'ridge3'],
    [121.82, 'ridge2'],
    [125.92, 'dusk0'],
    [130.89, 'dusk1'],
    [134.73, 'dusk0'],
    [138.6, 'dusk1'],
    [142.06, 'dusk2'],
    [146.4, 'dusk3'],
    [149.35, 'dusk2'],
    [153.79, 'dusk3'],
    [156.4, 'spring0'],
    [161.44, 'spring1'],
    [165.65, 'spring2'],
    [169.42, 'city2'],
    [171.39, 'spring3'],
  ]
  function air(rushing = false) {
    for (let i = 0; i < 63; i++) {
      let v = rand(i + 170),
        x = mod(i * 912.39 + t * (rushing ? 650 + v * 1620 : 34 + v * 57), 1540) - 190,
        y = mod(rand(i + 191) * 713 - t * (18 + v * 35), 725)
      if (rushing) {
        if (y > 465 || (y < 210 && i % 2)) {
          line([x, y, x + v * 103, y - 3 - v * 4], i % 3 ? '#fff5d852' : '#582c2333', 1 + v * 3)
        }
      } else if (i % 7 === 0) twinkle(x, y, (1 + 0.9 * sin(i + t * 3)) * 0.42, '#ffffe58c')
      else dot(x, y, 1 + 2 * v, '#ffefaf82')
    }
  }
  function closing(x, y) {
    start(x, y, 0.91)
    let hi = '#fff2b3'
    type('高考三級資訊處理', 0, -96, 36, iv, 'center', 900, 440, '#581d17', 7)
    type('榜首', 0, -6, 117, gold, 'center', 900, 390, '#641c12', 12)
    type('金榜題名', 0, 90, 57, hi, 'center', 900, 390, '#55190e', 9)
    type('鋒兄小劇場', 0, 157, 35, 'white', 'center', 900, 400, '#54241d', 6)
    if (t > 165) type('完', 0, 224, 43, gold, 'center', 900, 200, '#4c1c10', 6)
    end()
  }
  function storyboard() {
    const list = A ? cutsA : cutsB,
      { i, id, s, e, p, dt } = sequence(list),
      isRace =
        A &&
        (t < 25 ||
          (t >= 45.36 && t < 55.4) ||
          (t >= 65.5 && t < 75.5) ||
          (t >= 85.6 && t < 95.8) ||
          (t >= 104.4 && t < 146.36))
    const angle = i % 2 ? 1 : -1
    function shoot(k, u, l = 1) {
      let name = list[k][1],
        im = art[name.slice(0, -1)],
        num = Number(name.slice(-1)),
        half = im.width / 2,
        v = im.height / 2,
        a = half * (num % 2) + 6,
        b = v * floor(num / 2) + 6,
        w = half - 12,
        h = v - 12
      let speed = k % 2 ? u : 1 - u,
        z = 1.016 + 0.145 * speed,
        fx = 0.5 + 0.25 * sin(k * 2.2),
        fy = 0.36 + 0.18 * cos(k * 1.8)
      if (isRace) {
        z += 0.032 + 0.07 * speed + 0.027 * (1 - smo(u * 8))
        fy = 0.53
      }
      if (!A) z += 0.011 * sin(beat) * sin(PI * u)
      if (name === 'start0') {
        fy = 0.05
        z = 1.012 + u * 0.075
      }
      if (name === 'start2') fy = 0.2
      if (name === 'race3') fx = 0.7
      if (name === 'extra3') fy = 0.21
      if (name === 'fly2' || name === 'fly1' || name === 'fly3') fy = 0.1
      if (!A) fy = 0.18
      if (name.startsWith('crew') || name.startsWith('win')) {
        fy = 0.16
        z = 1.01 + speed * 0.085
      }
      if (name === 'fly3' && list[k][0] === 139.25) z = 1.37 - u * 0.31
      if (name === 'fly3' && list[k][0] === 142.73) z = 1.06 - u * 0.04
      if (name === 'extra1' || name === 'extra0') z = 1.01 + 0.06 * u
      if (name === 'ads1' && k % 2) z = 1.23 - 0.18 * u
      let shake = isRace ? 1.5 : 0
      start()
      c.globalAlpha = l
      c.imageSmoothingEnabled = true
      c.imageSmoothingQuality = 'low'
      let dw = W * z,
        dh = H * z
      c.drawImage(im, a, b, w, h, (W - dw) * fx + shake * sin(46 * t), (H - dh) * fy + shake * cos(58 * t), dw, dh)
      end()
    }
    shoot(i, p)
    if (i && dt < 0.32 && !isRace && (!A || t >= 146.36 || id.startsWith('ads')))
      shoot(i - 1, 1, 1 - smo(dt / 0.32))
    if (isRace) {
      air(true)
      for (let j = 0; j < 78; j++) {
        let q = rand(j),
          x = mod(1449 * rand(j + 172) + t * (1130 + 1020 * q), 1450) - 85,
          y = 720 - 260 * mod(q + t * 0.6, 1) ** 2
        dot(x, y, 1 + q * 2.5, j % 3 ? '#fee0a1ac' : '#743b2485')
      }
      if (dt < 0.18 && i) {
        start()
        c.globalAlpha = 1 - smo(dt / 0.18)
        poly([0, 0, 340, 0, 0, 720], '#ffcd6e79')
        for (let j = 0; j < 9; j++) {
          let y = rand(j) * 730
          poly([0, y, 990 * rand(j * 7), y - 25, 0, y + 8], '#fffcdd86')
        }
        end()
      }
    } else {
      if (!A && t >= 28.46 && t < 42.38) flakes(19, 1)
      else if (A && t >= 141 && t <= 161.3) flakes(74, 0)
      else air(false)
      if (!A && t >= 156.4 && t < 169.4) {
        for (let j = 0; j < 5; j++)
          glow(100 + j * 295 + 45 * sin(t + j), 790 - 540 * mod(t * 0.14 + j * 0.39, 1), 289, '#fff8eb43')
      }
      if (!A && t < 158.4 && t > 10.3) {
        // Subtle rhythmic lines drawn like luminous sound waves under the song.
        for (let j = 0; j < 83; j++) {
          let z = 4 + abs(22 * sin(beat * 0.5 + j * 0.22) * cos(0.31 * j - t * 4)) * sin((j / 83) * PI)
          rect(43 + 4.6 * j, 675 - z * 0.5, 2.3, z, 1, '#ffffffad')
        }
      }
    }
    if (A && t >= 164) {
      box(0, 0, 720, 720, grad(0, 0, 720, 0, '#472115b8', '#53251a00'))
      closing(240, 287)
    }
    if (!A && t >= 172.97) box(0, 0, 1280, 720, 'rgba(9,18,33,' + smo((t - 172.97) / 1.21) + ')')
  }

  return render
}
