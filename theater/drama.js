// Shared eased crop for browser playback and offline Canvas exports.
function paintTheaterPanel(c, film, sheet, frame, i) {
  const { fps, seconds, width } = film
  const { frames, camera } = film.movieArt || film.art
  const [, x, y, from, to, left, top, w, h] = camera[i]
  const elapsed = frame - frames[i]
  const u = Math.min(1, elapsed / ((frames[i + 1] ?? Math.ceil(seconds * fps)) - frames[i]))
  const scale = from + (to - from) * u * u * (3 - 2 * u)
  const sw = sheet.naturalWidth,
    sh = sheet.naturalHeight
  c.imageSmoothingQuality = 'high'
  c.drawImage(
    sheet,
    (left + w * (1 - scale) * x) * sw,
    (top + h * (1 - scale) * y) * sh,
    scale * w * sw,
    scale * h * sh,
    0,
    0,
    width === 1440 ? 960 : 1280,
    720,
  )
  return { i, dt: elapsed / fps }
}

// A scene follows the audio clock, including after a seek or a switch of editions.
// The picture edition follows the same camera cuts as the MP4. The live edition uses the ten
// concert actors, with different blocking and animated props for each chapter.
function createDramaRenderer(data, getSheet, tools) {
  const { c, actor, push, pop, panel, rect, oval, dot, path, line, grad, glow, star, label, flower } = tools
  const roles = { F: 1, T: 9, B: 8, K: 5, Z: 7, P: 0, Y: 7, W: 3, J: 3, H: 2, S: 4, D: 6 }
  Object.assign(roles, data.stageCast)
  const { cos, sin, PI, max, min } = Math
  const ink = '#211738',
    paper = '#fff9e6',
    yellow = '#ffdb6e',
    blue = '#73e8e4',
    red = '#ff6584'
  const palettes = {
    city: ['#305aa6', '#ffbb8b', '#443b82'],
    night: ['#171b51', '#9659b8', '#423172'],
    stage: ['#5a143a', '#eb6066', '#612346'],
    studio: ['#112b59', '#585ed8', '#252453'],
    garden: ['#558fa7', '#ffe1a8', '#467252'],
    civic: ['#185279', '#f68f7d', '#753952'],
    school: ['#723c51', '#ffd39a', '#8f4839'],
    room: ['#9d4f46', '#f8be87', '#7c4749'],
    desk: ['#1a2245', '#7767aa', '#393864'],
    workshop: ['#185475', '#59a6a6', '#244673'],
  }
  const arc = (x, y, r, start, end, color, width) => {
    c.beginPath()
    c.arc(x, y, r, start, end)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function classroom(t) {
    rect(0, 0, 1280, 720, grad(0, 0, 0, 720, '#a55639', '#2e1930'))
    panel(335, 54, 895, 395, 9, grad(0, 60, 0, 445, '#375756', '#192739'), '#b8764d', 15)
    for (let j = 0; j < 6; j++) line([390, 152 + j * 42, 1170, 152 + j * 42], '#fff9ed1a', 2)
    rect(313, 445, 930, 11, '#ffc080')
    rect(0, 0, 315, 450, grad(0, 0, 0, 360, '#965780', '#ff9c6e', '#ffe7aa'))
    dot(90, 236, 56, '#ffefb9')
    for (let j = 0; j < 13; j++) {
      const y = 326 + 55 * sin(j * 5.2)
      rect(j * 25, y, 27, 450 - y, '#834864')
      for (let i = 0; i < 3; i++) rect(j * 25 + 6, y + 13 + 18 * i, 7, 9, '#ffc26e')
    }
    for (let j = 0; j < 4; j++) rect(j * 100, 0, 12, 451, '#572d38')
    rect(0, 128, 315, 13, '#572d38')
    rect(0, 449, 332, 16, '#f5a764')
    glow(95, 235, 340, '#ffbc5cc9')
    for (let i = 0; i < 4; i++) {
      const x = 255 + 19 * i
      line([x, -30, [x + 47, 253, x - 16 + 14 * sin(t), 432]], i % 2 ? '#ffe2bf' : '#edb587', 24)
    }
    for (let j = 0; j < 2; j++) {
      const x = j * 640
      line([x, 0, [x + 320, 150, x + 640, 0]], '#472537', 4)
      for (let i = 0; i < 8; i++) {
        const bx = x + 80 * i, y = 300 * (i / 8) * (1 - i / 8)
        line([bx, y, bx, y + 14], '#512439', 3)
        glow(bx, y + 18, 42 + 5 * cos(t * 2 + i), '#ffad48bf')
        dot(bx, y + 18, 7, '#ffefbd')
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = i * 282 - 43
      panel(x + 8, 505, 240, 140, 6, '#612d31', ink, 4)
      panel(x, 489, 256, 23, 6, grad(0, 489, 0, 512, '#ffb271', '#8f4233'), ink, 3)
    }
    for (let j = 0; j < 30; j++)
      dot(630 + 615 * sin(26 * j + t * .08), (266 * j + 710 - (t * 15) % 710) % 710, 1 + j % 3, '#ffdc9180')
  }
  function set(stage, t, beat) {
    if (data.stageCast && stage === 'school') return classroom(t)
    const [top, sky, base] = palettes[stage]
    rect(0, 0, 1280, 720, grad(0, 0, 0, 545, top, sky))
    glow(640, 323, 520, '#ffcf9399')
    if (stage === 'stage' || stage === 'studio') {
      for (let j = -2; j <= 2; j++) {
        const x = 640 + 284 * j,
          end = x + 175 * cos(t + j)
        path([x - 13, 0, x + 13, 0, end + 165, 555, end - 165, 555], j % 2 ? '#ff9fe935' : '#ffeaac38')
        oval(x, 8, 42, 19, paper, ink, 6)
        glow(x, 10, 160, '#ffebb685')
      }
      for (let j = 0; j < 40; j++) {
        const h = 65 + 112 * (0.5 + 0.5 * sin(j * 7.5 + beat))
        panel(32 * j + 4, 536 - h, 23, h, 7, j % 3 ? '#ffffff3d' : '#ffc48575')
      }
      for (let j = 0; j < 37; j++) {
        const a = (j * PI) / 36
        dot(640 + 591 * cos(a), 524 - 482 * sin(a), 9, (j + Math.floor(t * 6)) % 4 ? yellow : paper)
      }
    } else if (stage === 'city' || stage === 'night' || stage === 'civic') {
      dot(1014, 150, 91, yellow)
      glow(1014, 155, 202, '#ffda9899')
      for (let layer = 0; layer < 2; layer++)
        for (let i = 0; i < 20; i++) {
          const x = ((i * 85 + 1700 - ((t * (layer + 1) * 9) % 1700)) % 1700) - 124
          const h = 174 + 73 * sin(39 * i + layer) + 92 * (1 - layer),
            y = 540 - h
          rect(x, y, 83, h, layer ? base : '#41386588')
          for (let j = 0; j < 4; j++)
            for (let k = 0; k < 6; k++)
              if (k * 22 + 35 < h)
                rect(x + 7 + j * 20, y + 15 + k * 22, 11, 8, sin(j + 13 * k + i) > 0 ? '#ffedaf9a' : '#d7f7ff40')
        }
      if (stage === 'civic') {
        rect(358, 246, 564, 290, '#b6534c')
        for (let j = 0; j < 12; j++) panel(370 + j * 46, 280, 25, 250, 11, paper)
        rect(330, 207, 620, 57, '#8d3d4e')
        rect(330, 207, 620, 6, yellow)
      } else if (!data.stageCast) {
        line([786, 39, 786, 220], ink, 6)
        for (let j = 0; j < 8; j++) {
          const y = 101 + j * 56,
            w = 52 + j * 4
          path([786 - w, y, 786 + w, y, 786 + w - 14, y + 56, 786 - w + 14, y + 56], '#24667d', blue, 3)
          line([780, y + 8, 780, y + 42], blue, 4)
        }
      }
    } else if (stage === 'garden') {
      for (let j = 0; j < 14; j++) {
        const x = ((t * 19 + 137 * j) % 1620) - 165
        oval(x, 102 + 85 * sin(j), 138, 33, '#fff7df83')
        oval(j * 105, 545, 194, 150 + 65 * cos(7 * j), '#51846b')
      }
      for (let j = 0; j < 28; j++) {
        const x = j * 51,
          y = 453 + 35 * sin(j * 4)
        line([x, y, x - 15, 558], '#31575f', 6)
        flower(x, y, 1.15 + 0.19 * cos(t + j))
      }
      for (let i = 0; i < 43; i++) {
        const a = (i / 42) * PI
        dot(640 + 537 * cos(a), 416 - 367 * sin(a), 18, i % 2 ? red : paper, ink, 2)
      }
    } else if (stage === 'workshop') {
      for (let i = 0; i < 8; i++) {
        const x = i * 178 - 16,
          y = 112 + 65 * (i % 4)
        const route = [x, 0, x, y, x + 91, y, x + 91, 534]
        line(route, ink, 36)
        line(route, i % 2 ? '#f99264' : blue, 25)
        panel(x + 62, 349, 58, 37, 9, '#b3ddea', ink, 4)
        dot(x + 91, 362, 25, '#bf4357', ink, 4)
        line([x + 81, 362, x + 101, 362], paper, 5)
      }
    } else if (stage === 'school') {
      panel(94, 60, 1092, 420, 12, '#185550', '#ad6636', 22)
      for (let i = 0; i < 9; i++) line([122, 118 + i * 37, 1158, 118 + i * 37], '#fffdeb28', 2)
      rect(68, 472, 1144, 22, '#e49565')
      rect(969, 455, 69, 14, paper)
    } else {
      for (let j = 0; j < 11; j++) rect(j * 126, 0, 4, 552, '#ffffff1b')
      for (let side of [0, 1]) {
        const x = side ? 861 : 78
        panel(x, 86, 332, 376, 16, grad(0, 80, 0, 402, '#4e70b3', '#f9c58e'), ink, 10)
        for (let j = 0; j < 8; j++)
          rect(x + 8 + j * 40, 310 + 44 * sin(7 * j), 39, 91 - 44 * sin(7 * j), '#4b4571')
        line([x + 166, 88, x + 166, 459], ink, 8)
        line([x + 4, 255, x + 327, 255], ink, 8)
      }
      for (let j = 0; j < 10; j++)
        rect(462 + 35 * j, 240 + 32 * cos(j), 32, 200 - 32 * cos(j), [blue, red, yellow][j % 3])
      rect(440, 440, 400, 19, ink)
    }
    rect(0, 520, 1280, 200, grad(0, 520, 0, 720, base, ink))
    rect(0, 519, 1280, 5, yellow)
    for (let j = -8; j <= 8; j++) line([640 + 83 * j, 524, 640 + 153 * j, 720], '#fff4ea30', 2)
    for (let j = 0; j < 31; j++) {
      const x = 640 + 620 * sin(732 * j + 0.09 * t),
        y = 255 + 231 * cos(179 * j + t * 0.19)
      star(x, y, 3 + 6 * (0.5 + 0.5 * sin(j + t * 3)), paper, j + t * 0.3)
    }
  }
  function prop(name, x, y, z, t, beat, frame) {
    push(x, y + 8 * sin(t * 2), z, 0.036 * sin(t * 2.4))
    glow(0, 0, 212, '#ffb68499')
    if (name === 'skewers') {
      oval(0, 92, 182, 29, paper, ink, 6)
      for (let j = -1; j <= 1; j++) {
        push(j * 80, 0, 1, j * .26 + .07 * sin(beat))
        line([0, 108, 0, -125], ink, 15)
        line([0, 108, 0, -125], yellow, 9)
        for (let k = 0; k < 4; k++) {
          const y = k * 42 - 115
          panel(-36, y, 72, 45, 13, k === 1 ? '#99c346' : '#de663a', ink, 5)
          line([-22, y + 15, -7, y + 10, 4, y + 10], '#ffe999', 6)
        }
        pop()
      }
    } else if (name === 'bike') {
      for (const side of [-1, 1]) {
        push(side * 98, 47, 1, t * 3.8)
        dot(0, 0, 69, '#ffffff30', ink, 14)
        for (let i = 0; i < 12; i++) line([0, 0, 62 * sin(i * PI / 6), 62 * cos(i * PI / 6)], paper, 3)
        pop()
      }
      const bike = [-98, 47, -40, -37, 67, -37, 0, 47, -98, 47, 0, 47, -53, -72]
      for (const [color, width] of [[ink, 20], [red, 11]]) {
        line(bike, color, width)
        line([98, 47, 51, -87, 91, -91], color, width)
      }
      line([-78, -73, -33, -73], ink, 16)
      dot(0, 47, 15, yellow, ink, 5)
    } else if (name === 'rooster') {
      for (let i = -1; i <= 1; i++) oval(i * 37, -92 + i * i * 12, 24, 41, red, ink, 6)
      dot(0, 0, 93, paper, ink, 6)
      oval(0, 82, 23, 39, red, ink, 5)
      for (const x of [-37, 37]) dot(x, -8, 11, ink)
      path([-30, 23, 0, 8, 30, 23, 0, 55 + 9 * sin(beat), -30, 23], yellow, ink, 5)
    } else if (name === 'octopus' || name === 'squid' || name === 'pack') {
      if (name === 'pack') {
        panel(-127, -143, 254, 281, 9, yellow, ink, 6)
        panel(-115, -128, 230, 193, 14, paper, ink, 4)
        label('魷 魚 絲', 0, 100, 46, ink)
        c.translate(0, -23)
        c.scale(.6, .6)
      }
      if (name !== 'octopus') path([-108, -54, 0, -158, 108, -54], '#ff885c', ink, 6)
      // Animate each arm in a different phase, with the head bobbing above them.
      const coral = '#ff605d'
      for (let i = 0; i < 8; i++) {
        const dx = i - 3.5, x = dx * 41, y = 103 - dx * dx * 5 + 14 * sin(beat + i)
        const arm = [dx * 18, 16, [dx * 32, 138, x - dx * 7, y - 19, x, y]]
        line(arm, ink, 40)
        line(arm, coral, 31)
        dot(x, y, 7, '#ffad91')
      }
      push(0, -21 + 5 * sin(beat))
      oval(0, 0, 106, 95, coral, ink, 6)
      for (const side of [-1, 1]) {
        oval(side * 39, -6, 13, 19, ink)
        dot(side * 39 - 3, -14, 5, paper)
        oval(side * 65, 19, 14, 7, '#ffb49b')
      }
      arc(0, 10, 17, 0.12, PI - 0.12, ink, 6)
      oval(-43, -64, 19, 8, '#ffccc0', null, 0, -0.4)
      pop()
    } else if (name === 'camera') {
      path([85, -32, 155, -65, 155, 73, 85, 41], blue, ink, 7)
      panel(-126, -59, 220, 151, 21, '#514572', ink, 7)
      for (const x of [-74, 33]) {
        dot(x, -87, 54, paper, ink, 6)
        for (let i = 0; i < 5; i++) {
          const a = i * PI * 0.4 + t * 2
          dot(x + 31 * cos(a), -87 + 31 * sin(a), 11, ink)
        }
      }
      dot(-87, -21, 11, sin(beat) > 0 ? red : yellow)
      path([-31, -20, 25, 15, -31, 50], yellow)
    } else if (name === 'palette') {
      oval(0, 0, 151, 104, paper, ink, 7, -0.25)
      oval(65, 28, 25, 18, ink)
      ;[red, yellow, blue, '#65c875', '#925ad0'].forEach((color, i) => {
        const a = 2.6 + i * 0.72
        dot(109 * cos(a), 71 * sin(a), 21 + 3 * sin(beat + i), color)
      })
      push(0, 23, 1, -0.68 + 0.24 * sin(beat * 0.5))
      panel(-65, -10, 212, 20, 10, yellow, ink, 4)
      oval(-88, 0, 32, 20, red, ink, 4)
      pop()
    } else if (name === 'slate') {
      panel(-143, -51, 286, 168, 11, ink, paper, 5)
      for (const y of [21, 64]) rect(-116, y, 232, 4, paper)
      push(-143, -48, 1, -0.46 * max(0, sin(beat * 0.5)))
      panel(0, -36, 286, 36, 5, ink, paper, 4)
      for (let x = 8; x < 275; x += 46) path([x, -3, x + 17, -33, x + 37, -33, x + 20, -3], paper)
      pop()
    } else if (name === 'planet') {
      dot(0, 0, 109, '#4383ef', ink, 6)
      oval(-32, -45, 40, 22, blue, null, 0, -0.42)
      oval(41, 29, 36, 25, blue, null, 0, 0.46)
      push(0, 0, 1, -0.37)
      line([-110, -28, [-264, 46, 264, 46, 110, -28]], yellow, 11)
      star(171 * cos(t * 1.8), 55 * sin(t * 1.8), 23, paper, t)
      pop()
    } else if (name === 'suitcase') {
      for (const x of [-52, 52]) dot(x, 103, 13, ink)
      line([-31, -55, -31, -124, 31, -124, 31, -55], paper, 9)
      panel(-83, -65, 166, 163, 17, grad(-83, 0, 83, 0, '#ca824b', '#f4b46e', '#995037'), ink, 6)
      for (const x of [-51, 51]) line([x, -63, x, 95], '#633542', 13)
      panel(-38, -13, 76, 48, 5, paper, ink, 3)
      rect(-36, -11, 72, 22, '#e6424a')
    } else if (name === 'shoes') {
      for (const side of [-1, 1]) {
        push(side * 82, 5, 1, side * (.12 + .03 * sin(beat)))
        panel(-59, -66, 118, 137, 39, paper, ink, 6)
        oval(0, 49, 73, 48, paper, ink, 6)
        oval(0, -59, 58, 24, '#b17c64', ink, 6)
        for (const d of [-1, 1]) oval(d * 24, -3, 28, 19, yellow, ink, 4)
        dot(0, -3, 13, '#f48b40', ink, 4)
        pop()
      }
    } else if (name === 'rings') {
      for (const side of [-1, 1]) {
        arc(52 * side, 11, 79, 0, PI * 2, ink, 26)
        arc(52 * side, 11, 79, 0, PI * 2, yellow, 17)
        arc(52 * side, 10, 79, PI, PI * 1.66, paper, 5)
      }
      path([-44, -91, -26, -113, 26, -113, 44, -91, 0, -47], blue, ink, 5)
      star(14, -98, 27 + 12 * cos(beat), paper, t)
    } else if (name === 'balls' || name === 'coins') {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 69,
          y = -57 * Math.abs(sin(beat * 0.47 + i))
        dot(x, y, 35, name === 'coins' ? yellow : i % 2 ? red : blue, ink, 6)
        label(name === 'coins' ? '$' : '0539★'[i], x, y, 40, ink)
      }
      panel(-173, 52, 346, 45, 20, red, ink, 6)
      for (let i = -4; i <= 4; i++) dot(i * 35, 74, 7, paper)
    } else if (name === 'book' || name === 'grid') {
      const page = name === 'grid' && data.pages.findLast((p) => p[0] <= frame)
      panel(-179, -104, 358, 240, 22, data.track === 66 ? '#19665b' : '#c45047', ink, 7)
      for (const side of [-1, 1]) {
        push(82 * side, 0, 1, side * 0.05 * sin(t * 3))
        panel(-81, -116, 162, 231, 9, paper, '#a27459')
        for (let j = -4; j <= 4; j++) rect(-65, j * 20, 130, 3, '#f6d7b8')
        if (name === 'book') {
          oval(0, -22, 14, 22, ink)
          dot(4, -27, 5, paper)
          oval(0, 16, 19, 9, '#ff9779')
        } else if (page[2]) {
          const left = side < 0,
            n = page[left ? 2 : 3]
          const first = page[2] - page[4] === 8
          label((first ? ['市長', '議會'] : ['總統', '立院'])[left ? 0 : 1], 0, -72, 29, ink)
          panel(-60, -40, 120, 83, 12, left ? blue : yellow, ink)
          label(String(n), 0, 0, 58, ink)
          if (page[4]) label('+' + page[4], 0, 78, 32, ink)
        } else {
          for (let j = 0; j < 2; j++) {
            const cell = j * 2 + (side > 0 ? 1 : 0)
            const lit = page[1] & (1 << cell)
            const y = j * 99 - 48
            panel(-49, y - 38, 98, 76, 12, lit ? yellow : '#32607b', ink)
            label(String([5, 12, 18, 23][cell]), 0, y, 44, lit ? ink : paper)
            if (lit) star(44, y - 29, 11 + 4 * cos(beat), paper, t)
          }
        }
        pop()
      }
      if (name === 'book') oval(0, 34, 21, 10 + 7 * sin(beat * 3), red, ink)
    } else if (name === 'letter' || name === 'ballot') {
      panel(-144, -90, 288, 192, 16, '#ffac81', ink, 6)
      if (name === 'letter') {
        path([-141, -80, 0, 28, 141, -80], paper, ink, 5)
        dot(0, 23, 29, red, ink, 5)
        star(0, 23, 18, yellow, t)
      } else {
        panel(-94, -134 + 26 * cos(t * 3), 188, 94, 6, paper, ink, 4)
        dot(0, -92 + 26 * cos(t * 3), 22, red)
        panel(-159, -65, 318, 31, 8, yellow, ink, 5)
        label('投 票', 0, 30, 47, ink)
      }
    } else if (name === 'medal' || name === 'crown') {
      if (name === 'crown') {
        path([-114, 68, -155, -88, -64, -12, 0, -111, 65, -12, 155, -88, 114, 68], yellow, ink, 6)
        panel(-133, 59, 266, 43, 9, yellow, ink, 5)
        dot(0, 4, 28, red, ink, 5)
      } else {
        path([-108, -130, -35, -130, 0, -57, 35, -130, 108, -130, 0, 36], red, ink, 5)
        dot(0, 31, 97, yellow, ink, 7)
        dot(0, 31, 74, '#e89140', paper, 5)
        label('1', 0, 31, 91, paper, ink, 7)
      }
      star(100, -60, 20 + 10 * cos(beat), paper, t)
    } else if (name === 'fur' || name === 'stamp') {
      dot(0, -10, 118, name === 'stamp' ? paper : '#9df9ff5a', paper, 5)
      if (name === 'stamp') {
        oval(0, 16, 64, 47, red)
        for (let j = -1; j <= 1; j++) dot(j * 51, -54 + 19 * Math.abs(j), 20, red)
      } else
        for (let j = 0; j < 6; j++) {
          const a = -64 + 22 * j,
            b = 48 * cos(t + j)
          line([b - 29, a + 24, [b + 18, a + 9, b + 31, a - 20]], j % 2 ? yellow : paper, 7)
        }
      panel(-146, 99, 292, 38, 14, red, ink, 6)
    } else if (name === 'pipes') {
      for (let j = -2; j <= 2; j++) {
        const h = 134 + 50 * cos(j + beat * 0.48)
        panel(j * 66 - 21, 100 - h, 42, h, 8, blue, ink, 6)
        panel(j * 66 - 30, 94 - h, 60, 31, 8, paper, ink, 5)
        dot(j * 66, 56 - h + 22 * sin(j + beat), 9, blue)
      }
      panel(-178, 79, 356, 44, 19, blue, ink, 6)
    } else if (name === 'mic' || name === 'guitar') {
      push(0, 0, 1, 0.32 + 0.16 * sin(beat * 0.5))
      if (name === 'mic') {
        panel(-20, -38, 40, 177, 20, '#66539b', ink, 5)
        dot(0, -60, 75, yellow, ink, 7)
        for (let j = -2; j <= 2; j++) line([-50, -60 + 17 * j, 50, -60 + 17 * j], '#cd6950', 5)
      } else {
        push(0, 0, 1, -0.83)
        dot(-97, 0, 77, '#de6c32', ink, 6)
        dot(-22, 0, 58, '#fe9947', ink, 5)
        panel(-33, -15, 196, 30, 8, '#8d4b44', ink)
        dot(-69, 0, 33, ink, yellow, 4)
        for (let j = -2; j <= 2; j++) line([-125, 5 * j, 142, 5 * j], paper, 2)
        panel(136, -26, 63, 52, 8, yellow, ink, 5)
        pop()
      }
      pop()
    } else if (name === 'calendar') {
      panel(-158, -119, 316, 247, 16, paper, ink, 6)
      panel(-158, -119, 316, 75, 14, '#b53642', ink, 6)
      for (let i = -3; i <= 3; i++) panel(i * 40 - 6, -135, 12, 33, 6, yellow, ink, 4)
      label('2027 年 13 月', 0, -77, 36, paper)
      oval(0, 40, 80, 68, paper, '#c42636', 7)
      label('32', 0, 40, 82, ink)
      label('日', 111, 64, 34, ink)
    } else if (name === 'plan' || name === 'house') {
      if (name === 'plan') panel(-178, -126, 356, 252, 6, '#264c83', blue, 5)
      panel(-103, -26, 206, 133, 9, paper, ink, 6)
      path([-127, -24, 0, -120, 127, -24], red, ink, 6)
      panel(23, 25, 55, 81, 4, '#885245', ink, 5)
      rect(-72, 12, 63, 54, yellow)
      glow(-40, 43, 60 + 25 * sin(beat), '#ffd576e3')
    } else if (name === 'drink') {
      for (const i of [-1, 1]) {
        push(73 * i, 0, 1, i * 0.1 * sin(t * 3))
        line([0, 0, 35 * i, -136], red, 13)
        path([-55, -72, 55, -72, 43, 95, -43, 95], '#8adb9c', ink, 6)
        panel(-70, -83, 140, 25, 7, paper, ink, 5)
        dot(0, 3, 30, '#ffad50', ink, 4)
        pop()
      }
    } else {
      const w = name === 'phone' ? 168 : 318
      if (name === 'robot') {
        line([0, -100, 0, -142], ink, 9)
        dot(0, -144, 17, red, ink)
      }
      panel(-w / 2, -111, w, 222, 26, '#9286b2', ink, 6)
      panel(-w / 2 + 15, -95, w - 30, 190, 14, ink)
      if (name === 'signal') {
        for (let i = -5; i <= 5; i++) {
          const h = 30 + 122 * Math.abs(sin(beat + i * 0.51))
          panel(i * 23 - 7, -h / 2, 14, h, 6, i % 2 ? blue : yellow)
        }
      } else if (name === 'robot') {
        for (let i of [-1, 1]) oval(i * 61, -16, 19, 27, blue)
        arc(0, 11, 40, 0.18, PI - 0.18, blue, 9)
      } else {
        dot(0, 0, 54, red)
        path([-13, -26, 30, 0, -13, 26], paper)
      }
    }
    pop()
  }
  function subtitle(frame) {
    const cue = data.cues.find(([a, b]) => frame >= a - 2 && frame < b)
    if (!cue) return
    const [start, end, text] = cue,
      chars = Array.from(text)
    const size = min(58, Math.floor(1120 / chars.length))
    c.font = '900 ' + size + 'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'
    const w = c.measureText(text).width
    const p = max(0.08, ((frame - start + 0.6) * chars.length) / (end - start))
    const index = min(chars.length, Math.floor(p))
    const filled =
      c.measureText(chars.slice(0, index).join('')).width + (p - index) * c.measureText(chars[index] || '').width
    rect(0, 492, 1280, 228, grad(0, 492, 0, 720, '#100b2400', '#100b24ec'))
    label(text, 640, 634, size, paper, ink, 9, 1150)
    push()
    c.beginPath()
    c.rect(640 - min(1150, w) / 2 - 1, 571, (filled + 1) * min(1, 1150 / w), 128)
    c.clip()
    label(text, 640, 634, size, yellow, null, 0, 1150)
    pop()
  }
  return function draw(t, frame, cc) {
    const sceneIdx = max(
      0,
      data.chapters.findLastIndex(([s]) => s <= t),
    )
    let [, title, , stage, cast, object, detail] = data.chapters[sceneIdx]
    const shot = max(
      0,
      data.panels.findLastIndex((start) => start <= frame),
    )
    if (!getSheet && data.credits && frame >= data.credits.start) {
      return data.drawCredits(c.canvas, frame, null, () => {
        const cast = 'KJFZPW'
        for (let i = 0; i < cast.length; i++) {
          const x = 135 + i * 202
          actor(roles[cast[i]], x, 512, cast[i] === 'P' ? .65 : .86, 'wait', .8 * i, x < 640 ? 1 : -1)
        }
      })
    }
    if (data.stageCast && (shot === 16 || shot === 17)) {
      cast = 'FW'
      object = shot === 16 ? 'shoes' : 'suitcase'
      if (shot === 17) stage = 'night'
    }
    if (getSheet) {
      if (!getSheet(c, t)) return
      if (data.drawDialogue) return data.drawDialogue(c, t, frame, shot, cc, true)
      // A moving foreground between painted cuts. Keep each pose intact.
      for (let j = 0; j < 14; j++)
        star(
          640 + 615 * sin(j * 34.9 + t * 0.2),
          280 + 263 * cos(j * 11 + t * 0.4),
          3 + 2 * sin(t * 3 + j),
          '#fff9c798',
          t,
        )
      if (t < 4 && frame < data.cues[0][0] - 2) {
        rect(0, 480, 1280, 240, grad(0, 480, 0, 720, '#100b2400', '#100b24ec'))
        label(data.title, 640, 614, 65, paper, ink, 7, 1150)
      }
      if (t > data.seconds - 0.68) {
        const fade = (data.seconds - t) / 0.68
        push()
        c.globalAlpha = 1 - fade * fade * (3 - 2 * fade)
        rect(0, 0, 1280, 720, '#090619')
        pop()
      }
    } else {
      const beat = t * PI * ((data.bpm || 108) / 30)
      set(stage, t, beat)
      const n = cast.length,
        wide = n > 2,
        hero = shot % n
      const focus = n === 1 || (!wide && !(data.stageCast && shot === 16) && shot % 3 === 1 && !cast.includes('J'))
      const dialogue = data.speakers && data.cues.findLast(([start]) => start <= frame)
      const thinking = dialogue?.[4] === 'N' || (dialogue?.[3] && frame < dialogue[1])
      const lead = data.speakers
        ? dialogue?.[4]
        : { 54: 'B', 58: 'T', 70: 'T', 74: 'F' }[data.track]
      const who = cast.includes(lead) ? cast.indexOf(lead) : hero
      const left = n === 1 ? shot % 4 !== 3 : who === 0
      const gathering = data.stageCast && (sceneIdx === 0 || sceneIdx === 17) && !focus
      if (gathering) actor(5, 1171, 533, .81, 'wait', 1, -1)
      for (let i = 0; i < n; i++) {
        if (focus && i !== who) continue
        const x = gathering ? (i ? 948 : 243) : wide
          ? 640 + (i - (n - 1) / 2) * (n === 4 ? 275 : 349)
          : focus
            ? left
              ? 325
              : 955
            : i === 0
              ? 272
              : 1008
        const size = data.songCaptions ? (wide ? .9 : focus ? 1.14 : 1.03) : wide ? 0.94 : focus ? (shot % 2 ? 1.65 : 1.39) : 1.27
        const pose =
          who === i
            ? data.songCaptions && stage === 'studio' ? 'dance' : object === 'balls'
              ? 'jump'
              : stage === 'stage'
                ? 'belt'
                : shot % 2
                  ? 'point'
                  : 'sing'
            : shot % 2
              ? 'wait'
              : 'light'
        actor(
          roles[cast[i]],
          x,
          data.songCaptions ? 568 : wide ? 582 : focus ? 665 : 565,
          gathering ? 1.45 : data.speakers ? (wide ? .94 : focus ? 1.33 : 1.17) * (cast[i] === 'P' ? .77 : 1) : size,
          data.speakers ? (i !== who || thinking ? 'wait' : 'speak') : pose,
          i * 0.81,
          x < 640 ? 1 : -1,
          data.credits && shot === data.panels.length - 1 && cast[i] === 'Z' ? 'sigh'
            : cast[i] === 'J' || object === 'coins' ? 'shock' : cast.includes('J') && object !== 'rings' ? 'mad'
            : data.speakers && stage === 'night' ? 'sigh' : 'happy',
          data.speakers ? .52 : 1,
        )
      }
      if (frame < data.openingEnd) return data.drawDialogue(c, t, frame, shot, cc, false)
      prop(
        object,
        focus ? (left ? 906 : 374) : 640,
        wide ? (data.songCaptions ? 216 : 171) : data.songCaptions ? 350 : 310,
        wide ? 0.58 : focus ? 1.26 : 1,
        t,
        beat,
        frame,
      )
      if (data.songCaptions) {
        drawStoryText(c, data, t, cc)
        return
      }
      if (data.stageCast) return data.drawDialogue(c, t, frame, shot, cc, false)
      const width = min(970, max(460, detail.length * 32 + title.length * 27 + 130))
      panel(640 - width / 2, 22, width, 62, 31, ink, yellow, 3)
      label(title + '   /   ' + detail, 640, 53, 31, paper, null, 0, width - 48)
      if ((t < 3 || (!data.cards && t > data.seconds - 4)) && !data.cues.some(([a, b]) => frame >= a - 2 && frame < b))
        label(data.title, 640, 625, 68, yellow, ink, 10, 1140)
    }
    if (data.drawDialogue) data.drawDialogue(c, t, frame, shot, cc, false)
    else if (cc) subtitle(frame)
  }
}
