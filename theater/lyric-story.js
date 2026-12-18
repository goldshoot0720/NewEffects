// Narration and the backing song share a clock, but have independent silences.
// Long lines can be split on existing character marks without changing the transcript.
function narratedStory({narration, cues, audio, phrases = {}, ...film}) {
  const songCaptions = cues.flatMap((cue, index) => {
    const parts = phrases[index + 1]
    if (!parts) return [cue]
    const [start, end, , , times] = cue
    let offset = 0
    return parts.map(([jp, zh]) => {
      const first = offset
      offset += Array.from(jp.replace(/[\s\p{P}]/gu, '')).length
      const at = i => Math.ceil(times[i] * film.fps)
      return [first ? at(first) : start, offset < times.length ? at(offset) : end,
        jp, zh, times.slice(first, offset)]
    })
  })
  return {
    ...film, cues: narration, lyrics: cues, music: audio, songCaptions,
    subtitle: '中文旁白　配樂・' + film.subtitle,
  }
}

function drawStoryText(c, film, time, captions) {
  const frame = Math.floor(time * film.fps + .0001)
  const active = ([start, end]) => start <= frame && frame < end
  const line = captions && film.cues.find(active)
  const song = captions && film.songCaptions.find(active)
  const credits = Math.max(film.cues.at(-1)[1] + 6, film.lyrics.at(-1)[1])
  if (frame < credits && !line && !song) return
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.lineWidth = 7
  c.strokeStyle = 'rgba(18,12,25,.9)'
  function shade(edge, inner) {
    const gradient = c.createLinearGradient(0, edge, 0, inner)
    gradient.addColorStop(0, 'rgba(12,9,25,.9)')
    gradient.addColorStop(1, 'rgba(12,9,25,0)')
    c.fillStyle = gradient
    c.fillRect(0, edge, 1280, inner - edge)
  }
  function label(text, y, size, color, face = 'PingFang TC') {
    c.font = 'bold ' + size + 'px "' + face + '", sans-serif'
    c.strokeText(text, 640, y, 1152)
    c.fillStyle = color
    c.fillText(text, 640, y, 1152)
  }
  if (song) {
    const [, end, jp, zh, times] = song
    shade(0, 196)
    const size = Math.min(48, 1170 / Array.from(jp).length)
    label(jp, 56, size, 'white', 'Hiragino Sans')
    const k = times.findLastIndex(t => t <= time)
    if (k >= 0) {
      const next = times[k + 1] ?? end / film.fps
      const fraction = (k + (time - times[k]) / (next - times[k])) / times.length
      const w = Math.min(c.measureText(jp).width, 1152)
      c.save()
      c.beginPath()
      c.rect(640 - w / 2 - 1, 0, w * fraction + 2, 96)
      c.clip()
      c.fillStyle = film.accent
      c.fillText(jp, 640, 56, 1152)
      c.restore()
    }
    label(zh, 111, Math.round(size * .88), '#fff4da')
  }
  if (line || frame >= credits) shade(720, 495)
  if (line) label(line[2], 639, 51, '#fffdf8')
  if (frame >= credits) {
    c.globalAlpha = Math.min(1, (frame - credits) / 15)
    label(film.endTitle, 576, 62, film.accent, 'Hiragino Sans')
    label(film.credit, 647, 35, '#fffdf8', 'Hiragino Sans')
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
    ...film, story: true, fps, panels: frames,
    chapters: chapters.map(([shot, ...scene]) => [frames[shot] / fps, ...scene]),
    art: {names: ['opening', 'turn', 'finale'].slice(0, 1 + Math.max(...camera.map(r => r[0]))), frames, camera},
    createScene(canvas, film, picture) {
      const c = canvas.getContext('2d')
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
        drawStoryText(c, film, time, captions)
        c.restore()
      }
    },
  }
  return narratedStory(story)
}
