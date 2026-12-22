// Start tools/serve-local.py, then node tools/render-galgame.cjs http://127.0.0.1:18639.
// Capture the real controls, dialogue and unlocked endings with Chrome. Requires Playwright and FFmpeg.
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const { mkdirSync, writeFileSync } = require('node:fs')
const { resolve, join } = require('node:path')
const assert = require('node:assert/strict')
const url = (process.argv[2] || 'http://127.0.0.1:18631') + '/galgame.html'
const dir = resolve(process.env.GAME_BUILD || '.zwork/galgame')
const score = resolve(process.env.GAME_SCORE || '.zwork/engagement-couple/final/feng-engagement-score.flac')
const promo = resolve('assets/promo')
mkdirSync(dir, { recursive: true })

async function capture() {
  const browser = await chromium.launch({channel: 'chrome', args: ['--mute-audio']})
  const frames = []
  const samples = new Map()
  const chapters = []
  let time = 0
  try {
    const page = await browser.newPage({viewport: {width: 1600, height: 900}, reducedMotion: 'reduce'})
    page.setDefaultTimeout(15000)
    await page.goto(url)
    await page.addStyleTag({content: `
      #choices button.chosen { background: #ffe1ac; border-color: #fff4db; color: #301b24; }
      #choices button.chosen small, #choices button.chosen::before { color: inherit; border-color: #654938; }
      #choices button.chosen::after { content: '✓'; font-size: 1.35em; }
    `})
    async function snap(file, duration, target) {
      if (target) await page.locator(target).hover()
      if (target?.startsWith('#choices')) {
        await page.locator(target).evaluate(el => el.classList.add('chosen'))
      }
      await page.evaluate(async () => {
        const visible = [...document.querySelectorAll('.stage,#picture,.photo')].filter(el => el.offsetWidth)
        await Promise.all(visible.map(el => {
          const match = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)
          if (!match) return
          const img = new Image()
          img.src = match[1]
          return img.decode()
        }))
        await document.fonts.ready
      })
      await page.screenshot({path: join(dir, file + '.jpg'), quality: 96})
      const key = await page.evaluate(() => document.querySelector('dialog[open]') ? '' : clip)
      const voice = file.endsWith('-choice') ? '' : key
      if (voice) {
        samples.set(voice, file)
        duration = Math.ceil(decode(voice).length / 48000 + .75)
      }
      if (duration) {
        frames.push({file, voice, duration})
        time += duration
      }
      if (target) await page.click(target)
      await page.mouse.move(1, 1)
    }
    for (const number of [4, 3, 1, 2]) {
      chapters.push([number, time])
      const prefix = 'route' + number + '-'
      await snap(prefix + 'home', 3, '#start')
      await page.waitForFunction(() => !document.querySelector('#music').paused)
      const options = [number <= 2 ? 1 : 2, number % 2 ? 1 : 2]
      for (let i = 0; await page.isVisible('#story'); i++) {
        assert.ok(i < 100)
        const file = prefix + i
        if (await page.isVisible('#choices button')) {
          await snap(file, 0)
          await snap(file + '-choice', 2, '#choices button:nth-child(' + options.shift() + ')')
        } else await snap(file, 0, '#next')
      }
      assert.equal(options.length, 0)
      assert.match(await page.innerText('#badge'), new RegExp('結局 0' + number))
      await snap(prefix + 'end', 6)
      if (number !== 2) await page.click('#home')
    }
    await page.click('#collection')
    assert.equal(await page.locator('#photos button:enabled').count(), 4)
    await snap('gallery', 5)

    await page.click('#dismiss')
    await page.click('#home')
    await page.click('#notebook')
    await snap('journal', 4)
    await page.click('#closeJournal')
    await page.evaluate(() => {
      document.querySelector('#menu p').textContent = '兩次選擇，四個結局。換你決定。'
      document.querySelector('.actions').textContent = 'neweffects.vercel.app/galgame.html'
    })
    await snap('play', 0)
    console.log({chapters, time})
    const teaser = [{file: 'route4-home', duration: 2}]
    let remaining = 28
    for (const voice of ['film-2','film-4','film-5','confession','film-30','droplet','film-98','film-43']) {
      const duration = Math.ceil(decode(voice).length / 48000 * 5 + 2) / 5
      assert.ok(samples.has(voice))
      teaser.push({file: samples.get(voice), voice, duration})
      remaining -= duration
    }
    assert.ok(remaining > 1.5)
    teaser.push({file: 'play', duration: Number(remaining.toFixed(1))})
    writeFileSync(join(dir, 'timing.json'), JSON.stringify({chapters, time, frames, teaser}, null, 2))
    return {time, frames, teaser}
  } finally { await browser.close() }
}

// One clock for the screenshots and the samples. Never cut a word to fit a slide.
const cache = new Map()
function decode(key) {
  if (!cache.has(key)) cache.set(key, execFileSync('ffmpeg', [
    '-v','error','-i',resolve('galgame/voice',key + '.mp3'),'-ac','1','-ar','24000','-f','s16le','-',
  ]))
  return cache.get(key)
}

function encode(key, frames, duration) {
  const slides = []
  const pcm = Buffer.alloc(duration * 48000)
  let offset = 0
  for (const frame of frames) {
    slides.push('file ' + frame.file + '.jpg', 'duration ' + frame.duration)
    const size = Math.round(frame.duration * 48000)
    if (frame.voice) {
      const voice = decode(frame.voice)
      assert(voice.length + 4800 <= size)
      voice.copy(pcm, offset + 4800)
    }
    offset += size
  }
  assert.equal(offset, pcm.length)
  slides.push('file ' + frames.at(-1).file + '.jpg')
  writeFileSync(join(dir, key + '.txt'), slides.join('\n') + '\n')
  writeFileSync(join(dir, key + '.pcm'), pcm)
  const output = join(promo, 'galgame-' + key)
  const run = args => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], {cwd: dir, stdio: 'inherit'})
  run(['-f','concat','-safe','0','-i',key+'.txt','-stream_loop','-1','-i',score,
    '-f','s16le','-ar','24000','-ac','1','-i',key+'.pcm',
    '-filter_complex','[1:a]volume=0.22,afade=t=in:d=0.4,afade=t=out:st='+(duration-2)+':d=2[bed];'+
      '[2:a]aformat=channel_layouts=stereo[voices];[bed][voices]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.95:level=false[mix]',
    '-map','0:v','-map','[mix]','-t',String(duration),'-g','30',
    '-vf','fps=5,scale=1280:720:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libvpx-vp9','-threads','8','-row-mt','1','-tile-columns','1','-crf','30','-b:v','0',
    '-speed','5','-pix_fmt','yuv420p','-c:a','libopus','-b:a','128k',join(dir,key+'.webm')])
  run(['-i', join(dir,key+'.webm'), '-frames:v', '1', '-q:v', '2', output + '.jpg'])
  require('node:fs').copyFileSync(join(dir,key+'.webm'),output+'.webm')
  console.log(key, duration)
}
async function main() {
  const {time, frames, teaser} = process.env.REUSE_GAME_CAPTURE ? require(join(dir,'timing.json')) : await capture()
  encode('promo',teaser,30)
  encode('walkthrough',frames,time)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
