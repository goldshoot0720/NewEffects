// Run from a checkout with @napi-rs/canvas, FFmpeg and ffprobe installed.
// Usage: node tools/render-theater-code.cjs <film-id|all> <output-directory>
// For art sheets use EDITION=art and a single film id. Set DUB=zh-TW, nan, hak, en, ja or yue for multilingual titles.
const fs = require('node:fs')
const path = require('node:path')
const { spawn, execFileSync } = require('node:child_process')
const { once } = require('node:events')
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const root = path.resolve(__dirname, '..')
const scripts = ['catalog', 'episodes', 'storyboards', 'details', 'drama', 'stories', 'music', 'concert',
  'lyric-story', 'tori', 'ika', 'rap', 'arcade', 'engagement', 'engagement-languages', 'exam-languages']
const source = scripts.map((name) => fs.readFileSync(path.join(root, 'theater', name + '.js'), 'utf8')).join('\n')
const { films, paintTheaterPanel, createConcertScene, createMusicScene, createStoryScene, drawTheaterDetails, drawVoiceCredit } = Function(
  source + '\nreturn { films: theaterFilms, paintTheaterPanel, createConcertScene, createMusicScene, createStoryScene, drawTheaterDetails, drawVoiceCredit }',
)()

if (process.env.DUB) {
  for (const [id, film] of Object.entries(films)) {
    if (!film.withLanguage) continue
    films[id] = film.withLanguage(process.env.DUB)
  }
}

function createStage(id, paintings = null, album = paintings) {
  if (!Object.hasOwn(films, id)) throw Error('Unknown film ' + id)
  const film = films[id]
  if (process.env.DUB && film.withLanguage && film.language !== process.env.DUB) {
    throw Error('Unknown dub for ' + id + ': ' + process.env.DUB)
  }
  const canvas = createCanvas(film.width || 1920, 1080)
  const scene = film.fps === 24 ? createStoryScene : createMusicScene
  const render = film.shots || film.panels
    ? createConcertScene(canvas, film, paintings)
    : scene(canvas, film.scene, film.cues, paintings)
  const audio = path.resolve(root, film.audio || 'theater/' + id + '/sound.m4a')
  const count = Math.ceil(film.seconds * film.fps)
  function draw(frame) {
    if (film.credits && frame >= film.credits.start) return film.drawCredits(canvas, frame, album.sheet)
    const t = frame / film.fps
    render(t, true)
    if (!paintings) drawTheaterDetails(canvas, film, t)
    drawVoiceCredit(canvas, film, t)
  }
  return { canvas, draw, count, audio }
}

async function loadPanels(id) {
  const film = films[id]
  if (!film?.art) throw Error('Expected an illustrated episode: ' + id)
  const { names, camera, frames } = film.movieArt || film.art
  const sheets = await Promise.all(names.map(name => loadImage(path.join(root, 'theater', id, name + '.webp'))))
  const paint = (c, time) => {
    const frame = Math.floor(time * film.fps + .0001)
    const i = frames.findLastIndex(start => start <= frame)
    return paintTheaterPanel(c, film, sheets[camera[i][0]], frame, i)
  }
  paint.sheet = i => sheets[i]
  return paint
}

async function renderFilm(id, dir) {
  const paintings = process.env.EDITION === 'art' ? await loadPanels(id) : null
  const edition = paintings ? 'illustrated' : 'code'
  const album = paintings || (films[id].credits ? await loadPanels(id) : null)
  const { canvas, draw, count, audio } = createStage(id, paintings, album)
  const { fps, title } = films[id]
  fs.mkdirSync(dir, { recursive: true })
  const suffix = films[id].language && films[id].language !== 'zh-TW' ? '-' + films[id].language : ''
  const dest = path.join(dir, 'feng-' + id + '-' + edition + suffix + '.mp4')
  if (fs.existsSync(dest)) throw Error('Output already exists: ' + dest)
  const tmp = dest + '.' + process.pid + '.mp4'
  const codec = films[id].audio && !films[id].withLanguage ? ['-c:a', 'aac', '-b:a', '224k'] : ['-c:a', 'copy']
  const ff = spawn('ffmpeg', [
    '-v', 'error', '-nostdin', '-n', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s:v', canvas.width + 'x1080',
    '-framerate', String(fps), '-i', 'pipe:0', '-i', audio, '-map', '0:v:0', '-map', '1:a:0', ...codec,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-threads:v', '3', '-preset', 'veryfast', '-crf', '17', '-g', String(fps * 2),
    '-colorspace', 'bt709', '-color_trc', 'bt709', '-color_primaries', 'bt709', '-movflags', '+faststart',
    '-metadata', 'title=' + title, '-metadata', 'comment=NewEffects · JavaScript / Canvas · ' + (paintings ? '圖片影片' : '程式碼影片'), tmp,
  ], { stdio: ['pipe', 'ignore', 'inherit'] })
  const done = once(ff, 'close')
  const start = Date.now()
  try {
    for (let i = 0; i < count; i++) {
      draw(i)
      if (!ff.stdin.write(canvas.data())) await once(ff.stdin, 'drain')
      if ((i + 1) % 600 === 0 || i + 1 === count) console.log(id, i + 1, '/', count, (Date.now() - start) / 1000)
    }
    ff.stdin.end()
    const [code] = await done
    if (code !== 0) throw Error('FFmpeg failed for ' + id)
    const actual = execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', tmp,
    ])
    if (Number(actual) !== count) throw Error('Incomplete frame count for ' + id)
    fs.renameSync(tmp, dest)
  } finally {
    if (ff.exitCode == null) ff.kill()
    fs.rmSync(tmp, { force: true })
  }
}

async function main() {
  const [id, dir] = process.argv.slice(2)
  if (!id || !dir) throw Error('Usage: node tools/render-theater-code.cjs <film-id|all> <output-directory>')
  for (const key of id === 'all' ? Object.keys(films) : [id]) await renderFilm(key, dir)
}

module.exports = { films, createStage, loadPanels }
if (require.main === module) main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
