// The soundtrack already contains the narration and the ducked song. Both the
// canvas and the downloadable edition use the same 30 fps narration cues.
function narratedStory({narration, cues, audio, ...film}) {
  return {
    ...film, bilingual: false, cues: narration, lyrics: cues, music: audio,
    subtitle: '中文旁白　配樂・' + film.subtitle,
  }
}

function drawStoryText(c, film, time, captions) {
  const frame = Math.floor(time * film.fps + .0001)
  const line = film.cues.find(([start, end]) => start <= frame && frame < end)
  const credits = Math.max(film.cues.at(-1)[1] + 6, film.lyrics.at(-1)[1])
  if (frame < credits && (!line || !captions)) return
  c.save()
  if (frame >= credits) c.globalAlpha = Math.min(1, (frame - credits) / 15)
  const shade = c.createLinearGradient(0, 448, 0, 720)
  shade.addColorStop(0, 'transparent')
  shade.addColorStop(1, 'rgba(12,9,25,.92)')
  c.fillStyle = shade
  c.fillRect(0, 448, 1280, 272)
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = 7
  c.strokeStyle = 'rgba(18,12,25,.9)'
  function label(text, y, size, color, face) {
    c.font = 'bold ' + size + 'px "' + face + '", sans-serif'
    c.strokeText(text, 640, y, 1152)
    c.fillStyle = color
    c.fillText(text, 640, y, 1152)
  }
  if (line) label(line[2], 646, 51, '#fffdf8', 'PingFang TC')
  else {
    label(film.endTitle, 590, 62, film.accent, 'Hiragino Sans')
    label(film.credit, 650, 35, '#fffdf8', 'Hiragino Sans')
  }
  c.restore()
}

// The theater player and MP4 exporter both seek by frame, without animation state.
function lyricStory({cuts, chapters, ...film}) {
  const fps = 30
  const frames = cuts.map(([time]) => Math.round(time * fps))
  const camera = cuts.map(([, cell, x, y, from, to]) => [
    Math.floor(cell / 4), x, y, from, to,
    cell % 2 * .5 + .006, (cell >> 1) % 2 * .5 + .008, .488, .484,
  ])
  const story = {
    ...film, story: true, bilingual: true, illustratedOnly: true, fps, panels: frames,
    chapters: chapters.map(([shot, title, body]) => [frames[shot] / fps, title, body]),
    art: {names: ['opening', 'turn', 'finale'].slice(0, 1 + Math.max(...camera.map(r => r[0]))), frames, camera},
    createScene(canvas, film, picture) {
      const c = canvas.getContext('2d')
      const shade = c.createLinearGradient(0, 432, 0, 720)
      shade.addColorStop(0, 'transparent')
      shade.addColorStop(1, 'rgba(12, 9, 25, .94)')
      function label(text, y, size, color, fraction = 0) {
        c.font = 'bold ' + size + 'px "Hiragino Sans", "PingFang TC", sans-serif'
        const w = Math.min(1190, c.measureText(text).width)
        c.lineJoin = 'round'
        c.lineWidth = 7
        c.strokeStyle = 'rgba(17,12,32,.87)'
        c.strokeText(text, 640, y, w)
        c.fillStyle = color
        c.fillText(text, 640, y, w)
        if (fraction > 0) {
          c.save()
          c.beginPath()
          c.rect(640 - w / 2 - 2, y - size, w * fraction + 4, size * 1.3)
          c.clip()
          c.fillStyle = film.accent
          c.fillText(text, 640, y, w)
          c.restore()
        }
      }
      return (time, captions) => {
        c.save()
        c.scale(canvas.width / 1280, canvas.height / 720)
        c.textAlign = 'center'
        const shot = picture(c, time)
        if (!shot) { c.restore(); return }
        const cell = cuts[shot.i][1]
        c.save()
        if (film.bpm) {
          // Rhythmic pen strokes frame each face-off. Let the quiet memories breathe.
          if (![4, 5, 6].includes(cell)) {
            const pulse = Math.pow(1 - (time * film.bpm / 60) % 1, 3)
            for (let i = 0; i < 36; i++) {
              c.save()
              c.translate(640, 340)
              c.rotate(i * Math.PI / 18 + .03 * Math.sin(time))
              c.scale(1, .96)
              c.globalAlpha = .23 + .23 * pulse
              c.fillStyle = i % 3 ? '#fff7dc' : film.accent
              c.beginPath()
              c.moveTo(795, -12)
              c.lineTo(795, 12)
              c.lineTo(371 + (i * 87 % 230) - 74 * pulse, 0)
              c.fill()
              c.restore()
            }
          }
        } else if ([2, 3, 4, 8, 11].includes(cell)) {
          // The bubbles become embers at the grill and lights on the horizon.
          for (let i = 0; i < 46; i++) {
            const a = (time * (cell === 8 ? .27 : .095) + i * .618) % 1
            c.globalAlpha = Math.sin(a * Math.PI) * .63
            c.beginPath()
            c.arc(i * 219 % 1280 + 25 * Math.sin(8 * a + i), 730 - a * 760,
              cell < 8 ? 2 + i % 7 : 1 + i % 3, 0, 2 * Math.PI)
            if (cell < 8) { c.strokeStyle = '#dbffff'; c.stroke() }
            else { c.fillStyle = '#ffe8a1'; c.fill() }
          }
        }
        c.restore()
        if (film.lyrics) {
          drawStoryText(c, film, time, captions)
          c.restore()
          return
        }
        const f = Math.floor(time * fps + .0001)
        const row = film.cues.find(([a, b]) => a <= f && f < b)
        if (row && captions) {
          const [, end, ja, zh, times] = row
          const k = times.findLastIndex(t => t <= time)
          const next = times[k + 1] ?? end / fps
          const part = k < 0 ? 0 : (k + (time - times[k]) / (next - times[k])) / times.length
          c.fillStyle = shade
          c.fillRect(0, 432, 1280, 288)
          const size = Math.min(56, 1190 / Array.from(ja).length)
          label(ja, 604, size, 'white', part)
          label(zh, 665, size * .86, '#fff7ee')
        } else if (f >= film.cues.at(-1)[1]) {
          c.globalAlpha = Math.min(1, (f - film.cues.at(-1)[1]) / 18)
          c.fillStyle = shade
          c.fillRect(0, 432, 1280, 288)
          label(film.endTitle, 598, 62, film.accent)
          label(film.credit, 656, 34, 'white')
        }
        c.restore()
      }
    },
  }
  return film.narration ? narratedStory(story) : story
}
