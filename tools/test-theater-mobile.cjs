// Start tools/serve-local.py and run with Playwright and Chrome installed.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:18631'
const sizes = [[320, 640], [360, 740], [390, 844], [414, 896], [568, 320], [667, 375], [844, 390],
  [932, 430], [640, 960], [641, 960], [768, 1024], [820, 1180], [1024, 768], [1180, 820], [1366, 912], [1920, 1080]]

async function test(browser) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const where = id => page.locator('#' + id)
  // Exercise the fallback used by phones that disallow fullscreen on a canvas.
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
  await page.goto(base + '/theater.html?lang=en#exam', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#play:enabled')
  assert.equal(await where('lines').isVisible(),false)
  assert.equal(await where('cueHeading').innerText(),'逐句台詞')
  await where('toggleLines').tap()
  assert.ok(await where('lines').isVisible())
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const issues = await page.evaluate(() => {
      const clipped = Array.from(document.querySelectorAll('html, .heading, #versions, .layout, #screen, .buttons, .tools, #playlist'))
        .filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => el.id || el.className || el.tagName)
      if (innerHeight <= 520 && document.getElementById('screen').offsetHeight > innerHeight) clipped.push('height')
      const rect = id => document.getElementById(id).getBoundingClientRect()
      const film = rect('screen'), dialogue = rect('transcript'), list = rect('playlist')
      if (innerWidth > 1000 && innerHeight > 520) {
        if (dialogue.right >= film.left || Math.abs(dialogue.top-film.top)>1) clipped.push('dialogue placement')
        if (Math.abs(dialogue.bottom-film.bottom)>1) clipped.push('dialogue height')
        if (innerWidth >= 1300 && list.left <= film.right) clipped.push('playlist placement')
      } else if (dialogue.top < film.bottom || dialogue.bottom > list.top) clipped.push('stacked dialogue')
      for (const a of document.querySelectorAll('#playlist a:not([hidden])')) {
        if (a.offsetHeight < a.querySelector('.thumb').offsetHeight) clipped.push('thumbnail')
      }
      return clipped
    })
    assert.deepEqual(issues, [], width + 'x' + height + ' ' + issues.join(', '))
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await where('full').tap()
  await page.waitForSelector('#screen.expanded')
  await where('cc').tap()
  assert.equal(await where('mobileCaption').isVisible(), false)
  await where('cc').tap()
  assert.equal(await where('mobileCaption').isVisible(), true)
  await where('full').tap()
  await page.setViewportSize({ width: 568, height: 320 })
  await where('mobileCaption').waitFor({ state: 'visible' })
  for (const format of ['comic', 'novel']) {
    await where(format).tap()
    assert.equal(await where('reader').isVisible(), true)
    assert.equal(await where('screen').isVisible(), false)
    await where('art').tap()
    await page.waitForSelector('#play:enabled')
    assert.equal(await where('mobileCaption').isVisible(), true)
  }
  await where('comic').tap()
  await page.setViewportSize({ width: 390, height: 844 })
  await where('pagePicker').tap()
  await page.locator('#bookIndex button').nth(2).tap()
  assert.equal(await where('bookIndex').isVisible(), false)
  await where('bookPage').evaluate(el => {
    function touch(type, x) {
      const point = new Touch({ identifier: 7, target: el, clientX: x, clientY: 287 })
      el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchstart' ? [point] : [], changedTouches: [point] }))
    }
    touch('touchstart', 250)
    touch('touchend', 90)
  })
  assert.equal(await where('pageStatus').innerText(), '4 / 16')
  await page.locator('#playlist a[href="#engagement"]').tap()
  await page.waitForSelector('#reader[data-book="engagement"]')
  assert.equal(await where('pageStatus').innerText(), '1 / 18')
  await where('nextPage').tap()
  await where('novel').tap()
  assert.equal(await where('pageStatus').innerText(), '2 / 18')
  // A transient sheet failure must not silently change the user's selected edition.
  let attempts = 0
  await page.route('**/theater/engagement/sigh.webp*', route => ++attempts === 1 ? route.abort() : route.continue())
  const retried = page.waitForResponse(response => {
    const url = new URL(response.url())
    return url.pathname.endsWith('/engagement/sigh.webp') && url.searchParams.get('retry') === '1' && url.searchParams.has('v')
  })
  const mix = page.waitForResponse(response => response.url().includes('/engagement/sound.m4a'))
  await page.goto(base + '/theater.html?version=art&lang=zh-TW&t=471.4#engagement')
  await page.waitForSelector('#play:enabled')
  const track = await mix
  assert.ok(track.ok() && new URL(track.url()).searchParams.has('v'))
  assert.ok((await retried).ok())
  assert.equal(attempts, 2)
  assert.equal(await where('art').getAttribute('aria-pressed'), 'true')
  assert.match(await where('mobileCaption').innerText(), /難道要等到 2027 年，我才能當他的未婚妻/)
  await page.unroute('**/theater/engagement/sigh.webp*')
  // Even with the artwork cached, the stage must draw its own scenes and curtain call.
  await where('code').tap()
  const drawn = await page.evaluate(() => {
    const ctx = document.getElementById('frame').getContext('2d')
    const original = ctx.drawImage
    const seek = document.getElementById('seek')
    const painted = []
    ctx.drawImage = function (...args) {
      painted.push(seek.value)
      return original.apply(this, args)
    }
    try {
      const { panels, fps, credits } = theaterFilms.engagement
      for (const t of [...panels.map(f => (f + 1) / fps), 121, 127, credits.start / fps + 1, 516]) {
        seek.value = t
        seek.dispatchEvent(new Event('input'))
      }
    } finally {
      ctx.drawImage = original
    }
    return painted
  })
  assert.deepEqual(drawn, [])
  assert.match(await where('clock').innerText(), /^8:36 /)
  assert.match(await where('downloadMetal').getAttribute('href'), /feng-engagement-code\.mp4$/)
  // A missing video must never enter the illustrated edition.
  await page.route('**/feng-engagement-metal.mp4', route => route.abort())
  await where('metal').tap()
  await page.waitForSelector('#code[aria-pressed="true"]')
  assert.equal(await where('art').getAttribute('aria-pressed'), 'false')
  assert.match(await where('clock').innerText(), /^8:36 /)
  await page.unroute('**/feng-engagement-metal.mp4')
  await page.goto(base + '/theater.html?version=art&lang=zh-TW&t=466#engagement')
  await where('mobileCaption').waitFor({ state: 'visible' })
  await page.waitForFunction(() => document.getElementById('mobileCaption').textContent.includes('自說自話'))
  assert.match(await where('mobileCaption').innerText(), /2027 年？\n妳到底是在自說自話什麼？$/)
  await where('language').selectOption('nan')
  await page.waitForFunction(() => document.getElementById('mobileCaption').textContent.includes('自講自話'))
  assert.match(await where('mobileCaption').innerText(), /2027 年？\n妳到底咧自講自話啥？$/)
  await where('toggleLines').tap()
  await page.locator('#lines button').filter({ hasText: '祝兩位幸福。' }).tap()
  await page.waitForFunction(() => document.getElementById('mobileCaption').textContent.includes('另一個女人 祝兩位幸福。'))
  await page.locator('#playlist a[href="#exam"]').tap()
  await page.waitForFunction(() => document.getElementById('title').textContent.includes('高考三級'))
  assert.equal(await where('language').inputValue(), 'nan')
  await where('language').selectOption('hak')
  await page.locator('#playlist a[href="#engagement"]').tap()
  await page.waitForFunction(() => document.getElementById('title').textContent === '退婚流')
  assert.equal(await where('language').inputValue(), 'hak')
  await page.goto(base + '/theater.html?lang=nan&version=code&t=94.4#duet')
  await page.waitForSelector('#play:enabled')
  assert.equal(await where('dubLabel').innerText(), '開場與口白')
  assert.equal(await page.locator('#language option').count(), 6)
  await where('language').selectOption('hak')
  await where('art').tap()
  await page.waitForFunction(() => Math.abs(document.getElementById('audio').currentTime - 94.4) < 0.1)
  assert.equal(await where('art').getAttribute('aria-pressed'), 'true')
  assert.match(await where('downloadMetal').getAttribute('href'), /feng-duet-illustrated-hak\.mp4$/)
  assert.equal(await where('lines').getAttribute('lang'), 'zh-TW')
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1))
  await page.setViewportSize({ width:1920, height:900 })
  const toggle = where('toggleLines')
  assert.equal(await where('cueHeading').innerText(),'逐句歌詞')
  assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  assert.equal(await where('lines').isVisible(),false)
  const closedWidth = (await where('screen').boundingBox()).width
  await toggle.press('Enter')
  assert.equal(await toggle.getAttribute('aria-expanded'),'true')
  await page.waitForFunction(()=>{
    const list = document.querySelector('#lines').getBoundingClientRect()
    const rect = document.querySelector('#lines [aria-current]')?.getBoundingClientRect()
    return rect && rect.top >= list.top && rect.bottom <= list.bottom
  },null,{timeout:2500})
  const box = await where('screen').boundingBox(), cues = await where('lines').boundingBox()
  assert.ok(cues.x + cues.width < box.x && box.width < closedWidth)
  await where('play').tap()
  await toggle.tap()
  assert.ok(await where('lines').isHidden())
  assert.ok(await where('audio').evaluate(a=>!a.paused && a.currentTime>=94))
  await page.reload()
  assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  // The illustrated title and credits already contain their own lettering.
  await page.setViewportSize({width:390, height:844})
  await page.goto(base + '/theater.html?version=art&lang=zh-TW&t=1#yearbook-talk')
  await page.waitForSelector('#play:enabled')
  assert.ok(await where('mobileCaption').isHidden())
  await where('toggleLines').tap()
  await page.locator('#lines button').filter({hasText:'2021 年，鋒兄過 33 歲生日。'}).tap()
  await where('mobileCaption').waitFor({state:'visible'})
  assert.match(await where('mobileCaption').innerText(), /2021 年，鋒兄過 33 歲生日。/)
  await where('chapters').selectOption({index:10})
  await where('mobileCaption').waitFor({state:'hidden'})
  assert.equal(await where('sceneTitle').innerText(), '片尾')
  assert.deepEqual(errors, [])
  console.log('OK', sizes.length, 'viewports, fullscreen fallback, captions, swipe, format and title changes')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
  try { await test(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
